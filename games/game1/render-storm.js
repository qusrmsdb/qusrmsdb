/* ==============================================================
   render-storm.js — Storm Blade 3D 연출 (칼날로 피어나는 붉은 연꽃)
   외부 라이브러리 없이 캔버스 2D 위에 작은 3D 엔진을 직접 구현했습니다.
   · 칼날 꽃잎 = 마름모 단면 + 휘어짐 + 비틀림이 있는 3D 메시 (면마다 조명 계산)
   · 4겹(바깥 → 안쪽)이 서로 반대 방향으로 회전하며 "개화 → 회전 → 오므림"
   · 깊이 정렬(화가 알고리즘) · 뒷면 제거 · 원근 · 바닥 그림자 · 회전 궤적 · 자이로 고리 · 빛기둥 · 입자
   게임 규칙은 없고 "모양"만 담당. 피해 범위(원)는 skills.js 의 storm.tier.radius(= 단계별 STORM_BLADE.radius/upgrades) 그대로입니다.
   ============================================================== */
"use strict";

/* ---------- 투영 · 조명 ---------- */
// 월드 좌표: x=오른쪽, y=아래(화면 앞쪽), z=위(높이).  비스듬히 위에서 내려다보는 투영이라
// 땅(z=0)은 게임 좌표와 1:1 로 일치하고(피해 범위 원이 그대로 보임), 높이만큼 화면 위로 솟아 보입니다.
const S3_K = .86, S3_PERSP = .0009, S3_TAU = Math.PI * 2;
const s3n = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const S3_V  = s3n(0, S3_K, 1);                 // 보는 사람 쪽 방향
const S3_L1 = s3n(-.45, -.4, .8);              // 주 조명 (왼쪽 뒤 위)
const S3_L2 = s3n(.65, .55, .3);               // 보조 조명 (오른쪽 앞, 약하게)
const S3_H  = s3n(S3_L1[0] + S3_V[0], S3_L1[1] + S3_V[1], S3_L1[2] + S3_V[2]);   // 반사 하프벡터
const s3x = (X, Z) => X * (1 + Z * S3_PERSP);
const s3y = (Y, Z) => Y * (1 + Z * S3_PERSP) - S3_K * Z;
const s3clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- 꽃 설계 ----------
   칼날 단면 위치(u: 0 = 뿌리 ~ 1 = 칼끝), 그 위치의 폭/두께 비율 */
const S3_U = [.07, .30, .66, 1], S3_W = [.6, 1, .82, 0], S3_T = [.6, 1, .72, 0];
const hReach = (p, b) => Math.abs(b) < 1e-3 ? Math.cos(p) : (Math.sin(p + b) - Math.sin(p)) / b;   // 휘어진 칼날의 수평 도달 비율

