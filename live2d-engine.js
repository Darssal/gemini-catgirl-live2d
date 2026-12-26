/**
 * Starlight Catgirl — Studio-Grade WebGL2 Multi-Layer Live2D Engine (v2.1)
 * Upgrades:
 *  - True 4-layer Live2D Cubism Eye Anatomy (clean skin socket + compressible sclera +
 *    exact tilted-axis clipped heterochromia irises + descending eyelashes + happy smile lids)
 *  - 22 articulated RGBA layers + 2 WebGL2 sclera clipping masks
 *  - Physically accurate 220ms auto-blink curve with 40ms closed hold (no filter attenuation!)
 *  - Neutral blink vs Happy Eye-Smile curve decoupling
 *  - Multi-vowel (O <-> A) geometric mouth deformation + 3D spherical head projection + chain physics
 */

const MODEL_W = 756;
const MODEL_H = 1344;

// Exact measured sclera & closure-line geometry from build_eye_rig.py
const EYE_GEO = {
  left: { cx: 350.5, cy: 244.6, closeY: 249.8, w: 22.0, h: 20.0, tiltRad: -0.26 },
  right: { cx: 412.9, cy: 218.3, closeY: 223.6, w: 29.0, h: 21.0, tiltRad: -0.26 },
};

const LAYER_DEFS = [
  {
    id: "back_hair",
    label: "后发 Back Hair",
    role: "3节链式摆锤物理 + 反向深度视差",
    file: "assets/layers_v2/back_hair.png",
    thumb: "assets/thumbs_v2/back_hair.png",
    bbox: [0, 92, 756, 826],
    cols: 16,
    rows: 16,
    explodeRank: -4.4,
    deformType: "back_hair",
  },
  {
    id: "tail",
    label: "猫尾 Cat Tail",
    role: "3节行波摆尾 + 情绪摇摆物理",
    file: "assets/layers_v2/tail.png",
    thumb: "assets/thumbs_v2/tail.png",
    bbox: [126, 632, 470, 1106],
    cols: 10,
    rows: 14,
    explodeRank: -3.6,
    deformType: "tail",
  },
  {
    id: "ear_left",
    label: "左猫耳 Ear L",
    role: "独立耳根轴心 + 异步抖耳 + 摸头压耳",
    file: "assets/layers_v2/ear_left.png",
    thumb: "assets/thumbs_v2/ear_left.png",
    bbox: [242, 102, 344, 214],
    cols: 6,
    rows: 6,
    explodeRank: -2.8,
    deformType: "ear_left",
  },
  {
    id: "ear_right",
    label: "右猫耳 Ear R",
    role: "独立耳根轴心 + 异步抖耳 + 摸头压耳",
    file: "assets/layers_v2/ear_right.png",
    thumb: "assets/thumbs_v2/ear_right.png",
    bbox: [380, 44, 478, 170],
    cols: 6,
    rows: 6,
    explodeRank: -2.2,
    deformType: "ear_right",
  },
  {
    id: "arm_left_char",
    label: "左臂与长袖 Arm L",
    role: "肩关节独立摆动 + 2节宽袖布料物理",
    file: "assets/layers_v2/arm_left_char.png",
    thumb: "assets/thumbs_v2/arm_left_char.png",
    bbox: [428, 298, 728, 656],
    cols: 10,
    rows: 14,
    explodeRank: -1.5,
    deformType: "arm_left_char",
  },
  {
    id: "torso_legs",
    label: "躯干与下装 Body",
    role: "3D呼吸起伏 + 重心转移 + 双侧星带摆锤",
    file: "assets/layers_v2/torso_legs.png",
    thumb: "assets/thumbs_v2/torso_legs.png",
    bbox: [50, 256, 706, 1308],
    cols: 16,
    rows: 22,
    explodeRank: -0.75,
    deformType: "torso_legs",
  },
  {
    id: "face_base",
    label: "裸脸肤底 Face Skin",
    role: "无睫毛平滑肤色眼睑底图 + 3D球面转头",
    file: "assets/layers_v2/face_base_clean.png",
    thumb: "assets/thumbs_v2/face_base_clean.png",
    bbox: [298, 108, 464, 320],
    cols: 14,
    rows: 14,
    explodeRank: -0.05,
    deformType: "face_base",
  },
  {
    id: "sclera_left",
    label: "左眼白 Sclera L",
    role: "沿眼轴平滑纵向压缩闭合",
    file: "assets/layers_v2/sclera_left.png",
    thumb: "assets/thumbs_v2/sclera_left.png",
    bbox: [332, 226, 370, 264],
    cols: 8,
    rows: 8,
    explodeRank: 0.42,
    deformType: "sclera",
    eyeSide: "left",
    opacityMode: "sclera_left",
  },
  {
    id: "sclera_right",
    label: "右眼白 Sclera R",
    role: "沿眼轴平滑纵向压缩闭合",
    file: "assets/layers_v2/sclera_right.png",
    thumb: "assets/thumbs_v2/sclera_right.png",
    bbox: [390, 200, 436, 238],
    cols: 8,
    rows: 8,
    explodeRank: 0.72,
    deformType: "sclera",
    eyeSide: "right",
    opacityMode: "sclera_right",
  },
  {
    id: "iris_left",
    label: "粉红左瞳 Iris L",
    role: "WebGL2 同步压缩蒙版裁剪 + 实时视线追踪",
    file: "assets/layers_v2/iris_left.png",
    thumb: "assets/thumbs_v2/iris_left.png",
    clipMaskFile: "assets/layers_v2/sclera_mask_left.png",
    bbox: [324, 218, 376, 268],
    cols: 8,
    rows: 8,
    explodeRank: 1.05,
    deformType: "iris",
    eyeSide: "left",
    opacityMode: "iris_left",
  },
  {
    id: "iris_right",
    label: "琥珀右瞳 Iris R",
    role: "WebGL2 同步压缩蒙版裁剪 + 实时视线追踪",
    file: "assets/layers_v2/iris_right.png",
    thumb: "assets/thumbs_v2/iris_right.png",
    clipMaskFile: "assets/layers_v2/sclera_mask_right.png",
    bbox: [386, 192, 442, 242],
    cols: 8,
    rows: 8,
    explodeRank: 1.38,
    deformType: "iris",
    eyeSide: "right",
    opacityMode: "iris_right",
  },
  {
    id: "blush_extra",
    label: "动态红晕 Blush",
    role: "摸头/眨眼/开心时柔和浮现",
    file: "assets/layers_v2/blush_extra.png",
    thumb: "assets/thumbs_v2/blush_extra.png",
    bbox: [322, 214, 454, 292],
    cols: 6,
    rows: 4,
    explodeRank: 1.68,
    deformType: "face_overlay",
    opacityMode: "blush",
  },
  {
    id: "eyelash_left",
    label: "左上睫毛 Lash L",
    role: "紧贴眼睑动态下压，自然闭合无重影",
    file: "assets/layers_v2/eyelash_left.png",
    thumb: "assets/thumbs_v2/eyelash_left.png",
    bbox: [320, 218, 370, 270],
    cols: 8,
    rows: 8,
    explodeRank: 2.0,
    deformType: "eyelash",
    eyeSide: "left",
    opacityMode: "lash_left",
  },
  {
    id: "eyelash_right",
    label: "右上睫毛 Lash R",
    role: "紧贴眼睑动态下压，自然闭合无重影",
    file: "assets/layers_v2/eyelash_right.png",
    thumb: "assets/thumbs_v2/eyelash_right.png",
    bbox: [384, 190, 446, 236],
    cols: 8,
    rows: 8,
    explodeRank: 2.32,
    deformType: "eyelash",
    eyeSide: "right",
    opacityMode: "lash_right",
  },
  {
    id: "eyelid_left",
    label: "左笑眼睑 Smile Lid L",
    role: "开心/俏皮 Wink 弯眉笑眼形态",
    file: "assets/layers_v2/eyelid_left.png",
    thumb: "assets/thumbs_v2/eyelid_left.png",
    bbox: [316, 210, 380, 272],
    cols: 6,
    rows: 6,
    explodeRank: 2.62,
    deformType: "eyelid_happy",
    eyeSide: "left",
    opacityMode: "happy_lid_left",
  },
  {
    id: "eyelid_right",
    label: "右笑眼睑 Smile Lid R",
    role: "开心弯眉笑眼形态",
    file: "assets/layers_v2/eyelid_right.png",
    thumb: "assets/thumbs_v2/eyelid_right.png",
    bbox: [376, 184, 444, 248],
    cols: 6,
    rows: 6,
    explodeRank: 2.92,
    deformType: "eyelid_happy",
    eyeSide: "right",
    opacityMode: "happy_lid_right",
  },
  {
    id: "mouth_closed",
    label: "微笑闭嘴 Mouth Closed",
    role: "自然微笑唇线，张嘴时无缝切换",
    file: "assets/layers_v2/mouth_closed.png",
    thumb: "assets/thumbs_v2/mouth_closed.png",
    bbox: [374, 254, 406, 274],
    cols: 6,
    rows: 4,
    explodeRank: 3.16,
    deformType: "mouth_closed",
    opacityMode: "mouth_closed",
  },
  {
    id: "mouth_open_a",
    label: "张嘴 A 口型 Mouth A",
    role: "开心大笑 + 几何纵向开合变形",
    file: "assets/layers_v2/mouth_open_a.png",
    thumb: "assets/thumbs_v2/mouth_open_a.png",
    bbox: [370, 252, 412, 286],
    cols: 6,
    rows: 6,
    explodeRank: 3.42,
    deformType: "mouth",
    opacityMode: "mouth_a",
  },
  {
    id: "mouth_open_o",
    label: "圆嘴 O 口型 Mouth O",
    role: "元音口型过渡 + 俏皮惊讶表情",
    file: "assets/layers_v2/mouth_open_o.png",
    thumb: "assets/thumbs_v2/mouth_open_o.png",
    bbox: [372, 254, 408, 284],
    cols: 6,
    rows: 6,
    explodeRank: 3.68,
    deformType: "mouth",
    opacityMode: "mouth_o",
  },
  {
    id: "front_hair",
    label: "前发与刘海 Bangs",
    role: "正向3D视差 + 刘海/鬓角/呆毛独立物理",
    file: "assets/layers_v2/front_hair.png",
    thumb: "assets/thumbs_v2/front_hair.png",
    bbox: [246, 52, 524, 332],
    cols: 16,
    rows: 14,
    explodeRank: 4.05,
    deformType: "front_hair",
  },
  {
    id: "arm_right_char",
    label: "右臂与指尖 Arm R",
    role: "肩肘联动呼吸 + 前景下巴遮挡 + 袖摆物理",
    file: "assets/layers_v2/arm_right_char.png",
    thumb: "assets/thumbs_v2/arm_right_char.png",
    bbox: [168, 264, 368, 528],
    cols: 10,
    rows: 12,
    explodeRank: 4.6,
    deformType: "arm_right_char",
  },
  {
    id: "star_left",
    label: "左漂浮星饰 Star L",
    role: "前景视差 + 呼吸漂浮 + 旋转闪烁",
    file: "assets/layers_v2/star_left.png",
    thumb: "assets/thumbs_v2/star_left.png",
    bbox: [118, 258, 204, 360],
    cols: 4,
    rows: 4,
    explodeRank: 5.05,
    deformType: "star_left",
  },
  {
    id: "star_right",
    label: "右漂浮星饰 Star R",
    role: "前景视差 + 呼吸漂浮 + 旋转闪烁",
    file: "assets/layers_v2/star_right.png",
    thumb: "assets/thumbs_v2/star_right.png",
    bbox: [550, 162, 652, 282],
    cols: 4,
    rows: 4,
    explodeRank: 5.4,
    deformType: "star_right",
  },
];

