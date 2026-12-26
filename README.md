<div align="center">
  <img src="assets/pet_icon.png" alt="Gemini Catgirl Live2D Icon" width="96" />
  <h1>Gemini 猫娘 Live2D 桌宠</h1>
  <p>
    <strong>23 层自研 WebGL2 Live2D 展示器 &amp; Windows 透明像素穿透桌宠 · 全局视线追踪 · 麦克风实时口型同步</strong>
  </p>
  <p>
    <img src="https://img.shields.io/badge/Renderer-WebGL2%209--Tap%20SSAA%20%2B%20CAS-7c5cff?style=flat-square" alt="WebGL2" />
    <img src="https://img.shields.io/badge/Layers-23%20RGBA%20%2B%202%20Masks-ff79c6?style=flat-square" alt="23 Layers" />
    <img src="https://img.shields.io/badge/Desktop%20Pet-PySide6%20%2B%20QtWebEngine-41cd52?style=flat-square" alt="PySide6" />
    <img src="https://img.shields.io/badge/Platform-Windows%2010%2F11-0078d4?style=flat-square" alt="Windows" />
    <img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="MIT License" />
  </p>
</div>

<p align="center">
  <img src="docs/images/demo_preview.gif" alt="Gemini Catgirl Live2D Animation Preview" width="440" />
</p>

---

## ✨ 核心亮点

- **23 层 Cubism 级解剖拆层 + WebGL2 眼白蒙版裁剪**
  - 独立拆分为底脸、左右眼白、左右异色瞳孔（经 `sclera_mask` 实时硬件裁剪）、左右睫毛、开心眯眼眼睑、闭合/A/O 多元音透明嘴型、微妙红晕、前发、双猫耳、左右手臂袖摆、躯干双腿、大波浪后发、猫尾与漂浮星芒等 **23 个透明图层 + 2 张裁剪蒙版**。
  - 完整复刻生理级眨眼闭合曲线、Wink、微扫视（Micro-saccades）与垂直唇形几何缩放，支持点击对话自动对口型及**麦克风实时语音口型同步**。
- **协调 3D 头部投影与多段摆锤物理引擎（`PendulumChain`）**
  - 以颈部为锚点进行 3D 球面伪透视头部转向，五官、前发与猫耳自然联动不割裂。
  - 后发、飘带、猫尾、刘海呆毛、宽袖与星芒均绑定独立物理阻尼链，随呼吸、鼠标追踪、微风与摸头反馈产生丝滑惯性摆动。
- **小尺寸缩小清晰度增强（9-Tap SSAA + 轮廓保护 CAS）与丝滑净边**
  - 全部图层采用预乘 Alpha（Premultiplied Alpha）+ 16× 各向异性过滤，结合连续亮度解算亚像素净边，无论在深色壁纸还是纯白背景上均无白边毛刺与锯齿。
  - 自研两阶段 WebGL2 后处理：离屏超采样渲染后执行 **9-Tap 平滑降采样 + 外轮廓安全保护的 AMD FidelityFX CAS 锐化**（默认启用「柔和清晰」，可一键切换 4 档清晰度），缩小到迷你桌宠尺寸依然纤毫毕现。
- **轻量级 Windows 无边框透明桌宠**
  - 基于 `PySide6 + QtWebEngine`，运行时**零 `numpy` / `Pillow` / `OpenCV` 依赖**，仅需单个 `PySide6` 包。
  - Win32 `WS_EX_TRANSPARENT` 像素级穿透（人物外透明区域自动穿透点击，丝毫不挡桌面软件操作）、850ms 防溜走底部悬浮快捷栏、全屏全局鼠标视线追踪、单实例智能唤醒、系统托盘控制，并内置 PyInstaller 单文件 `.exe` 打包配置。
- **纯原生零依赖 WebGL2 参数工作台**
  - 浏览器版本（`index.html`）不依赖任何前端框架或构建工具，支持 23 图层独立显隐、全参数实时微调、**23 层爆炸拆解视图**与彩色三角网格线框透视。

---

## 🖼️ 效果展示

### 1. 深 / 浅双色桌面透明桌宠实拍
> 边缘丝滑贴合深色 IDE 与浅色桌面背景，支持对话气泡、底部悬浮快捷栏与点击星光特效。

<p align="center">
  <img src="docs/images/desktop_pet_demo.png" alt="Desktop Pet Dark and Light Mode Showcase" width="100%" />
</p>

