/**
 * render-DeathKnight-walk.js — 데스나이트 걷기 모션 (화면 왼쪽을 향해 걷는 3/4 측면, 제자리 걸음)
 *
 *   const walk = createDeathKnightWalk(canvas, { artScale, effects, strength, period, flip });
 *   walk.draw(초)      // 한 번 그리기 (4초가 아니라 walk.period 초마다 반복)
 *   walk.start()/stop() // requestAnimationFrame 루프
 *   walk.groundSpeed   // 발이 미끄러지지 않으려면 캐릭터를 이 속도(그림 픽셀/초)로 이동시키세요
 *
 * 먼저 render-DeathKnight.js(onStage 훅이 들어간 판)를 불러와야 합니다.
 * 원본 그림을 부위별 레이어(망토·다리·골반·몸통·팔·어깨·투구·검·주먹)로 한 번만 그린 뒤,
 * 2본 IK 다리 + 스키닝 메시로 변형해 WebGL 로 합성합니다. 외부 이미지는 없습니다.
 */
(function (root) {
  'use strict';
  const W = 868, H = 1160, TAU = Math.PI * 2;

  /* ───────── 수학 도우미 ───────── */
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  // 2D 아핀 변환 [a,b,c,d,e,f]: x' = a x + c y + e,  y' = b x + d y + f
  const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const mul = (A, B) => [                                   // B 를 먼저, 그다음 A
    A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  // p' = R(ang)(p - r) + t   (r 을 중심으로 돌리고 t 로 옮김)
  const rotTo = (ang, rx, ry, tx, ty) => { const c = Math.cos(ang), s = Math.sin(ang); return [c, s, -s, c, tx - c * rx + s * ry, ty - s * rx - c * ry]; };
  const rotAbout = (ang, cx, cy, dx = 0, dy = 0) => rotTo(ang, cx, cy, cx + dx, cy + dy);   // 양수 = 시계방향(화면), 위쪽이 오른쪽으로

  /* ───────── 뼈대 (원본 그림 좌표 868×1160) ───────── */
  const RIG = {
    L: { H: [336, 640], K: [338, 775], A: [345, 985], D: 62, lift: 26, toe: 1,  kb: [742, 808], fb: [960, 1000], gnd: [318, 1052] },   // 화면 왼쪽(먼) 다리
    R: { H: [500, 625], K: [553, 790], A: [575, 1010], D: 74, lift: 32, toe: -1, kb: [750, 835], fb: [985, 1025], gnd: [598, 1108] },   // 화면 오른쪽(가까운) 다리
    shN: [585, 350], elN: [638, 495], shF: [305, 350], elF: [252, 495],   // 가까운 팔 / 검을 든 팔 어깨·팔꿈치
    hand: [268, 655], neck: [437, 275], waist: [445, 560], pelC: [445, 640]
  };
  for (const k of ['L', 'R']) {
    const g = RIG[k];
    g.L1 = Math.hypot(g.K[0] - g.H[0], g.K[1] - g.H[1]); g.L2 = Math.hypot(g.A[0] - g.K[0], g.A[1] - g.K[1]);
    g.a1 = Math.atan2(g.K[1] - g.H[1], g.K[0] - g.H[0]); g.a2 = Math.atan2(g.A[1] - g.K[1], g.A[0] - g.K[0]);
  }
  const DUTY = 0.62, FWD = [-0.99, 0.14], CROUCH = 4, BOB = 9;   // 접지 비율 · 앞쪽 방향(화면) · 평소 굽힘 · 상하 출렁임

  /* ───────── 걸음걸이: 한 다리의 위상 u(0~1) → 발 위치/들림/각도 ───────── */
  function gait(u, g) {
    let fx, lift, pitch;
    if (u < DUTY) {                                            // 접지: 뒤꿈치 닿고 → 몸 밑을 지나 → 발끝으로 차냄
      fx = 1 - 2 * (u / DUTY);
      pitch = 0.16 * (1 - sstep(0, 0.12, u)) - 0.30 * sstep(DUTY - 0.14, DUTY, u);
      lift = 9 * sstep(DUTY - 0.14, DUTY, u);
    } else {                                                   // 스윙: 들어서 앞으로
      const s = (u - DUTY) / (1 - DUTY), e = s - Math.sin(TAU * s) / TAU;
      fx = -1 + 2 * e;
      pitch = lerp(-0.30, 0.16, sstep(0, 0.7, s));
      lift = g.lift * Math.pow(Math.sin(Math.PI * s), 1.3) + 9 * (1 - sstep(0, 0.25, s));
    }
    return { fx, lift, pitch };
  }
  // 2본 IK: 엉덩이 Hw, 목표 발목 T. 무릎은 항상 앞(화면 왼쪽)으로 꺾음
  function solveLeg(g, Hw, T) {
    const dx = T[0] - Hw[0], dy = T[1] - Hw[1], d = Math.hypot(dx, dy);
    const dd = clamp(d, Math.abs(g.L1 - g.L2) * 1.05 + 1, (g.L1 + g.L2) * 0.9995);
    const a = Math.acos(clamp((g.L1 * g.L1 + dd * dd - g.L2 * g.L2) / (2 * g.L1 * dd), -1, 1)), base = Math.atan2(dy, dx);
    const k1 = [Hw[0] + g.L1 * Math.cos(base + a), Hw[1] + g.L1 * Math.sin(base + a)];
    const k2 = [Hw[0] + g.L1 * Math.cos(base - a), Hw[1] + g.L1 * Math.sin(base - a)];
    const K = k1[0] < k2[0] ? k1 : k2;
    const vx = T[0] - K[0], vy = T[1] - K[1], vl = Math.hypot(vx, vy) || 1;
    const A = [K[0] + vx / vl * g.L2, K[1] + vy / vl * g.L2];
    return { K, A, th1: Math.atan2(K[1] - Hw[1], K[0] - Hw[0]) - g.a1, th2: Math.atan2(A[1] - K[1], A[0] - K[0]) - g.a2 };
  }

  /* ───────── 한 프레임의 자세 ───────── */
  function armAngles(phi) {
    const c = Math.cos(TAU * (phi - 0.02));
    const aN = -0.105 * c, aF = -0.02 + 0.09 * c;             // 팔은 같은 쪽 다리와 반대로 휘두름
    return { aN, aF, eN: 0.05 + 0.08 * Math.max(0, aN) / 0.105, eF: 0.05 + 0.08 * Math.max(0, aF + 0.02) / 0.09 };
  }
  function pose(phi, ks) {
    const P = { phi, ks };
    // 골반: 발이 닿는 순간 가장 낮고, 몸 밑을 지날 때 가장 높음. 체중이 실린 다리 쪽으로 기울고 흔들림
    const dyP = CROUCH + BOB * (1 + Math.cos(2 * TAU * phi)) / 2;
    const sw = Math.sin(TAU * (phi - 0.06));
    const roll = -0.03 * ks * sw;
    P.pel = rotAbout(roll, RIG.pelC[0], RIG.pelC[1], 4 * ks * sw, dyP);
    // 가슴: 앞으로 숙이고, 골반과 반대로 비틀며, 무거워서 한 박자 늦게 오르내림
    const waist = -0.035 * ks - 1.25 * roll;
    P.chest = mul(P.pel, rotAbout(waist, RIG.waist[0], RIG.waist[1], 0, 3 * ks * Math.cos(2 * TAU * (phi - 0.08))));
    P.shT = mul(P.chest, rotAbout(0.02 * ks * sw, 445, 335, 0, -1.5 * ks * Math.cos(2 * TAU * (phi - 0.14))));
    P.headT = mul(P.chest, rotAbout(0.02 + 0.02 * ks * Math.sin(TAU * (2 * phi - 0.1)), RIG.neck[0], RIG.neck[1], 1.5 * ks * Math.sin(TAU * phi), 2.5 * ks * Math.cos(2 * TAU * (phi - 0.16))));
    // 다리
    P.legs = {};
    P.ground = {};
    for (const [k, off] of [['R', 0], ['L', 0.5]]) {
      const g = RIG[k], u = (phi + off) % 1, f = gait(u, g);
      const T = [g.A[0] + FWD[0] * f.fx * g.D, g.A[1] + FWD[1] * f.fx * g.D - f.lift];
      const Hw = ap(P.pel, g.H[0], g.H[1]), s = solveLeg(g, Hw, T);
      P.legs[k] = { T1: rotTo(s.th1, g.H[0], g.H[1], Hw[0], Hw[1]), T2: rotTo(s.th2, g.K[0], g.K[1], s.K[0], s.K[1]), T3: rotTo(f.pitch * g.toe, g.A[0], g.A[1], s.A[0], s.A[1]) };
      P.ground[k] = { x: ap(P.legs[k].T3, g.gnd[0], g.gnd[1])[0], y: g.gnd[1] + FWD[1] * f.fx * g.D, lift: f.lift };
    }
    // 팔 (어깨 → 팔꿈치 두 마디) + 검은 손에 쥐고 한 박자 늦게 끌려옴
    const A = armAngles(phi), Al = armAngles(phi - 0.12);
    P.upN = rotAbout(A.aN * ks, RIG.shN[0], RIG.shN[1]);  P.foreN = mul(P.upN, rotAbout(A.eN * ks, RIG.elN[0], RIG.elN[1]));
    P.upF = rotAbout(A.aF * ks, RIG.shF[0], RIG.shF[1]);  P.foreF = mul(P.upF, rotAbout(A.eF * ks, RIG.elF[0], RIG.elF[1]));
    const hf = ap(P.foreF, RIG.hand[0], RIG.hand[1]);
    P.sword = mul(P.chest, rotTo((0.3 * (Al.aF + Al.eF) - 0.035) * ks, RIG.hand[0], RIG.hand[1], hf[0], hf[1]));
    P.fist = mul(P.chest, P.foreF);
    // 효과용 위치
    P.eyes = [ap(P.headT, 397, 217), ap(P.headT, 431, 217)];
    P.mouth = ap(P.headT, 414, 265);
    const b = root.DK_BLADE || [183, 600, 211, 1077];
    P.blade = [...ap(P.sword, b[0], b[1]), ...ap(P.sword, b[2], b[3])];
    return P;
  }

  /* ───────── 부위별 스킨 함수: 원본 좌표 (x,y) → 현재 좌표 ───────── */
  const spine = (x, y, P) => {                                   // 골반 ↔ 가슴 사이를 부드럽게 잇는 몸통 변형
    const w = 1 - sstep(430, 640, y), a = ap(P.pel, x, y), c = ap(P.chest, x, y);
    return [lerp(a[0], c[0], w), lerp(a[1], c[1], w)];
  };
  const legSkin = k => (x, y, P) => {
    const g = RIG[k], L = P.legs[k], a = ap(L.T1, x, y), b = ap(L.T2, x, y), c = ap(L.T3, x, y);
    const ws = sstep(g.kb[0], g.kb[1], y), wf = sstep(g.fb[0], g.fb[1], y);
    return [lerp(a[0], lerp(b[0], c[0], wf), ws), lerp(a[1], lerp(b[1], c[1], wf), ws)];
  };
  const armSkin = (up, fore) => (x, y, P) => {
    const a = ap(P[up], x, y), b = ap(P[fore], x, y), w = sstep(455, 525, y);
    return ap(P.chest, lerp(a[0], b[0], w), lerp(a[1], b[1], w));
  };
  const SKIN = {
    cape: (x, y, P) => {                                         // 몸을 따라가되, 아래·바깥일수록 뒤로 휘날리며 펄럭임
      const [bx, by] = spine(x, y, P), ph = P.phi, ks = P.ks, att = sstep(470, 900, y) * sstep(520, 640, x);
      const dx = att * ks * (16 + 11 * Math.sin(TAU * 2 * ph - y * 0.019 - x * 0.006) + 4 * Math.sin(TAU * 3 * ph - y * 0.045 + x * 0.01));
      const dy = att * ks * (4 * Math.sin(TAU * 2 * ph - x * 0.025) - 3 * Math.cos(TAU * 2 * (ph - 0.1)));
      return [bx + dx, by + dy];
    },
    under: (x, y, P) => spine(x, y, P), pelvis: (x, y, P) => spine(x, y, P), torso: (x, y, P) => spine(x, y, P),
    legL: legSkin('L'), legR: legSkin('R'),
    armN: armSkin('upN', 'foreN'), armF: armSkin('upF', 'foreF'),
    shoulders: (x, y, P) => ap(P.shT, x, y), head: (x, y, P) => ap(P.headT, x, y),
    sword: (x, y, P) => ap(P.sword, x, y), fist: (x, y, P) => ap(P.fist, x, y)
  };
  const ORDER = ['cape', 'under', 'legL', 'legR', 'pelvis', 'torso', 'armN', 'armF', 'shoulders', 'head', 'sword', 'fist'];

  /* ───────── 원본 그림을 레이어로 분리 (배율별로 한 번만) ───────── */
  const layerCache = {};
  function extractLayers(scale) {
    if (layerCache[scale]) return layerCache[scale];
    const mk = () => document.createElement('canvas'), raw = {};
    root.deathKnightPaint(mk(), {
      width: W * scale, shadow: false,
      onStage(name, c, finish) {
        finish();
        const cp = mk(); cp.width = c.width; cp.height = c.height; cp.getContext('2d').drawImage(c, 0, 0); raw[name] = cp;
        const cx = c.getContext('2d'); cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, c.width, c.height); cx.restore();
      }
    });
    const out = {};
    function crop(name, src, xa, xb) {                          // 알파가 있는 영역만 잘라냄 (xa~xb 열만)
      const w = src.width, h = src.height, d = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer);
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = xa; x < xb; x++) if ((d[y * w + x] >>> 24) > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) return;
      x0 = Math.max(xa, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(xb - 1, x1 + 2); y1 = Math.min(h - 1, y1 + 2);
      const cv = mk(); cv.width = x1 - x0 + 1; cv.height = y1 - y0 + 1;
      cv.getContext('2d').drawImage(src, x0, y0, cv.width, cv.height, 0, 0, cv.width, cv.height);
      out[name] = { cv, rect: [x0 / scale, y0 / scale, (x1 + 1) / scale, (y1 + 1) / scale] };
    }
    for (const n of Object.keys(raw)) {
      if (n === 'legs') { const w = raw.legs.width, mid = Math.round(450 * scale); crop('legL', raw.legs, 0, mid); crop('legR', raw.legs, mid, w); }
      else crop(n, raw[n], 0, raw[n].width);
    }
    return (layerCache[scale] = out);
  }

  /* ───────── WebGL ───────── */
  const VS_L = 'attribute vec2 a; attribute vec2 uv; uniform vec4 view; varying vec2 v; void main(){ v=uv; vec2 q=(a-view.xy)/view.zw; gl_Position=vec4(q.x*2.-1., 1.-q.y*2., 0., 1.); }';
  const FS_L = 'precision mediump float; varying vec2 v; uniform sampler2D tex; uniform float alpha; void main(){ gl_FragColor = texture2D(tex, v) * alpha; }';
  const VS_P = 'attribute vec2 a; varying vec2 uv; void main(){ uv=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0.,1.); }';
  const FS_P = `
precision highp float;
varying vec2 uv;
uniform sampler2D tex;
uniform float t, fx, flip, flow, ge, gb, ga;
uniform vec4 view, bl;
uniform vec2 eA, eB, mouth;
const float TAU = 6.2831853;
float gauss(vec2 p, vec2 c, vec2 r){ vec2 q=(p-c)/r; return exp(-dot(q,q)); }
float hash(float n){ return fract(sin(n*91.7)*43758.5453); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  float n=i.x+i.y*57.;
  return mix(mix(hash(n),hash(n+1.),f.x), mix(hash(n+57.),hash(n+58.),f.x), f.y);
}
float breath(float lag){ return .5-.5*cos(TAU*(t-lag)); }
void over(inout vec4 c, vec3 col, float a){ a=clamp(a,0.,1.); c = vec4(col*a,a) + c*(1.-a); }
void add(inout vec4 c, vec3 col, float a){ a=clamp(a,0.,1.); c.rgb += col*a; c.a = max(c.a, a*.9); }
float fogAt(vec2 p){
  vec2 o = vec2(cos(TAU*t), sin(TAU*t));
  return noise(p*vec2(.014,.035)+o*1.3)*.65 + noise(p*vec2(.035,.07)-o*2.)*.35;
}
void main(){
  vec2 u = vec2(flip > .5 ? 1.-uv.x : uv.x, uv.y);
  vec2 p = view.xy + u*view.zw;
  vec4 c = texture2D(tex, vec2(u.x, 1.-u.y));
  if (fx > .5) {
    vec3 ice = vec3(.25,.75,1.);
    float pulse = (.72 + .2*breath(.25) + .08*sin(TAU*9.*t)*sin(TAU*4.*t)) * ge;
    for (int i=0;i<2;i++){
      vec2 e = i==0 ? eA : eB;
      float sx = i==0 ? .55 : 1.;
      add(c, ice, gauss(p,e,vec2(9.*sx,4.))*pulse);
      add(c, vec3(.85,.97,1.), gauss(p,e,vec2(4.*sx,2.))*pulse);
      add(c, ice, gauss(p,e,vec2(27.*sx,15.))*.28*pulse);
    }
    vec2 ba = bl.zw - bl.xy;
    float hb = clamp(dot(p-bl.xy, ba)/dot(ba,ba), 0., 1.);
    float db = length(p - bl.xy - ba*hb);
    float blade = exp(-db*db/(22.*22.)) * c.a;
    float flow2 = pow(.5+.5*sin(hb*13. + TAU*t*2.), 6.);
    add(c, ice, blade*flow2*.45*gb);
    float out_ = max(0., sin(TAU*(t*2.-.5)))*ga;
    vec2 m = mouth + vec2(0., 8.*fract(t*2.+.5));
    add(c, vec3(.6,.8,.9), gauss(p,m,vec2(20.,22.))*out_*.3*noise(p*.09 - vec2(0.,t*24.)));
    // 바닥 냉기 안개: 발밑 땅이 뒤로 흘러감 (한 주기에 flow 픽셀)
    float n = mix(fogAt(p - vec2(flow*t,0.)), fogAt(p - vec2(flow*(t-1.),0.)), t);
    float fog = gauss(p, vec2(420.,1085.), vec2(230.,38.));
    over(c, vec3(.45,.65,.8), fog*smoothstep(.25,.85,n)*.5*ga);
    for (int i=0;i<26;i++){
      float fi=float(i), life=fract(t+hash(fi));
      vec2 s = vec2(130.+600.*hash(fi+3.) + 14.*sin(TAU*(life+hash(fi+7.))), 1100.-(180.+520.*hash(fi+5.))*life);
      float r = 1.5+2.5*hash(fi+9.);
      add(c, ice, gauss(p,s,vec2(r))*sin(3.14159*life)*.85*ga);
    }
  }
  gl_FragColor = c;
}`;

  function createDeathKnightWalk(canvas, opts = {}) {
    if (!root.deathKnightPaint) throw new Error('render-DeathKnight.js 를 먼저 불러오세요.');
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, alpha: true });
    if (!gl) throw new Error('WebGL을 사용할 수 없습니다.');
    const prog = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        gl.attachShader(p, sh);
      }
      gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'uv'); gl.linkProgram(p); return p;
    };
    const pL = prog(VS_L, FS_L), pP = prog(VS_P, FS_P);
    const uL = n => gl.getUniformLocation(pL, n), uP = n => gl.getUniformLocation(pP, n);
    const loc = { view: uL('view'), alpha: uL('alpha'), tex: uL('tex') };
    const locP = {}; for (const n of ['tex', 't', 'fx', 'flip', 'flow', 'view', 'bl', 'eA', 'eB', 'mouth', 'ge', 'gb', 'ga']) locP[n] = uP(n);

    // 레이어 → 텍스처 + 메시
    const scale = opts.artScale || 2, CELL = 22;
    const layers = extractLayers(scale), meshes = [];
    const mkTex = cv => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      return t;
    };
    const mkMesh = (tex, rect, nx, ny) => {
      const [x0, y0, x1, y1] = rect, rest = [], uvs = [], idx = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { rest.push(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny); uvs.push(i / nx, j / ny); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const vbo = gl.createBuffer(), ibo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      return { tex, rest, uvs, n: idx.length, vbo, ibo, buf: new Float32Array(rest.length * 2) };
    };
    for (const name of ORDER) {
      const L = layers[name]; if (!L) continue;
      const m = mkMesh(mkTex(L.cv), L.rect, Math.max(1, Math.ceil((L.rect[2] - L.rect[0]) / CELL)), Math.max(1, Math.ceil((L.rect[3] - L.rect[1]) / CELL)));
      m.name = name; meshes.push(m);
    }
    // 발밑 그림자
    const sc = document.createElement('canvas'); sc.width = 128; sc.height = 32;
    { const x = sc.getContext('2d'); x.translate(64, 16); x.scale(1, 0.25); const g = x.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); }
    const shadowTex = mkTex(sc), shadowMesh = mkMesh(shadowTex, [0, 0, 1, 1], 1, 1);

    // 화면 크기 FBO
    let fbo = null, fboTex = null, fw = 0, fh = 0;
    const ensureFbo = () => {
      if (fbo && fw === canvas.width && fh === canvas.height) return;
      fw = canvas.width; fh = canvas.height;
      if (!fbo) { fbo = gl.createFramebuffer(); fboTex = gl.createTexture(); }
      gl.bindTexture(gl.TEXTURE_2D, fboTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    };
    const tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const drawMesh = (m, positions) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
      const b = m.buf, n = m.rest.length / 2;
      for (let i = 0; i < n; i++) { b[i * 4] = positions[i * 2]; b[i * 4 + 1] = positions[i * 2 + 1]; b[i * 4 + 2] = m.uvs[i * 2]; b[i * 4 + 3] = m.uvs[i * 2 + 1]; }
      gl.bufferData(gl.ARRAY_BUFFER, b.subarray(0, n * 4), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo); gl.bindTexture(gl.TEXTURE_2D, m.tex);
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    };

    const dAvg = (RIG.L.D + RIG.R.D) / 2;
    const api = {
      lost: () => gl.isContextLost(),
      period: opts.period || 1.1,
      effects: opts.effects !== false,
      eyes: opts.eyes !== false,
      ambient: opts.ambient !== false,     // 바닥 안개 · 영혼 입자 · 입김 (false 면 끔)           // 눈빛 (false 면 끔)
      bladeFx: opts.bladeFx !== false,     // 검날을 타고 흐르는 냉기 (false 면 끔)
      strength: opts.strength ?? 1,
      flip: !!opts.flip,
      view: opts.view || [0, 0, W, H],                          // 화면에 보일 그림 영역 [x, y, 너비, 높이]
      get groundPerCycle() { return 2 * dAvg / DUTY; },         // 한 주기(두 걸음)에 땅이 뒤로 가는 거리 (그림 픽셀)
      get groundSpeed() { return api.groundPerCycle / api.period; },
      draw(sec) {
        const phi = (((sec / api.period) % 1) + 1) % 1, P = pose(phi, api.strength), v = api.view;
        ensureFbo();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(pL); gl.uniform4f(loc.view, v[0], v[1], v[2], v[3]); gl.uniform1i(loc.tex, 0);
        // 그림자: 발이 들리면 옅고 작아짐
        for (const k of ['L', 'R']) {
          const gr = P.ground[k], s = 1 - clamp(gr.lift / 60, 0, 0.6), w = 92 * s, h = 18 * s;
          gl.uniform1f(loc.alpha, s);
          drawMesh(shadowMesh, [gr.x - w, gr.y - h, gr.x + w, gr.y - h, gr.x - w, gr.y + h, gr.x + w, gr.y + h]);
        }
        gl.uniform1f(loc.alpha, 1);
        for (const m of meshes) {
          const skin = SKIN[m.name], n = m.rest.length / 2, pos = new Float32Array(n * 2);
          for (let i = 0; i < n; i++) { const q = skin(m.rest[i * 2], m.rest[i * 2 + 1], P); pos[i * 2] = q[0]; pos[i * 2 + 1] = q[1]; }
          drawMesh(m, pos);
        }
        // 후처리(눈빛·냉기·안개·영혼) 후 화면으로
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(pP);
        gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindTexture(gl.TEXTURE_2D, fboTex); gl.uniform1i(locP.tex, 0);
        gl.uniform1f(locP.t, phi); gl.uniform1f(locP.fx, api.effects ? 1 : 0); gl.uniform1f(locP.ge, api.eyes ? 1 : 0); gl.uniform1f(locP.gb, api.bladeFx ? 1 : 0); gl.uniform1f(locP.ga, api.ambient ? 1 : 0); gl.uniform1f(locP.flip, api.flip ? 1 : 0); gl.uniform1f(locP.flow, api.groundPerCycle);
        gl.uniform4f(locP.view, v[0], v[1], v[2], v[3]); gl.uniform4f(locP.bl, ...P.blade);
        gl.uniform2f(locP.eA, ...P.eyes[0]); gl.uniform2f(locP.eB, ...P.eyes[1]); gl.uniform2f(locP.mouth, ...P.mouth);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      start() { api.stop(); const tick = ms => { api.draw(ms / 1000); api.id = requestAnimationFrame(tick); }; api.id = requestAnimationFrame(tick); },
      stop() { cancelAnimationFrame(api.id); }
    };
    return api;
  }
  root.createDeathKnightWalk = createDeathKnightWalk;
  root.deathKnightWalkPose = pose;   // 디버그/게임 로직용
})(typeof window !== 'undefined' ? window : globalThis);