class Spring1D {
  constructor(stiffness = 110, damping = 10) {
    this.value = 0;
    this.velocity = 0;
    this.stiffness = stiffness;
    this.damping = damping;
  }
  step(target, dt) {
    const force = (target - this.value) * this.stiffness - this.velocity * this.damping;
    this.velocity += force * dt;
    this.value += this.velocity * dt;
    return this.value;
  }
  impulse(v) {
    this.velocity += v;
  }
}

class PendulumChain {
  constructor(specs) {
    this.nodes = specs.map(([stiffness, damping, gain]) => ({
      spring: new Spring1D(stiffness, damping),
      gain,
    }));
  }
  step(rootInput, dt, externalPerNode = null) {
    let prevVal = rootInput;
    let prevVel = 0;
    const out = [];
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const ext = externalPerNode ? externalPerNode[i] || 0 : 0;
      const target = prevVal * n.gain + prevVel * 0.085 + ext;
      const val = n.spring.step(target, dt);
      prevVel = n.spring.velocity;
      prevVal = val;
      out.push(val);
    }
    return out;
  }
  impulse(v, tipBias = 1.0) {
    this.nodes.forEach((n, idx) => {
      n.spring.impulse(v * (0.55 + idx * 0.45 * tipBias));
    });
  }
  get values() {
    return this.nodes.map((n) => n.spring.value);
  }
}