// 겹(layer): n 장, len 칼날 길이, p0 펼친 각도(라디안·수평 기준), bend 위로 말림, w 폭 비율, t 두께 비율,
//            r0/z0 뿌리 반경/높이, rs 회전 배속(부호=방향), ph 시작 각, tw 비틀림, c0/c1/hot 뿌리·끝·열기 색
function stormLayers(R){
  const nb = storm.tier.blades;                       // 단계(Lv)에 따라 꽃잎 수가 늘어남 (skills.js 의 stormTierAt)
  const outer = { n: nb, p0: .14, bend: .8, w: .125, t: .03, r0: 16, z0: 22, rs: 1, ph: 0, tw: .45,
    c0: [88, 4, 14], c1: [255, 92, 112], hot: [255, 236, 228] };
  outer.len = Math.max(8, (R - outer.r0) / hReach(outer.p0, outer.bend));       // 바깥 겹 끝 = 피해 범위 반경
  return [outer,
    { n: nb, len: R * .70, p0: .6, bend: .7, w: .105, t: .028, r0: 12, z0: 30, rs: -1.3, ph: Math.PI / nb, tw: -.4,
      c0: [120, 10, 10], c1: [255, 132, 64], hot: [255, 240, 214] },
    { n: Math.max(3, Math.round(nb * .75)), len: R * .66, p0: 1.0, bend: .5, w: .1, t: .026, r0: 9, z0: 38, rs: 1.8, ph: .4, tw: .35,
      c0: [150, 38, 10], c1: [255, 196, 88], hot: [255, 246, 220] },
    { n: Math.max(3, nb >> 1), len: R * .54, p0: 1.3, bend: .25, w: .095, t: .025, r0: 6, z0: 44, rs: -2.4, ph: 1.1, tw: -.3,
      c0: [190, 90, 18], c1: [255, 244, 196], hot: [255, 252, 235] },
  ];
}
// 개화도 o: 0 = 꽉 오므린 봉오리 → 1 = 활짝 (살짝 넘쳤다가 안착). 끝날 때 다시 오므라듦
function stormOpen(){
  const t = Math.min(1, storm.age / .9), t2 = t * t * (3 - 2 * t);        // 천천히 시작해서 부드럽게 피어남
  const x = t2 - 1, eob = 1 + 2.70158 * x * x * x + 1.70158 * x * x;      // 활짝 핀 뒤 살짝 넘쳤다 안착
  const c = Math.min(1, storm.left / .6);
  return Math.max(0, Math.min(eob, c * c * (3 - 2 * c)));
}

/* ---------- 꽃잎 한 장의 3D 좌표 계산 ----------
   결과는 공용 버퍼 G 에 담김: X/Y/Z[구간][모서리 0=왼 1=위 2=오른 3=아래], SX/SY/SZ[구간] = 중심 뼈대선 */
const G = { X: [[], [], [], []], Y: [[], [], [], []], Z: [[], [], [], []], SX: [], SY: [], SZ: [],
            yaw: 0, c: 1, s: 0, bx: 0, by: 0, bz: 0, sideW: [0, 0, 0], normW: [0, 0, 0] };
const VV = [0, 0, 0, 0], NN = [0, 0, 0, 0];
function stormPetal(L, li, i, o, age, sp){
  const yaw = L.ph + i * S3_TAU / L.n + sp * L.rs, c = Math.cos(yaw), s = Math.sin(yaw);
  const pitch = 1.5 + (L.p0 - 1.5) * o + Math.sin(age * 4 + i * .9 + li * 1.7) * .035 * o;   // 1.5 = 거의 수직(봉오리)
  const bend = L.bend * o, len = L.len, tw = L.tw * o;
  const bx = L.r0 * c, by = L.r0 * s, bz = L.z0 * (.4 + .6 * o) + Math.sin(age * 2.6 + li) * 3 * o;
  G.yaw = yaw; G.c = c; G.s = s; G.bx = bx; G.by = by; G.bz = bz;
  for (let k = 0; k < 4; k++) {
    const u = S3_U[k], pu = pitch + bend * u;
    let sx, sz;
    if (Math.abs(bend) < 1e-3) { sx = Math.cos(pitch) * u * len; sz = Math.sin(pitch) * u * len; }
    else { sx = len * (Math.sin(pu) - Math.sin(pitch)) / bend; sz = len * (Math.cos(pitch) - Math.cos(pu)) / bend; }
    const cp = Math.cos(pu), sq = Math.sin(pu), r = tw * u, cr = Math.cos(r), sr = Math.sin(r);
    const sdx = -sq * sr, sdy = cr, sdz = cp * sr,        // 칼날 폭 방향
          nx = -sq * cr, ny = -sr, nz = cp * cr;          // 칼날 면의 법선 방향
    const hw = L.w * len * S3_W[k], th = L.t * len * S3_T[k];
    VV[0] = -hw; VV[1] = 0; VV[2] = hw; VV[3] = 0;
    NN[0] = 0; NN[1] = th; NN[2] = 0; NN[3] = -th;
    for (let j = 0; j < 4; j++) {
      const lx = sx + VV[j] * sdx + NN[j] * nx, ly = VV[j] * sdy + NN[j] * ny, lz = sz + VV[j] * sdz + NN[j] * nz;
      G.X[k][j] = bx + lx * c - ly * s; G.Y[k][j] = by + lx * s + ly * c; G.Z[k][j] = bz + lz;
    }
    G.SX[k] = bx + sx * c; G.SY[k] = by + sx * s; G.SZ[k] = bz + sz;
    if (k === 0) {      // 가드(금빛 날밑)용 방향 벡터
      G.sideW[0] = sdx * c - sdy * s; G.sideW[1] = sdx * s + sdy * c; G.sideW[2] = sdz;
      G.normW[0] = nx * c - ny * s;   G.normW[1] = nx * s + ny * c;   G.normW[2] = nz;
    }
  }
}

