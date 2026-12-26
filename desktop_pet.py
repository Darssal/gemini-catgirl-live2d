"""
Starlight Catgirl — Live2D Windows Desktop Pet
Native transparent, frameless, always-on-top desktop companion powered by
PySide6 + QtWebEngine (WebGL2 23-layer Live2D) + Win32 per-pixel click-through.
"""

import ctypes
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import time
import traceback
import urllib.request
import webbrowser

from PySide6.QtCore import QObject, QPoint, Qt, QTimer, QUrl, Signal, Slot
from PySide6.QtGui import QAction, QActionGroup, QCursor, QGuiApplication, QIcon, QImage
from PySide6.QtWebChannel import QWebChannel
from PySide6.QtWebEngineCore import QWebEnginePage, QWebEngineSettings
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWidgets import QApplication, QMenu, QSystemTrayIcon, QVBoxLayout, QWidget

if getattr(sys, "frozen", False):
    RESOURCE_DIR = getattr(sys, "_MEIPASS", os.path.dirname(sys.executable))
    APP_DATA_DIR = os.path.join(
        os.environ.get("LOCALAPPDATA") or os.path.dirname(sys.executable),
        "StarlightCatgirlLive2D",
    )
    os.makedirs(APP_DATA_DIR, exist_ok=True)
else:
    RESOURCE_DIR = os.path.dirname(os.path.abspath(__file__))
    APP_DATA_DIR = RESOURCE_DIR

BASE_DIR = RESOURCE_DIR
CONFIG_PATH = os.path.join(APP_DATA_DIR, "pet_config.json")
RUNTIME_PATH = os.path.join(APP_DATA_DIR, "pet_runtime.json")
ERROR_LOG_PATH = os.path.join(APP_DATA_DIR, "pet_error.log")
ICON_PNG = os.path.join(RESOURCE_DIR, "assets", "pet_icon.png")
HITMASK_PNG = os.path.join(RESOURCE_DIR, "assets", "pet_hitmask.png")

# Base pet window dimensions (9:16 matching 756x1344 Live2D canvas)
BASE_W = 360
BASE_H = 620
MODEL_W = 756.0
MODEL_H = 1344.0

# Win32 constants for flicker-free click-through & topmost toggling
GWL_EXSTYLE = -20
WS_EX_LAYERED = 0x00080000
WS_EX_TRANSPARENT = 0x00000020
HWND_TOPMOST = -1
HWND_NOTOPMOST = -2
SWP_NOMOVE = 0x0002
SWP_NOSIZE = 0x0001
SWP_NOACTIVATE = 0x0010
VK_LBUTTON = 0x0001

user32 = ctypes.windll.user32
kernel32 = ctypes.windll.kernel32


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    wake_callback = None

    def log_message(self, format, *args):
        pass  # Silent background server

    def do_GET(self):
        if self.path == "/wake":
            if callable(self.wake_callback):
                self.wake_callback()
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.end_headers()
            self.wfile.write(b"OK")
            return
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_embedded_server(root_dir, wake_cb=None):
    class BoundHandler(QuietHandler):
        wake_callback = staticmethod(wake_cb) if wake_cb else None

    handler = functools.partial(BoundHandler, directory=root_dir)
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def try_wake_existing():
    """If an existing pet instance is running on this desktop, wake it and return True."""
    if not os.path.exists(RUNTIME_PATH):
        return False
    try:
        with open(RUNTIME_PATH, "r", encoding="utf-8") as f:
            info = json.load(f)
        port = int(info.get("port", 0))
        if port > 0:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/wake", timeout=0.6) as resp:
                if resp.status == 200:
                    return True
    except Exception:
        pass
    return False


class PetWebPage(QWebEnginePage):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.featurePermissionRequested.connect(self._on_permission)

    def javaScriptConsoleMessage(self, level, message, lineNumber, sourceID):
        if level == QWebEnginePage.JavaScriptConsoleMessageLevel.ErrorMessageLevel:
            print(f"[JS ERROR] {sourceID}:{lineNumber} {message}", flush=True)

    def _on_permission(self, origin, feature):
        # Allow microphone access when user clicks Mic Lip-Sync
        if feature == QWebEnginePage.Feature.MediaAudioCapture:
            self.setFeaturePermission(origin, feature, QWebEnginePage.PermissionPolicy.PermissionGrantedByUser)
        else:
            self.setFeaturePermission(origin, feature, QWebEnginePage.PermissionPolicy.PermissionDeniedByUser)


