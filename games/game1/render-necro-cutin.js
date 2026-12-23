/* ==============================================================
   render-necro-cutin.js — 네크로맨서 「헬 게이트」 스킬 컷인 (보스 체력바 바로 아래)
   · 헬 게이트 마법진 카운트다운이 시작되는 순간(necro.js updateHellGate → necroCutinStart) 체력바 밑으로 붉은 눈 일러스트 띠가 사선으로 펼쳐졌다가 접힘.
   · 그림: portraits/boss/necromancer-redeye.png (config-necro.js NECROMANCER.hellgate.cutin.src — 같은 이름으로 덮어쓰면 바뀜)
   · 그리는 것만 담당(게임 규칙 없음). main.js 가 drawBossHud 다음에 drawNecroCutin() 을 부름. render-bosshud.js 뒤에 로드.
   ★ 크기 · 시간은 config-necro.js NECROMANCER.hellgate.cutin 값만 고치면 됨.
   ============================================================== */
"use strict";

const necroCutin = { t0: -1e9, img: null };

function necroCutinStart(over){   // necro.js updateHellGate 가 부름
  const C = NECROMANCER.hellgate.cutin; if (!C || !C.on) return;
  necroCutin.t0 = performance.now(); necroCutin.over = over || null;
  if (!necroCutin.img) { necroCutin.img = new Image(); necroCutin.img.src = ((typeof PORTRAIT !== 'undefined' && PORTRAIT.bossDir) || 'portraits/boss').replace(/\/+$/, '') + '/' + C.src; }
}
// 시작 전에 미리 읽어 두기 (처음 쓸 때 그림이 늦게 뜨지 않도록)
if (typeof NECROMANCER !== 'undefined' && NECROMANCER.hellgate.cutin && NECROMANCER.hellgate.cutin.on) {
  necroCutin.img = new Image();
  necroCutin.img.src = ((typeof PORTRAIT !== 'undefined' && PORTRAIT.bossDir) || 'portraits/boss').replace(/\/+$/, '') + '/' + NECROMANCER.hellgate.cutin.src;
}

const ncEase = (x) => 1 - Math.pow(1 - hgClamp(x), 3);          // 빠르게 시작해 천천히 멈춤
const ncIn = (x) => hgClamp(x) * hgClamp(x) * (3 - 2 * hgClamp(x));

/* ---------- 눈에서 번지는 붉은 빛 (화면 전체) ----------
   spread : 눈에서 화면 끝까지 번지는 시간(초)   hold : 다 번진 뒤 남는 진하기(싸움이 보이도록 옅게)
   front=false: 띠 아래(화면 전체)   front=true: 띠 위에 눈의 섬광 */
const NECRO_EYE_GLOW = { on: true, spread: 1.3, hold: .35 };
function drawNecroEyeGlow(x, y, t, alpha, front){
  const G = NECRO_EYE_GLOW; if (!G.on || alpha <= .01) return;
  const pulse = .5 + .5 * Math.sin(t * 7);
  ctx.save(); ctx.globalAlpha = alpha;
  if (front) {   // 눈의 섬광 + 가로 빛줄기
    ctx.globalCompositeOperation = 'lighter';
    const r = 34 + 10 * pulse, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,225,210,.9)'); g.addColorStop(.3, 'rgba(255,40,30,.6)'); g.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = 'rgba(255,60,50,' + (.35 + .25 * pulse) + ')'; ctx.fillRect(x - r * 5, y - 1, r * 10, 2);
  } else {
    const far = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)), u = ncEase(t / G.spread), R = Math.max(1, far * 1.25 * u);
    const s = t < G.spread ? 1 : Math.max(G.hold, 1 - (t - G.spread) * .5) + .08 * pulse;   // 번질 때는 진하게, 그 뒤엔 은은하게 맥동
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, 'rgba(255,50,35,' + .75 * s + ')'); g.addColorStop(.35, 'rgba(220,10,20,' + .45 * s + ')'); g.addColorStop(.8, 'rgba(170,0,12,' + .32 * s + ')'); g.addColorStop(1, 'rgba(150,0,10,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    if (t < G.spread) { ctx.strokeStyle = 'rgba(255,90,70,' + .7 * (1 - u) + ')'; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(x, y, R * .82, 0, 6.2832); ctx.stroke(); }   // 퍼져 나가는 앞머리
  }
  ctx.restore();
}