/* ---------- 면(facet) 목록: 법선 · 뒷면 제거 · 조명 ---------- */
const S3_LIST = []; let S3_N = 0;
const Q = new Array(12).fill(0);
function addFacet(rx, ry, rz, li, kind, u0, u1){
  const ax = Q[6] - Q[0], ay = Q[7] - Q[1], az = Q[8] - Q[2], bx = Q[9] - Q[3], by = Q[10] - Q[4], bz = Q[11] - Q[5];
  let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
  const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return;
  nx /= l; ny /= l; nz /= l;
  if (nx * rx + ny * ry + nz * rz < 0) { nx = -nx; ny = -ny; nz = -nz; }            // 바깥쪽을 향하게
  const nv = nx * S3_V[0] + ny * S3_V[1] + nz * S3_V[2];
  if (nv <= .02) return;                                                              // 뒷면은 그리지 않음
  const f = S3_LIST[S3_N] || (S3_LIST[S3_N] = { sx: [0, 0, 0, 0], sy: [0, 0, 0, 0] });
  S3_N++;
  let cy = 0, cz = 0;
  for (let j = 0; j < 4; j++) {
    const Z = Q[j * 3 + 2];
    f.sx[j] = s3x(Q[j * 3], Z); f.sy[j] = s3y(Q[j * 3 + 1], Z);
    cy += Q[j * 3 + 1]; cz += Z;
  }
  f.d = (cy / 4) * S3_K + cz / 4;                                                     // 클수록 카메라에 가까움
  const l1 = Math.max(0, nx * S3_L1[0] + ny * S3_L1[1] + nz * S3_L1[2]),
        l2 = Math.max(0, nx * S3_L2[0] + ny * S3_L2[1] + nz * S3_L2[2]),
        h  = Math.max(0, nx * S3_H[0] + ny * S3_H[1] + nz * S3_H[2]);
  f.shade = .3 + l1 * .78 + l2 * .26;
  f.spec = Math.pow(h, 34) * (kind ? 1.2 : 1);
  f.rim = Math.pow(1 - nv, 3) * .5;
  f.li = li; f.kind = kind; f.u0 = u0; f.u1 = u1;
}
function quad(a, ka, b, kb, c, kc, d, kd){        // (구간,모서리) 4개로 Q 채우기
  const p = [a, ka, b, kb, c, kc, d, kd];
  for (let j = 0; j < 4; j++) { const k = p[j * 2], m = p[j * 2 + 1]; Q[j * 3] = G.X[k][m]; Q[j * 3 + 1] = G.Y[k][m]; Q[j * 3 + 2] = G.Z[k][m]; }
}
function buildFacets(layers, o, age, sp, tips){
  S3_N = 0; tips.length = 0;
  layers.forEach((L, li) => {
    for (let i = 0; i < L.n; i++) {
      stormPetal(L, li, i, o, age, sp);
      // 칼날: 구간마다 4면(위왼·위오른·아래왼·아래오른)
      for (let k = 0; k < 3; k++) {
        const px = (G.SX[k] + G.SX[k + 1]) / 2, py = (G.SY[k] + G.SY[k + 1]) / 2, pz = (G.SZ[k] + G.SZ[k + 1]) / 2;
        const defs = [[k, 0, k, 1, k + 1, 1, k + 1, 0], [k, 1, k, 2, k + 1, 2, k + 1, 1],
                      [k, 0, k, 3, k + 1, 3, k + 1, 0], [k, 3, k, 2, k + 1, 2, k + 1, 3]];
        for (const d of defs) {
          quad(d[0], d[1], d[2], d[3], d[4], d[5], d[6], d[7]);
          const cx = (Q[0] + Q[3] + Q[6] + Q[9]) / 4, cy = (Q[1] + Q[4] + Q[7] + Q[10]) / 4, cz = (Q[2] + Q[5] + Q[8] + Q[11]) / 4;
          addFacet(cx - px, cy - py, cz - pz, li, 0, S3_U[k], S3_U[k + 1]);
        }
      }
      // 가드(금빛 날밑): 앞/뒤 두 장 (카메라 쪽만 남음)
      const gw = L.w * L.len * S3_W[0] * 1.9, gt = L.t * L.len * .5, sd = G.sideW, nm = G.normW;
      for (const sg of [1, -1]) {
        const o0 = [G.bx + nm[0] * gt * sg, G.by + nm[1] * gt * sg, G.bz + nm[2] * gt * sg],
              o1 = [G.SX[0] + nm[0] * gt * sg, G.SY[0] + nm[1] * gt * sg, G.SZ[0] + nm[2] * gt * sg];
        const pts = [[o0, -1], [o0, 1], [o1, 1], [o1, -1]];
        pts.forEach(([b, w], j) => { Q[j * 3] = b[0] + sd[0] * gw * w; Q[j * 3 + 1] = b[1] + sd[1] * gw * w; Q[j * 3 + 2] = b[2] + sd[2] * gw * w; });
        addFacet(nm[0] * sg, nm[1] * sg, nm[2] * sg, li, 1, 0, 1);
      }
      if (L.rs !== undefined) tips.push({ li, yaw: G.yaw, rs: L.rs, r: Math.hypot(G.SX[3], G.SY[3]), z: G.SZ[3] });
    }
  });
}