class Live2DEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
    });
    if (!this.gl) {
      throw new Error("WebGL2 is not supported in this browser.");
    }

    // Anisotropic filtering extension for crisp deformed/tilted meshes
    this.anisoExt =
      this.gl.getExtension("EXT_texture_filter_anisotropic") ||
      this.gl.getExtension("MOZ_EXT_texture_filter_anisotropic") ||
      this.gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
    this.maxAniso = this.anisoExt
      ? Math.min(16, this.gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4)
      : 1;

    // Small-scale sharpness enhancement (0=off/baseline, 1=soft[default], 2=standard, 3=ultra)
    this.sharpMode = 1;
    this.ssFbo = null;
    this.ssTex = null;
    this.ssW = 0;
    this.ssH = 0;

    this.layers = [];
    this.loaded = false;
    this.time = 0;

    // Camera
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;

    // User slider parameters
    this.params = {
      angleX: 0,      // -30 .. 30
      angleY: 0,      // -30 .. 30
      angleZ: 0,      // -25 .. 25
      eyeX: 0,        // -1 .. 1
      eyeY: 0,        // -1 .. 1
      eyeLOpen: 1.0,  // 0 .. 1
      eyeROpen: 1.0,  // 0 .. 1
      eyeSmile: 0.0,  // 0 (neutral lid) .. 1 (happy ^ smile lid)
      mouthOpen: 0,   // 0 .. 1
      mouthForm: 0.65,// -1 (O) .. +1 (A)
      blush: 0,       // 0 .. 1
      bodyX: 0,       // -15 .. 15
      wind: 0.38,     // 0 .. 2
      explode: 0,     // 0 .. 1
      wireframe: false,
    };

    // Runtime modes
    this.autoBlink = true;
    this.autoIdle = true;
    this.trackMouse = true;
    this.preset = "idle";
    this.pointer = { x: 0, y: 0, active: false, lastMoveTime: -10 };
    this.micLevel = 0;
    this.micEnabled = false;

    // Live rig values
    this.live = {
      angleX: 0,
      angleY: 0,
      angleZ: 0,
      bodyX: 0,
      bodyZ: 0,
      eyeX: 0,
      eyeY: 0,
      baseEyeL: 1,
      baseEyeR: 1,
      eyeLOpen: 1,
      eyeROpen: 1,
      eyeSmileL: 0,
      eyeSmileR: 0,
      mouthOpen: 0,
      mouthForm: 0.65,
      blush: 0,
      breath: 0.5,
      earTwitchL: 0,
      earTwitchR: 0,
      earFold: 0,
      armLWave: 0,
      armRWave: 0,
      patTimer: 0,
      pokeTimer: 0,
      cheerTimer: 0,
      pupilPulse: 1.0,
    };

    // Multi-segment pendulum chains & secondary springs
    this.chains = {
      backHairX: new PendulumChain([
        [68, 7.2, 1.0],
        [44, 5.1, 1.18],
        [28, 3.8, 1.32],
      ]),
      backHairY: new PendulumChain([
        [82, 8.0, 1.0],
        [52, 5.8, 1.12],
      ]),
      tail: new PendulumChain([
        [58, 5.8, 1.0],
        [38, 4.4, 1.24],
        [26, 3.4, 1.38],
      ]),
      ribbonL: new PendulumChain([
        [72, 6.8, 1.0],
        [42, 4.6, 1.28],
      ]),
      ribbonR: new PendulumChain([
        [70, 6.6, 1.0],
        [40, 4.5, 1.28],
      ]),
      sleeveL: new PendulumChain([
        [66, 6.4, 1.0],
        [38, 4.3, 1.25],
      ]),
      sleeveR: new PendulumChain([
        [74, 6.8, 1.0],
        [45, 4.8, 1.22],
      ]),
    };

    this.springs = {
      bangsX: new Spring1D(95, 7.2),
      sideLocksX: new Spring1D(64, 5.4),
      ahoge: new Spring1D(150, 5.8),
      earL: new Spring1D(135, 7.2),
      earR: new Spring1D(135, 7.2),
      headBounceY: new Spring1D(115, 8.2),
    };

    // Crisp physiological auto-blink state machine (elapsed seconds inside active blink)
    this.nextBlinkAt = 1.8;
    this.blinkElapsed = -1;
    this.doubleBlink = false;

    // Ear twitch & micro-saccades
    this.nextEarTwitchAt = 2.8;
    this.earTwitchSide = 0;
    this.earTwitchPhase = -1;
    this.saccadeTarget = { x: 0, y: 0 };
    this.saccadeLive = { x: 0, y: 0 };
    this.nextSaccadeAt = 1.6;

    this._initShaders();
  }

  _initShaders() {
    const gl = this.gl;

    const vsBase = `#version 300 es
      in vec2 a_pos;
      in vec2 a_uv;
      uniform vec2 u_canvasSize;
      uniform vec2 u_modelSize;
      uniform float u_zoom;
      uniform vec2 u_pan;
      out vec2 v_uv;
      void main() {
        float baseScale = min(
          (u_canvasSize.x * 0.90) / u_modelSize.x,
          (u_canvasSize.y * 0.90) / u_modelSize.y
        ) * u_zoom;
        vec2 centered = a_pos - u_modelSize * 0.5;
        vec2 screenPx = centered * baseScale + u_canvasSize * 0.5 + u_pan;
        vec2 clip = (screenPx / u_canvasSize) * 2.0 - 1.0;
        clip.y = -clip.y;
        gl_Position = vec4(clip, 0.0, 1.0);
        v_uv = a_uv;
      }
    `;

    const fsTex = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      uniform sampler2D u_tex;
      uniform float u_opacity;
      uniform float u_lodBias;
      out vec4 outColor;
      void main() {
        vec4 c = texture(u_tex, v_uv, u_lodBias);
        // Premultiplied alpha texture -> scale all 4 channels by opacity
        outColor = c * u_opacity;
      }
    `;

    // Exact tilted-axis compressed sclera clipping shader (Premultiplied Alpha + LOD bias)
    const vsClip = `#version 300 es
      in vec2 a_pos;
      in vec2 a_uv;
      in vec2 a_clipUv;
      uniform vec2 u_canvasSize;
      uniform vec2 u_modelSize;
      uniform float u_zoom;
      uniform vec2 u_pan;
      out vec2 v_uv;
      out vec2 v_clipUv;
      void main() {
        float baseScale = min(
          (u_canvasSize.x * 0.90) / u_modelSize.x,
          (u_canvasSize.y * 0.90) / u_modelSize.y
        ) * u_zoom;
        vec2 centered = a_pos - u_modelSize * 0.5;
        vec2 screenPx = centered * baseScale + u_canvasSize * 0.5 + u_pan;
        vec2 clip = (screenPx / u_canvasSize) * 2.0 - 1.0;
        clip.y = -clip.y;
        gl_Position = vec4(clip, 0.0, 1.0);
        v_uv = a_uv;
        v_clipUv = a_clipUv;
      }
    `;

    const fsClip = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      in vec2 v_clipUv;
      uniform sampler2D u_tex;
      uniform sampler2D u_clipTex;
      uniform float u_opacity;
      uniform float u_useClip;
      uniform float u_sparkle;
      uniform float u_lodBias;
      out vec4 outColor;
      void main() {
        vec4 iris = texture(u_tex, v_uv, u_lodBias);
        float clipA = 1.0;
        if (u_useClip > 0.5) {
          if (v_clipUv.x < 0.0 || v_clipUv.x > 1.0 || v_clipUv.y < 0.0 || v_clipUv.y > 1.0) {
            clipA = 0.0;
          } else {
            clipA = texture(u_clipTex, v_clipUv).a;
          }
        }
        vec3 straightRgb = iris.a > 0.004 ? iris.rgb / iris.a : vec3(0.0);
        float lum = dot(straightRgb, vec3(0.299, 0.587, 0.114));
        float hi = smoothstep(0.84, 0.98, lum);
        vec3 colPremul = clamp(straightRgb + vec3(hi * u_sparkle * 0.14), 0.0, 1.0) * iris.a;
        outColor = vec4(colPremul, iris.a) * (clipA * u_opacity);
      }
    `;

    const fsWire = `#version 300 es
      precision mediump float;
      uniform vec4 u_color;
      out vec4 outColor;
      void main() {
        outColor = vec4(u_color.rgb * u_color.a, u_color.a);
      }
    `;

    // Fullscreen Supersampled Lanczos-Tent Downsample + Alpha-Safe FidelityFX CAS Sharpening!
    const vsPost = `#version 300 es
      in vec2 a_quad;
      out vec2 v_uv;
      void main() {
        gl_Position = vec4(a_quad, 0.0, 1.0);
        v_uv = a_quad * 0.5 + 0.5;
      }
    `;

    const fsPost = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      uniform sampler2D u_src;
      uniform vec2 u_screenSize;
      uniform vec2 u_ssSize;
      uniform float u_sharpness;
      out vec4 outColor;

      // Silky 9-tap Gaussian-weighted supersampled downsample (eliminates diagonal jaggies!)
      vec4 sampleCrisp(vec2 uv) {
        vec2 ratio = u_ssSize / max(u_screenSize, vec2(1.0));
        vec2 d = (ratio * 0.34) / u_ssSize;
        vec4 c00 = texture(u_src, uv);
        vec4 cR  = texture(u_src, uv + vec2( d.x,  0.0));
        vec4 cL  = texture(u_src, uv + vec2(-d.x,  0.0));
        vec4 cU  = texture(u_src, uv + vec2( 0.0,  d.y));
        vec4 cD  = texture(u_src, uv + vec2( 0.0, -d.y));
        vec4 cUR = texture(u_src, uv + vec2( d.x,  d.y));
        vec4 cUL = texture(u_src, uv + vec2(-d.x,  d.y));
        vec4 cDR = texture(u_src, uv + vec2( d.x, -d.y));
        vec4 cDL = texture(u_src, uv + vec2(-d.x, -d.y));
        return c00 * 0.28 + (cR + cL + cU + cD) * 0.12 + (cUR + cUL + cDR + cDL) * 0.06;
      }

      vec3 unpremul(vec4 c) {
        return c.a > 0.005 ? clamp(c.rgb / c.a, 0.0, 1.0) : vec3(0.0);
      }

      void main() {
        vec2 stepPx = 1.0 / max(u_screenSize, vec2(1.0));
        vec4 cc = sampleCrisp(v_uv);
        if (cc.a < 0.003 || u_sharpness <= 0.001) {
          outColor = cc;
          return;
        }

        // Cardinal neighbors at 1 destination screen pixel distance
        vec4 cn = sampleCrisp(v_uv + vec2(0.0,  stepPx.y));
        vec4 cs = sampleCrisp(v_uv + vec2(0.0, -stepPx.y));
        vec4 ce = sampleCrisp(v_uv + vec2( stepPx.x, 0.0));
        vec4 cw = sampleCrisp(v_uv + vec2(-stepPx.x, 0.0));

        // Strictly protect outer semi-transparent silhouette so diagonal edges stay silky AA (zero jaggies/halos!)
        float minAlpha = min(cc.a, min(min(cn.a, cs.a), min(ce.a, cw.a)));
        float edgeSafe = smoothstep(0.58, 0.97, minAlpha);

        // AMD FidelityFX CAS (Contrast-Adaptive Sharpening) in straight RGB
        vec3 e = unpremul(cc);
        vec3 b = unpremul(cn);
        vec3 h = unpremul(cs);
        vec3 f = unpremul(ce);
        vec3 d = unpremul(cw);

        vec3 mnRGB = min(min(min(d, e), min(f, b)), h);
        vec3 mxRGB = max(max(max(d, e), max(f, b)), h);

        vec3 rcpMx = 1.0 / max(mxRGB, vec3(0.001));
        vec3 amp = clamp(min(mnRGB, 1.0 - mxRGB) * rcpMx, 0.0, 1.0);
        amp = sqrt(amp);

        // Negative lobe weight tuned for clean anime ink lines without ringing
        float peak = -mix(0.0, 0.21, clamp(u_sharpness, 0.0, 1.35)) * edgeSafe;
        vec3 w = amp * peak;
        vec3 sharpRgb = clamp((e + (b + h + d + f) * w) / (1.0 + 4.0 * w), 0.0, 1.0);

        // Subtle dark-line contrast preservation (prevents thin 1px lashes/outlines from washing out when shrunk!)
        float lumE = dot(e, vec3(0.299, 0.587, 0.114));
        float lumAvg = dot((b + h + d + f) * 0.25, vec3(0.299, 0.587, 0.114));
        float lineDip = clamp(lumAvg - lumE, 0.0, 0.35);
        sharpRgb = clamp(sharpRgb * (1.0 - lineDip * 0.32 * u_sharpness * edgeSafe), 0.0, 1.0);

        outColor = vec4(sharpRgb * cc.a, cc.a);
      }
    `;

    this.texProg = this._createProgram(vsBase, fsTex);
    this.clipProg = this._createProgram(vsClip, fsClip);
    this.wireProg = this._createProgram(vsBase, fsWire);
    this.postProg = this._createProgram(vsPost, fsPost);

    this.texLoc = {
      pos: gl.getAttribLocation(this.texProg, "a_pos"),
      uv: gl.getAttribLocation(this.texProg, "a_uv"),
      canvasSize: gl.getUniformLocation(this.texProg, "u_canvasSize"),
      modelSize: gl.getUniformLocation(this.texProg, "u_modelSize"),
      zoom: gl.getUniformLocation(this.texProg, "u_zoom"),
      pan: gl.getUniformLocation(this.texProg, "u_pan"),
      tex: gl.getUniformLocation(this.texProg, "u_tex"),
      opacity: gl.getUniformLocation(this.texProg, "u_opacity"),
      lodBias: gl.getUniformLocation(this.texProg, "u_lodBias"),
    };

    this.clipLoc = {
      pos: gl.getAttribLocation(this.clipProg, "a_pos"),
      uv: gl.getAttribLocation(this.clipProg, "a_uv"),
      clipUv: gl.getAttribLocation(this.clipProg, "a_clipUv"),
      canvasSize: gl.getUniformLocation(this.clipProg, "u_canvasSize"),
      modelSize: gl.getUniformLocation(this.clipProg, "u_modelSize"),
      zoom: gl.getUniformLocation(this.clipProg, "u_zoom"),
      pan: gl.getUniformLocation(this.clipProg, "u_pan"),
      tex: gl.getUniformLocation(this.clipProg, "u_tex"),
      clipTex: gl.getUniformLocation(this.clipProg, "u_clipTex"),
      opacity: gl.getUniformLocation(this.clipProg, "u_opacity"),
      useClip: gl.getUniformLocation(this.clipProg, "u_useClip"),
      sparkle: gl.getUniformLocation(this.clipProg, "u_sparkle"),
      lodBias: gl.getUniformLocation(this.clipProg, "u_lodBias"),
    };

    this.wireLoc = {
      pos: gl.getAttribLocation(this.wireProg, "a_pos"),
      canvasSize: gl.getUniformLocation(this.wireProg, "u_canvasSize"),
      modelSize: gl.getUniformLocation(this.wireProg, "u_modelSize"),
      zoom: gl.getUniformLocation(this.wireProg, "u_zoom"),
      pan: gl.getUniformLocation(this.wireProg, "u_pan"),
      color: gl.getUniformLocation(this.wireProg, "u_color"),
    };

    this.postLoc = {
      quad: gl.getAttribLocation(this.postProg, "a_quad"),
      src: gl.getUniformLocation(this.postProg, "u_src"),
      screenSize: gl.getUniformLocation(this.postProg, "u_screenSize"),
      ssSize: gl.getUniformLocation(this.postProg, "u_ssSize"),
      sharpness: gl.getUniformLocation(this.postProg, "u_sharpness"),
    };

    this.quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  }

  _compile(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  _createProgram(vs, fs) {
    const gl = this.gl;
    const p = gl.createProgram();
    gl.attachShader(p, this._compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, this._compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p));
    }
    return p;
  }

  _uploadTexture(img, premultiply = true) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (this.anisoExt) {
      gl.texParameterf(gl.TEXTURE_2D, this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.maxAniso);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    return tex;
  }

  _ensureSupersampleFbo(w, h) {
    if (this.ssFbo && this.ssW === w && this.ssH === h) return;
    const gl = this.gl;
    if (this.ssTex) gl.deleteTexture(this.ssTex);
    if (this.ssFbo) gl.deleteFramebuffer(this.ssFbo);

    this.ssW = w;
    this.ssH = h;
    this.ssTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.ssTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    this.ssFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ssFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.ssTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  setSharpMode(mode) {
    this.sharpMode = Math.max(0, Math.min(3, Math.round(Number(mode) || 0)));
  }

  async loadAllLayers() {
    const gl = this.gl;
    const loadImg = (url) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load ${url}`));
        img.src = `${url}?v=7`;
      });

    for (const def of LAYER_DEFS) {
      const img = await loadImg(def.file);
      const tex = this._uploadTexture(img);

      let clipTex = null;
      if (def.clipMaskFile) {
        const maskImg = await loadImg(def.clipMaskFile);
        clipTex = this._uploadTexture(maskImg, false);
      }

      const mesh = this._buildGridMesh(def.bbox, def.cols, def.rows);
      const posBuf = gl.createBuffer();
      const uvBuf = gl.createBuffer();
      const clipUvBuf = clipTex ? gl.createBuffer() : null;
      const idxBuf = gl.createBuffer();
      const lineIdxBuf = gl.createBuffer();

      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineIdxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.lineIndices, gl.STATIC_DRAW);

      this.layers.push({
        ...def,
        visible: true,
        tex,
        clipTex,
        mesh,
        posBuf,
        uvBuf,
        clipUvBuf,
        idxBuf,
        lineIdxBuf,
        deformedPos: new Float32Array(mesh.basePos.length),
        dynamicClipUvs: clipTex ? new Float32Array(mesh.uvs.length) : null,
      });
    }
    this.loaded = true;
  }

  _buildGridMesh(bbox, cols, rows) {
    const [x0, y0, x1, y1] = bbox;
    const vertCount = (cols + 1) * (rows + 1);
    const basePos = new Float32Array(vertCount * 2);
    const uvs = new Float32Array(vertCount * 2);

    let vi = 0;
    for (let r = 0; r <= rows; r++) {
      const ty = r / rows;
      const y = y0 + (y1 - y0) * ty;
      for (let c = 0; c <= cols; c++) {
        const tx = c / cols;
        const x = x0 + (x1 - x0) * tx;
        basePos[vi * 2] = x;
        basePos[vi * 2 + 1] = y;
        uvs[vi * 2] = x / MODEL_W;
        uvs[vi * 2 + 1] = y / MODEL_H;
        vi++;
      }
    }

    const indices = [];
    const lineIndices = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c;
        const b = a + 1;
        const d = a + (cols + 1);
        const e = d + 1;
        indices.push(a, b, d, b, e, d);
        lineIndices.push(a, b, a, d, b, d);
        if (c === cols - 1) lineIndices.push(b, e);
        if (r === rows - 1) lineIndices.push(d, e);
      }
    }

    return {
      basePos,
      uvs,
      indices: new Uint16Array(indices),
      lineIndices: new Uint16Array(lineIndices),
    };
  }

  handleStageTap(clientX, clientY, rect) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.width;
    const h = this.canvas.height;
    const sx = (clientX - rect.left) * dpr;
    const sy = (clientY - rect.top) * dpr;

    const effZoom = this.zoom * (1 - this.params.explode * 0.32);
    const baseScale = Math.min((w * 0.90) / MODEL_W, (h * 0.90) / MODEL_H) * effZoom;
    const mx = (sx - w * 0.5 - this.panX * dpr) / baseScale + MODEL_W * 0.5;
    const my = (sy - h * 0.5 - this.panY * dpr) / baseScale + MODEL_H * 0.5;

    if (my < 195 && mx > 210 && mx < 560) {
      this.triggerPat();
      return "pat";
    } else if (my >= 195 && my < 325 && mx > 250 && mx < 520) {
      this.triggerPoke();
      return "poke";
    } else {
      this.triggerCheer();
      return "cheer";
    }
  }

  triggerBlinkNow(doubleBlink = false) {
    this.blinkElapsed = 0;
    this.doubleBlink = doubleBlink;
  }

  triggerPat() {
    this.live.patTimer = 1.95;
    this.springs.headBounceY.impulse(42);
    this.springs.earL.impulse(28);
    this.springs.earR.impulse(28);
    this.springs.ahoge.impulse(34);
    this.springs.bangsX.impulse(16);
    this.chains.tail.impulse(32, 1.3);
    this.chains.backHairX.impulse(14, 1.2);
  }

  triggerPoke() {
    this.live.pokeTimer = 1.65;
    this.springs.earL.impulse(-22);
    this.springs.earR.impulse(18);
    this.springs.ahoge.impulse(28);
    this.springs.sideLocksX.impulse(18);
    this.chains.tail.impulse(-24, 1.2);
  }

  triggerCheer() {
    this.live.cheerTimer = 1.35;
    this.springs.headBounceY.impulse(-38);
    this.springs.ahoge.impulse(-30);
    this.chains.sleeveL.impulse(28, 1.3);
    this.chains.sleeveR.impulse(-24, 1.2);
    this.chains.ribbonL.impulse(22, 1.2);
    this.chains.ribbonR.impulse(-22, 1.2);
    this.chains.tail.impulse(26, 1.2);
  }

  setLayerVisible(id, vis) {
    const layer = this.layers.find((l) => l.id === id);
    if (layer) layer.visible = vis;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(this.canvas.clientWidth * dpr);
    const h = Math.floor(this.canvas.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  _organic(t, f1, f2, f3, p1 = 0, p2 = 1.3, p3 = 2.7) {
    return (
      Math.sin(t * f1 + p1) * 0.56 +
      Math.sin(t * f2 + p2) * 0.29 +
      Math.sin(t * f3 + p3) * 0.15
    );
  }

  // Smooth cubic ease for anatomically accurate blink closure [0..1]
  _evalSingleBlink(u) {
    // 0.00 -> 0.075s: fast crisp close
    // 0.075 -> 0.115s: 40ms FULL CLOSED HOLD (reaches exact 1.0!)
    // 0.115 -> 0.225s: soft graceful reopen
    const tClose = 0.075;
    const tHoldEnd = 0.115;
    const tOpenEnd = 0.225;
    if (u < 0 || u >= tOpenEnd) return 0;
    if (u < tClose) {
      const k = u / tClose;
      return k * k * (3 - 2 * k); // smoothstep 0 -> 1
    }
    if (u < tHoldEnd) return 1.0;
    const k = (u - tHoldEnd) / (tOpenEnd - tHoldEnd);
    // Ease-out reopen (starts gently, opens crisply)
    const inv = 1 - k;
    return inv * inv * (3 - 2 * inv);
  }

  step(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;
    const t = this.time;

    // 1. Breathing
    if (this.autoIdle) {
      const phase = (t * 0.27) % 1.0;
      this.live.breath = Math.pow(0.5 - 0.5 * Math.cos(phase * Math.PI * 2), 1.15);
    } else {
      this.live.breath = 0.5;
    }

    // 2. Touch interaction timers
    if (this.live.patTimer > 0) this.live.patTimer = Math.max(0, this.live.patTimer - clampedDt);
    if (this.live.pokeTimer > 0) this.live.pokeTimer = Math.max(0, this.live.pokeTimer - clampedDt);
    if (this.live.cheerTimer > 0) this.live.cheerTimer = Math.max(0, this.live.cheerTimer - clampedDt);

    const patF = Math.min(1, this.live.patTimer * 1.45);
    const pokeF = Math.min(1, this.live.pokeTimer * 1.5);
    const cheerF = Math.min(1, this.live.cheerTimer * 1.7);

    // 3. Autonomous micro-saccade gaze wandering
    const mouseRecentlyMoved = this.trackMouse && this.pointer.active && (t - this.pointer.lastMoveTime) < 2.2;
    if (this.autoIdle && !mouseRecentlyMoved) {
      if (t >= this.nextSaccadeAt) {
        if (Math.random() < 0.55) {
          this.saccadeTarget.x = (Math.random() - 0.5) * 0.22;
          this.saccadeTarget.y = (Math.random() - 0.5) * 0.18;
        } else {
          this.saccadeTarget.x = (Math.random() - 0.5) * 1.25;
          this.saccadeTarget.y = (Math.random() - 0.45) * 0.9;
        }
        this.nextSaccadeAt = t + 1.3 + Math.random() * 2.4;
      }
    } else {
      this.saccadeTarget.x = 0;
      this.saccadeTarget.y = 0;
    }
    const sacSmooth = 1 - Math.exp(-clampedDt * 15.0);
    this.saccadeLive.x += (this.saccadeTarget.x - this.saccadeLive.x) * sacSmooth;
    this.saccadeLive.y += (this.saccadeTarget.y - this.saccadeLive.y) * sacSmooth;

    // 4. Head, Body & Gaze targets
    let targetAX = this.params.angleX;
    let targetAY = this.params.angleY;
    let targetAZ = this.params.angleZ;
    let targetBX = this.params.bodyX;
    let targetBZ = 0;
    let targetEyeX = this.params.eyeX;
    let targetEyeY = this.params.eyeY;

    if (this.trackMouse && this.pointer.active) {
      // Eyes lead crisply while head turns gracefully and cohesively (zero detachment!)
      targetEyeX += this.pointer.x * 0.88;
      targetEyeY += -this.pointer.y * 0.78;
      targetAX += this.pointer.x * 13.5;
      targetAY += -this.pointer.y * 10.5;
      targetAZ += this.pointer.x * 4.6 + this.pointer.x * this.pointer.y * 1.8;
      targetBX += this.pointer.x * 4.8;
      targetBZ += this.pointer.x * 2.8;
    } else if (this.autoIdle) {
      targetEyeX += this.saccadeLive.x * 0.65;
      targetEyeY += this.saccadeLive.y * 0.55;
      targetAX += this.saccadeLive.x * 4.8;
      targetAY += this.saccadeLive.y * 3.4;
    }

    if (this.autoIdle) {
      targetAX += this._organic(t, 0.53, 0.89, 1.47) * 2.3;
      targetAY += this._organic(t, 0.71, 1.23, 1.85, 0.7) * 1.8 + (this.live.breath - 0.5) * 1.8;
      targetAZ += this._organic(t, 0.43, 0.79, 1.31, 1.6) * 2.2;
      targetBX += this._organic(t, 0.39, 0.73, 1.11, 0.4) * 2.1;
      targetBZ += this._organic(t, 0.47, 0.83, 1.27, 2.1) * 1.5;
    }

    if (this.preset === "happy") {
      targetAZ += Math.sin(t * 2.5) * 3.4 + 2.8;
      targetAY += 2.6 + Math.sin(t * 5.0) * 1.0;
      targetBX += Math.sin(t * 1.8) * 2.0;
    } else if (this.preset === "wink") {
      targetAZ += -4.2 + Math.sin(t * 1.5) * 1.5;
      targetAX += 3.5;
      targetAY += 1.4;
      targetEyeX += 0.22;
    } else if (this.preset === "breeze") {
      targetAZ += Math.sin(t * 1.25) * 3.2 - 2.2;
      targetAX += -2.6;
    } else if (this.preset === "talk") {
      targetAZ += Math.sin(t * 2.1) * 2.4;
      targetAY += Math.sin(t * 3.5) * 1.5;
    }

    if (patF > 0) {
      targetAY -= patF * 5.2;
      targetAZ += Math.sin(t * 6.5) * 3.0 * patF;
    }
    if (pokeF > 0) {
      targetAZ -= pokeF * 5.8;
      targetAX += pokeF * 4.2;
      targetEyeX += pokeF * 0.28;
    }
    if (cheerF > 0) {
      targetAY += cheerF * 4.8;
      targetAZ += Math.sin(t * 9.0) * 3.4 * cheerF;
    }

    const eyeSmooth = 1 - Math.exp(-clampedDt * 20.0);
    const headSmooth = 1 - Math.exp(-clampedDt * 9.5);
    const bodySmooth = 1 - Math.exp(-clampedDt * 6.2);

    this.live.eyeX += (Math.max(-1.15, Math.min(1.15, targetEyeX)) - this.live.eyeX) * eyeSmooth;
    this.live.eyeY += (Math.max(-1.1, Math.min(1.1, targetEyeY)) - this.live.eyeY) * eyeSmooth;

    const prevAX = this.live.angleX;
    const prevAZ = this.live.angleZ;
    this.live.angleX += (targetAX - this.live.angleX) * headSmooth;
    this.live.angleY += (targetAY - this.live.angleY) * headSmooth;
    this.live.angleZ += (targetAZ - this.live.angleZ) * headSmooth;
    this.live.bodyX += (targetBX - this.live.bodyX) * bodySmooth;
    this.live.bodyZ += (targetBZ - this.live.bodyZ) * bodySmooth;

    const headVelX = (this.live.angleX - prevAX) / Math.max(clampedDt, 0.001);
    const headVelZ = (this.live.angleZ - prevAZ) / Math.max(clampedDt, 0.001);

    // 5. FIXED Physiological Auto-Blink + Independent Left/Right Open & Eye-Smile!
    // Base open targets (sliders + presets + touch reactions) smooth softly:
    let baseTargetL = this.params.eyeLOpen;
    let baseTargetR = this.params.eyeROpen;
    let smileTargetL = this.params.eyeSmile;
    let smileTargetR = this.params.eyeSmile;

    if (this.preset === "happy" || patF > 0.15) {
      const c = this.preset === "happy" ? 1.0 : patF;
      baseTargetL *= 1 - c;
      baseTargetR *= 1 - c;
      smileTargetL = Math.max(smileTargetL, c);
      smileTargetR = Math.max(smileTargetR, c);
    } else if (this.preset === "wink" || pokeF > 0.15) {
      const w = this.preset === "wink" ? 1.0 : pokeF;
      baseTargetL *= 1 - w; // Viewer's left eye winks happily!
      smileTargetL = Math.max(smileTargetL, w);
    }

    const baseLidSmooth = 1 - Math.exp(-clampedDt * 22.0);
    this.live.baseEyeL += (baseTargetL - this.live.baseEyeL) * baseLidSmooth;
    this.live.baseEyeR += (baseTargetR - this.live.baseEyeR) * baseLidSmooth;
    this.live.eyeSmileL += (smileTargetL - this.live.eyeSmileL) * baseLidSmooth;
    this.live.eyeSmileR += (smileTargetR - this.live.eyeSmileR) * baseLidSmooth;

    // Auto-blink evaluates directly (UNFILTERED!) so every blink hits crisp 0.00 full closure!
    let autoBlinkClosure = 0;
    const allowAutoTrigger = this.autoBlink && this.preset !== "happy" && patF < 0.2;
    if (this.blinkElapsed < 0 && allowAutoTrigger && t >= this.nextBlinkAt) {
      this.blinkElapsed = 0;
      this.doubleBlink = Math.random() < 0.24;
    }
    if (this.blinkElapsed >= 0) {
      this.blinkElapsed += clampedDt;
      const b1 = this._evalSingleBlink(this.blinkElapsed);
      const b2 = this.doubleBlink ? this._evalSingleBlink(this.blinkElapsed - 0.31) : 0;
      autoBlinkClosure = Math.max(b1, b2);

      const totalDur = this.doubleBlink ? 0.56 : 0.24;
      if (this.blinkElapsed >= totalDur) {
        this.blinkElapsed = -1;
        this.nextBlinkAt = t + 2.4 + Math.random() * 3.4;
      }
    }

    // Apply auto-blink multiplicatively to base open state!
    this.live.eyeLOpen = Math.max(0, Math.min(1, this.live.baseEyeL * (1 - autoBlinkClosure)));
    this.live.eyeROpen = Math.max(0, Math.min(1, this.live.baseEyeR * (1 - autoBlinkClosure)));

    // Pupil size reactivity
    const targetPupil = 1.0 + Math.max(cheerF, pokeF) * 0.065;
    this.live.pupilPulse += (targetPupil - this.live.pupilPulse) * (1 - Math.exp(-clampedDt * 12));

    // 6. Multi-Vowel Mouth (O <-> A) + Lip-Sync
    let targetMouth = this.params.mouthOpen;
    let targetForm = this.params.mouthForm;

    if (this.micEnabled) {
      targetMouth = Math.max(targetMouth, this.micLevel);
      targetForm = 0.2 + Math.sin(t * 5.2) * 0.55;
    } else if (this.preset === "talk") {
      const phraseEnv = Math.sin(t * 1.15) > -0.35 ? 1.0 : 0.06;
      const syl =
        Math.pow(Math.abs(Math.sin(t * 6.8)), 1.3) * 0.58 +
        Math.abs(Math.sin(t * 11.7 + 0.9)) * 0.42;
      targetMouth = Math.max(targetMouth, Math.min(1, syl * phraseEnv * 1.12));
      targetForm = Math.sin(t * 3.7) * 0.78 + Math.cos(t * 2.1) * 0.22;
    } else if (this.preset === "happy") {
      targetMouth = Math.max(targetMouth, 0.88);
      targetForm = 0.92;
    } else if (this.preset === "wink") {
      targetMouth = Math.max(targetMouth, 0.78);
      targetForm = -0.82;
    }

    if (patF > 0.15) {
      targetMouth = Math.max(targetMouth, patF * 0.92);
      targetForm = 0.95;
    } else if (pokeF > 0.15) {
      targetMouth = Math.max(targetMouth, pokeF * 0.85);
      targetForm = -0.9;
    } else if (cheerF > 0.15) {
      targetMouth = Math.max(targetMouth, cheerF * 0.85);
      targetForm = 0.85;
    }

    const mouthSmooth = 1 - Math.exp(-clampedDt * 22.0);
    this.live.mouthOpen += (targetMouth - this.live.mouthOpen) * mouthSmooth;
    this.live.mouthForm += (targetForm - this.live.mouthForm) * (1 - Math.exp(-clampedDt * 14.0));

    // 7. Delicate Cheek Blush (natural anime flush, never heavy or abrupt!)
    let targetBlush = this.params.blush;
    if (this.preset === "happy") targetBlush = Math.max(targetBlush, 0.42);
    if (this.preset === "wink") targetBlush = Math.max(targetBlush, 0.48);
    targetBlush = Math.max(targetBlush, patF * 0.65, pokeF * 0.68, cheerF * 0.32);
    this.live.blush += (targetBlush - this.live.blush) * (1 - Math.exp(-clampedDt * 7.5));

    // 8. Cat Ear Twitches & Pat Ear-Fold
    let earTL = 0;
    let earTR = 0;
    if (this.autoIdle) {
      if (this.earTwitchPhase < 0 && t >= this.nextEarTwitchAt) {
        this.earTwitchPhase = 0;
        this.earTwitchSide = Math.random() < 0.5 ? -1 : 1;
      }
      if (this.earTwitchPhase >= 0) {
        this.earTwitchPhase += clampedDt / 0.26;
        const p = Math.min(1, this.earTwitchPhase);
        const pulse = Math.sin(p * Math.PI) * (1 + 0.25 * Math.sin(p * Math.PI * 3));
        if (this.earTwitchSide < 0) earTL = pulse;
        else earTR = pulse;
        if (this.earTwitchPhase >= 1) {
          this.earTwitchPhase = -1;
          this.nextEarTwitchAt = t + 2.8 + Math.random() * 4.4;
        }
      }
    }
    this.live.earTwitchL = earTL;
    this.live.earTwitchR = earTR;
    this.live.earFold += (patF * 0.85 - this.live.earFold) * (1 - Math.exp(-clampedDt * 12));

    // 9. Articulated Arm Waves
    const breathArm = this.live.breath - 0.5;
    const idleArmL = this.autoIdle ? this._organic(t, 0.62, 1.08, 1.72, 0.5) * 0.45 : 0;
    const idleArmR = this.autoIdle ? this._organic(t, 0.58, 0.96, 1.54, 1.8) * 0.35 : 0;
    const cheerWave = cheerF * Math.sin(t * 10.5) * 1.5;
    const happyWave = this.preset === "happy" ? Math.sin(t * 2.7) * 0.55 : 0;

    this.live.armLWave = breathArm * 0.55 + idleArmL + cheerWave + happyWave;
    this.live.armRWave = breathArm * 0.45 + idleArmR - cheerWave * 0.45 + pokeF * 0.55;

    // 10. Multi-Segment Pendulum Chain Physics
    const windMult = this.preset === "breeze" ? Math.max(this.params.wind, 1.65) : this.params.wind;
    const gust1 = (Math.sin(t * 1.95) * 0.6 + Math.sin(t * 3.55 + 0.9) * 0.4) * windMult * 16;
    const gust2 = (Math.sin(t * 2.35 - 0.8) * 0.55 + Math.cos(t * 4.1) * 0.45) * windMult * 22;
    const gust3 = (Math.sin(t * 2.75 - 1.6) * 0.5 + Math.sin(t * 4.8 + 1.2) * 0.5) * windMult * 28;

    const hairRootIn = -this.live.angleX * 0.58 - this.live.angleZ * 0.82 - headVelX * 0.14;
    this.chains.backHairX.step(hairRootIn, clampedDt, [gust1 * 0.5, gust2 * 0.8, gust3]);
    this.chains.backHairY.step(-this.live.angleY * 0.35 + (this.live.breath - 0.5) * 7.5, clampedDt);

    const excited = this.preset === "happy" || patF > 0.15 || cheerF > 0.15;
    const wagFreq = excited ? 4.6 : 1.75;
    const wagAmp = excited ? 26 : 14;
    const tailIn = (this.autoIdle ? Math.sin(t * wagFreq) * wagAmp : 0) - this.live.bodyX * 1.15;
    this.chains.tail.step(tailIn, clampedDt, [0, Math.sin(t * wagFreq - 0.9) * 5, Math.sin(t * wagFreq - 1.8) * 9]);

    const bodySwayIn = -this.live.bodyX * 1.05 - this.live.bodyZ * 0.8;
    this.chains.ribbonL.step(bodySwayIn + gust1 * 0.55, clampedDt, [0, gust2 * 0.65]);
    this.chains.ribbonR.step(bodySwayIn + gust1 * 0.62, clampedDt, [0, gust2 * 0.72]);
    this.chains.sleeveL.step(bodySwayIn + this.live.armLWave * 11 + gust1 * 0.55, clampedDt, [0, gust2 * 0.65]);
    this.chains.sleeveR.step(bodySwayIn - this.live.armRWave * 9 + gust1 * 0.42, clampedDt, [0, gust2 * 0.5]);

    this.springs.bangsX.step(-this.live.angleZ * 0.45 - headVelX * 0.08 + gust1 * 0.32, clampedDt);
    this.springs.sideLocksX.step(-this.live.angleZ * 0.72 - headVelX * 0.12 + gust1 * 0.48, clampedDt);
    this.springs.ahoge.step(-this.live.angleZ * 0.75 - headVelZ * 0.12 + gust1 * 0.55, clampedDt);
    this.springs.earL.step(-this.live.angleZ * 0.25, clampedDt);
    this.springs.earR.step(-this.live.angleZ * 0.25, clampedDt);
    this.springs.headBounceY.step(0, clampedDt);
  }

  _rotateAround(x, y, px, py, rad) {
    const dx = x - px;
    const dy = y - py;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return [px + dx * c - dy * s, py + dx * s + dy * c];
  }

  /**
   * Forward tilted-axis compression around eye closure line (cx, closeY)
   * Matches build_eye_rig.py 100% identically!
   */
  _compressAlongEyeAxis(x, y, ec, scaleY) {
    const ca = Math.cos(-ec.tiltRad);
    const sa = Math.sin(-ec.tiltRad);
    const dx = x - ec.cx;
    const dy = y - ec.closeY;
    const lx = dx * ca - dy * sa;
    const ly = dx * sa + dy * ca;

    const sy = Math.max(0.03, scaleY);
    const lyDst = ly < 0 ? ly * sy : ly * (0.45 + 0.55 * sy);

    const ca2 = Math.cos(ec.tiltRad);
    const sa2 = Math.sin(ec.tiltRad);
    return [
      ec.cx + lx * ca2 - lyDst * sa2,
      ec.closeY + lx * sa2 + lyDst * ca2,
    ];
  }

  /**
   * Inverse tilted-axis mapping: maps a shifted iris point (sx, sy) back into
   * the uncompressed sclera_mask UV space so clipping aligns to sub-pixel perfection!
   */
  _inverseClipEyeAxis(sx, sy, ec, scaleY) {
    const ca = Math.cos(-ec.tiltRad);
    const sa = Math.sin(-ec.tiltRad);
    const dx = sx - ec.cx;
    const dy = sy - ec.closeY;
    const lx = dx * ca - dy * sa;
    const ly = dx * sa + dy * ca;

    const syEff = Math.max(0.03, scaleY);
    const lySrc = ly < 0 ? ly / syEff : ly / (0.45 + 0.55 * syEff);

    const ca2 = Math.cos(ec.tiltRad);
    const sa2 = Math.sin(ec.tiltRad);
    const origX = ec.cx + lx * ca2 - lySrc * sa2;
    const origY = ec.closeY + lx * sa2 + lySrc * ca2;
    return [origX / MODEL_W, origY / MODEL_H];
  }

  _deformTorsoPoint(x, y) {
    const t = this.time;
    const bx = this.live.bodyX;
    const bz = this.live.bodyZ;
    const breath = this.live.breath;
    const cheerBounce = this.springs.headBounceY.value * 0.16;

    const footY = 1278;
    const hRatio = Math.max(0, Math.min(1, (footY - y) / 965));
    const upperRatio = Math.max(0, Math.min(1, (720 - y) / 420));

    const hipCurve = Math.pow(hRatio, 1.15);
    const bodyRot = (bx * 0.0036 + bz * 0.0022) * hipCurve;
    let [nx, ny] = this._rotateAround(x, y, 388, footY, bodyRot);

    nx += bx * 0.52 * hipCurve;
    ny += cheerBounce * hRatio;

    const chestBell = Math.exp(-Math.pow((y - 445) / 135, 2));
    nx += (x - 388) * chestBell * (breath - 0.5) * 0.028;
    ny -= upperRatio * (breath - 0.5) * 6.0;

    const ribL = this.chains.ribbonL.values;
    const ribR = this.chains.ribbonR.values;

    if (x < 305 && y > 530 && y < 1090) {
      const sideMask = Math.max(0, Math.min(1, (305 - x) / 110));
      const drop = Math.max(0, Math.min(1, (y - 530) / 480));
      const blend = sideMask * drop;
      const pend = ribL[0] * (1 - drop) + ribL[1] * drop;
      nx += pend * 0.46 * blend;
      ny += Math.sin(t * 2.5 + drop * 3.1) * 2.8 * blend * (0.45 + this.params.wind * 0.55);
    }

    if (x > 460 && y > 530 && y < 1105) {
      const sideMask = Math.max(0, Math.min(1, (x - 460) / 115));
      const drop = Math.max(0, Math.min(1, (y - 530) / 510));
      const blend = sideMask * drop;
      const pend = ribR[0] * (1 - drop) + ribR[1] * drop;
      nx += pend * 0.48 * blend;
      ny += Math.cos(t * 2.4 + drop * 3.0) * 2.8 * blend * (0.45 + this.params.wind * 0.55);
    }

    if (y > 575 && y < 745 && x >= 270 && x <= 515) {
      const skirtDrop = Math.max(0, Math.min(1, (y - 575) / 145));
      nx += ((ribL[0] + ribR[0]) * 0.5) * 0.16 * skirtDrop;
    }

    return [nx, ny];
  }

  _deformArmLeftCharPoint(x, y) {
    const t = this.time;
    const shX = 462;
    const shY = 336;
    const [shDeformX, shDeformY] = this._deformTorsoPoint(shX, shY);

    const armAngle = -this.live.armLWave * 0.048 - this.live.bodyX * 0.0028;
    const dist = Math.hypot(x - shX, y - shY);
    const armT = Math.min(1, dist / 260);
    const localRot = armAngle * (0.35 + 0.65 * Math.min(1, dist / 75));
    let [nx, ny] = this._rotateAround(x, y, shX, shY, localRot);

    ny += Math.sin(t * 1.9 + 0.7) * 2.6 * armT * armT;

    if (y > 420) {
      const sleeveDrop = Math.max(0, Math.min(1, (y - 420) / 215));
      const sl = this.chains.sleeveL.values;
      const sway = sl[0] * (1 - sleeveDrop) + sl[1] * sleeveDrop;
      nx += sway * 0.52 * sleeveDrop * sleeveDrop;
      ny += Math.sin(t * 2.8 - sleeveDrop * 2.6) * 3.2 * sleeveDrop * (0.45 + this.params.wind * 0.55);
    }

    nx += shDeformX - shX;
    ny += shDeformY - shY;
    return [nx, ny];
  }

  _deformArmRightCharPoint(x, y) {
    const t = this.time;
    const shX = 318;
    const shY = 355;
    const [shDeformX, shDeformY] = this._deformTorsoPoint(shX, shY);

    const armAngle = this.live.armRWave * 0.036 + this.live.angleZ * 0.0018;
    let [nx, ny] = this._rotateAround(x, y, shX, shY, armAngle);

    if (y > 395) {
      const drop = Math.max(0, Math.min(1, (y - 395) / 130));
      const sr = this.chains.sleeveR.values;
      const sway = sr[0] * (1 - drop) + sr[1] * drop;
      nx += sway * 0.42 * drop * drop;
      ny += Math.cos(t * 2.6 - drop * 2.2) * 2.2 * drop * (0.4 + this.params.wind * 0.5);
    }

    nx += shDeformX - shX;
    ny += shDeformY - shY;
    return [nx, ny];
  }

  _projectHead3D(x, y, depthZ = 0.55) {
    const ax = this.live.angleX;
    const ay = this.live.angleY;
    const az = this.live.angleZ;
    const bounceY = this.springs.headBounceY.value * 0.16;

    const neckBaseX = 392;
    const neckBaseY = 296;
    const [neckX, neckY] = this._deformTorsoPoint(neckBaseX, neckBaseY);
    const neckDx = neckX - neckBaseX;
    const neckDy = neckY - neckBaseY + bounceY;

    const cx = 384;
    const cy = 212;
    let lx = x;
    let ly = y;

    // Taper 3D translation cleanly to ~0 right at the neck/collar seam (y >= 298)
    // so chin & neck stay 100% locked onto the collar with ZERO detachment!
    const neckAnchor = Math.max(0.08, Math.min(1.0, (312 - y) / 68));

    const fx = (x - cx) / 132;
    const fy = (y - cy) / 138;
    const sphereFactor = Math.max(0.28, 1.0 - (fx * fx * 0.32 + fy * fy * 0.26));

    // Cohesive 3D parallax: tighter Z spread keeps front hair, face, and ears moving as one solid head!
    const zScale = (0.56 + depthZ * 0.34 * sphereFactor) * neckAnchor;
    lx += ax * 0.29 * zScale;
    ly += -ay * 0.25 * zScale;

    const yawNorm = ax / 30.0;
    const pitchNorm = ay / 30.0;
    const perspX = 1.0 - Math.abs(yawNorm) * 0.032 + fx * yawNorm * 0.028 * neckAnchor;
    const perspY = 1.0 - Math.abs(pitchNorm) * 0.026 - fy * pitchNorm * 0.022 * neckAnchor;
    lx = cx + (lx - cx) * perspX;
    ly = cy + (ly - cy) * perspY;

    ly += fx * fx * pitchNorm * 2.4 * neckAnchor;
    lx += fy * fy * yawNorm * 1.8 * neckAnchor;

    lx += neckDx;
    ly += neckDy;
    const radZ = ((az * Math.PI) / 180) * 0.56;
    [lx, ly] = this._rotateAround(lx, ly, neckBaseX + neckDx, neckBaseY + neckDy, radZ);

    return [lx, ly];
  }

  _deformFaceBasePoint(x, y) {
    // Smooth subtle cheek-lift when smiling & closing eyes (no distorted baked eyelashes!)
    let ly = y;
    const smileL = (1 - this.live.eyeLOpen) * this.live.eyeSmileL;
    const smileR = (1 - this.live.eyeROpen) * this.live.eyeSmileR;
    if (smileL > 0.01) {
      const ec = EYE_GEO.left;
      const dx = (x - ec.cx) / 26;
      const dy = (y - (ec.cy + 18)) / 16;
      ly -= smileL * 2.4 * Math.exp(-(dx * dx + dy * dy));
    }
    if (smileR > 0.01) {
      const ec = EYE_GEO.right;
      const dx = (x - ec.cx) / 28;
      const dy = (y - (ec.cy + 18)) / 16;
      ly -= smileR * 2.4 * Math.exp(-(dx * dx + dy * dy));
    }
    return this._projectHead3D(x, ly, 0.56);
  }

  _deformScleraPoint(x, y, side) {
    const ec = EYE_GEO[side];
    const open = side === "left" ? this.live.eyeLOpen : this.live.eyeROpen;
    const [cx, cy] = this._compressAlongEyeAxis(x, y, ec, open);
    return this._projectHead3D(cx, cy, 0.57);
  }

  _deformIrisPoint(x, y, side) {
    const ec = EYE_GEO[side];
    const open = side === "left" ? this.live.eyeLOpen : this.live.eyeROpen;
    const cosT = Math.cos(ec.tiltRad);
    const sinT = Math.sin(ec.tiltRad);

    const maxGX = side === "left" ? 3.7 : 4.4;
    const maxGY = 2.8;
    const localGx = this.live.eyeX * maxGX;
    const localGy = -this.live.eyeY * maxGY;

    const gx = localGx * cosT - localGy * sinT;
    const gy = localGx * sinT + localGy * cosT;

    const sc = this.live.pupilPulse;
    const sx = ec.cx + (x - ec.cx) * sc + gx;
    const sy = ec.cy + (y - ec.cy) * sc + gy;

    // Exact inverse tilted-axis clip UV so iris is clipped 100% cleanly inside compressed sclera!
    const clipUv = this._inverseClipEyeAxis(sx, sy, ec, open);
    const pos = this._projectHead3D(sx, sy, 0.58);
    return { pos, clipUv };
  }

  _deformEyelashPoint(x, y, side) {
    const ec = EYE_GEO[side];
    const open = side === "left" ? this.live.eyeLOpen : this.live.eyeROpen;
    // Compress eyelash cleanly downward onto the closed lid line (staying >= 0.24 thick so closed lash line stays crisp!)
    const lashSy = 0.24 + 0.76 * open;
    const [cx, cy] = this._compressAlongEyeAxis(x, y, ec, lashSy);
    return this._projectHead3D(cx, cy, 0.595);
  }

  _deformEyelidHappyPoint(x, y, side) {
    const ec = EYE_GEO[side];
    const open = side === "left" ? this.live.eyeLOpen : this.live.eyeROpen;
    const ly = y - open * 3.5;
    return this._projectHead3D(x, ly, 0.60);
  }

  _deformMouthClosedPoint(x, y) {
    const mx = 390.6;
    const my = 264.5;
    const form = this.live.mouthForm;
    // Subtle smile corner lift as mouthForm increases!
    const dx = (x - mx) / 12.0;
    const lx = mx + (x - mx) * (0.94 + form * 0.08);
    const ly = y - dx * dx * form * 1.1;
    return this._projectHead3D(lx, ly, 0.62);
  }

  _deformMouthPoint(x, y) {
    // Exact measured mouth pivot (upper lip anchor so jaw drops cleanly downward!)
    const mx = 390.6;
    const my = 263.5;
    const open = this.live.mouthOpen;
    const form = this.live.mouthForm;

    const scaleY = 0.22 + 0.80 * open;
    const scaleX = 0.86 + 0.16 * open + form * 0.05;
    const lx = mx + (x - mx) * scaleX;
    const ly = my + (y - my) * scaleY;
    return this._projectHead3D(lx, ly, 0.62);
  }

  _deformEarPoint(x, y, side) {
    const isLeft = side === "left";
    const rootX = isLeft ? 318 : 426;
    const rootY = isLeft ? 182 : 132;
    const sign = isLeft ? -1 : 1;

    const twitch = isLeft ? this.live.earTwitchL : this.live.earTwitchR;
    const springVal = isLeft ? this.springs.earL.value : this.springs.earR.value;
    const fold = this.live.earFold;

    const rotRad = sign * (twitch * 0.24 + fold * 0.34 + springVal * 0.008);
    let [ex, ey] = this._rotateAround(x, y, rootX, rootY, rotRad);

    const dist = Math.hypot(ex - rootX, ey - rootY) / 95;
    ey += fold * 7.5 * dist;

    const yawNorm = this.live.angleX / 30.0;
    const sideScale = 1.0 - sign * yawNorm * 0.05;
    ex = rootX + (ex - rootX) * sideScale;

    // Cohesive skull-mounted depth (stays firmly attached to bangs & crown!)
    return this._projectHead3D(ex, ey, 0.24);
  }

  _deformFrontHairPoint(x, y) {
    const t = this.time;
    const windMult = this.preset === "breeze" ? Math.max(this.params.wind, 1.65) : this.params.wind;
    let hx = x;
    let hy = y;

    if (x > 322 && x < 416 && y < 116) {
      const wA = Math.max(0, (116 - y) / 62) * Math.max(0, 1 - Math.abs(x - 368) / 48);
      hx += this.springs.ahoge.value * 0.56 * wA;
      hy -= Math.abs(this.springs.ahoge.value) * 0.11 * wA;
    }

    if (x > 305 && x < 455 && y > 135 && y < 252) {
      const drop = Math.max(0, Math.min(1, (y - 135) / 100));
      const centerW = Math.max(0, 1 - Math.abs(x - 380) / 78);
      const flutter = Math.sin(t * 3.1 + x * 0.04) * (0.9 + windMult * 1.9) * drop;
      hx += (this.springs.bangsX.value * 0.30 * drop + flutter) * centerW;
      hy += Math.abs(this.springs.bangsX.value) * 0.04 * drop * centerW;
    }

    if (y > 205) {
      const lockDrop = Math.max(0, Math.min(1, (y - 205) / 118));
      const sideFlutter = Math.sin(t * 2.7 + x * 0.025) * (1.4 + windMult * 3.1) * lockDrop * lockDrop;
      hx += this.springs.sideLocksX.value * 0.48 * lockDrop * lockDrop + sideFlutter;
      hy += Math.cos(t * 2.4 + x * 0.02) * 1.1 * lockDrop;
    }

    return this._projectHead3D(hx, hy, 0.74);
  }

  _deformBackHairPoint(x, y) {
    const t = this.time;
    const ax = this.live.angleX;
    const ay = this.live.angleY;
    const windMult = this.preset === "breeze" ? Math.max(this.params.wind, 1.65) : this.params.wind;

    const [neckX, neckY] = this._deformTorsoPoint(392, 296);
    const neckDx = neckX - 392;
    const neckDy = neckY - 296 + this.springs.headBounceY.value * 0.14;

    const drop = Math.max(0, Math.min(1, (y - 125) / 690));
    const drop2 = drop * drop;

    const cx = this.chains.backHairX.values;
    const cy = this.chains.backHairY.values;
    const chainX = drop < 0.5 ? cx[0] * (1 - drop * 2) + cx[1] * (drop * 2) : cx[1] * (1 - (drop - 0.5) * 2) + cx[2] * ((drop - 0.5) * 2);
    const chainY = cy[0] * (1 - drop) + cy[1] * drop;

    // Crown stays cohesively anchored behind head; gentle inverse parallax only below temples!
    const parallaxFactor = -0.14 * Math.min(1, drop * 2.4) + 0.08 * Math.max(0, 1 - drop * 2.4);
    let nx = x + neckDx + ax * parallaxFactor;
    let ny = y + neckDy + ay * 0.12 * (1 - drop * 0.35);

    const wavePhase = t * (2.15 + windMult * 0.9) - drop * 4.2 + (x - 388) * 0.007;
    const ripple = Math.sin(wavePhase) * (4.8 + windMult * 10.0) * drop2;
    const secondary = Math.sin(wavePhase * 1.7 + 1.1) * (1.8 + windMult * 3.4) * drop2;
    const fanBreath = ((x - 388) / 360) * Math.sin(t * 1.55 - drop * 2.2) * (3.8 + windMult * 5.2) * drop;

    nx += chainX * 0.78 * drop2 + ripple + secondary + fanBreath;
    ny += chainY * 0.38 * drop + Math.cos(wavePhase) * 3.0 * drop2;

    return [nx, ny];
  }

  _deformTailPoint(x, y) {
    const t = this.time;
    const rootX = 395;
    const rootY = 655;
    const [rBodyX, rBodyY] = this._deformTorsoPoint(rootX, rootY);

    const dist = Math.hypot(x - rootX, y - rootY);
    const u = Math.min(1.18, dist / 435);
    const u2 = u * u;

    const tw = this.chains.tail.values;
    const wag = u < 0.5 ? tw[0] * (1 - u * 2) + tw[1] * (u * 2) : tw[1] * (1 - Math.min(1, (u - 0.5) * 2)) + tw[2] * Math.min(1, (u - 0.5) * 2);

    const angle = wag * 0.0078 * (0.25 + 0.75 * u);
    let [nx, ny] = this._rotateAround(x, y, rootX, rootY, angle);
    nx += rBodyX - rootX;
    ny += rBodyY - rootY;

    const whip = Math.sin(t * 2.9 - u * 3.6) * 8.5 * u2;
    nx += whip;
    ny += Math.cos(t * 2.9 - u * 3.1) * 3.6 * u2;

    return [nx, ny];
  }

  _deformStarPoint(x, y, side) {
    const t = this.time;
    const cx = side === "left" ? 161 : 601;
    const cy = side === "left" ? 310 : 222;
    const phase = side === "left" ? 0 : 2.1;

    const bobY = this._organic(t, 1.75, 2.9, 0.85, phase) * 15;
    const bobX = Math.cos(t * 1.15 + phase) * 6;
    const spin = Math.sin(t * 1.4 + phase) * 0.16;
    const pulse = 1.0 + Math.sin(t * 3.2 + phase) * 0.075 + (this.live.cheerTimer > 0 ? 0.12 : 0);

    const sx = cx + (x - cx) * pulse;
    const sy = cy + (y - cy) * pulse;
    let [nx, ny] = this._rotateAround(sx, sy, cx, cy, spin);

    nx += bobX + this.live.angleX * 0.98 + this.live.bodyX * 0.45;
    ny += bobY - this.live.angleY * 0.65;

    return [nx, ny];
  }

  _updateLayerMesh(layer) {
    const base = layer.mesh.basePos;
    const out = layer.deformedPos;
    const clipOut = layer.dynamicClipUvs;
    const explode = this.params.explode;
    const explodeShiftX = explode * layer.explodeRank * 86;
    const explodeShiftY = explode * layer.explodeRank * -10;

    for (let i = 0; i < base.length; i += 2) {
      const bx = base[i];
      const by = base[i + 1];

      if (layer.deformType === "iris") {
        const res = this._deformIrisPoint(bx, by, layer.eyeSide);
        out[i] = res.pos[0] + explodeShiftX;
        out[i + 1] = res.pos[1] + explodeShiftY;
        clipOut[i] = res.clipUv[0];
        clipOut[i + 1] = res.clipUv[1];
        continue;
      }

      let res;
      switch (layer.deformType) {
        case "back_hair":
          res = this._deformBackHairPoint(bx, by);
          break;
        case "tail":
          res = this._deformTailPoint(bx, by);
          break;
        case "ear_left":
          res = this._deformEarPoint(bx, by, "left");
          break;
        case "ear_right":
          res = this._deformEarPoint(bx, by, "right");
          break;
        case "arm_left_char":
          res = this._deformArmLeftCharPoint(bx, by);
          break;
        case "torso_legs":
          res = this._deformTorsoPoint(bx, by);
          break;
        case "face_base":
          res = this._deformFaceBasePoint(bx, by);
          break;
        case "sclera":
          res = this._deformScleraPoint(bx, by, layer.eyeSide);
          break;
        case "eyelash":
          res = this._deformEyelashPoint(bx, by, layer.eyeSide);
          break;
        case "eyelid_happy":
          res = this._deformEyelidHappyPoint(bx, by, layer.eyeSide);
          break;
        case "face_overlay":
          res = this._projectHead3D(bx, by, 0.59);
          break;
        case "mouth_closed":
          res = this._deformMouthClosedPoint(bx, by);
          break;
        case "mouth":
          res = this._deformMouthPoint(bx, by);
          break;
        case "front_hair":
          res = this._deformFrontHairPoint(bx, by);
          break;
        case "arm_right_char":
          res = this._deformArmRightCharPoint(bx, by);
          break;
        case "star_left":
          res = this._deformStarPoint(bx, by, "left");
          break;
        case "star_right":
          res = this._deformStarPoint(bx, by, "right");
          break;
        default:
          res = [bx, by];
      }
      out[i] = res[0] + explodeShiftX;
      out[i + 1] = res[1] + explodeShiftY;
    }
  }

  _computeLayerOpacity(layer) {
    const expPeek = this.params.explode > 0.18 ? 0.92 : 0;
    const happyBlendL = Math.max(0, Math.min(1, (0.18 - this.live.eyeLOpen) / 0.18)) * this.live.eyeSmileL;
    const happyBlendR = Math.max(0, Math.min(1, (0.18 - this.live.eyeROpen) / 0.18)) * this.live.eyeSmileR;

    switch (layer.opacityMode) {
      case "sclera_left":
      case "iris_left": {
        const vis = Math.max(0, Math.min(1, (this.live.eyeLOpen - 0.02) / 0.07));
        return Math.max(vis, expPeek);
      }
      case "sclera_right":
      case "iris_right": {
        const vis = Math.max(0, Math.min(1, (this.live.eyeROpen - 0.02) / 0.07));
        return Math.max(vis, expPeek);
      }
      case "lash_left":
        return Math.max(1.0 - happyBlendL, expPeek);
      case "lash_right":
        return Math.max(1.0 - happyBlendR, expPeek);
      case "happy_lid_left":
        return Math.max(happyBlendL, expPeek);
      case "happy_lid_right":
        return Math.max(happyBlendR, expPeek);
      case "blush":
        return Math.max(this.live.blush, expPeek * 0.75);
      case "mouth_closed": {
        const closedVis = Math.max(0, Math.min(1, (0.16 - this.live.mouthOpen) / 0.14));
        return Math.max(closedVis, expPeek);
      }
      case "mouth_a": {
        const openVis = Math.max(0, Math.min(1, (this.live.mouthOpen - 0.04) / 0.18));
        const aWeight = Math.max(0, Math.min(1, (this.live.mouthForm + 0.55) / 1.1));
        return Math.max(openVis * aWeight, expPeek);
      }
      case "mouth_o": {
        const openVis = Math.max(0, Math.min(1, (this.live.mouthOpen - 0.04) / 0.18));
        const oWeight = Math.max(0, Math.min(1, (0.55 - this.live.mouthForm) / 1.1));
        return Math.max(openVis * oWeight, expPeek);
      }
      default:
        return 1.0;
    }
  }

  render() {
    if (!this.loaded) return;
    this.resize();
    const gl = this.gl;
    const screenW = this.canvas.width;
    const screenH = this.canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const effZoom = this.zoom * (1 - this.params.explode * 0.34);

    // Determine supersample factor, LOD bias, and adaptive CAS sharpness from sharpMode (0..3)
    const useSSAA = this.sharpMode > 0;
    let renderW = screenW;
    let renderH = screenH;
    let ssFactor = 1.0;
    let lodBias = 0.0;
    let casSharpness = 0.0;

    if (useSSAA) {
      const targetMinW = this.sharpMode === 3 ? 880 : this.sharpMode === 2 ? 760 : 700;
      const minSS = this.sharpMode === 3 ? 1.95 : this.sharpMode === 2 ? 1.7 : 1.6;
      const maxSS = this.sharpMode === 3 ? 2.8 : 2.5;
      ssFactor = Math.max(minSS, Math.min(maxSS, targetMinW / Math.max(1, screenW)));
      renderW = Math.min(2048, Math.max(screenW, Math.round(screenW * ssFactor)));
      renderH = Math.min(2400, Math.max(screenH, Math.round(screenH * ssFactor)));
      ssFactor = renderW / Math.max(1, screenW);

      // Boost subtle CAS automatically more when model is shrunk small on screen
      const downscaleBoost = Math.max(0, Math.min(1, (540 - screenW) / 280));
      const baseSharp = this.sharpMode === 3 ? 0.98 : this.sharpMode === 2 ? 0.68 : 0.36;
      casSharpness = baseSharp * (0.72 + 0.40 * downscaleBoost);
      lodBias = this.sharpMode === 3 ? -0.62 : this.sharpMode === 2 ? -0.40 : -0.18;

      this._ensureSupersampleFbo(renderW, renderH);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.ssFbo);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    gl.viewport(0, 0, renderW, renderH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    // Exact Premultiplied-Alpha Porter-Duff Over blending (zero dark/white halo!)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const panScaleX = this.panX * dpr * ssFactor;
    const panScaleY = this.panY * dpr * ssFactor;

    for (const layer of this.layers) {
      if (!layer.visible) continue;

      const opacity = this._computeLayerOpacity(layer);
      if (opacity < 0.01) continue;

      this._updateLayerMesh(layer);

      gl.bindBuffer(gl.ARRAY_BUFFER, layer.posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, layer.deformedPos, gl.DYNAMIC_DRAW);

      if (layer.clipTex) {
        const useClip = this.params.explode > 0.22 ? 0.0 : 1.0;
        const sparkle = 0.5 + 0.5 * Math.sin(this.time * 4.5 + (layer.eyeSide === "left" ? 0 : 1.7));

        gl.useProgram(this.clipProg);
        gl.uniform2f(this.clipLoc.canvasSize, renderW, renderH);
        gl.uniform2f(this.clipLoc.modelSize, MODEL_W, MODEL_H);
        gl.uniform1f(this.clipLoc.zoom, effZoom);
        gl.uniform2f(this.clipLoc.pan, panScaleX, panScaleY);
        gl.uniform1f(this.clipLoc.opacity, opacity);
        gl.uniform1f(this.clipLoc.useClip, useClip);
        gl.uniform1f(this.clipLoc.sparkle, sparkle);
        gl.uniform1f(this.clipLoc.lodBias, lodBias);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, layer.tex);
        gl.uniform1i(this.clipLoc.tex, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, layer.clipTex);
        gl.uniform1i(this.clipLoc.clipTex, 1);

        gl.bindBuffer(gl.ARRAY_BUFFER, layer.posBuf);
        gl.enableVertexAttribArray(this.clipLoc.pos);
        gl.vertexAttribPointer(this.clipLoc.pos, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, layer.uvBuf);
        gl.enableVertexAttribArray(this.clipLoc.uv);
        gl.vertexAttribPointer(this.clipLoc.uv, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, layer.clipUvBuf);
        gl.bufferData(gl.ARRAY_BUFFER, layer.dynamicClipUvs, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(this.clipLoc.clipUv);
        gl.vertexAttribPointer(this.clipLoc.clipUv, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, layer.idxBuf);
        gl.drawElements(gl.TRIANGLES, layer.mesh.indices.length, gl.UNSIGNED_SHORT, 0);
      } else {
        gl.useProgram(this.texProg);
        gl.uniform2f(this.texLoc.canvasSize, renderW, renderH);
        gl.uniform2f(this.texLoc.modelSize, MODEL_W, MODEL_H);
        gl.uniform1f(this.texLoc.zoom, effZoom);
        gl.uniform2f(this.texLoc.pan, panScaleX, panScaleY);
        gl.uniform1f(this.texLoc.opacity, opacity);
        gl.uniform1f(this.texLoc.lodBias, lodBias);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, layer.tex);
        gl.uniform1i(this.texLoc.tex, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, layer.posBuf);
        gl.enableVertexAttribArray(this.texLoc.pos);
        gl.vertexAttribPointer(this.texLoc.pos, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, layer.uvBuf);
        gl.enableVertexAttribArray(this.texLoc.uv);
        gl.vertexAttribPointer(this.texLoc.uv, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, layer.idxBuf);
        gl.drawElements(gl.TRIANGLES, layer.mesh.indices.length, gl.UNSIGNED_SHORT, 0);
      }

      if (this.params.wireframe) {
        gl.useProgram(this.wireProg);
        gl.uniform2f(this.wireLoc.canvasSize, renderW, renderH);
        gl.uniform2f(this.wireLoc.modelSize, MODEL_W, MODEL_H);
        gl.uniform1f(this.wireLoc.zoom, effZoom);
        gl.uniform2f(this.wireLoc.pan, panScaleX, panScaleY);
        if (layer.clipTex || layer.deformType === "sclera" || layer.deformType === "eyelash" || layer.deformType === "mouth" || layer.deformType === "mouth_closed") {
          gl.uniform4f(this.wireLoc.color, 1.0, 0.62, 0.92, 0.55);
        } else if (layer.deformType === "front_hair" || layer.deformType === "back_hair") {
          gl.uniform4f(this.wireLoc.color, 0.72, 0.65, 1.0, 0.36);
        } else {
          gl.uniform4f(this.wireLoc.color, 0.52, 0.88, 1.0, 0.34);
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, layer.posBuf);
        gl.enableVertexAttribArray(this.wireLoc.pos);
        gl.vertexAttribPointer(this.wireLoc.pos, 2, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, layer.lineIdxBuf);
        gl.drawElements(gl.LINES, layer.mesh.lineIndices.length, gl.UNSIGNED_SHORT, 0);
      }
    }

    // Final Pass: Crisp Downsample + Alpha-Safe FidelityFX CAS onto Transparent Screen Canvas
    if (useSSAA) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, screenW, screenH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.BLEND);

      gl.useProgram(this.postProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.ssTex);
      gl.uniform1i(this.postLoc.src, 0);
      gl.uniform2f(this.postLoc.screenSize, screenW, screenH);
      gl.uniform2f(this.postLoc.ssSize, renderW, renderH);
      gl.uniform1f(this.postLoc.sharpness, casSharpness);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.enableVertexAttribArray(this.postLoc.quad);
      gl.vertexAttribPointer(this.postLoc.quad, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
}
