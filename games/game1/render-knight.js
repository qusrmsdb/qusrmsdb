/* ==============================================================
   render-knight.js — 기사 그림: 원본 일러스트를 부위별로 자른 조각(knight-art-data.js)에 관절을 붙여 움직임
   전역은 KnightArt 하나.

   KnightArt.draw(ctx, footX, footY, scale, opts)
     footX, footY : 발 사이 바닥 지점 · scale : 1 = 원본 좌표(864×1152, 키 약 1050)
     opts.flip(왼쪽 보기) · opts.move(0~1 이동 세기) · opts.run(0 걷기 ~ 1 뛰기) · opts.phase(걸음 주기 0~1)
     opts.time(ms) · opts.swing(0~1 공격 진행도, 아니면 -1) · opts.side(1 내려베기 / -1 올려베기)
     opts.from(직전 베기에서 이어 벨 때 {side, r}) · opts.recover(0~1 베기 뒤 복귀) · opts.recoverSide
     opts.stream(0~1 망토·머리카락용 — 뛰기 세기를 늦게 따라감, 없으면 run)
     opts.res(화면 배율) · opts.glow(장착 무기 색, 없으면 null) · opts.lite(저사양: 망토 펄럭임 생략)
   다리 = 허벅지 · 정강이(장화) · 발 3조각. 발 위치를 먼저 정하고 무릎 각도를 거꾸로 계산(2관절 IK)해서
   두 다리가 앞뒤로 교차하며 걷는다. 뒤쪽 다리는 어둡게 그려 깊이감을 준다.
   ============================================================== */
"use strict";