### 2. 多表情状态与异色瞳视线追踪特写
> 自然待机 · 视线追踪 & 3D 转头 · 俏皮 Wink & O 嘴 · 开心眯眼笑与微红晕。

<p align="center">
  <img src="docs/images/expressions_sheet.png" alt="Expressions and Gaze Tracking Showcase" width="100%" />
</p>

### 3. WebGL2 精细参数工作台（Studio Previewer）
> 支持实时调节头部 XYZ、眼球追踪、左右眼开合、口型 A/O、呼吸、风场、4 档缩小清晰度与麦克风口型同步。

<p align="center">
  <img src="docs/images/studio_preview.png" alt="WebGL2 Live2D Studio Previewer" width="100%" />
</p>

### 4. 23 层实时爆炸拆解与三角网格线框
> 开启「图层拆解展开」与「三角网格线框」，直观查看每一层形变网格与 Z 轴层级结构。

<p align="center">
  <img src="docs/images/exploded_mesh.png" alt="23-Layer Exploded View and Wireframe Mesh" width="100%" />
</p>

---

## 🚀 快速开始

### 方式一：运行 Windows 透明桌宠（推荐）

环境要求：**Windows 10 / 11** + **Python 3.10+**

```bash
# 1. 安装唯一运行时依赖（PySide6）
pip install -r requirements.txt

# 2. 启动桌宠
python desktop_pet.py
```

也可以直接使用仓库根目录提供的便携启动脚本（自动优先查找 `.venv` 或系统 PATH 中的 Python，无任何硬编码路径）：
- 双击 **`启动Gemini猫娘桌宠.vbs`**：静默无黑框直接启动桌宠
- 双击 **`启动Gemini猫娘桌宠.bat`**：带命令行日志输出启动（方便调试）
- 双击 **`创建桌面快捷方式.bat`**：一键在 Windows 桌面生成带猫娘图标的快捷方式

---

### 方式二：仅运行浏览器版 Live2D 工作台（零第三方依赖）

如果只想在浏览器中体验 23 层 Live2D 展示器与参数工作台，不需要安装 `PySide6`，任意静态 HTTP 服务均可运行：

```bash
python -m http.server 8765
```

然后在浏览器打开：`http://localhost:8765`

---

### 方式三：自行打包独立单文件 `.exe`

内置的 `build_exe.spec` 已剔除冗余科学计算与 Qt 无关模块，可直接打包为单文件免安装可执行程序：

```bash
pip install -r requirements.txt pyinstaller
pyinstaller --clean --noconfirm build_exe.spec
```

打包完成后，即可在 `dist/Gemini猫娘桌宠.exe` 找到独立运行的桌面宠物程序（运行配置自动保存在 `%LOCALAPPDATA%\GeminiCatgirlLive2D\`）。

---

## 🎮 桌宠交互与操控指南

| 操作 | 触发效果 |
| --- | --- |
| **移动鼠标（全屏任意位置）** | 全局视线追踪，眼球、头部与身姿柔和跟随光标方向 |
| **点击头顶 / 猫耳** | 触发「摸摸头」开心眯眼、抖耳、星光爆发与专属台词 |
| **点击脸颊** | 触发「戳脸」俏皮 Wink、微红晕、爱心粒子与互动台词 |
| **点击身体** | 触发星光应援动作与随机加油台词 |
| **左键按住人物拖动** | 自由移动桌宠到屏幕任意角落（自动记忆坐标） |
| **人物上滚动鼠标滚轮** | 平滑无级缩放桌宠大小（55% ~ 185%） |
| **悬停底部快捷栏** | 850ms 防误触粘滞展开，一键摸头 / Wink / 开心 / 聊天 / 置顶 / 菜单 |
| **右键人物或系统托盘图标** | 切换 5 种表情预设、5 档尺寸、4 档 SSAA+CAS 清晰度、置顶、穿透锁定、麦克风口型、打开浏览器工作台 |
| **双击系统托盘图标** | 立即唤出桌宠到前台，若处于穿透锁定状态则自动解除并触发摸头 |

---

## 📁 项目结构

```text
gemini-catgirl-live2d/
├── index.html                 # 浏览器版 Live2D 精细参数工作台入口
├── style.css                  # 工作台深空星夜主题样式
├── app.js                     # 工作台滑杆、图层显隐、拆解视图与麦克风控制
├── live2d-engine.js           # 自研 23 层 WebGL2 渲染、物理链与 9-Tap SSAA+CAS 引擎
├── pet.html                   # 桌宠透明视图页面
├── pet.css                    # 桌宠气泡与悬浮快捷栏样式
├── pet.js                     # 桌宠交互命中区、星光粒子与 QWebChannel 桥接
├── desktop_pet.py             # PySide6 透明无边框宿主、Win32 像素穿透与系统托盘
├── build_exe.spec             # PyInstaller 单文件 .exe 打包配置
├── requirements.txt           # Python 依赖清单（仅 PySide6）
├── 启动Gemini猫娘桌宠.vbs       # Windows 静默无黑框启动脚本
├── 启动Gemini猫娘桌宠.bat       # Windows 命令行启动脚本
├── 创建桌面快捷方式.bat         # 一键生成桌面快捷方式
├── scripts/
│   └── create_shortcut.py     # 桌面快捷方式生成脚本
├── assets/
│   ├── pet_icon.png / .ico    # 应用与托盘图标
│   ├── pet_hitmask.png        # 人物像素级鼠标穿透命中掩码
│   ├── layers_v2/             # 23 张丝滑净边透明图层 + 2 张眼白蒙版 + 绑定元数据
│   └── thumbs_v2/             # 23 张工作台图层缩略图
└── docs/
    └── images/                # README 效果展示截图与动态 GIF
