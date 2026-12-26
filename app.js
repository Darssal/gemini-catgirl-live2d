/**
 * Starlight Catgirl Live2D Studio Controller (v2)
 * Handles 18-layer inspector, eye/mouth/head sliders, hitbox touch reactions,
 * ambient starlight particles, and real-time Web Audio microphone lip-sync.
 */

(async function main() {
  const stageArea = document.getElementById("stageArea");
  const bgCanvas = document.getElementById("bgCanvas");
  const bgCtx = bgCanvas.getContext("2d");
  const glCanvas = document.getElementById("glCanvas");
  const fxCanvas = document.getElementById("fxCanvas");
  const fxCtx = fxCanvas.getContext("2d");
  const toastEl = document.getElementById("interactToast");

  const engine = new Live2DEngine(glCanvas);
  await engine.loadAllLayers();

  document.getElementById("layerCountPill").textContent = `${engine.layers.length} 图层`;

  // --- Toast Helper ---
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1850);
  }

  // --- Build 18-Layer Inspector List (front -> back) with cropped HD thumbnails ---
  const layerListEl = document.getElementById("layerList");
  const reversedLayers = [...engine.layers].reverse();
  for (const layer of reversedLayers) {
    const row = document.createElement("div");
    row.className = "layer-item";
    row.innerHTML = `
      <img class="layer-thumb" src="${layer.thumb}?v=3" alt="${layer.label}" />
      <div class="layer-meta">
        <div class="layer-name">${layer.label}</div>
        <div class="layer-sub">${layer.role}</div>
      </div>
      <button class="layer-vis-btn" data-id="${layer.id}">显示</button>
    `;
    const btn = row.querySelector(".layer-vis-btn");
    btn.addEventListener("click", () => {
      const next = !layer.visible;
      engine.setLayerVisible(layer.id, next);
      btn.textContent = next ? "显示" : "隐藏";
      btn.classList.toggle("hidden", !next);
    });
    layerListEl.appendChild(row);
  }

  document.getElementById("btnAllLayers").addEventListener("click", () => {
    engine.layers.forEach((l) => (l.visible = true));
    layerListEl.querySelectorAll(".layer-vis-btn").forEach((b) => {
      b.textContent = "显示";
      b.classList.remove("hidden");
    });
  });

  // --- Tabs ---
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  // --- Parameter Sliders ---
  const bindSlider = (id, outId, cb, fmt = (v) => v.toFixed(1)) => {
    const el = document.getElementById(id);
    const out = document.getElementById(outId);
    const update = () => {
      const v = parseFloat(el.value);
      out.textContent = fmt(v);
      cb(v);
    };
    el.addEventListener("input", update);
    return { el, out, set: (v) => { el.value = v; update(); } };
  };

  const sAngleX = bindSlider("slAngleX", "valAngleX", (v) => (engine.params.angleX = v));
  const sAngleY = bindSlider("slAngleY", "valAngleY", (v) => (engine.params.angleY = v));
  const sAngleZ = bindSlider("slAngleZ", "valAngleZ", (v) => (engine.params.angleZ = v));
  const sEyeX = bindSlider("slEyeX", "valEyeX", (v) => (engine.params.eyeX = v), (v) => v.toFixed(2));
  const sEyeY = bindSlider("slEyeY", "valEyeY", (v) => (engine.params.eyeY = v), (v) => v.toFixed(2));
  const sEyeL = bindSlider("slEyeL", "valEyeL", (v) => (engine.params.eyeLOpen = v), (v) => v.toFixed(2));
  const sEyeR = bindSlider("slEyeR", "valEyeR", (v) => (engine.params.eyeROpen = v), (v) => v.toFixed(2));
  const sEyeSmile = bindSlider("slEyeSmile", "valEyeSmile", (v) => (engine.params.eyeSmile = v), (v) => v.toFixed(2));
  const sMouth = bindSlider("slMouth", "valMouth", (v) => (engine.params.mouthOpen = v), (v) => v.toFixed(2));
  const sMouthForm = bindSlider("slMouthForm", "valMouthForm", (v) => (engine.params.mouthForm = v), (v) => v.toFixed(2));
  const sBlush = bindSlider("slBlush", "valBlush", (v) => (engine.params.blush = v), (v) => v.toFixed(2));
  const sBodyX = bindSlider("slBodyX", "valBodyX", (v) => (engine.params.bodyX = v));
  const sWind = bindSlider("slWind", "valWind", (v) => (engine.params.wind = v), (v) => v.toFixed(2));
  const sExplode = bindSlider("slExplode", "valExplode", (v) => (engine.params.explode = v), (v) => `${Math.round(v * 100)}%`);
  const sZoom = bindSlider("slZoom", "valZoom", (v) => (engine.zoom = v), (v) => `${v.toFixed(2)}x`);

  document.getElementById("btnBlinkNow").addEventListener("click", () => {
    engine.triggerBlinkNow(false);
  });

  document.getElementById("btnResetParams").addEventListener("click", () => {
    sAngleX.set(0);
    sAngleY.set(0);
    sAngleZ.set(0);
    sEyeX.set(0);
    sEyeY.set(0);
    sEyeL.set(1);
    sEyeR.set(1);
    sEyeSmile.set(0);
    sMouth.set(0);
    sMouthForm.set(0.65);
    sBlush.set(0);
    sBodyX.set(0);
    sWind.set(0.38);
  });

  // --- Checkboxes ---
  document.getElementById("chkTrackMouse").addEventListener("change", (e) => (engine.trackMouse = e.target.checked));
  document.getElementById("chkAutoBlink").addEventListener("change", (e) => (engine.autoBlink = e.target.checked));
  document.getElementById("chkAutoIdle").addEventListener("change", (e) => (engine.autoIdle = e.target.checked));
  document.getElementById("chkWireframe").addEventListener("change", (e) => (engine.params.wireframe = e.target.checked));

  // --- Presets ---
  const presetBtns = document.querySelectorAll(".dock-btn[data-preset]");
  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      presetBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      engine.preset = btn.dataset.preset;
    });
  });

  // --- Ambient Cosmic Star Dust (renders only on cosmic theme) ---
  const ambientStars = Array.from({ length: 42 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.0 + Math.random() * 2.2,
    vy: 0.006 + Math.random() * 0.014,
    phase: Math.random() * Math.PI * 2,
    hue: Math.random() < 0.5 ? "#c8b2ff" : Math.random() < 0.5 ? "#ffa6ec" : "#9be7ff",
  }));

  function stepAmbientBg(dt, t) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(bgCanvas.clientWidth * dpr);
    const h = Math.floor(bgCanvas.clientHeight * dpr);
    if (bgCanvas.width !== w || bgCanvas.height !== h) {
      bgCanvas.width = w;
      bgCanvas.height = h;
    }
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bgCtx.clearRect(0, 0, bgCanvas.clientWidth, bgCanvas.clientHeight);
    if (stageArea.dataset.bg !== "cosmic") return;

    const cw = bgCanvas.clientWidth;
    const ch = bgCanvas.clientHeight;
    for (const s of ambientStars) {
      s.y -= s.vy * dt;
      if (s.y < -0.02) {
        s.y = 1.02;
        s.x = Math.random();
      }
      const alpha = 0.22 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.1 + s.phase));
      const sx = s.x * cw + engine.live.angleX * -0.4;
      const sy = s.y * ch + engine.live.angleY * 0.3;
      drawStar(bgCtx, sx, sy, s.r * 2.4, t * 0.4 + s.phase, s.hue, alpha);
    }
  }

  // --- Sparkle & Heart Particles on FX Canvas ---
  const particles = [];
  function spawnBurst(clientX, clientY, mode = "pat") {
    const rect = stageArea.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const count = mode === "pat" ? 18 : 14;
    const colors =
      mode === "poke"
        ? ["#ff99d6", "#ffc2eb", "#ffe49e", "#ffffff"]
        : ["#c4a8ff", "#ff9ce9", "#8ee2ff", "#ffe382", "#ffffff"];

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 48 + Math.random() * 115;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 42,
        size: 5 + Math.random() * 8.5,
        life: 0,
        maxLife: 0.6 + Math.random() * 0.45,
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
      p.vy += 115 * dt;
      p.rot += 2.8 * dt;
      const alpha = 1 - p.life / p.maxLife;
      const sz = p.size * (0.65 + 0.35 * alpha);
      if (p.shape === "heart") {
        drawHeart(fxCtx, p.x, p.y, sz, p.color, alpha);
      } else {
        drawStar(fxCtx, p.x, p.y, sz, p.rot, p.color, alpha);
      }
    }
  }

  // --- Pat Button ---
  document.getElementById("btnPat").addEventListener("click", () => {
    engine.triggerPat();
    const rect = stageArea.getBoundingClientRect();
    spawnBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.22, "pat");
    showToast("🐾 摸摸头~ 猫耳开心压低！");
  });

  // --- Microphone Lip-Sync ---
  const btnMic = document.getElementById("btnMic");
  let micStream = null;
  let analyser = null;
  let micData = null;

  btnMic.addEventListener("click", async () => {
    if (engine.micEnabled) {
      engine.micEnabled = false;
      engine.micLevel = 0;
      if (micStream) micStream.getTracks().forEach((tr) => tr.stop());
      micStream = null;
      analyser = null;
      btnMic.classList.remove("active");
      btnMic.textContent = "🎤 麦克风口型";
      return;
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
      btnMic.classList.add("active");
      btnMic.textContent = "🔴 口型同步中";
      showToast("🎤 麦克风实时口型已开启");
    } catch {
      alert("无法访问麦克风，请检查浏览器权限。");
    }
  });

  // --- Sharpness A/B Switcher (Test Edition) ---
  document.querySelectorAll("#sharpModeGrid .bg-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("#sharpModeGrid .bg-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      engine.setSharpMode(parseInt(chip.dataset.sharp, 10));
    });
  });

  // --- Backgrounds & Smooth Camera Presets ---
  document.querySelectorAll(".bg-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".bg-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      stageArea.dataset.bg = chip.dataset.bg;
    });
  });

  function setCamera(zoom, panX, panY) {
    sZoom.set(zoom);
    engine.panX = panX;
    engine.panY = panY;
  }

  document.getElementById("btnResetView").addEventListener("click", () => setCamera(1.0, 0, 0));
  document.getElementById("camFull").addEventListener("click", () => setCamera(1.0, 0, 0));
  document.getElementById("camBust").addEventListener("click", () => setCamera(1.62, 0, 190));
  document.getElementById("camFace").addEventListener("click", () => setCamera(2.45, 0, 480));

  // --- Pointer Tracking, Pan, Zoom, Hitbox Click Interactions ---
  let dragging = false;
  let dragMoved = false;
  let lastX = 0;
  let lastY = 0;

  stageArea.addEventListener("pointermove", (e) => {
    const rect = stageArea.getBoundingClientRect();
    engine.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    engine.pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    engine.pointer.active = true;
    engine.pointer.lastMoveTime = engine.time;

    if (dragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.hypot(dx, dy) > 2) dragMoved = true;
      engine.panX += dx;
      engine.panY += dy;
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });

  stageArea.addEventListener("pointerleave", () => {
    engine.pointer.active = false;
    dragging = false;
  });

  stageArea.addEventListener("pointerdown", (e) => {
    if (e.target !== glCanvas) return;
    dragging = true;
    dragMoved = false;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointerup", (e) => {
    if (dragging && !dragMoved && e.target === glCanvas) {
      const rect = stageArea.getBoundingClientRect();
      const hit = engine.handleStageTap(e.clientX, e.clientY, rect);
      spawnBurst(e.clientX, e.clientY, hit);
      if (hit === "pat") showToast("🐾 摸摸头~ 压耳眯眼笑！");
      else if (hit === "poke") showToast("😉 戳戳脸颊~ 害羞眨眼！");
      else showToast("✨ 星光应援~ 活力摆动！");
    }
    dragging = false;
  });

  stageArea.addEventListener("dblclick", (e) => {
    if (e.target === glCanvas) setCamera(1.0, 0, 0);
  });

  stageArea.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const next = Math.max(0.55, Math.min(2.8, engine.zoom * (e.deltaY < 0 ? 1.08 : 0.92)));
      sZoom.set(next);
    },
    { passive: false }
  );

  // --- Main Render Loop ---
  const fpsPill = document.getElementById("fpsPill");
  let lastTime = performance.now();
  let fpsAccum = 0;
  let fpsFrames = 0;

  function frame(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;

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

    engine.step(dt);
    stepAmbientBg(Math.min(dt, 0.05), engine.time);
    engine.render();
    stepParticles(Math.min(dt, 0.05));

    fpsAccum += dt;
    fpsFrames++;
    if (fpsAccum >= 0.5) {
      fpsPill.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
      fpsAccum = 0;
      fpsFrames = 0;
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