const KnightArt = (() => {
  const FOOT = { x: 455, y: 1085 };

  /* ★ 걸음 설정 — walk(기본 이동 = 가벼운 조깅)와 run(대쉬). run 값(0~1)에 따라 두 설정 사이를 섞는다.
     길이 단위는 원본 그림 좌표(키 약 1050). 게임 px = 값 × KNIGHT_H / 1050.
     cycle: 한 주기(두 발)에 몸이 이동하는 거리 · duty: 한 발이 땅에 붙어 있는 비율
     → 딛는 동안 발이 움직이는 길이 = cycle × duty 로 자동 계산되므로 발이 미끄러지지 않는다.
     front: 발을 디딜 때 발바닥이 엉덩이보다 앞선 거리 · hipH: 발목에서 엉덩이까지 높이(작을수록 낮은 자세)
     bob: 엉덩이 상하 · lean: 상체 숙임(rad) · arm: 팔 흔들기 · cape / tail: 망토·머리 뒤로 젖힘(rad)
     off: 발 떼는 순간 발 기울기 · swing: 공중 발 궤적 [발목 x, 땅에서 높이, 발 기울기] (주기의 20·45·70·88% 지점) */
  const GAIT = {
    walk: { cycle: 1020, duty: .40, front: 200, hipH: 386, bob: -7, lean: .035, arm: .17, cape: .08, tail: .08, off: .6,
            swing: [[-185, 40, .55], [-55, 30, .18], [75, 16, -.04], [160, 10, -.14]] },
    run:  { cycle: 2250, duty: .26, front: 280, hipH: 286, bob: 24, lean: .54, arm: .28, cape: .17, tail: .26, off: 1.15,
            swing: [[-385, 165, 1.3], [-135, 232, .85], [175, 198, .08], [292, 96, -.2]] }
  };
  /* ★ 대쉬 팔 흔들기 — 각도(도)는 화면 기준: 0 = 진행 방향, 90 = 아래, 180 = 뒤. [뒤로 흔든 끝, 앞으로 흔든 끝]
     sword: 검 든 팔(윗팔·아래팔) · blade: 검 날 각도(거의 정면, 흔들 때 살짝만 기움) · free: 빈손 팔
     검 팔과 빈손 팔은 서로 반대로, 다리와는 '앞에 나간 다리의 반대쪽 팔이 앞' 으로 맞물린다 */
  const RUN_ARM = {
    sword: { upper: [134, 46], fore: [44, -6] },
    blade: [3, -11],
    free:  { upper: [188, 60], fore: [150, -12] }
  };
  const mix = (a, b, t) => a + (b - a) * t;
  const mixAny = (a, b, t) => Array.isArray(a) ? a.map((v, i) => mixAny(v, b[i], t)) : mix(a, b, t);
  const gaitOf = (run) => { const o = {}; for (const k in GAIT.walk) o[k] = mixAny(GAIT.walk[k], GAIT.run[k], run); return o; };

  /* 원본 그림에서의 관절 위치 */
  const HIP = [530, 625], KNEE = [537, 805], ANKLE = [543, 1008];
  const THIGH = Math.hypot(KNEE[0] - HIP[0], KNEE[1] - HIP[1]), SHIN = Math.hypot(ANKLE[0] - KNEE[0], ANKLE[1] - KNEE[1]);
  const THIGH_A = Math.atan2(KNEE[1] - HIP[1], KNEE[0] - HIP[0]), SHIN_A = Math.atan2(ANKLE[1] - KNEE[1], ANKLE[0] - KNEE[0]);
  const STRETCH = 1.1;                       // 움직일 때 다리를 조금 늘려 보폭 확보
  const L1 = THIGH * STRETCH, L2 = SHIN * STRETCH;
  // 뒤쪽 다리 → 앞쪽 다리 순서로 그림. x: 이동 중 엉덩이 · ground: 발목 높이 · idle*: 서 있는 원본 자세
  const LEGS = [{ x: 505, ground: 1018, offset: .5, shade: true,  idleHip: [530, 632], idleAnkle: [543, 1008] },
                { x: 480, ground: 1032, offset: 0,  shade: false, idleHip: [440, 650], idleAnkle: [335, 1036] }];
  const HIP_Y = 650, GROUND = 1025;
  const BALL = [55, 52];                     // 발목 → 발 앞꿈치(땅을 딛는 점)

  /* ---------- 그림 불러오기 ---------- */
  const imgs = {};
  let pending = 0;
  for (const [name, p] of Object.entries(KNIGHT_PARTS)) {
    const img = new Image(); pending++;
    img.onload = () => { pending--; }; img.src = p[4];
    imgs[name] = img;
  }

  /* ---------- 화면 크기에 맞춰 미리 줄여 둠 (절반씩 줄여야 작은 크기에서도 선명) ---------- */
  const cache = new Map();
  function shrink(img, w, h){
    let src = img, sw = img.width, sh = img.height;
    for (;;) {
      const nw = Math.max(w, Math.ceil(sw / 2)), nh = Math.max(h, Math.ceil(sh / 2));
      const cv = document.createElement('canvas'); cv.width = nw; cv.height = nh;
      const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, nw, nh);
      src = cv; sw = nw; sh = nh;
      if (nw === w && nh === h) return cv;
    }
  }
  function sprites(res){
    const q = Math.min(1, Math.max(1, Math.ceil(res * 16)) / 16);
    let set = cache.get(q);
    if (set) return set;
    if (cache.size > 3) cache.clear();
    set = {};
    for (const [name, [x, y, w, h]] of Object.entries(KNIGHT_PARTS)) {
      const cv = shrink(imgs[name], Math.max(1, Math.round(w * q)), Math.max(1, Math.round(h * q)));
      set[name] = { cv, x, y, w, h };
    }
    set.thigh = buildThigh(set.thigh, q);
    set.shin = trimShin(set.shin, q);
    buildRig(set, q);
    for (const name of ['thigh', 'shin', 'foot', 'upper', 'fore', 'open', 'fist']) {
      const { cv, x, y, w, h } = set[name];      // 뒤쪽 다리·팔용 어두운 조각
        const d = document.createElement('canvas'); d.width = cv.width; d.height = cv.height;
        const g = d.getContext('2d'); g.drawImage(cv, 0, 0);
        g.globalCompositeOperation = 'source-atop'; g.fillStyle = /^(thigh|shin|foot)$/.test(name) ? 'rgba(6,8,20,.42)' : 'rgba(6,8,20,.2)'; g.fillRect(0, 0, d.width, d.height);
        set[name + 'Far'] = { cv: d, x, y, w, h };
    }
    cache.set(q, set);
    return set;
  }

  /* 옆으로 걷기용 허벅지: 원본 바지 질감을 앞뒤가 매끈한 허벅지 모양으로 다시 오려냄 */
  function buildThigh(src, q){
    const x = HIP[0] - 70, y = HIP[1] - 55, w = 140, h = KNEE[1] - y + 45;
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * q)); cv.height = Math.max(1, Math.round(h * q));
    const g = cv.getContext('2d'); g.scale(cv.width / w, cv.height / h); g.translate(-x, -y);
    const path = () => {
      g.beginPath(); g.moveTo(HIP[0] - 52, HIP[1] - 15);
      g.quadraticCurveTo(HIP[0], HIP[1] - 62, HIP[0] + 50, HIP[1] - 12);
      g.quadraticCurveTo(HIP[0] + 58, HIP[1] + 80, KNEE[0] + 36, KNEE[1]);
      g.quadraticCurveTo(KNEE[0], KNEE[1] + 48, KNEE[0] - 35, KNEE[1]);
      g.quadraticCurveTo(HIP[0] - 58, HIP[1] + 90, HIP[0] - 52, HIP[1] - 15); g.closePath();
    };
    g.save(); path(); g.clip();
    g.fillStyle = '#463d34'; g.fillRect(x, y, w, h);
    const t = imgs.thigh, m = t.width * .24;                  // 원본 조각의 깨끗한 가운데 부분만 사용
    g.drawImage(t, m, 0, t.width - m * 1.6, t.height, HIP[0] - 60, HIP[1] - 55, 125, h);
    const sh = g.createLinearGradient(HIP[0] - 55, 0, HIP[0] + 55, 0);
    sh.addColorStop(0, 'rgba(10,8,8,.45)'); sh.addColorStop(.55, 'rgba(0,0,0,0)'); sh.addColorStop(.85, 'rgba(255,230,200,.10)'); sh.addColorStop(1, 'rgba(10,8,8,.25)');
    g.fillStyle = sh; g.fillRect(x, y, w, h);
    g.restore();
    path(); g.strokeStyle = '#1c1612'; g.lineWidth = 7; g.stroke();
    return { cv, x, y, w, h };
  }
  /* 정강이 조각 아래쪽에 섞인 발 조각을 잘라냄 (발은 따로 돌려야 하므로) */
  function trimShin(s, q){
    const cv = document.createElement('canvas'); cv.width = s.cv.width; cv.height = s.cv.height;
    const g = cv.getContext('2d'); g.drawImage(s.cv, 0, 0);
    g.scale(cv.width / s.w, cv.height / s.h); g.translate(-s.x, -s.y);
    g.globalCompositeOperation = 'destination-in'; g.beginPath();           // 윗부분은 둥근 무릎 모양만 남김
    g.arc(KNEE[0], KNEE[1] + 4, 37, Math.PI, 0); g.lineTo(KNEE[0] + 40, KNEE[1] + 40); g.lineTo(s.x + s.w, KNEE[1] + 55);
    g.lineTo(s.x + s.w, s.y + s.h); g.lineTo(s.x, s.y + s.h); g.lineTo(s.x, KNEE[1] + 55); g.lineTo(KNEE[0] - 40, KNEE[1] + 40); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath();
    g.moveTo(s.x, ANKLE[1] + 24); g.lineTo(ANKLE[0], ANKLE[1] + 6); g.lineTo(s.x + s.w, ANKLE[1] - 8);
    g.lineTo(s.x + s.w, s.y + s.h + 2); g.lineTo(s.x, s.y + s.h + 2); g.fill();
    return { cv, x: s.x, y: s.y, w: s.w, h: s.h };
  }

  /* ---------- 양손 베기 ----------
     원본 조각에서 윗팔·아래팔·주먹·검을 따로 오려, 검 자루 위치를 먼저 정하고 팔꿈치를 거꾸로 계산(IK)한다.
     좌표는 원본 그림 기준(오른쪽 보기). 팔 길이는 고정이라 늘어나거나 떨어지지 않는다. */
  const GEM = [688, 473], TH0 = -1.212, AX = [Math.cos(TH0), Math.sin(TH0)], NX = [-AX[1], AX[0]];   // 날밑 보석 · 원본 검 각도
  const UPPER = 138, FORE = 116;                        // 윗팔 · 아래팔(손목까지)
  const HAND_A = [-38, -96], HAND_B = 3;                // 자루 위 두 주먹 자리(날밑 기준, 검 축 방향) — 앞손, 뒷손
  const IDLE_SF = [562, 352], IDLE_SR = [352, 338], IDLE_RU = Math.atan2(140, -36), IDLE_RF = Math.atan2(108, -10);

  function cut(name, poly, q){                          // 원본 좌표의 다각형으로 오려냄
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * q)); cv.height = Math.max(1, Math.round(h * q));
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(cv.width / w, cv.height / h); g.translate(-x, -y);
    g.beginPath(); poly.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.clip();
    const [px, py, pw, ph] = KNIGHT_PARTS[name]; g.drawImage(imgs[name], px, py, pw, ph);
    return { cv, x, y, w, h };
  }
  const at = (a, b) => [GEM[0] + AX[0] * a + NX[0] * b, GEM[1] + AX[1] * a + NX[1] * b];      // 검 좌표 → 원본 좌표
  /* 검만 남기고, 두 손이 잡을 수 있게 자루를 늘려 다시 조립 */
  function buildSword(q){
    const x = 540, y = 75, w = 310, h = 600;
    const cv = document.createElement('canvas'); cv.width = Math.round(w * q); cv.height = Math.round(h * q);
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(cv.width / w, cv.height / h); g.translate(-x, -y);
    const [px, py, pw, ph] = KNIGHT_PARTS.armLow;
    const slice = (a0, a1, half, shift) => {
      g.save(); g.translate(AX[0] * shift, AX[1] * shift); g.beginPath();
      [at(a0, -half), at(a1, -half), at(a1, half), at(a0, half)].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
      g.closePath(); g.clip(); g.drawImage(imgs.armLow, px, py, pw, ph); g.restore();
    };
    for (let i = 3; i >= 0; i--) slice(-108, -78, 14, 78 - 18 - i * 29);   // 자루 감개를 이어 붙임
    slice(-160, -108, 34, -26);                                             // 자루 끝 장식
    slice(-19, 480, 90, 0);                                                 // 날 + 날밑
    g.globalCompositeOperation = 'destination-out'; g.beginPath();           // 날밑 옆에 딸려 온 원본 손 조각 지우기
    [at(-34, -38), at(-3, -48), at(-3, -100), at(-34, -100)].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.fill();
    return { cv, x, y, w, h };
  }
  function buildRig(set, q){
    set.sword = buildSword(q);
    set.upper = cut('armL', [[322,306],[358,305],[381,335],[381,385],[362,425],[345,470],[338,494],[310,502],[272,488],[284,448],[297,405],[293,388],[303,362],[312,325]], q);
    set.fore = cut('armL', [[269,490],[283,473],[312,476],[337,495],[327,530],[320,580],[313,603],[271,603],[266,540]], q);
    set.open = cut('armL', [[268,583],[316,583],[330,612],[336,650],[323,672],[290,668],[268,640],[263,612]], q);
    set.fist = cut('armLow', [[647,488],[660,478],[674,479],[690,488],[705,500],[705,522],[697,541],[682,546],[664,539],[650,528],[643,508]], q);
  }

  /* 비틀기 tw: -1 = 오른쪽으로 감음(준비) · 0 = 정면 · +1 = 왼쪽으로 다 돌아감(팔로스루)
     몸통은 높이별로 가로 폭·중심을 바꿔 돌아가는 것처럼 보이게 함. 어깨도 같은 식으로 옮기므로 몸에서 떨어지지 않는다 */
  const PIV = 470;
  const twistAt = (tw, amt) => ({ dx: -tw * amt, l: tw > 0 ? 1 - .34 * tw : 1 - .06 * tw, r: tw < 0 ? 1 + .34 * tw : 1 + .07 * tw });
  const warpX = (x, t) => PIV + t.dx + (x - PIV) * (x < PIV ? t.l : t.r);
  function shoulders(tw){
    const t = twistAt(tw, 40), c = Math.max(0, -tw), f = Math.max(0, tw);
    return { SF: [warpX(IDLE_SF[0], t) - 16 * c - 22 * f, IDLE_SF[1] - 12 * c + 16 * f],
             SR: [warpX(IDLE_SR[0], t) + 40 * c + 8 * f, IDLE_SR[1] + 8 * c - 10 * f] };
  }
  /* 키 자세: [진행도, 날밑x, y, 검 각도(도), 상체 기울기, 몸 앞뒤, 주저앉음, 앞발 내딛기, 비틀기, 검 원근(길이), 가속 방식]
     검 원근: 1보다 작으면 화면 안팎을 향함(짧게), 크면 보는 사람 쪽을 스치며 지남(길고 크게) */
  const KEYS = {
    1: [   // 내려베기: 오른쪽 위 → 몸 앞을 가로질러 → 왼쪽 아래
      [.20, 606, 262,  -54, -.09, -28, 14,   0,  -.85,  .92, 'out'],
      [.27, 596, 250,  -64, -.12, -36, 20,   8, -1,     .84, 'io'],
      [.36, 668, 300,  -24, -.02,  -6, 12,  60,  -.6,  1.06, 'in'],
      [.44, 660, 440,   34,  .09,  24, 18, 110,  .05,  1.2,  'lin'],
      [.50, 570, 525,   92,  .13,  30, 34, 135,  .5,    .80, 'lin'],
      [.55, 440, 598,  126,  .14,  34, 46, 140,  .82,  1.08, 'out'],
      [.65, 450, 592,  124,  .12,  28, 44, 140,  .80,  1.05, 'lin'],
      [.82, 420, 612,  130,  .10,  26, 40, 135, 1,      .84, 'out'],
      [1,   440, 594,  122,  .08,  20, 28, 105,  .85,   .86, 'io']],
    '-1': [ // 올려베기: 왼쪽 아래 → 같은 대각선을 거슬러 → 오른쪽 위
      [.20, 436, 572,  132,  .10,  -8, 34,   0,  .85,   .88, 'out'],
      [.27, 426, 588,  140,  .12, -14, 42,   8, 1,      .84, 'io'],
      [.36, 535, 545,   95,  .12,   0, 38,  70,  .5,    .80, 'in'],
      [.44, 662, 465,   36,  .08,  26, 24, 115, -.1,   1.2,  'lin'],
      [.55, 645, 300,  -42, -.03,  42, 10, 140, -.82,  1.06, 'out'],
      [.65, 642, 308,  -40, -.02,  38, 12, 140, -.80,  1.04, 'lin'],
      [.82, 612, 250,  -62, -.08,  30,  8, 130, -1,     .86, 'out'],
      [1,   622, 275,  -66, -.04,  22,  6,  95, -.8,    .90, 'io']]
  };
  const EASE = { out: t => 1 - (1 - t) * (1 - t), in: t => t * t * (.4 + .6 * t), io: t => t * t * (3 - 2 * t), lin: t => t };
  const unpack = (a) => {
    const tw = a[8], m = (tw + 1) / 2;
    return Object.assign({ G: [a[1], a[2]], th: a[3] * Math.PI / 180, lean: a[4], bx: a[5], drop: a[6], step: a[7], tw, len: a[9],
      PF: [mix(700, 600, m), mix(480, 660, m)], PR: [mix(450, 250, m), mix(480, 540, m)], g: 1 }, shoulders(tw));
  };
  const REST = { G: GEM, th: TH0, lean: 0, bx: 0, drop: 0, step: 0, tw: 0, len: 1, SF: IDLE_SF, SR: IDLE_SR, PF: [590, 600], PR: [280, 480], g: 0 };
  const blend = (a, b, t) => { const o = {}; for (const k in a) o[k] = mixAny(a[k], b[k], t); return o; };
  const recoverPose = (side, r) => blend(unpack(KEYS[side][KEYS[side].length - 1]), REST, EASE.io(Math.max(0, Math.min(1, r))));
  /* sw: 0~1 공격 중 · from: 직전 자세에서 이어 벨 때 {side, r} */
  function swingPose(sw, side, from){
    const K = KEYS[side];
    let a = from ? recoverPose(from.side, from.r) : REST, t0 = 0;
    for (const row of K) {
      if (sw <= row[0]) {
        const u = EASE[row[10]]((sw - t0) / (row[0] - t0)), p = blend(a, unpack(row), u);
        p.g = Math.max(a.g, Math.min(1, sw / .07));       // 뒷손이 자루로 가는 정도
        return p;
      }
      a = unpack(row); t0 = row[0];
    }
    return a;
  }

  const lerpAng = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  function elbowOf(S, W, pole){                          // 두 해 중 pole 에 가까운 팔꿈치
    const dx = W[0] - S[0], dy = W[1] - S[1], d = Math.max(Math.abs(UPPER - FORE) + 4, Math.min(UPPER + FORE - 2, Math.hypot(dx, dy)));
    const base = Math.atan2(dy, dx), bend = Math.acos(Math.max(-1, Math.min(1, (UPPER * UPPER + d * d - FORE * FORE) / (2 * UPPER * d))));
    const e = [-1, 1].map(s => [S[0] + Math.cos(base + s * bend) * UPPER, S[1] + Math.sin(base + s * bend) * UPPER]);
    const dist = (p) => Math.hypot(p[0] - pole[0], p[1] - pole[1]);
    return dist(e[0]) < dist(e[1]) ? e[0] : e[1];
  }
  /* 자세 → 실제 관절 위치. 손이 팔 길이보다 멀면 검을 몸 쪽으로 당긴다 */
  function solve(p){
    const u = [Math.cos(p.th), Math.sin(p.th)], n = [-u[1], u[0]];
    let G = p.G.slice(), hands;
    const hand = (i, S, pole) => {
      const C = [G[0] + u[0] * HAND_A[i] + n[0] * HAND_B, G[1] + u[1] * HAND_A[i] + n[1] * HAND_B];
      let flip = 1, W, E;
      for (let it = 0; it < 2; it++) {                    // 손목이 팔꿈치 쪽에 오도록 주먹을 뒤집음
        W = [C[0] - n[0] * 26 * flip - u[0] * 4, C[1] - n[1] * 26 * flip - u[1] * 4];
        E = elbowOf(S, W, pole);
        flip = (E[0] - C[0]) * n[0] + (E[1] - C[1]) * n[1] > 0 ? -1 : 1;
      }
      W = [C[0] - n[0] * 26 * flip - u[0] * 4, C[1] - n[1] * 26 * flip - u[1] * 4];
      return { S, E: elbowOf(S, W, pole), W, flip };
    };
    for (let it = 0; it < 5; it++) {
      hands = [hand(0, p.SF, p.PF), hand(1, p.SR, p.PR)];
      let moved = false;
      hands.forEach((h, i) => {
        if (i && p.g < 1) return;
        const dx = h.W[0] - h.S[0], dy = h.W[1] - h.S[1], d = Math.hypot(dx, dy), max = UPPER + FORE - 6;
        if (d > max) { G[0] -= dx * (1 - max / d); G[1] -= dy * (1 - max / d); moved = true; }
      });
      if (!moved) break;
    }
    const R = hands[1];
    if (p.g < 1) {                                        // 뒷손: 내려뜨린 자세 ↔ 자루 (각도로 섞어 길이 유지)
      const au = lerpAng(IDLE_RU, Math.atan2(R.E[1] - R.S[1], R.E[0] - R.S[0]), p.g), af = lerpAng(IDLE_RF, Math.atan2(R.W[1] - R.E[1], R.W[0] - R.E[0]), p.g);
      R.E = [R.S[0] + Math.cos(au) * UPPER, R.S[1] + Math.sin(au) * UPPER];
      R.W = [R.E[0] + Math.cos(af) * FORE, R.E[1] + Math.sin(af) * FORE];
    }
    return { G, u, n, F: hands[0], R, len: p.len, tw: p.tw };
  }

  /* 칼끝 궤적: 바로 앞 진행도들의 실제 칼 위치를 이어 만든 띠 */
  function drawTrail(ctx, sw, side, from, lite){
    if (sw < .28 || sw > .86) return;
    const head = Math.min(sw, .57), tail = Math.max(.25, Math.min(head - .03, sw - .19));
    const alpha = sw < .65 ? 1 : 1 - (sw - .65) / .21, N = lite ? 7 : 16;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const s = solve(swingPose(tail + (head - tail) * i / N, side, from)), f = i / N;
      const P = (len) => [s.G[0] + s.u[0] * len, s.G[1] + s.u[1] * len];
      const near = Math.max(0, Math.min(1, (s.len - .8) / .4)), tip = 428 * s.len;
      pts.push({ o: P(tip), m: P(tip - (80 + 200 * near) * f), c: P(tip - (30 + 75 * near) * f), f });
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const band = (key, color, al) => {
      for (let i = 0; i < N; i++) {
        const a = pts[i], b = pts[i + 1];
        ctx.fillStyle = 'rgba(' + color + ',' + (al * alpha * Math.pow(b.f, 1.5)).toFixed(3) + ')';
        ctx.beginPath(); ctx.moveTo(a.o[0], a.o[1]); ctx.lineTo(b.o[0], b.o[1]); ctx.lineTo(b[key][0], b[key][1]); ctx.lineTo(a[key][0], a[key][1]); ctx.fill();
      }
    };
    band('m', '80,150,255', .5); band('c', '225,240,255', .85);
    ctx.restore();
  }
  /* 타격 순간: 섬광 + 불꽃 */
  function drawImpact(ctx, sw, side, from, lite){
    if (sw < .53 || sw > .73) return;
    const s = solve(swingPose(.55, side, from)), x = s.G[0] + s.u[0] * 350 * s.len, y = s.G[1] + s.u[1] * 350 * s.len;
    const t = (sw - .53) / .2, a = 1 - t;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.translate(x, y);
    const star = (len, wid, rot, col) => { ctx.save(); ctx.rotate(rot); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(0, -wid); ctx.lineTo(len, 0); ctx.lineTo(0, wid); ctx.fill(); ctx.restore(); };
    const dir = Math.atan2(s.u[1], s.u[0]) + side * Math.PI / 2;                    // 칼이 나가는 방향
    star(150 * (.5 + a * .5), 26 * a, dir + Math.PI / 2, 'rgba(255,240,200,' + a + ')');
    star(105 * (.5 + a * .5), 18 * a, dir, 'rgba(255,200,110,' + a + ')');
    if (!lite) for (let i = 0; i < 11; i++) {
      const an = dir + ((i * .618) % 1 - .5) * 2.6, r0 = 35 + t * (110 + (i * 53 % 90)), len = 55 * a + 8;
      ctx.strokeStyle = 'rgba(255,' + (170 + i * 7) + ',90,' + a + ')'; ctx.lineWidth = 11 * a + 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); ctx.lineTo(Math.cos(an) * (r0 + len), Math.sin(an) * (r0 + len)); ctx.stroke();
    }
    ctx.restore();
  }
  /* 양손으로 검을 쥔 두 팔 */
  function drawArms(ctx, S, s, g, glow, head, rearBack, running){   // running: 대쉬 팔 — 빈손 팔(몸의 앞쪽 팔)을 밝게, 맨 위에   // rearBack: 뒤 윗팔은 몸통 뒤에서 이미 그림           // head: 머리 위를 지날 땐 팔을 머리 뒤로
    const put = (q) => ctx.drawImage(q.cv, q.x, q.y, q.w, q.h);
    const piece = (q, from, to, a0, a1) => {             // from/to: 원본 조각의 두 관절 → 새 위치
      ctx.save(); ctx.translate(a0[0], a0[1]);
      ctx.rotate(Math.atan2(a1[1] - a0[1], a1[0] - a0[0]) - Math.atan2(to[1] - from[1], to[0] - from[0]));
      ctx.scale(1, 1); ctx.translate(-from[0], -from[1]); put(q); ctx.restore();
    };
    const arm = (h, far) => {
      const q = far ? 'Far' : '';
      if (!(far && rearBack)) piece(S['upper' + q], [346, 338], [308, 486], h.S, h.E);
      piece(S['fore' + q], [306, 486], [295, 592], h.E, h.W);
    };
    const sword = (fn) => (h) => {                       // 검 좌표계에서 그리기
      ctx.save(); ctx.translate(s.G[0], s.G[1]); ctx.rotate(Math.atan2(s.u[1], s.u[0])); ctx.scale(1, h ? h.flip : 1); ctx.rotate(-TH0); ctx.translate(-GEM[0], -GEM[1]); fn(); ctx.restore();
    };
    const fist = (h, i, far) => sword(() => { const d = HAND_A[i] - HAND_A[0]; ctx.translate(AX[0] * d, AX[1] * d); put(S[far ? 'fistFar' : 'fist']); })(h);
    const blade = () => {                                // 자루는 그대로, 날만 원근에 따라 짧거나 길고 두껍게
      ctx.save(); if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 14; }
      for (const front of [false, true]) {
        ctx.save(); ctx.translate(s.G[0], s.G[1]); ctx.rotate(Math.atan2(s.u[1], s.u[0]));
        ctx.beginPath(); ctx.rect(front ? -1 : -300, -200, front ? 800 : 301, 400); ctx.clip();
        if (front) ctx.scale(s.len, 1 + (s.len - 1) * .6);
        ctx.scale(1, s.F.flip); ctx.rotate(-TH0); ctx.translate(-GEM[0], -GEM[1]); put(S.sword); ctx.restore();
      }
      ctx.restore();
    };
    const rearHand = () => {
      if (g > .6) fist(s.R, 1, true);
      else piece(S.openFar, [295, 592], [303, 640], s.R.W, [s.R.W[0] + (s.R.W[0] - s.R.E[0]) * .4, s.R.W[1] + (s.R.W[1] - s.R.E[1]) * .4]);
    };
    if (running) {
      arm(s.F, false); blade(); fist(s.F, 0, false);
      arm(s.R, false);
      piece(S.open, [295, 592], [303, 640], s.R.W, [s.R.W[0] + (s.R.W[0] - s.R.E[0]) * .4, s.R.W[1] + (s.R.W[1] - s.R.E[1]) * .4]);
      return;
    }
    arm(s.R, true);
    if (head) { arm(s.F, false); head(); blade(); rearHand(); }
    else { blade(); rearHand(); arm(s.F, false); }
    fist(s.F, 0, false);
  }

  /* ---------- 대쉬 팔 ----------
     공격과 같은 고정 길이 조각(윗팔 UPPER · 아래팔 FORE)을 각도로만 움직이므로 팔이 늘어나거나 어깨에서 떨어지지 않는다 */
  const RAD = Math.PI / 180;
  const angOf = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const reach = (p, a, len) => [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len];
  let restRig = null;
  const restArms = () => restRig || (restRig = armsOf(solve(REST), 0));
  // 관절 위치 → 각도 표현 (자세끼리 각도로 섞기 위해). ga · gb: 손목에서 날밑까지(검 축 방향 · 수직 방향)
  function armsOf(s, g){
    const off = [s.G[0] - s.F.W[0], s.G[1] - s.F.W[1]];
    return { SF: s.F.S, uf: angOf(s.F.S, s.F.E), ff: angOf(s.F.E, s.F.W), SR: s.R.S, ur: angOf(s.R.S, s.R.E), fr: angOf(s.R.E, s.R.W),
             th: Math.atan2(s.u[1], s.u[0]), ga: off[0] * s.u[0] + off[1] * s.u[1], gb: off[0] * s.n[0] + off[1] * s.n[1],
             flip: s.F.flip, len: s.len, g, tw: s.tw };
  }
  function mixArms(a, b, t){
    const o = {};
    for (const k of ['uf', 'ff', 'ur', 'fr', 'th']) o[k] = lerpAng(a[k], b[k], t);
    for (const k of ['SF', 'SR', 'ga', 'gb', 'len', 'g', 'tw']) o[k] = mixAny(a[k], b[k], t);
    o.flip = t < .5 ? a.flip : b.flip;
    return o;
  }
  function rigOf(a){
    const u = [Math.cos(a.th), Math.sin(a.th)], n = [-u[1], u[0]];
    const arm = (S, au, af, flip) => { const E = reach(S, au, UPPER); return { S, E, W: reach(E, af, FORE), flip }; };
    const F = arm(a.SF, a.uf, a.ff, a.flip), R = arm(a.SR, a.ur, a.fr, 1);
    return { F, R, u, n, G: [F.W[0] + u[0] * a.ga + n[0] * a.gb, F.W[1] + u[1] * a.ga + n[1] * a.gb], len: a.len, tw: a.tw };
  }
  /* 걷기 원본 팔과 비슷한 각도에서 출발해 t(0~1)만큼 대쉬 자세로. lean 은 상체 숙임(화면 각도 → 몸 기준 각도) */
  function runArms(phase, t, lean, walk){
    const rest = restArms(), ph = Math.cos((phase - .02) * 6.2832), f = (1 + ph) / 2;   // f: 검 팔이 앞으로 나간 정도
    const at2 = (p, q) => mix(p[0], p[1], q) * RAD - lean;
    const grip = rest.flip;
    const run = {
      SF: [IDLE_SF[0] - 14 + 14 * ph, IDLE_SF[1] + 6], uf: at2(RUN_ARM.sword.upper, f), ff: at2(RUN_ARM.sword.fore, f),
      SR: [IDLE_SR[0] + 14 - 14 * ph, IDLE_SR[1] + 6], ur: at2(RUN_ARM.free.upper, 1 - f), fr: at2(RUN_ARM.free.fore, 1 - f),
      th: at2(RUN_ARM.blade, f), ga: rest.ga, gb: rest.gb, flip: grip, len: 1, g: 0, tw: 0
    };
    // 손목에서 날밑까지의 자리는 주먹 모양(HAND_A · HAND_B)에서 계산 — 주먹이 손목에 붙어 있게
    run.ga = 4 - HAND_A[0]; run.gb = 26 * grip - HAND_B;
    const from = Object.assign({}, rest, { uf: rest.uf + walk.sword, ff: rest.ff + walk.sword, th: rest.th + walk.sword,
                                          ur: rest.ur + walk.free, fr: rest.fr + walk.free + walk.elbow });
    return mixArms(from, run, t);
  }

  /* ---------- 몸통 비틀기 ----------
     가로 띠마다 골반→가슴 비틀기 값을 매끄럽게 섞어 변형. 띠 경계가 같은 값을 쓰므로 이음새가 없다 */
  function drawTorso(ctx, c, hipTw, chestTw, lite){
    if (Math.abs(hipTw) < .01 && Math.abs(chestTw) < .01) { ctx.drawImage(c.cv, c.x, c.y, c.w, c.h); return; }
    const row = (y) => {
      const m = smooth(Math.max(0, Math.min(1, (560 - y) / 130)));       // 0 = 골반, 1 = 가슴
      const a = twistAt(hipTw, 26), b = twistAt(chestTw, 40);
      return { dx: mix(a.dx, b.dx, m), l: mix(a.l, b.l, m), r: mix(a.r, b.r, m) };
    };
    const n = lite ? 9 : 22, kx = c.cv.width / c.w, ky = c.cv.height / c.h;
    for (let i = 0; i < n; i++) {
      const y0 = c.y + c.h * i / n, hh = c.h / n, a = row(y0), b = row(y0 + hh);
      for (const [x0, x1, key] of [[c.x, PIV, 'l'], [PIV, c.x + c.w, 'r']]) {
        const sc = (a[key] + b[key]) / 2, skew = (b.dx - a.dx) / hh;
        ctx.save(); ctx.transform(sc, 0, skew, 1, PIV + (a.dx + b.dx) / 2 - PIV * sc - skew * (y0 + hh / 2), 0);
        const over = Math.min(2.5, c.y + c.h - y0 - hh), seam = key === 'l' ? 2 : 0;
        ctx.drawImage(c.cv, (x0 - c.x) * kx, (y0 - c.y) * ky, (x1 - x0 + seam) * kx, (hh + over) * ky, x0, y0, x1 - x0 + seam, hh + over);
        ctx.restore();
      }
    }
  }

  /* ---------- 걸음 계산 ---------- */
  const smooth = (t) => t * t * (3 - 2 * t);
  // 앞꿈치를 (bx, by)에 고정하고 발을 rot 만큼 돌렸을 때의 발목 위치
  function ankleFromBall(bx, by, rot){
    const c = Math.cos(rot), s = Math.sin(rot);
    return [bx - (BALL[0] * c - BALL[1] * s), by - (BALL[0] * s + BALL[1] * c)];
  }
  // 주기 u(0~1, 0 = 착지)에서 발목의 [x: 엉덩이 기준, 땅에서 뜬 높이, 발 기울기]
  function footAt(u, G){
    const travel = G.cycle * G.duty;
    const stance = (t) => {                              // 앞꿈치가 일정한 속도로 뒤로 = 땅에 고정
      const rot = -.12 * Math.max(0, 1 - t / .15) + G.off * Math.pow(Math.max(0, (t - .5) / .5), 2);
      const a = ankleFromBall(G.front - travel * t, BALL[1], rot);
      return [a[0], -a[1], rot];
    };
    if (u < G.duty) return stance(u / G.duty);
    const t = (u - G.duty) / (1 - G.duty);
    const ts = [0, .2, .45, .7, .88, 1], P = [stance(1), ...G.swing, stance(0)];
    let i = 0; while (i < 4 && t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], s = (t - ts[i]) / h, s2 = s * s, s3 = s2 * s;
    const vx = -travel / G.duty * (1 - G.duty) * .25;    // 발을 떼고 놓는 순간의 뒤로 밀리는 속도
    const slope = (j, k) => (j === 0 || j === 5) ? (k === 0 ? vx : 0) : (P[j + 1][k] - P[j - 1][k]) / (ts[j + 1] - ts[j - 1]);
    return [0, 1, 2].map(k => (2 * s3 - 3 * s2 + 1) * P[i][k] + (s3 - 2 * s2 + s) * h * slope(i, k)
                            + (-2 * s3 + 3 * s2) * P[i + 1][k] + (s3 - s2) * h * slope(i + 1, k));
  }
  // 엉덩이(h)와 발목(a)이 주어졌을 때 무릎 위치 (무릎은 항상 앞쪽으로 꺾임)
  function knee(hx, hy, ax, ay){
    const dx = ax - hx, dy = ay - hy, max = L1 + L2 - 1;
    const d = Math.max(Math.abs(L1 - L2) + 2, Math.min(max, Math.hypot(dx, dy))), base = Math.atan2(dy, dx);
    const bend = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
    const kx = hx + Math.cos(base - bend) * L1, ky = hy + Math.sin(base - bend) * L1;
    return { kx, ky, ax: hx + Math.cos(base) * d, ay: hy + Math.sin(base) * d };
  }

  /* ---------- 그리기 ---------- */
  function draw(ctx, footX, footY, scale, opts = {}){
    if (pending > 0) return;
    const S = sprites(opts.res || scale * 2);
    const now = opts.time || 0, move = opts.move || 0, run = opts.run || 0, phase = opts.phase || 0, sw = opts.swing >= 0 ? opts.swing : -1;
    const G = gaitOf(run);
    const k = smooth(Math.max(0, Math.min(1, move / .7))), r = run * k;    // k: 서기 ↔ 이동 섞기, r: 뛰기 세기
    const moving = k > .06;
    const put = (s) => ctx.drawImage(s.cv, s.x, s.y, s.w, s.h);
    const around = (x, y, a, fn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.translate(-x, -y); fn(); ctx.restore(); };
    // 조각의 원래 관절(from)을 새 위치(to)로 옮기고 rot 만큼 돌려 그림 (sy: 뼈 방향 늘이기)
    const bone = (s, from, tx, ty, rot, sy) => { ctx.save(); ctx.translate(tx, ty); ctx.rotate(rot); if (sy) ctx.scale(1, sy); ctx.translate(-from[0], -from[1]); put(s); ctx.restore(); };

    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(footX, footY); ctx.scale(opts.flip ? -scale : scale, scale); ctx.translate(-FOOT.x, -FOOT.y);

    // 착지 직후~중간 지지 때 가장 낮고, 공중에 뜰 때 가장 높음
    const wave = Math.cos((phase - G.duty / 2) * 12.566);
    const hipY = GROUND - G.hipH + G.bob * wave;
    const bob = mix(Math.sin(now / 560) * 3.5, hipY - HIP_Y, k);
    const side = opts.side === -1 ? -1 : 1, from = opts.from || null;
    const pose = sw >= 0 ? swingPose(sw, side, from) : opts.recover >= 0 ? recoverPose(opts.recoverSide === -1 ? -1 : 1, opts.recover) : null;
    // 시간차: 골반이 먼저 → 가슴(팔) → 머리 → 망토·머리카락
    const twAt = (d) => !pose ? 0 : sw >= 0 ? swingPose(Math.max(0, Math.min(1, sw + d)), side, from).tw : pose.tw;
    const hipTw = twAt(.06), chestTw = twAt(0), headTw = twAt(-.07), tailTw = twAt(-.12);
    // 대쉬 중 공격: 팔·검은 대쉬 자세에서 공격 자세로, 베기 뒤에는 다시 대쉬 자세로 매끄럽게 섞는다 (판정·시간과 무관한 그림 전용)
    const atkW = !pose ? 0 : sw >= 0 ? mix(from ? 1 - from.r : 0, 1, smooth(Math.min(1, sw / .2))) : 1 - smooth(opts.recover);
    const act = pose ? mix(pose.g, atkW, r) : 0;                          // 공격 자세가 섞인 정도
    const recoil = sw > .55 && sw < .66 ? Math.sin((sw - .55) / .11 * Math.PI) : 0;
    const bx = 4 * k + 22 * r + (pose ? pose.bx - recoil * 12 : 0), lean = G.lean * k * (1 - .6 * act) + (pose ? pose.lean - recoil * .025 : 0);
    const drop = pose ? pose.drop * (1 - .8 * r) : 0;
    const flow = opts.stream >= 0 ? opts.stream * k : r;                  // 망토·머리카락: 몸보다 조금 늦게 따라오는 대쉬 세기
    const lag = (d) => Math.sin((phase - d) * 12.566) * r;                // 걸음에 맞춰 늦게 출렁임
    const armPh = Math.cos((phase - .03) * 6.2832) * k;                    // +1 = 앞쪽(밝은) 다리가 앞에 있음
    const sway = Math.sin(now / mix(260, 90, r));

    /* 망토: 어깨를 축으로 뒤로 젖히고, 세로 띠로 나눠 끝으로 갈수록 크게 펄럭임 */
    ctx.save(); ctx.translate(bx, bob + drop);
    around(465, 660, lean, () => {
      ctx.translate(420 - tailTw * 26, 290);
      ctx.rotate(tailTw * .13 + mix(GAIT.walk.cape, GAIT.run.cape, flow) * k + sway * (.012 + .025 * k) + .06 * lag(.2));
      ctx.scale((1 + .16 * flow) * (1 + .12 * tailTw), 1 - .36 * flow);                                 // 빠를수록 길고 납작하게
      ctx.translate(-420, -290);
      const c = S.cape, n = opts.lite ? 1 : 12;
      if (n === 1) put(c);
      else for (let i = 0; i < n; i++) {
        const sx = c.cv.width * i / n, swd = c.cv.width / n, dx = c.x + c.w * i / n, far = 1 - (i + .5) / n;
        const dy = Math.sin(now / mix(190, 75, r) + far * 7) * far * far * (6 + 6 * k + 36 * r);
        ctx.drawImage(c.cv, sx, 0, Math.min(swd + 1, c.cv.width - sx), c.cv.height, dx, c.y + dy, c.w / n + (i < n - 1 ? 2.5 : 0), c.h);
      }
    });
    ctx.restore();
    around(505 + bx, 700 + bob, lean * .5 + .55 * r + armPh * .08, () => { ctx.translate(bx, bob + drop); put(S.scab); });

    /* 다리 */
    const step = pose ? pose.step : 0;
    if (moving || (pose && act > .3)) {
      for (const L of LEGS) {
        const f = footAt((phase + L.offset) % 1, G), far = L.shade && moving ? 'Far' : '';
        const hx = mix(L.idleHip[0], L.x, k) + bx * (.5 + .3 * (1 - k)) - hipTw * 22 + (L.shade ? -1 : 1) * Math.abs(hipTw) * 12, hy = mix(L.idleHip[1], hipY, k) + drop;
        // 서서 벨 때: 오른쪽(앞) 발을 내딛고 뒷발은 제자리
        const lead = L.shade ? step * (1 - k) : 0, lift = L.shade && sw > .2 && sw < .5 ? Math.sin((sw - .2) / .3 * Math.PI) * 45 * (1 - k) : 0;
        const ax = mix(L.idleAnkle[0], L.x + f[0], k) + lead, ay = mix(L.idleAnkle[1], L.ground - f[1], k) - lift;
        const heel = L.shade ? 0 : Math.max(0, hipTw) * (1 - k);      // 돌아가면서 뒷발 뒤꿈치가 들림
        const j = knee(hx, hy, ax + heel * 26, ay - heel * 24);
        const ta = Math.atan2(j.ky - hy, j.kx - hx) - THIGH_A, sa = Math.atan2(j.ay - j.ky, j.ax - j.kx) - SHIN_A;
        bone(S['foot' + far], ANKLE, j.ax, j.ay, f[2] * k + heel * .5);
        bone(S['thigh' + far], HIP, hx, hy, ta, STRETCH);
        bone(S['shin' + far], KNEE, j.kx, j.ky, sa, STRETCH);
      }
    } else {                                                             // 서 있을 때는 원본 자세 그대로
      put(S.idleR); put(S.idleL);
    }

    /* 상체 */
    ctx.translate(bx, bob + drop);
    around(465, 660, lean, () => {
      const SH = [562, 350], EL = [605, 458];
      const dash = r > .02;                                               // 대쉬: 두 팔을 관절 리그로 크게 흔듦
      const w = k * (1 - r);                                              // 걷기 세기
      const swing = Math.cos((phase - .09) * 6.2832);                     // +1 = 팔이 뒤, -1 = 팔이 앞
      const arm = swing * k * G.arm - .24 * w + Math.sin(now / 560) * .015;
      const elbow = -w * (.34 - .2 * swing);                              // 앞으로 나올수록 더 굽힘
      /* 검 팔 (side 1 = 위에서 아래로, -1 = 아래에서 위로) */
      const swordArm = () => {
        const a = Math.sin(now / 560) * .012 + .14 * k + armPh * .022, up = armPh * .018;
        // 어깨를 돌린 만큼 옮겨간 팔꿈치 위치
        const ex = SH[0] + (EL[0] - SH[0]) * Math.cos(up) - (EL[1] - SH[1]) * Math.sin(up);
        const ey = SH[1] + (EL[0] - SH[0]) * Math.sin(up) + (EL[1] - SH[1]) * Math.cos(up);
        ctx.save();
        if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 14; }
        bone(S.armLow, EL, ex, ey, a);
        ctx.restore();
        around(SH[0], SH[1], up, () => put(S.armUp));
      };
      // 머리카락: 대쉬 때는 머리와 같이 돌려야 뿌리가 안 떨어짐
      const headRot = Math.sin(now / 900) * .008 - lean * .65 - headTw * .04;
      const tail = () => around(440, 128, tailTw * .3 + Math.sin(now / mix(280, 110, r)) * mix(.025, .05, r) + mix(GAIT.walk.tail, GAIT.run.tail, flow) * k
                                + (moving ? wave * mix(.008, .02, r) : 0) + .09 * lag(.28), () => put(S.tail));
      ctx.save(); ctx.translate(-headTw * 26, 0);
      around(475, 270, headRot * smooth(Math.min(1, r)), tail);
      ctx.restore();
      const s = pose ? solve(pose) : null, rearBack = !!s && pose.g >= 1 && chestTw > .3 && (!dash || atkW >= 1);
      if (rearBack) {                                   // 몸이 돌아가면 뒤 윗팔은 몸통 뒤로
        ctx.save(); ctx.translate(s.R.S[0], s.R.S[1]);
        ctx.rotate(Math.atan2(s.R.E[1] - s.R.S[1], s.R.E[0] - s.R.S[0]) - Math.atan2(148, -38)); ctx.translate(-346, -338); put(S.upperFar); ctx.restore();
      }
      drawTorso(ctx, S.torso, hipTw, chestTw, opts.lite);
      const head = () => { ctx.save(); ctx.translate(-headTw * 30, 0); around(475, 270, headRot, () => put(S.head)); ctx.restore(); };
      head();
      const fx = sw >= 0 && opts.fx !== false;
      if (dash) {                                                         // 대쉬 (대쉬 중 공격·복귀 포함)
        const run = runArms(phase, smooth(Math.min(1, r)), lean, { sword: .14 * k, free: arm, elbow });
        let q = run;
        if (pose) { q = mixArms(run, armsOf(s, pose.g), atkW); q.g = atkW > .85 ? pose.g : 0; }
        const rig = atkW >= 1 ? s : rigOf(q), attacking = atkW > .5;
        if (fx) drawTrail(ctx, sw, side, from, opts.lite);
        drawArms(ctx, S, rig, atkW >= 1 ? pose.g : q.g, opts.glow, attacking && rig.G[1] < 345 ? head : null, rearBack, !attacking);
        if (fx) drawImpact(ctx, sw, side, from, opts.lite);
        return;
      }
      if (pose) {                                                         // 공격: 양손 베기
        if (fx) drawTrail(ctx, sw, side, from, opts.lite);
        drawArms(ctx, S, s, pose.g, opts.glow, s.G[1] < 345 ? head : null, rearBack);
        if (fx) drawImpact(ctx, sw, side, from, opts.lite);
        return;
      }
      swordArm();

      /* 내려뜨린 팔: 걸을 때는 몸통 앞을 가로지르며 팔꿈치를 굽혀 흔듦 */
      const EL2 = [322, 468];
      ctx.save(); ctx.translate(48 * w, 0);
      around(360, 345, arm, () => {
        if (w < .01) { put(S.armL); return; }
        const part = (y0, y1) => { ctx.beginPath(); ctx.rect(200, y0, 260, y1 - y0); ctx.arc(EL2[0], EL2[1], 34, 0, 6.2832); ctx.clip(); put(S.armL); };
        ctx.save(); part(250, EL2[1]); ctx.restore();                     // 윗팔
        around(EL2[0], EL2[1], elbow, () => part(EL2[1], 720));           // 아래팔 + 손
      });
      ctx.restore();
    });
    ctx.restore();
  }

  /* 베는 동안(27~65%) 팔·검이 실제로 지나가는 면 — 공격 판정(combat.js)이 사용. 좌표: 발 기준 원본 단위, 오른쪽 보기 */
  let swept = null;
  function sweep(){
    if (swept) return swept;
    swept = [];
    for (const side of [1, -1]) {
      let prev = null;
      for (let i = 0; i <= 19; i++) {
        const p = swingPose(.27 + i * .02, side, null), s = solve(p), c = Math.cos(p.lean), n = Math.sin(p.lean);
        const move = ([x, y]) => [465 + (x - 465) * c - (y - 660) * n + p.bx - FOOT.x, 660 + (x - 465) * n + (y - 660) * c + p.drop - FOOT.y];
        const cur = [move(p.SF), move([s.G[0] + s.u[0] * 428 * s.len, s.G[1] + s.u[1] * 428 * s.len])];
        if (prev) swept.push([prev[0], prev[1], cur[1], cur[0]]);
        prev = cur;
      }
    }
    return swept;
  }

  return { sweep, draw, swingPose, solve, footAt, FOOT, GAIT, gaitOf, get ready(){ return pending === 0; } };
})();