```

---

## 🛠️ 渲染与架构概览

1. **WebGL2 双通道渲染管线（`live2d-engine.js`）**
   - **Pass 1（高分辨率离屏 FBO）**：按 Z-Order 绘制全部 23 层可变形三角网格（含猫耳呼吸/抖动、3D 头部投影、多段 `PendulumChain` 发丝/尾羽/袖摆波浪、眼白蒙版裁剪虹膜、生理眨眼与垂直口型形变），全程采用预乘 Alpha 混合与 16× 各向异性采样。
   - **Pass 2（屏幕合成与清晰度增强）**：将超采样 FBO 通过 9-Tap 高斯加权平滑降采样输出至屏幕，并叠加带外轮廓 Alpha 保护的 AMD FidelityFX CAS 自适应锐化，在保持外缘抗锯齿丝滑的同时，显著提升小尺寸下的眼睛高光与细线条清晰度。
2. **桌宠跨进程与像素穿透架构（`desktop_pet.py`）**
   - 内嵌本地只读静态服务器向 `QtWebEngineView` 提供页面与纹理，通过 `QWebChannel` 双向通信，避免 `file://` 协议下的 WebGL 纹理跨域限制。
   - 使用 `PySide6.QtGui.QImage` 直接读取 `pet_hitmask.png` 灰度命中矩阵，并在 60Hz 定时器中动态切换 Win32 扩展窗口样式 `WS_EX_TRANSPARENT`，实现零闪烁的像素级点击穿透与底部悬浮工具栏安全通道。

---

## 🗺️ Roadmap（后续规划）

- [x] **23 层 Cubism 级拆层与 WebGL2 渲染**：眼白蒙版裁剪、生理眨眼、多段摆锤物理链与协调 3D 头部投影
- [x] **小尺寸清晰度增强与丝滑净边**：9-Tap SSAA + 外轮廓保护 CAS（默认柔和清晰）
- [x] **Windows 透明桌宠核心体验**：像素级鼠标穿透、全局视线追踪、850ms 粘滞快捷栏与麦克风实时口型同步
- [ ] **摄像头实时面部捕捉（Webcam Face Tracking）**：接入 MediaPipe / 轻量化面捕模型，实时驱动头部 3D 姿态、双目眨眼、眼神与嘴型开合
- [ ] **更多表情差分与互动小动作**：害羞、惊讶、困倦、待机伸懒腰等拓展状态
- [ ] **AI 对话与语音播报联动**：支持接入大模型对话与 TTS 自动口型驱动
- [ ] **GitHub Releases 预构建单文件 `.exe`**：开箱即用，免配置 Python 环境

---

## 📄 开源协议与素材说明

- **源代码协议**：本项目全部代码（WebGL2 引擎、工作台前端、桌面宠物宿主与构建脚本）基于 [MIT License](LICENSE) 开源，欢迎自由学习、二次开发与替换自己的 Live2D 拆层素材。
- **角色素材说明**：`assets/layers_v2/` 中的角色拆分图层仅用于本项目功能演示与个人学习交流；如需替换自定义角色，只需按 `assets/layers_v2/` 的图层命名规范替换透明 PNG，并在 `live2d-engine.js` 中调整对应的五官锚点坐标即可。