class PetBridge(QObject):
    def __init__(self, window):
        super().__init__(window)
        self.win = window

    @Slot()
    def beginDrag(self):
        self.win.start_drag()

    @Slot()
    def endDrag(self):
        self.win.stop_drag()

    @Slot()
    def openContextMenu(self):
        self.win.show_context_menu()

    @Slot(int)
    def adjustScale(self, direction):
        self.win.step_scale(direction)

    @Slot()
    def toggleAlwaysOnTop(self):
        self.win.toggle_always_on_top()


class DesktopPetWindow(QWidget):
    wakeRequested = Signal()

    def __init__(self, port):
        super().__init__()
        self.port = port
        self.wakeRequested.connect(self.wake_up)
        self.cfg = self._load_config()

        self.scale = float(self.cfg.get("scale", 1.0))
        self.always_on_top = bool(self.cfg.get("always_on_top", True))
        self.global_track = bool(self.cfg.get("global_track", True))
        self.click_through_lock = bool(self.cfg.get("click_through_lock", False))
        self.random_bubbles = bool(self.cfg.get("random_bubbles", True))
        self.current_preset = str(self.cfg.get("preset", "idle"))
        self.sharp_mode = int(self.cfg.get("sharp_mode", 1))

        self._dragging = False
        self._drag_offset = QPoint(0, 0)
        self._click_through_active = False
        self._is_hovered = False
        self._hover_hold_until = 0.0
        self._page_ready = False
        self._last_sent_cursor = None
        self._frame_tick = 0

        # Load pixel silhouette hit-mask via native Qt QImage (zero numpy/PIL dependency!)
        self.hitmask = None
        self.hitmask_w = 0
        self.hitmask_h = 0
        if os.path.exists(HITMASK_PNG):
            qimg = QImage(HITMASK_PNG).convertToFormat(QImage.Format.Format_Grayscale8)
            if not qimg.isNull():
                self.hitmask_w = qimg.width()
                self.hitmask_h = qimg.height()
                bpl = qimg.bytesPerLine()
                raw = bytes(qimg.constBits())
                # Pack into compact flat bytearray (1 byte per pixel)
                buf = bytearray(self.hitmask_w * self.hitmask_h)
                for row in range(self.hitmask_h):
                    src_off = row * bpl
                    dst_off = row * self.hitmask_w
                    buf[dst_off : dst_off + self.hitmask_w] = raw[src_off : src_off + self.hitmask_w]
                self.hitmask = bytes(buf)

        self._setup_window()
        self._setup_webview()
        self._setup_tray()
        self._setup_timers()

    def _load_config(self):
        if os.path.exists(CONFIG_PATH):
            try:
                with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        return {}

    def _save_config(self):
        data = {
            "x": self.x(),
            "y": self.y(),
            "scale": round(self.scale, 3),
            "always_on_top": self.always_on_top,
            "global_track": self.global_track,
            "click_through_lock": self.click_through_lock,
            "random_bubbles": self.random_bubbles,
            "preset": self.current_preset,
            "sharp_mode": self.sharp_mode,
        }
        try:
            with open(CONFIG_PATH, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
        except Exception:
            pass

    def _setup_window(self):
        self.setWindowTitle("Starlight Catgirl 桌宠")
        if os.path.exists(ICON_PNG):
            self.setWindowIcon(QIcon(ICON_PNG))

        flags = Qt.WindowType.FramelessWindowHint | Qt.WindowType.Tool
        if self.always_on_top:
            flags |= Qt.WindowType.WindowStaysOnTopHint
        self.setWindowFlags(flags)
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground, True)
        self.setAttribute(Qt.WidgetAttribute.WA_NoSystemBackground, True)

        w = int(BASE_W * self.scale)
        h = int(BASE_H * self.scale)
        self.resize(w, h)

        # Position at saved coordinates or bottom-right corner of primary monitor
        screen = QGuiApplication.primaryScreen().availableGeometry()
        if "x" in self.cfg and "y" in self.cfg:
            nx = max(screen.left() - w // 2, min(int(self.cfg["x"]), screen.right() - w // 2))
            ny = max(screen.top() - h // 4, min(int(self.cfg["y"]), screen.bottom() - h // 3))
            self.move(nx, ny)
        else:
            self.move_to_corner()

    def move_to_corner(self):
        screen = QGuiApplication.primaryScreen().availableGeometry()
        self.move(screen.right() - self.width() - 18, screen.bottom() - self.height() + 8)
        self._save_config()

    def _setup_webview(self):
        layout = QVBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)

        self.view = QWebEngineView(self)
        self.page = PetWebPage(self.view)
        self.view.setPage(self.page)

        self.view.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground, True)
        self.view.setStyleSheet("background: transparent;")
        self.page.setBackgroundColor(Qt.GlobalColor.transparent)
        self.view.setContextMenuPolicy(Qt.ContextMenuPolicy.NoContextMenu)

        settings = self.page.settings()
        settings.setAttribute(QWebEngineSettings.WebAttribute.WebGLEnabled, True)
        settings.setAttribute(QWebEngineSettings.WebAttribute.Accelerated2dCanvasEnabled, True)
        settings.setAttribute(QWebEngineSettings.WebAttribute.LocalContentCanAccessRemoteUrls, True)

        self.channel = QWebChannel(self.page)
        self.bridge = PetBridge(self)
        self.channel.registerObject("petBridge", self.bridge)
        self.page.setWebChannel(self.channel)

        self.view.loadFinished.connect(self._on_load_finished)
        self.view.load(QUrl(f"http://127.0.0.1:{self.port}/pet.html"))
        layout.addWidget(self.view)

    def _on_load_finished(self, ok):
        print(f"[PET LOAD] ok={ok} url=http://127.0.0.1:{self.port}/pet.html size={self.width()}x{self.height()} pos=({self.x()},{self.y()})", flush=True)
        if not ok:
            return
        self._page_ready = True
        self._run_js(f"window.petApi && window.petApi.setTrackGlobal({str(self.global_track).lower()});")
        self._run_js(f"window.petApi && window.petApi.setAlwaysOnTopVisual({str(self.always_on_top).lower()});")
        self._run_js(f"window.petApi && window.petApi.setRandomBubbles({str(self.random_bubbles).lower()});")
        self._run_js(f"window.petApi && window.petApi.setPreset({json.dumps(self.current_preset)});")
        self._run_js(f"window.petApi && window.petApi.setSharpMode({self.sharp_mode});")

    def _run_js(self, code):
        if self._page_ready:
            self.page.runJavaScript(code)

    # --- Native Windows Menu & System Tray ---
    def _build_menu(self):
        menu = QMenu(self)
        menu.setStyleSheet("""
            QMenu {
                background-color: #16182c;
                color: #f0edff;
                border: 1px solid rgba(178, 152, 255, 0.45);
                border-radius: 10px;
                padding: 6px;
                font-size: 13px;
            }
            QMenu::item {
                padding: 6px 22px 6px 14px;
                border-radius: 6px;
            }
            QMenu::item:selected {
                background-color: rgba(157, 125, 255, 0.35);
            }
            QMenu::separator {
                height: 1px;
                background: rgba(178, 152, 255, 0.22);
                margin: 5px 8px;
            }
        """)

        # Expressions submenu
        expr_menu = menu.addMenu("🎭 切换表情与动作")
        expr_group = QActionGroup(expr_menu)
        expr_group.setExclusive(True)
        for key, label in [
            ("idle", "✨ 自然待机"),
            ("wink", "😉 俏皮眨眼 (Wink)"),
            ("happy", "😊 开心眯眼笑"),
            ("talk", "💬 说话口型演示"),
            ("breeze", "🍃 微风拂发"),
        ]:
            act = QAction(label, expr_menu, checkable=True)
            act.setChecked(self.current_preset == key)
            act.triggered.connect(lambda checked, k=key: self.set_preset(k))
            expr_group.addAction(act)
            expr_menu.addAction(act)

        act_pat = QAction("🐾 摸摸头", menu)
        act_pat.triggered.connect(lambda: self._run_js("window.petApi && window.petApi.triggerPat();"))
        menu.addAction(act_pat)

        act_say = QAction("💬 随机说一句", menu)
        act_say.triggered.connect(lambda: self._run_js("window.petApi && window.petApi.sayRandom();"))
        menu.addAction(act_say)

        menu.addSeparator()

        # Size presets submenu
        size_menu = menu.addMenu("🔍 桌宠大小")
        for sc, label in [(0.55, "迷你 (55%)"), (0.72, "小巧 (72%)"), (1.0, "标准 (100%)"), (1.25, "偏大 (125%)"), (1.5, "超大 (150%)")]:
            act = QAction(label, size_menu, checkable=True)
            act.setChecked(abs(self.scale - sc) < 0.06)
            act.triggered.connect(lambda checked, s=sc: self.set_scale(s))
            size_menu.addAction(act)

        # Small-scale sharpness enhancement submenu (SSAA + CAS)
        sharp_menu = menu.addMenu("✨ 缩小清晰度增强 (SSAA+CAS)")
        sharp_group = QActionGroup(sharp_menu)
        sharp_group.setExclusive(True)
        for mode_id, label in [
            (0, "关闭 (原始 1x 渲染)"),
            (1, "柔和清晰 (默认 · 推荐)"),
            (2, "标准超清 (2x SSAA + CAS)"),
            (3, "极致锐利 (线稿强化)"),
        ]:
            act = QAction(label, sharp_menu, checkable=True)
            act.setChecked(self.sharp_mode == mode_id)
            act.triggered.connect(lambda checked, m=mode_id: self.set_sharp_mode(m))
            sharp_group.addAction(act)
            sharp_menu.addAction(act)

        # Behavior toggles
        act_top = QAction("📌 窗口始终置顶", menu, checkable=True)
        act_top.setChecked(self.always_on_top)
        act_top.triggered.connect(lambda: self.toggle_always_on_top())
        menu.addAction(act_top)

        act_track = QAction("👀 全局鼠标视线追踪", menu, checkable=True)
        act_track.setChecked(self.global_track)
        act_track.triggered.connect(self.toggle_global_track)
        menu.addAction(act_track)

        act_lock = QAction("🖱️ 鼠标穿透锁定 (不挡操作)", menu, checkable=True)
        act_lock.setChecked(self.click_through_lock)
        act_lock.triggered.connect(self.toggle_click_through_lock)
        menu.addAction(act_lock)

        act_bub = QAction("🫧 自动互动气泡", menu, checkable=True)
        act_bub.setChecked(self.random_bubbles)
        act_bub.triggered.connect(self.toggle_random_bubbles)
        menu.addAction(act_bub)

        act_mic = QAction("🎤 麦克风实时口型", menu)
        act_mic.triggered.connect(lambda: self._run_js("window.petApi && window.petApi.toggleMic();"))
        menu.addAction(act_mic)

        menu.addSeparator()

        act_studio = QAction("🎛️ 打开精细参数工作台 (浏览器)", menu)
        act_studio.triggered.connect(lambda: webbrowser.open(f"http://127.0.0.1:{self.port}/index.html"))
        menu.addAction(act_studio)

        act_corner = QAction("📍 回到屏幕右下角", menu)
        act_corner.triggered.connect(self.move_to_corner)
        menu.addAction(act_corner)

        act_quit = QAction("❌ 退出桌宠", menu)
        act_quit.triggered.connect(self.quit_app)
        menu.addAction(act_quit)

        return menu

    def _setup_tray(self):
        self.tray = QSystemTrayIcon(self)
        if os.path.exists(ICON_PNG):
            self.tray.setIcon(QIcon(ICON_PNG))
        self.tray.setToolTip("Starlight Catgirl 星光猫娘桌宠\n右键打开菜单 · 双击呼出/摸头")
        self.tray.activated.connect(self._on_tray_activated)
        self.tray.setContextMenu(self._build_menu())
        self.tray.show()

    def _refresh_tray_menu(self):
        self.tray.setContextMenu(self._build_menu())

    def _on_tray_activated(self, reason):
        if reason == QSystemTrayIcon.ActivationReason.DoubleClick:
            self.showNormal()
            self.raise_()
            if self.click_through_lock:
                self.toggle_click_through_lock()
            self._run_js("window.petApi && window.petApi.triggerPat();")
        elif reason == QSystemTrayIcon.ActivationReason.Context:
            self._refresh_tray_menu()

    def show_context_menu(self):
        menu = self._build_menu()
        menu.exec(QCursor.pos())

    # --- Actions & State Controls ---
    def set_preset(self, name):
        self.current_preset = name
        self._run_js(f"window.petApi && window.petApi.setPreset({json.dumps(name)});")
        self._save_config()
        self._refresh_tray_menu()

    def set_sharp_mode(self, mode):
        self.sharp_mode = int(mode)
        self._run_js(f"window.petApi && window.petApi.setSharpMode({self.sharp_mode});")
        labels = {0: "已切回原版渲染 (对比用)", 1: "清晰度：柔和模式✨", 2: "清晰度：标准超清✨", 3: "清晰度：极致锐利✨"}
        self._run_js(f"window.petApi && window.petApi.sayText({json.dumps(labels.get(self.sharp_mode, ''))});")
        self._save_config()
        self._refresh_tray_menu()

    def set_scale(self, new_scale):
        new_scale = max(0.55, min(1.85, float(new_scale)))
        old_center = self.geometry().center()
        self.scale = new_scale
        nw = int(BASE_W * self.scale)
        nh = int(BASE_H * self.scale)
        self.resize(nw, nh)
        self.move(old_center.x() - nw // 2, old_center.y() - nh // 2)
        self._save_config()
        self._refresh_tray_menu()

    def step_scale(self, direction):
        self.set_scale(self.scale * (1.07 if direction > 0 else 0.93))

    def toggle_always_on_top(self):
        self.always_on_top = not self.always_on_top
        hwnd = int(self.winId())
        insert_after = HWND_TOPMOST if self.always_on_top else HWND_NOTOPMOST
        user32.SetWindowPos(hwnd, insert_after, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE)
        self._run_js(f"window.petApi && window.petApi.setAlwaysOnTopVisual({str(self.always_on_top).lower()});")
        msg = "已开启窗口置顶📌" if self.always_on_top else "已取消窗口置顶"
        self._run_js(f"window.petApi && window.petApi.sayText({json.dumps(msg)});")
        self._save_config()
        self._refresh_tray_menu()

    def toggle_global_track(self):
        self.global_track = not self.global_track
        self._run_js(f"window.petApi && window.petApi.setTrackGlobal({str(self.global_track).lower()});")
        self._save_config()
        self._refresh_tray_menu()

    def toggle_click_through_lock(self):
        self.click_through_lock = not self.click_through_lock
        self._apply_click_through(self.click_through_lock)
        if self.click_through_lock:
            self.tray.showMessage(
                "星光猫娘桌宠",
                "已开启鼠标穿透锁定，点击将直接穿透。双击系统托盘图标可随时解除！",
                QSystemTrayIcon.MessageIcon.Information,
                2500,
            )
            self._run_js('window.petApi && window.petApi.sayText("穿透模式已开启~ 在托盘可解除哦");')
        else:
            self._run_js('window.petApi && window.petApi.sayText("穿透已解除，又可以互动啦🐾");')
        self._save_config()
        self._refresh_tray_menu()

    def toggle_random_bubbles(self):
        self.random_bubbles = not self.random_bubbles
        self._run_js(f"window.petApi && window.petApi.setRandomBubbles({str(self.random_bubbles).lower()});")
        self._save_config()
        self._refresh_tray_menu()

    # --- Dragging ---
    def start_drag(self):
        if self.click_through_lock:
            return
        self._dragging = True
        self._drag_offset = QCursor.pos() - self.pos()
        self._apply_click_through(False)

    def stop_drag(self):
        if self._dragging:
            self._dragging = False
            self._save_config()

    def wake_up(self):
        self.showNormal()
        self.raise_()
        if self.click_through_lock:
            self.toggle_click_through_lock()
        hwnd = int(self.winId())
        insert_after = HWND_TOPMOST if self.always_on_top else HWND_NOTOPMOST
        user32.SetWindowPos(hwnd, insert_after, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE)
        self._run_js('window.petApi && window.petApi.sayText("我在这里哦主人~ ✨");')
        self._run_js("window.petApi && window.petApi.triggerPat();")

    # --- Win32 Flicker-Free Per-Pixel Click-Through ---
    def _apply_click_through(self, enable):
        if enable == self._click_through_active:
            return
        hwnd = int(self.winId())
        ex_style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
        if enable:
            ex_style |= WS_EX_TRANSPARENT
        else:
            ex_style &= ~WS_EX_TRANSPARENT
        user32.SetWindowLongW(hwnd, GWL_EXSTYLE, ex_style)
        self._click_through_active = enable

    def _hit_test_char(self, lx, ly):
        w = self.width()
        h = self.height()
        if lx < 0 or ly < 0 or lx >= w or ly >= h:
            return False

        if self.hitmask is None:
            return True

        # Exact inverse of WebGL2 projection in live2d-engine.js (zoom=1.02, panY=8)
        base_scale = min((w * 0.90) / MODEL_W, (h * 0.90) / MODEL_H) * 1.02
        mx = (lx - w * 0.5) / base_scale + MODEL_W * 0.5
        my = (ly - h * 0.5 - 8.0) / base_scale + MODEL_H * 0.5

        mw = self.hitmask_w
        mh = self.hitmask_h
        hx = int(mx / MODEL_W * mw)
        hy = int(my / MODEL_H * mh)
        if 0 <= hx < mw and 0 <= hy < mh:
            # 3px forgiving neighborhood so wispy curls & arms are effortless to grab
            x0, x1 = max(0, hx - 3), min(mw, hx + 4)
            y0, y1 = max(0, hy - 3), min(mh, hy + 4)
            hm = self.hitmask
            for ry in range(y0, y1):
                row_off = ry * mw
                for rx in range(x0, x1):
                    if hm[row_off + rx] > 127:
                        return True
            return False
        return False

    def _in_minibar(self, lx, ly):
        w = self.width()
        h = self.height()
        return (w * 0.06) <= lx <= (w * 0.94) and (h - 68) <= ly <= h

    def _in_minibar_corridor(self, lx, ly):
        w = self.width()
        h = self.height()
        return (w * 0.14) <= lx <= (w * 0.86) and (h * 0.70) <= ly <= h

    # --- 60Hz Loop: Smooth Drag + Sticky Mini-Bar + Per-Pixel Click-Through + Global Eye Tracking ---
    def _setup_timers(self):
        self.timer = QTimer(self)
        self.timer.setInterval(16)
        self.timer.timeout.connect(self._tick)
        self.timer.start()

    def _tick(self):
        gpos = QCursor.pos()
        self._frame_tick += 1

        # 1. Handle active window dragging
        if self._dragging:
            lbtn_down = bool(user32.GetAsyncKeyState(VK_LBUTTON) & 0x8000)
            if lbtn_down:
                self.move(gpos - self._drag_offset)
            else:
                self.stop_drag()
            return

        # 2. Per-pixel hit-test + 850ms sticky hover grace period so the mini-bar stays rock-solid!
        lx = gpos.x() - self.x()
        ly = gpos.y() - self.y()
        now = time.monotonic()

        over_char = self._hit_test_char(lx, ly)
        in_bar = self._in_minibar(lx, ly)
        in_corridor = self._in_minibar_corridor(lx, ly)
        bar_was_open = now < self._hover_hold_until

        if self.click_through_lock:
            self._hover_hold_until = 0.0
            self._is_hovered = False
            self._apply_click_through(True)
        else:
            if over_char or (bar_was_open and in_bar):
                # Keep mini-bar open & solid for 850ms while moving from body down to buttons
                self._hover_hold_until = now + 0.85
            elif bar_was_open and in_corridor:
                # Gently keep alive while traversing the gap between shoes and mini-bar
                self._hover_hold_until = max(self._hover_hold_until, now + 0.35)

            bar_open = now < self._hover_hold_until
            self._is_hovered = bar_open
            interactive = over_char or (bar_open and (in_bar or in_corridor))
            self._apply_click_through(not interactive)

        # 3. Feed global cursor tracking to Live2D WebGL engine (~30Hz throttle for ultra-low CPU)
        if self._page_ready and (self._frame_tick % 2 == 0):
            head_x = self.x() + self.width() * 0.5
            head_y = self.y() + self.height() * 0.22
            nx = max(-1.0, min(1.0, (gpos.x() - head_x) / 520.0))
            ny = max(-1.0, min(1.0, (gpos.y() - head_y) / 360.0))
            state = (round(nx, 3), round(ny, 3), self.global_track, self._is_hovered)
            if state != self._last_sent_cursor:
                self._last_sent_cursor = state
                self._run_js(
                    f"window.petApi && window.petApi.setGlobalCursor("
                    f"{state[0]}, {state[1]}, {str(self.global_track).lower()}, {str(self._is_hovered).lower()});"
                )

    def quit_app(self):
        self._save_config()
        self.tray.hide()
        QApplication.quit()

    def closeEvent(self, event):
        self._save_config()
        event.accept()


def _show_error_box(msg):
    try:
        user32.MessageBoxW(0, msg, "Starlight Catgirl 桌宠启动异常", 0x10)
    except Exception:
        pass


def main():
    try:
        # If an active instance is already running, wake it instead of silently exiting!
        if try_wake_existing():
            sys.exit(0)

        os.environ.setdefault(
            "QTWEBENGINE_CHROMIUM_FLAGS",
            "--enable-webgl --ignore-gpu-blocklist --autoplay-policy=no-user-gesture-required",
        )

        win_ref = {"win": None}

        def on_wake():
            if win_ref["win"] is not None:
                win_ref["win"].wakeRequested.emit()

        server, port = start_embedded_server(BASE_DIR, wake_cb=on_wake)
        with open(RUNTIME_PATH, "w", encoding="utf-8") as f:
            json.dump({"pid": os.getpid(), "port": port}, f)

        app = QApplication(sys.argv)
        app.setQuitOnLastWindowClosed(False)
        app.setApplicationName("Starlight Catgirl 桌宠")

        win = DesktopPetWindow(port)
        win_ref["win"] = win
        win.show()

        if "--smoke-test" in sys.argv:
            def finish_smoke():
                pix = win.grab()
                img = pix.toImage()
                c0 = img.pixelColor(4, 4).getRgb()
                c1 = img.pixelColor(win.width() // 2, win.height() // 2).getRgb()
                report = {
                    "frozen": bool(getattr(sys, "frozen", False)),
                    "resource_dir": RESOURCE_DIR,
                    "page_ready": win._page_ready,
                    "hitmask_loaded": win.hitmask is not None,
                    "corner_rgba": list(c0),
                    "center_rgba": list(c1),
                    "size": [win.width(), win.height()],
                }
                with open(os.path.join(APP_DATA_DIR, "smoke_test.json"), "w", encoding="utf-8") as sf:
                    json.dump(report, sf, indent=2, ensure_ascii=False)
                win.tray.hide()
                app.quit()

            win.view.loadFinished.connect(lambda ok: QTimer.singleShot(2200, finish_smoke))
            QTimer.singleShot(12000, app.quit)

        rc = app.exec()
        server.shutdown()
        try:
            if os.path.exists(RUNTIME_PATH):
                os.remove(RUNTIME_PATH)
        except Exception:
            pass
        sys.exit(rc)
    except Exception:
        tb = traceback.format_exc()
        try:
            with open(ERROR_LOG_PATH, "w", encoding="utf-8") as f:
                f.write(tb)
        except Exception:
            pass
        _show_error_box(f"桌宠启动时发生错误，详情已写入 pet_error.log：\n\n{tb[:600]}")
        sys.exit(1)


if __name__ == "__main__":
    main()