/* ---------- 색 ---------- */
function bladeCss(L, u, f){
  const hot = s3clamp((u - .6) / .4, 0, 1), hh = hot * hot * .6;
  let r = L.c0[0] + (L.c1[0] - L.c0[0]) * u, g = L.c0[1] + (L.c1[1] - L.c0[1]) * u, b = L.c0[2] + (L.c1[2] - L.c0[2]) * u;
  r += (L.hot[0] - r) * hh; g += (L.hot[1] - g) * hh; b += (L.hot[2] - b) * hh;
  const k = f.shade + .2, sp = f.spec * 215, rm = f.rim * 140;
  return 'rgb(' + Math.min(255, (r * k + sp + rm) | 0) + ',' + Math.min(255, (g * k + sp + rm * .75) | 0) + ',' + Math.min(255, (b * k + sp + rm * .65) | 0) + ')';
}
function guardCss(f){
  const k = f.shade + .15, sp = f.spec * 200;
  return 'rgb(' + Math.min(255, (217 * k + sp) | 0) + ',' + Math.min(255, (176 * k + sp) | 0) + ',' + Math.min(255, (86 * k + sp * .8) | 0) + ')';
}

/* ---------- 바닥 (장판 · 그림자 · 마법진) ---------- */
function drawStormFloor(cx, cy){
  if (storm.left <= 0) return;
  const k = Math.min(1, storm.age / .45), ease = 1 - Math.pow(1 - k, 3), fade = Math.min(1, storm.left / .5);
  const R = storm.tier.radius * ease;
  if (R < 4) return;
  const sp = storm.spin, TAU = S3_TAU;
  ctx.save();
  ctx.translate(storm.x - cx, storm.y - cy);
  ctx.globalAlpha = fade;

  // 붉은 장판
  const gl = ctx.createRadialGradient(0, 0, 4, 0, 0, R);
  gl.addColorStop(0, 'rgba(255,70,40,.40)'); gl.addColorStop(.55, 'rgba(200,20,20,.20)'); gl.addColorStop(1, 'rgba(120,0,0,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.fill();

  // 꽃잎 그림자: 땅에 드리운 칼날 모양을 한 번에 채워서 겹쳐도 진해지지 않음
  if (R > 14) {
    const o = stormOpen(), layers = stormLayers(R);
    ctx.beginPath();
    const poly = [];
    layers.forEach((L, li) => {
      for (let i = 0; i < L.n; i++) {
        stormPetal(L, li, i, o, storm.age, sp);
        poly.length = 0;
        for (let q = 0; q < 4; q++) poly.push([G.X[q][0] + G.Z[q][0] * .3, G.Y[q][0] + G.Z[q][0] * .18]);
        for (let q = 3; q >= 0; q--) poly.push([G.X[q][2] + G.Z[q][2] * .3, G.Y[q][2] + G.Z[q][2] * .18]);
        let area = 0;
        for (let q = 0; q < poly.length; q++) { const a = poly[q], b = poly[(q + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }
        if (area < 0) poly.reverse();
        poly.forEach((p, q) => q ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.closePath();
      }
    });
    ctx.fillStyle = 'rgba(28,0,6,.34)'; ctx.fill('nonzero');
  }

  // 갈라진 땅 (어두운 금 + 틈새로 새는 붉은 빛)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9 + .3, j1 = Math.sin(i * 12.9898) * .12, j2 = Math.sin(i * 78.233) * .14;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * R * .14, Math.sin(a) * R * .14);
    ctx.lineTo(Math.cos(a + j1) * R * .38, Math.sin(a + j1) * R * .38);
    ctx.lineTo(Math.cos(a - j2) * R * .62, Math.sin(a - j2) * R * .62);
    ctx.lineTo(Math.cos(a + j1 * .6) * R * .86, Math.sin(a + j1 * .6) * R * .86);
    ctx.strokeStyle = 'rgba(25,4,4,.8)'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,90,50,.55)'; ctx.lineWidth = 1; ctx.stroke();
  }

  // 회전하는 마법진 별 ({8/3} 별모양)
  ctx.save(); ctx.rotate(-sp * .5);
  ctx.strokeStyle = 'rgba(255,90,60,.55)'; ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const a = ((i * 3) % 8) * TAU / 8, px = Math.cos(a) * R * .6, py = Math.sin(a) * R * .6;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.stroke(); ctx.restore();

  // 고리들
  ctx.strokeStyle = 'rgba(255,215,190,.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,80,55,.85)'; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -sp * 30;
  ctx.beginPath(); ctx.arc(0, 0, R * .92, 0, 6.3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,170,120,.5)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 7]); ctx.lineDashOffset = sp * 24;
  ctx.beginPath(); ctx.arc(0, 0, R * .62, 0, 6.3); ctx.stroke();
  ctx.setLineDash([]);

  // 바깥 눈금 (천천히 회전)
  ctx.save(); ctx.rotate(sp * .4);
  ctx.strokeStyle = 'rgba(255,140,100,.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 24; i++) {
    const a = i * TAU / 24, c = Math.cos(a), s = Math.sin(a), e = i % 3 ? 1.06 : 1.12;
    ctx.moveTo(c * R * 1.01, s * R * 1.01); ctx.lineTo(c * R * e, s * R * e);
  }
  ctx.stroke(); ctx.restore();

  // 중심에서 퍼지는 파동
  const pt = (storm.age * 1.6) % 1;
  ctx.globalAlpha = fade * (1 - pt) * .6;
  ctx.strokeStyle = 'rgba(255,120,80,1)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, R * pt, 0, 6.3); ctx.stroke();

  // 발동 순간의 충격파
  if (k < 1) {
    ctx.globalAlpha = fade * (1 - k);
    ctx.strokeStyle = 'rgba(255,235,210,.9)'; ctx.lineWidth = 4 + 6 * (1 - k);
    ctx.beginPath(); ctx.arc(0, 0, R * 1.04, 0, 6.3); ctx.stroke();
  }
  ctx.restore();
}

