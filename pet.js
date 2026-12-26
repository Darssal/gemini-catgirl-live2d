/**
 * Gemini Catgirl Desktop Pet Frontend Controller
 * Connects our 23-layer WebGL2 Live2D engine to the PySide6 desktop host via QWebChannel.
 */

(async function main() {
  const petRoot = document.getElementById("petRoot");
  const glCanvas = document.getElementById("glCanvas");
  const fxCanvas = document.getElementById("fxCanvas");
  const fxCtx = fxCanvas.getContext("2d");
  const bubbleEl = document.getElementById("speechBubble");
  const speechTextEl = document.getElementById("speechText");

  const engine = new Live2DEngine(glCanvas);
  // Fit character comfortably inside desktop pet frame with room for bubble & sparkles
  engine.zoom = 1.02;
  engine.panY = 8;
  await engine.loadAllLayers();

  // --- Qt Bridge Setup ---
  let bridge = null;
  if (typeof QWebChannel !== "undefined" && window.qt && window.qt.webChannelTransport) {
    new QWebChannel(window.qt.webChannelTransport, (channel) => {
      bridge = channel.objects.petBridge;
    });
  }

  // --- Cute Dialogue Lines + Automatic Lip-Sync Speech Burst ---
  const LINES = {
    pat: [
      "主人摸摸头~ 呼噜呼噜♪",
      "猫耳要被摸扁啦~ 喵！✨",
      "嘿嘿，最喜欢被主人摸头了~",
      "能量充满啦！继续加油哦⭐",
    ],
    poke: [
      "诶嘿~ 别戳脸啦！😉",
      "唔？被主人发现啦~",
      "脸颊软绵绵的对吧喵♪",
      "再戳我就要眨眼放电咯✨",
    ],
    cheer: [
      "星光应援启动！⭐",
      "一直都在桌面陪着你哦♪",
      "工作累了记得喝口水~ 💧",
      "今天也是闪闪发光的一天！✨",
    ],
    idle: [
      "喵~ 主人正在忙什么呀？",
      "伸个懒腰，别忘了活动一下肩膀哦~",
      "星星在闪，我也在看着你哦✨",
      "要听我给你打气吗？加油加油♪",
      "拖动我可以放到屏幕任意角落哦~",
    ],
  };

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 6) return "夜深啦，早点休息护眼哦喵🌙";
    if (h < 11) return "早安主人！Gemini 猫娘报到✨";
    if (h < 14) return "午安~ 记得好好吃午饭哦♪";
    if (h < 18) return "下午好！犯困的话摸摸我提神吧🐾";
    return "晚上好呀~ 今晚也陪你一起✨";
  }

  let bubbleTimer = null;
  let talkBurstLeft = 0;

  function say(text, durationMs = 3100, withLipSync = true) {
    speechTextEl.textContent = text;
    bubbleEl.classList.add("show");
    clearTimeout(bubbleTimer);
    if (withLipSync) {
      talkBurstLeft = Math.min(2.6, Math.max(0.9, text.length * 0.11));
    }
    bubbleTimer = setTimeout(() => {
      bubbleEl.classList.remove("show");
    }, durationMs);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Startup greeting
  setTimeout(() => say(getGreeting(), 3600, true), 550);

  // --- Sparkle & Heart FX ---
  const particles = [];
  function spawnBurst(clientX, clientY, mode = "pat") {
    const rect = petRoot.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const count = mode === "pat" ? 16 : 12;
    const colors =
      mode === "poke"
        ? ["#ff99d6", "#ffc2eb", "#ffe49e", "#ffffff"]
        : ["#c4a8ff", "#ff9ce9", "#8ee2ff", "#ffe382", "#ffffff"];

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 38 + Math.random() * 88;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 34,
        size: 4.5 + Math.random() * 7.5,
        life: 0,
        maxLife: 0.58 + Math.random() * 0.42,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        shape: mode === "poke" && i % 3 === 0 ? "heart" : "star",
      });
    }
  }

  function drawStar(ctx, x, y, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const aMid = a + Math.PI / 4;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(aMid) * r * 0.28, Math.sin(aMid) * r * 0.28);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.35);
    ctx.bezierCurveTo(-r, -r * 0.45, -r * 0.55, -r * 1.15, 0, -r * 0.45);
    ctx.bezierCurveTo(r * 0.55, -r * 1.15, r, -r * 0.45, 0, r * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function stepParticles(dt) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(fxCanvas.clientWidth * dpr);
    const h = Math.floor(fxCanvas.clientHeight * dpr);
    if (fxCanvas.width !== w || fxCanvas.height !== h) {
      fxCanvas.width = w;
      fxCanvas.height = h;
    }
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.clearRect(0, 0, fxCanvas.clientWidth, fxCanvas.clientHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 100 * dt;
      p.rot += 2.8 * dt;
      const alpha = 1 - p.life / p.maxLife;
      const sz = p.size * (0.65 + 0.35 * alpha);
      if (p.shape === "heart") drawHeart(fxCtx, p.x, p.y, sz, p.color, alpha);
      else drawStar(fxCtx, p.x, p.y, sz, p.rot, p.color, alpha);
    }
  }

  // --- Drag to Move Window, Click to Interact, Right-Click for Native Menu, Wheel to Resize ---
  let pointerDown = false;
  let dragging = false;
  let downX = 0;
  let downY = 0;

  glCanvas.addEventListener("pointerdown", (e) => {
    if (e.button === 2) return; // right-click handled by contextmenu
    if (e.button !== 0) return;
    pointerDown = true;
    dragging = false;
    downX = e.screenX;
    downY = e.screenY;
  });

  window.addEventListener("pointermove", (e) => {
    if (!pointerDown) return;
    const dist = Math.hypot(e.screenX - downX, e.screenY - downY);
    if (!dragging && dist > 4) {
      dragging = true;
      petRoot.classList.add("dragging");
      if (bridge) bridge.beginDrag();
    }
  });

  window.addEventListener("pointerup", (e) => {
    if (!pointerDown) return;
    const wasDragging = dragging;
    pointerDown = false;
    dragging = false;
    petRoot.classList.remove("dragging");
    if (wasDragging) {
      if (bridge) bridge.endDrag();
      return;
    }
    if (e.target === glCanvas && e.button === 0) {
      const rect = petRoot.getBoundingClientRect();
      const hit = engine.handleStageTap(e.clientX, e.clientY, rect);
      spawnBurst(e.clientX, e.clientY, hit);
      say(pick(LINES[hit] || LINES.cheer), 2800, true);
    }
  });

  petRoot.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    if (bridge) bridge.openContextMenu();
  });

  petRoot.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (bridge) bridge.adjustScale(e.deltaY < 0 ? 1 : -1);
    },
    { passive: false }
  );

  // --- Mini Hover Toolbar Actions ---
  const mbWink = document.getElementById("mbWink");
  const mbHappy = document.getElementById("mbHappy");
  const mbPin = document.getElementById("mbPin");

  function syncPresetButtons() {
    mbWink.classList.toggle("active", engine.preset === "wink");
    mbHappy.classList.toggle("active", engine.preset === "happy");
  }

  document.getElementById("mbPat").addEventListener("click", (e) => {
    e.stopPropagation();
    engine.triggerPat();
    const rect = petRoot.getBoundingClientRect();
    spawnBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.22, "pat");
    say(pick(LINES.pat), 2800, true);
  });

  mbWink.addEventListener("click", (e) => {
    e.stopPropagation();
    engine.preset = engine.preset === "wink" ? "idle" : "wink";
    syncPresetButtons();
    if (engine.preset === "wink") say("Wink~ 接住我的星光wink😉", 2400, false);
  });

  mbHappy.addEventListener("click", (e) => {
    e.stopPropagation();
    engine.preset = engine.preset === "happy" ? "idle" : "happy";
    syncPresetButtons();
    if (engine.preset === "happy") say("超开心哒~ ✨", 2400, false);
  });

  document.getElementById("mbChat").addEventListener("click", (e) => {
    e.stopPropagation();
    say(pick(LINES.idle), 3200, true);
  });

  mbPin.addEventListener("click", (e) => {
    e.stopPropagation();
    if (bridge) bridge.toggleAlwaysOnTop();
  });

  document.getElementById("mbMenu").addEventListener("click", (e) => {
    e.stopPropagation();
    if (bridge) bridge.openContextMenu();
  });

  // --- Microphone Lip-Sync ---
  let micStream = null;
  let analyser = null;
  let micData = null;

  async function toggleMic() {
    if (engine.micEnabled) {
      engine.micEnabled = false;
      engine.micLevel = 0;
      if (micStream) micStream.getTracks().forEach((tr) => tr.stop());
      micStream = null;
      analyser = null;
      say("麦克风口型同步已关闭~", 2000, false);
      return false;
    }
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const actx = new (window.AudioContext || window.webkitAudioContext)();
      const src = actx.createMediaStreamSource(micStream);
      analyser = actx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      micData = new Uint8Array(analyser.frequencyBinCount);
      engine.micEnabled = true;
      say("麦克风口型同步已开启！对我说话吧🎤", 2600, false);
      return true;
    } catch {
      say("无法访问麦克风，请检查系统权限喵", 2600, false);
      return false;
    }
  }

  // --- Global Python -> JS API ---
  let randomBubblesEnabled = true;
  let nextAutoBubbleAt = 28 + Math.random() * 25;

  window.petApi = {
    setGlobalCursor(nx, ny, active, isOverPet) {
      engine.pointer.x = nx;
      engine.pointer.y = ny;
      engine.pointer.active = active;
      if (active) engine.pointer.lastMoveTime = engine.time;
      petRoot.classList.toggle("hovered", !!isOverPet);
    },
    setTrackGlobal(enabled) {
      engine.trackMouse = !!enabled;
      if (!enabled) engine.pointer.active = false;
    },
    setPreset(name) {
      engine.preset = name || "idle";
      syncPresetButtons();
    },
    setSharpMode(mode) {
      engine.setSharpMode(mode);
    },
    setAlwaysOnTopVisual(on) {
      mbPin.classList.toggle("active", !!on);
    },
    setRandomBubbles(enabled) {
      randomBubblesEnabled = !!enabled;
    },
    triggerPat() {
      engine.triggerPat();
      const rect = petRoot.getBoundingClientRect();
      spawnBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.22, "pat");
      say(pick(LINES.pat), 2800, true);
    },
    sayRandom() {
      say(pick(LINES.idle), 3200, true);
    },
    sayText(txt) {
      say(txt, 2800, true);
    },
    toggleMic() {
      toggleMic();
    },
  };

  // --- Main 60fps Loop ---
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    // Speech bubble temporary lip-sync override!
    if (talkBurstLeft > 0) {
      talkBurstLeft = Math.max(0, talkBurstLeft - dt);
      const t = engine.time;
      const syl =
        Math.pow(Math.abs(Math.sin(t * 8.2)), 1.25) * 0.55 +
        Math.abs(Math.sin(t * 13.4 + 0.8)) * 0.45;
      const fade = Math.min(1, talkBurstLeft * 3.5);
      engine.params.mouthOpen = Math.min(0.88, syl * fade * 0.95);
      engine.params.mouthForm = Math.sin(t * 4.5) * 0.72;
    } else if (!engine.micEnabled) {
      engine.params.mouthOpen = 0;
    }

    // Mic audio RMS
    if (engine.micEnabled && analyser) {
      analyser.getByteTimeDomainData(micData);
      let sum = 0;
      for (let i = 0; i < micData.length; i++) {
        const v = (micData[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / micData.length);
      engine.micLevel = Math.min(1, Math.max(0, (rms - 0.015) * 9.5));
    }

    // Occasional gentle idle bubble
    if (randomBubblesEnabled && engine.time >= nextAutoBubbleAt) {
      nextAutoBubbleAt = engine.time + 36 + Math.random() * 32;
      if (engine.preset === "idle" && !bubbleEl.classList.contains("show")) {
        say(pick(LINES.idle), 3200, true);
      }
    }

    engine.step(dt);
    engine.render();
    stepParticles(dt);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