function drawNecroCutin(){
  const C = Object.assign({}, NECROMANCER.hellgate.cutin, necroCutin.over); if (!C || !C.on) return;
  const now = performance.now(), t = (now - necroCutin.t0) / 1000, total = C.inSec + C.hold + C.outSec;
  if (t < 0 || t > total || bossHud.a < .02) return;
  const im = necroCutin.img, ready = im && im.complete && im.naturalWidth;

  const { P, W, x0, bottom, s } = bossHudLayout();
  const H = Math.round(C.h * s), skew = Math.round(H * .32), y = Math.round(bottom - (1 - bossHud.a) * BOSS_HUD.slide + C.gap);
  const open = t < C.inSec ? ncEase(t / C.inSec) : (t > C.inSec + C.hold ? 1 - ncIn((t - C.inSec - C.hold) / C.outSec) : 1);   // 0 → 1 → 0 (펼침 · 접힘)
  if (open < .01) return;
  const a = bossHud.a, cx = x0 + W / 2, bw = W * open, left = cx - bw / 2, right = cx + bw / 2, pulse = .5 + .5 * Math.sin(now / 90);
  const poly = () => { ctx.beginPath(); ctx.moveTo(left + skew, y); ctx.lineTo(right, y); ctx.lineTo(right - skew, y + H); ctx.lineTo(left, y + H); ctx.closePath(); };

  // 컷인 그림의 빛나는 눈이 화면에서 놓이는 자리 → 거기서부터 붉은 빛이 화면 전체로 번짐
  const z = 1.18 - .18 * ncEase(t / (C.inSec + C.hold)) + (t > C.inSec + C.hold ? .05 * ncIn((t - C.inSec - C.hold) / C.outSec) : 0);
  let crop = null, eyeX = cx, eyeY = y + H * .5;
  if (ready) {
    const iw = im.naturalWidth, ih = im.naturalHeight, ex = iw * C.eye[0], ey = ih * C.eye[1];
    let sw = iw / z, sh = sw * H / Math.max(1, W);          // 띠 비율(가로로 긴)에 맞춰 눈을 중심으로 자름
    if (sh > ih) { sh = ih; sw = sh * W / H; }
    const sx = hgClamp(ex - sw / 2 - (t < C.inSec ? (1 - open) * sw * .08 : 0), 0, iw - sw), sy = hgClamp(ey - sh / 2, 0, ih - sh);
    crop = [sx, sy, sw, sh];
    eyeX = left + (ex - sx) / sw * bw; eyeY = y + (ey - sy) / sh * H;
  }
  const out = t > C.inSec + C.hold ? 1 - ncIn((t - C.inSec - C.hold) / C.outSec) : 1;   // 컷인이 접힐 때 같이 사라짐
  drawNecroEyeGlow(eyeX, eyeY, t, a * out, false);

  ctx.save();
  ctx.globalAlpha = a;
  // 붉은 후광
  ctx.shadowColor = 'rgba(255,40,40,' + (.55 + .25 * pulse) + ')'; ctx.shadowBlur = 26 * s;
  poly(); ctx.fillStyle = '#12060a'; ctx.fill(); ctx.shadowBlur = 0;
  // 그림 (눈이 가운데보다 약간 오른쪽 — 천천히 다가오는 줌)
  poly(); ctx.save(); ctx.clip();
  if (crop) {
    ctx.drawImage(im, crop[0], crop[1], crop[2], crop[3], left, y, bw, H);
  } else { ctx.fillStyle = '#3a0b10'; ctx.fillRect(left, y, bw, H); }
  // 붉은 색조 + 가장자리 어둡게 (글자가 읽히도록 오른쪽을 더 어둡게)
  const g = ctx.createLinearGradient(left, 0, right, 0); g.addColorStop(0, 'rgba(10,0,4,.55)'); g.addColorStop(.3, 'rgba(10,0,4,0)'); g.addColorStop(.62, 'rgba(10,0,4,.1)'); g.addColorStop(1, 'rgba(10,0,4,.82)');
  ctx.fillStyle = g; ctx.fillRect(left, y, bw, H);
  // 눈이 번쩍이는 속도선
  if (ready && open > .5) {
    const ex = left + bw * .5, ey = y + H * .5; ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + now / 2400, len = (60 + 70 * ((i * 37) % 7) / 7) * s * (.7 + .3 * pulse);
      ctx.strokeStyle = 'rgba(255,70,50,.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex + Math.cos(ang) * 24 * s, ey + Math.sin(ang) * 10 * s); ctx.lineTo(ex + Math.cos(ang) * len, ey + Math.sin(ang) * len * .35); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // 시작 번쩍임
  if (t < .22) { ctx.fillStyle = 'rgba(255,230,220,' + (.7 * (1 - t / .22)) + ')'; ctx.fillRect(left, y, bw, H); }
  ctx.restore();

  // 테두리: 금색 윤곽 + 붉은 안쪽선
  poly(); ctx.strokeStyle = 'rgba(224,180,90,.95)'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.save(); ctx.translate(0, 0); ctx.beginPath(); ctx.moveTo(left + skew + 5, y + 4); ctx.lineTo(right - 3, y + 4); ctx.lineTo(right - skew - 3, y + H - 4); ctx.lineTo(left + 3, y + H - 4); ctx.closePath();
  ctx.strokeStyle = 'rgba(255,70,60,' + (.35 + .3 * pulse) + ')'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();

  // 스킬 이름 (오른쪽에서 밀려 들어옴)
  const tx = ncEase((t - .12) / .35), fs = Math.round(Math.max(22, 40 * s));
  if (tx > .01 && open > .7) {
    ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.lineJoin = 'round';
    const rx = right - skew - 18 * s + (1 - tx) * 120 * s, cy = y + H * .46;
    ctx.globalAlpha = a * tx;
    ctx.font = '800 ' + fs + 'px Hahmlet, serif';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(10,0,4,.95)'; ctx.shadowColor = 'rgba(255,40,40,.9)'; ctx.shadowBlur = 14;
    ctx.strokeText(C.title || NECROMANCER.hellgate.name, rx, cy); ctx.fillStyle = '#ffe9d0'; ctx.fillText(C.title || NECROMANCER.hellgate.name, rx, cy); ctx.shadowBlur = 0;
    ctx.font = '600 ' + Math.round(Math.max(11, 14 * s)) + 'px Pretendard, sans-serif';
    ctx.fillStyle = 'rgba(255,140,120,.95)'; ctx.fillText(C.sub, rx, y + H * .46 + fs * .72);
  }
  ctx.restore();
  drawNecroEyeGlow(eyeX, eyeY, t, a * out * (open > .9 ? 1 : 0), true);
}