/* ---------- 본체: 3D 칼날 연꽃 ---------- */
const S3_TIPS = [], S3_PT = { X: 0, Y: 0, Z: 0 };
const S3_RINGS = [
  { r: 32, tx: 1.15, z0: 0,   rs: 1.7,  col: '255,214,140' },
  { r: 45, tx: .7,   z0: 2.1, rs: -1.3, col: '255,120,100' },
  { r: 60, tx: 1.45, z0: 4.2, rs: .9,   col: '255,240,220' },
];
function ringPoint(rg, phi, age, sp, zc){            // 기울어진 채 도는 3D 고리 위의 한 점
  const tx = rg.tx + Math.sin(age * 1.7 + rg.z0) * .22, rz = rg.z0 + sp * rg.rs * .5;
  const x = rg.r * Math.cos(phi), y0 = rg.r * Math.sin(phi), y = y0 * Math.cos(tx), z = y0 * Math.sin(tx);
  S3_PT.X = x * Math.cos(rz) - y * Math.sin(rz); S3_PT.Y = x * Math.sin(rz) + y * Math.cos(rz); S3_PT.Z = zc + z;
}
const glowDot = (x, y, r, rgb, a) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
};

// pass 0 = 꽃 뒤쪽(먼) 장식, pass 1 = 꽃 앞쪽(가까운) 장식  — 중심면보다 깊이가 작으면 뒤, 크면 앞
function stormDecor(pass, R, o, fade, zc, keyC, layers){
  const age = storm.age, sp = storm.spin, TAU = S3_TAU;
  const isFront = (key) => (key >= keyC) === (pass === 1);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';

  if (pass === 0) {      // 빛기둥 + 뒤쪽 후광
    const top = s3y(0, zc + 200), base = s3y(0, 0), pw = 30 * (.6 + .4 * o);
    const pg = ctx.createLinearGradient(0, base, 0, top);
    pg.addColorStop(0, 'rgba(255,70,40,' + (.38 * fade) + ')'); pg.addColorStop(.5, 'rgba(255,110,70,' + (.16 * fade) + ')'); pg.addColorStop(1, 'rgba(255,160,120,0)');
    ctx.fillStyle = pg; ctx.beginPath();
    ctx.moveTo(-pw, base); ctx.lineTo(-pw * .25, top); ctx.lineTo(pw * .25, top); ctx.lineTo(pw, base); ctx.closePath(); ctx.fill();
    glowDot(0, s3y(0, zc), 78 + Math.sin(age * 6) * 5, '255,70,50', .5 * fade);
  }

  // 회전 궤적: 바깥 세 겹 칼끝이 남기는 빛의 꼬리
  for (const t of S3_TIPS) {
    if (t.li > 2) continue;
    const N = 22, step = .024 * Math.sign(t.rs) * Math.min(1.5, Math.abs(t.rs) * .6 + .4);   // 꼬리 길이는 칼끝 간격보다 짧게
    let px = 0, py = 0, pk = 0;
    for (let j = 0; j <= N; j++) {
      const a = t.yaw - j * step, X = t.r * Math.cos(a), Y = t.r * Math.sin(a), x = s3x(X, t.z), y = s3y(Y, t.z), key = Y * S3_K + t.z;
      if (j && isFront((key + pk) / 2)) {
        const q = 1 - j / N;
        ctx.strokeStyle = t.li ? 'rgba(255,170,90,' + (q * q * .8 * fade) + ')' : 'rgba(255,100,125,' + (q * q * .95 * fade) + ')';
        ctx.lineWidth = (t.li ? 4.4 : 7) * q + .5;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      }
      px = x; py = y; pk = key;
    }
  }

  // 코어를 감싸는 자이로 고리 3개 (서로 다른 축으로 기울어져 회전)
  S3_RINGS.forEach((rg, gi) => {
    const NS = 44;
    let px = 0, py = 0, pk = 0;
    for (let j = 0; j <= NS; j++) {
      ringPoint(rg, j * TAU / NS, age, sp, zc);
      const x = s3x(S3_PT.X, S3_PT.Z), y = s3y(S3_PT.Y, S3_PT.Z), key = S3_PT.Y * S3_K + S3_PT.Z;
      if (j && isFront((key + pk) / 2)) {
        const fr = (key + pk) / 2 >= keyC;
        ctx.strokeStyle = 'rgba(' + rg.col + ',' + ((fr ? .8 : .32) * fade * o) + ')'; ctx.lineWidth = fr ? 1.7 : 1.1;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      }
      px = x; py = y; pk = key;
    }
    const phi = age * 3.4 * Math.sign(rg.rs) + gi * 2.1;       // 고리를 따라 도는 빛구슬
    ringPoint(rg, phi, age, sp, zc);
    if (isFront(S3_PT.Y * S3_K + S3_PT.Z)) glowDot(s3x(S3_PT.X, S3_PT.Z), s3y(S3_PT.Y, S3_PT.Z), 9, rg.col, .95 * fade * o);
  });

  // 소용돌이 불씨: 아래에서 위로, 안으로 모였다 퍼지며 상승
  const emberN = 34 + (storm.tier.lv - 1) * 10, petalN = 14 + (storm.tier.lv - 1) * 4;   // 단계가 오를수록 불씨·꽃잎 조각이 늘어남
  for (let j = 0; j < emberN; j++) {
    const f = (j * .381 + age * .42) % 1, a = j * 2.399 + sp * (.4 + .6 * f);
    const r = 20 + (R * .85 - 20) * Math.sin(f * Math.PI), z = 8 + f * 160;
    const X = r * Math.cos(a), Y = r * Math.sin(a);
    if (!isFront(Y * S3_K + z)) continue;
    glowDot(s3x(X, z), s3y(Y, z), 2.4 + (j % 3) * 1.1, j % 3 ? '255,150,80' : '255,225,150', Math.sin(f * Math.PI) * .95 * fade);
  }

  // 흩날리는 꽃잎 조각: 위에서 빙글빙글 떨어짐
  for (let j = 0; j < petalN; j++) {
    const f = (j * .277 + age * .3) % 1, a = j * 1.7 + sp * .5 + f * 2.2, r = R * (.4 + .6 * f), z = 150 * (1 - f) + 4;
    const X = r * Math.cos(a), Y = r * Math.sin(a);
    if (!isFront(Y * S3_K + z)) continue;
    const x = s3x(X, z), y = s3y(Y, z), rot = age * 3 + j, sz = 4.5 + (j % 3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, Math.abs(Math.cos(age * 4 + j)) * .8 + .2);
    ctx.fillStyle = 'rgba(' + (j % 2 ? '255,120,130' : '255,190,110') + ',' + (Math.sin(f * Math.PI) * .85 * fade) + ')';
    ctx.beginPath(); ctx.moveTo(0, -sz); ctx.quadraticCurveTo(sz * .8, 0, 0, sz); ctx.quadraticCurveTo(-sz * .8, 0, 0, -sz); ctx.fill();
    ctx.restore();
  }

  if (pass === 1) {      // 바깥 칼끝의 별빛 반짝임
    for (const t of S3_TIPS) {
      if (t.li !== 0) continue;
      const X = t.r * Math.cos(t.yaw), Y = t.r * Math.sin(t.yaw), x = s3x(X, t.z), y = s3y(Y, t.z);
      const tw = .55 + .45 * Math.sin(age * 9 + t.yaw * 3), sz = 7 + 7 * tw;
      glowDot(x, y, 10, '255,235,225', .8 * fade);
      ctx.strokeStyle = 'rgba(255,245,235,' + (.8 * fade * tw) + ')'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - sz, y); ctx.lineTo(x + sz, y); ctx.moveTo(x, y - sz); ctx.lineTo(x, y + sz); ctx.stroke();
    }
    // 코어의 뜨거운 중심 (꽃잎 위로 번지는 빛)
    const cy = s3y(0, zc), pulse = 1 + Math.sin(age * 18) * .08, cr = (24 + 30 * (1 - Math.min(1, age / .45))) * pulse;
    glowDot(0, cy, cr * 1.9, '255,90,60', .55 * fade);
    glowDot(0, cy, cr, '255,190,130', .85 * fade);
    glowDot(0, cy, cr * .5, '255,255,245', .95 * fade);
    ctx.save(); ctx.translate(0, cy); ctx.rotate(sp * 2.2); ctx.fillStyle = 'rgba(255,235,215,' + (.8 * fade) + ')';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(-2.4, 0); ctx.lineTo(0, -cr * 1.25); ctx.lineTo(2.4, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawStorm(cx, cy){
  if (storm.left <= 0) return;
  const k = Math.min(1, storm.age / .45), ease = 1 - Math.pow(1 - k, 3), fade = Math.min(1, storm.left / .5);
  const R = storm.tier.radius * ease;
  if (R < 12) return;
  const o = stormOpen(), layers = stormLayers(R), zc = 52 + 6 * Math.sin(storm.age * 2.6), keyC = zc;

  buildFacets(layers, o, storm.age, storm.spin, S3_TIPS);
  const vis = S3_LIST.slice(0, S3_N).sort((a, b) => a.d - b.d);       // 먼 면부터 → 가까운 면 순

  ctx.save();
  ctx.translate(storm.x - cx, storm.y - cy);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  ctx.globalAlpha = 1;
  stormDecor(0, R, o, fade, zc, keyC, layers);

  ctx.globalAlpha = fade;
  for (const f of vis) {
    const L = layers[f.li];
    ctx.beginPath();
    ctx.moveTo(f.sx[0], f.sy[0]); ctx.lineTo(f.sx[1], f.sy[1]); ctx.lineTo(f.sx[2], f.sy[2]); ctx.lineTo(f.sx[3], f.sy[3]); ctx.closePath();
    if (f.kind) ctx.fillStyle = guardCss(f);
    else {
      const ax = (f.sx[0] + f.sx[1]) / 2, ay = (f.sy[0] + f.sy[1]) / 2, bx = (f.sx[3] + f.sx[2]) / 2, by = (f.sy[3] + f.sy[2]) / 2;
      if (Math.abs(bx - ax) + Math.abs(by - ay) < .8) ctx.fillStyle = bladeCss(L, (f.u0 + f.u1) / 2, f);
      else {
        const g = ctx.createLinearGradient(ax, ay, bx, by);
        g.addColorStop(0, bladeCss(L, f.u0, f)); g.addColorStop(1, bladeCss(L, f.u1, f));
        ctx.fillStyle = g;
      }
    }
    ctx.fill();
    ctx.strokeStyle = f.kind ? 'rgba(255,240,190,.55)' : 'rgba(255,218,200,' + (.2 + f.spec * .5 + f.rim * .4) + ')';
    ctx.lineWidth = f.kind ? .8 : .7; ctx.stroke();
  }

  ctx.globalAlpha = 1;
  stormDecor(1, R, o, fade, zc, keyC, layers);
  ctx.restore();
}
