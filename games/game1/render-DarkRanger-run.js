/* render-DarkRanger-run.js — 다크레인저 달리기(RUN) 사이클 · render-DarkRanger.js(원본)의 부품을 그대로 재사용하는 확장 모듈
 * 사용법: DarkRangerRun.draw(ctx, footX, footY, scale, opts)
 *   opts.t       : 시간(초)  →  phase = t · speed / RUN.cycle
 *   opts.phase   : 0..1 (왼발 접지 = 0) — 주어지면 t 보다 우선
 *   opts.speed   : 사이클 속도 배율 (1 = RUN.cycle 초에 한 바퀴, 지면 속도도 같이 배율)
 *   opts.groundSpeed : (선택) 화면 px/초 단위 지면 속도 — 주어지면 발이 이 속도로 지면에 붙도록 사이클 속도를 맞춘다 (발 미끄러짐 없음)
 *   opts.flip / opts.shadow / opts.light : 원본 draw 와 같은 의미 (달리는 방향 = 원본과 같은 화면 왼쪽, flip 이면 오른쪽)
 *   opts.buckets : 캐시 단위(phase 를 몇 등분해서 구워 둘지, 기본 RUN.buckets)
 * DarkRangerRun.createSpriteSheet(scale, frames) → { canvas, frameW, frameH, frames, footX, footY, ... } 가로 스트립
 * DarkRangerRun.getPose(phase) → POSE 와 같은 모양의 객체 (살펴보거나 튜닝용 · 복사본이라 마음대로 고쳐도 됨)
 * 로컬 좌표계: 원본(440x600, 발 중심 (220,565))에 좌우 여백을 더한 RUN.frame 크기. 몸·그림 좌표는 원본과 동일(864x1150 작화 좌표 → K 배율) */
(function (root) {
  const DR = (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require('./render-DarkRanger.js') : root.DarkRanger;
  if (!DR || !DR._internal) throw new Error('render-DarkRanger-run: render-DarkRanger.js(_internal 내보내기 포함)를 먼저 불러와야 합니다.');
  const I = DR._internal, POSE = I.POSE, K = I.K, FY = I.FY, SS = I.SS, SIZE = I.SIZE, HEAD_SCALE = I.HEAD_SCALE, GRIP_T = I.GRIP_T, WRIST_L = I.WRIST_L;
  const rotPt = I.rotPt, boneFrame = I.boneFrame, reach = I.reach;

  /* ★ 달리기 설정 — 튜닝할 값은 전부 여기. 좌표는 원본과 같은 작화 좌표(864x1150) · 각도는 라디안 · 시계방향(+)이 화면 오른쪽/아래
   *   캐릭터는 화면 왼쪽을 보고 달린다 → 앞쪽 = 화면 왼쪽(x 감소) = 각도 음수(−). 허벅지 a1 이 음수면 다리가 앞으로 나간다.
   *   모든 시간 값은 한 사이클을 1 로 본 비율(phase). 왼발 접지 = 0, 오른발 접지 = 0.5. */
  const RUN = {
    cycle: 0.46,            // 0.50 -> 0.46 s: faster cadence (2.17 cycles/s). groundSpeed = stride / cycle
    buckets: 16,            // unchanged (16 frames at 0.46 s/cycle = 34.8 fps, still smooth)
    frame: { w: 600, h: 600, fx: 300 },   // unchanged. Right edge is the binding limit: cloak/braid reach x = 587 of 600 (baseline 584)
    stride: 700,            // 900 -> 700: 보폭을 줄여 허벅지가 덜 들리게. 발이 안 미끄러지도록 사이클 진행은 이 값에 맞춰짐
    duty: 0.34,             // 0.24 -> 0.34: 발이 땅을 더 길게 딛어 앞뒤로 더 크게 벌어짐 (공중 구간 = 사이클의 16%)
    leg: {
      thigh: 200, shin: 165,// unchanged (bone lengths fixed)
      gap: 0.38,            // 0.44 -> 0.38: hips closer, narrower foot tramline
      swingLift: 90,        // 200 -> 90: 허벅지·발이 높이 올라가지 않게
      footBias: 55,           // 발 궤적 중심을 몸 뒤쪽(+)으로 옮김 → 허벅지가 앞으로 덜 들리고 뒤로 뻗음
      swingPeak: 0.58,      // 0.62 -> 0.58: heel snaps up even sooner after toe-off
      footCarry: 0.45,      // unchanged
      toeOff: 0.60,         // 0.52 -> 0.60: rolls further onto the toe = stronger push-off
      heelStrike: 0.12,     // unchanged
      rollIn: 0.28, rollOut: 0.30, // unchanged
      swingToe: 0.36        // 0.30 -> 0.36: trailing toe points down more during the kick
    },
    bob: { amp: 5.5, down: 0.12, base: 22 },  // amp 7 -> 5.5: forward drive, not bounce | down 0.14 -> 0.12 = duty/2 | base 32 -> 72: pelvis 40 art-px lower. 72 (not 48-56) is what 85 deg stance flexion needs with thigh 200 / shin 165 (56 gives only 77 deg, see notes)
    sway: { amp: 5, phase: 0.1 },           // unchanged
    lean: { torso: -0.65, torsoDx: -53, pelvis: 0.03, head: -0.06 },  // torso -0.40 -> -0.65 (37 deg forward) | torsoDx -36 -> -53 (same ~67 px/rad slope as the old -0.19/-22 -> -0.40/-36 pair; torso still meets the pelvis) | head unchanged: world head angle -0.152..-0.124 rad
    twist: { torso: 0.12, pelvis: 0.14, phase: 0.28, head: 0.88 },   // torso 0.085 -> 0.12, pelvis 0.10 -> 0.14: stronger counter-twist | head unchanged (0.88 still cancels most of the lean so the gaze stays on target)
    armR: { swing: 0.95, centre: 0.28, elbow: 1.57, elbowVar: 0.16, wrist: 0.12, phase: 0.0 }, // swing 0.80 -> 0.95: bigger pump | centre 0.0 -> 0.28: offsets the extra 0.25 rad of lean, back-swing wrist now passes 59 px behind the hip (was 16 with 0.0) | elbow 1.58 -> 1.57 (90 deg) | elbowVar 0.20 -> 0.16: bend 81..99 deg
    armL: { sway: 4, bob: 4 },              // unchanged
    bow: { a: -1.2, dx: 120, dy: -55, sa: 0.03 }, // a -1.0 -> -1.2: bow tips further forward | dy -28 -> -55 (HIGHER in the torso frame): the bow already rides ~34 px lower with the torso; going lower in the frame drives the lower limb into the front skirt hem (clearance < 0). Hand stays glued to the grip, bowReach never clamps
    string: { top: 0.06, bot: 0.935, hand: 0.62, pull: 0 },   // unchanged
    skirt: { spread: [1.34, 1.28], drop: [22, 14], flare: 0.26, lift: 8, lag: 0.13, lagGain: 2.0, rotLag: 0.96 }, // lag 0.11 -> 0.13: hem trails a bit more | everything else unchanged
    lag: {                  // secondary parts live in the torso frame; sec.a = -stream, so a larger stream swings them further back. Values include the extra 0.25 rad of lean, minus what the 600 px frame allows
      cloak:  { lag: 0.20, stream: 0.50, amp: 0.10, dy: 16, piv: [520, 300] },   // lag 0.17 -> 0.20 | stream 0.40 -> 0.50 (+0.25 would be 0.65 but clips x=598, so +0.10 only) | amp 0.08 -> 0.10 | dy 14 -> 16
      quiver: { lag: 0.12, stream: 0.22, amp: 0.07, dy: 10, piv: [562, 222] },   // lag 0.10 -> 0.12 | stream 0.12 -> 0.22 | amp 0.06 -> 0.07 | dy 9 -> 10
      braid:  { lag: 0.25, stream: 0.58, amp: 0.18, dy: 13, piv: [358, 268] }    // lag 0.22 -> 0.25 | stream 0.48 -> 0.58 | amp 0.15 -> 0.18 | dy 11 -> 13
    }
  };

  /* ───────── 수학 도우미 ───────── */
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const frac = x => x - Math.floor(x), sstep = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const clone = o => JSON.parse(JSON.stringify(o));
  const FW = -1;                       // 앞쪽 방향(화면 왼쪽)
  const SOLE_Y = 94, HEEL = [24, SOLE_Y], TOE = [-48, SOLE_Y];  // 사바톤 밑창의 접지점(발목 기준 · 왼쪽을 보는 발). 뒤꿈치 / 앞코
  const BOW = I.bowGeom(), GRIP0 = BOW.D[Math.round(GRIP_T * (BOW.n - 1))];

  /* ───────── 발 계획: 몸 좌표에서 발목의 궤적을 먼저 정하고, 허벅지/무릎 각도는 2관절 IK 로 푼다 ─────────
   * 스탠스: 접지점(뒤꿈치→발바닥→앞코)이 지면 속도로 뒤로 흐른다 → 월드에서 발이 미끄러지지 않는다.
   *         발목은 평소 POSE.ground 높이 그대로, 뒤꿈치/앞코로 구르는 순간에만 접지점을 축으로 발목이 같이 돈다.
   * 스윙: 에르미트 곡선(수평) + 종 모양 들림(수직)  ·  항상 몸 쪽으로 도달 가능한 거리 안에서만 움직인다. */
  function rollAnkle(Rp, piv, th) {      // 접지점 piv(발목 기준)를 고정한 채 발이 th 만큼 구른 발목 위치
    const c = Math.cos(th), s = Math.sin(th), qx = piv[0] * c - piv[1] * s, qy = piv[0] * s + piv[1] * c;
    return [Rp[0] + piv[0] - qx, Rp[1] + piv[1] - qy];
  }
  function stanceFoot(pf, xc, half) {    // pf: 스탠스 진행 0..1 → { A:[x,y], fa }
    const L = RUN.leg, x = xc + FW * half * (1 - 2 * pf), Rp = [x, POSE.ground];
    const hs = L.heelStrike * Math.pow(1 - clamp(pf / L.rollIn, 0, 1), 2), to = -L.toeOff * Math.pow(clamp((pf - (1 - L.rollOut)) / L.rollOut, 0, 1), 2);
    if (hs > 1e-6) return { A: rollAnkle(Rp, HEEL, hs), fa: hs };
    if (to < -1e-6) return { A: rollAnkle(Rp, TOE, to), fa: to };
    return { A: Rp, fa: 0 };
  }
  function footTarget(side, p, hipX) {   // 한 발의 발목 목표 { A, fa, stance, s }
    const R = RUN, pf = frac(p - (side === 'R' ? 0.5 : 0)), half = R.stride * R.duty / 2, xc = hipX + (R.leg.footBias || 0);
    if (pf < R.duty) { const s = pf / R.duty, f = stanceFoot(s, xc, half); return { A: f.A, fa: f.fa, stance: true, s: s }; }
    const s = (pf - R.duty) / (1 - R.duty), a = stanceFoot(1, xc, half), b = stanceFoot(0, xc, half), L = R.leg;
    const m = -FW * R.stride * (1 - R.duty) * L.footCarry;                     // 스윙 양끝의 수평 속도(지면 속도 방향 = 뒤)
    const h00 = 2 * s * s * s - 3 * s * s + 1, h10 = s * s * s - 2 * s * s + s, h01 = -2 * s * s * s + 3 * s * s, h11 = s * s * s - s * s;
    const x = h00 * a.A[0] + h10 * m + h01 * b.A[0] + h11 * m;
    const bell = Math.sin(Math.PI * Math.pow(s, Math.log(0.5) / Math.log(L.swingPeak)));   // 정점이 s = swingPeak 에 오는 종 모양
    const y = lerp(a.A[1], b.A[1], s) - L.swingLift * Math.max(0, bell);
    const fa = lerp(a.fa, b.fa, sstep(s)) - L.swingToe * Math.max(0, Math.sin(Math.PI * s));
    const c = Math.cos(fa), sn = Math.sin(fa), low = Math.max(HEEL[0] * sn + HEEL[1] * c, TOE[0] * sn + TOE[1] * c);   // 회전한 밑창의 가장 낮은 점(발목 기준)
    const y2 = Math.min(y, POSE.ground + SOLE_Y - low);   // 스윙 초반/후반에 발끝·뒤꿈치가 바닥 아래로 파고들지 않게 발목을 올린다 (연속 보정)
    return { A: [x, y2], fa: fa, stance: false, s: s };
  }
  function solveLeg(H, A, T, S) {        // 2관절 IK → FK 각도(a1 = 허벅지, aShin = 정강이 절대각). 무릎은 항상 앞(화면 왼쪽, 각도 −쪽)으로 굽는다. 닿지 않으면 도달 가능한 거리로 당긴다(clamped)
    let dx = A[0] - H[0], dy = A[1] - H[1], d = Math.hypot(dx, dy), clamped = false;
    const dmax = T + S - 0.5, dmin = Math.abs(T - S) + 0.5;
    if (d > dmax) { dx *= dmax / d; dy *= dmax / d; d = dmax; clamped = true; } else if (d < dmin) { dx *= dmin / d; dy *= dmin / d; d = dmin; clamped = true; }
    const beta = Math.atan2(dx, dy), al = Math.acos(clamp((T * T + d * d - S * S) / (2 * T * d), -1, 1)), ga = Math.acos(clamp((S * S + d * d - T * T) / (2 * S * d), -1, 1));
    return { a1: beta - al, aShin: beta + ga, clamped: clamped, A: [H[0] + dx, H[1] + dy] };
  }

  /* ───────── 한 phase 의 전체 자세(POSE 모양) ───────── */
  function buildPose(phase) {
    const R = RUN, p = frac(phase), P = POSE, W = P.W, T = R.leg.thigh, S = R.leg.shin;
    const bobDy = q => R.bob.amp * Math.cos(2 * TAU * (q - R.bob.down));              // +면 몸이 낮아진다 (down 에서 최대)
    const bob = bobDy(p), sway = R.sway.amp * Math.sin(TAU * (p - R.sway.phase));
    const tw = Math.sin(TAU * (p - R.twist.phase));
    const pose = { W: W.slice(), ground: P.ground };
    // 상체/골반/머리
    pose.pelvis = { a: R.lean.pelvis - R.twist.pelvis * tw, dx: R.sway.amp * 0.4 * Math.sin(TAU * (p - R.sway.phase)) - 4, dy: R.bob.base + bob };
    pose.torso = { a: R.lean.torso + R.twist.torso * tw, dx: R.lean.torsoDx + sway, dy: R.bob.base - 6 + bob * 0.85 };
    pose.head = { a: -pose.torso.a * R.twist.head + R.lean.head, dx: -5, dy: 4 - bob * 0.45, P: P.head.P.slice() };
    // 다리
    const hipBase = { L: P.leg.L.hip, R: P.leg.R.hip }, legs = {}, ank = {};
    pose.leg = {};
    ['L', 'R'].forEach(side => {
      const hip = [W[0] + (hipBase[side][0] - W[0]) * R.leg.gap, hipBase[side][1]];
      const Hw = rotPt(hip, W, pose.pelvis.a); Hw[0] += pose.pelvis.dx; Hw[1] += pose.pelvis.dy;      // pelvisPt 와 같은 계산
      const ft = footTarget(side, p, hip[0]);
      const sol = solveLeg(Hw, ft.A, T, S);
      pose.leg[side] = { hip: hip, a1: sol.a1, a2: sol.aShin - sol.a1, T: T, S: S, fa: ft.fa, stance: ft.stance, s: ft.s, clamped: sol.clamped, ankle: sol.A, target: ft.A, hipWorld: Hw };
    });
    // 치마: 다리 벌림·들림을 따라가고, 골반 보빙을 phase 지연으로 따라온다
    const SK = R.skirt, lagBob = bobDy(p - SK.lag), pl = frac(p - SK.lag), sd = ['L', 'R'];
    const sp = i => SK.spread[i] + SK.flare * Math.abs(Math.sin(pose.leg[sd[i]].a1) + 0.2), lift = i => Math.max(0, -Math.sin(pose.leg[sd[i]].a1)) * SK.lift * 4;
    pose.skirt = { spread: [sp(0), sp(1)], drop: [0, 1].map(i => SK.drop[i] + SK.lagGain * (lagBob - bob) - lift(i)) };   // 몸이 솟을 때 치마는 늦게 따라 올라와 더 처진다
    pose.skirtRot = (R.lean.pelvis - R.twist.pelvis * Math.sin(TAU * (pl - R.twist.phase))) * SK.rotLag + pose.pelvis.a * (1 - SK.rotLag);
    // 팔
    pose.armL = clone(P.armL);
    pose.bow = { a: R.bow.a + R.bow.sa * Math.sin(TAU * (p - 0.05)), dx: R.bow.dx + R.armL.sway * Math.sin(TAU * (p - 0.15)), dy: R.bow.dy + R.armL.bob * Math.cos(2 * TAU * (p - R.bob.down)) };
    pose.string = clone(R.string);
    const aR = clone(P.armR), ca = Math.cos(TAU * (p - R.armR.phase));
    aR.aU = R.armR.centre - R.armR.swing * ca;                                                  // 앞(−)으로 갈 때 팔꿈치가 더 굽는다
    aR.aF = aR.aU - (R.armR.elbow + R.armR.elbowVar * ca);
    aR.wr = R.armR.wrist; pose.armR = aR;
    // 활 손잡이가 왼팔이 닿는 거리 안에 오도록 활 이동량을 보정 (손목은 항상 손잡이에 고정)
    const bpFn = b => { const q = rotPt(b, GRIP0, pose.bow.a); return [q[0] + pose.bow.dx, q[1] + pose.bow.dy]; };
    { const tgt = bpFn(WRIST_L), S0 = pose.armL.S, d = Math.hypot(tgt[0] - S0[0], tgt[1] - S0[1]), lim = (pose.armL.U + pose.armL.F) * 0.985;
      pose.bowReach = { dist: d, limit: lim, clamped: d > lim };
      if (d > lim) { const k = 1 - lim / d; pose.bow.dx -= (tgt[0] - S0[0]) * k; pose.bow.dy -= (tgt[1] - S0[1]) * k; } }
    // 2차 운동 (망토·화살통·땋은머리): 몸의 보빙/기울기를 phase 만큼 늦게 따라간다
    pose.sec = {};
    for (const k in R.lag) {
      const c = R.lag[k], q = p - c.lag, b2 = bobDy(q), tq = Math.sin(TAU * (q - R.twist.phase));
      pose.sec[k] = { a: -(c.stream - c.amp * b2 / R.bob.amp + c.amp * 0.5 * tq), dx: 0, dy: c.dy * (b2 - bob) / R.bob.amp, piv: c.piv.slice() };   // 몸이 높을수록 뒤로 더 뜨고, 몸이 솟은 만큼 늦게 따라 올라온다
    }
    pose.meta = { phase: p, bob: bob, stance: { L: pose.leg.L.stance, R: pose.leg.R.stance }, groundSpeed: R.stride / R.cycle };
    return pose;
  }
  /* getPose(phase): 복사본을 돌려준다 (a2 는 원본 POSE 와 같은 '무릎 굽힘' = 정강이각 − 허벅지각) */
  function getPose(phase) { return clone(buildPose(phase)); }

  /* ───────── 그리기 ───────── */
  const POSE_KEYS = ['torso', 'pelvis', 'head', 'skirt', 'armL', 'armR', 'bow', 'string'];
  function applyPose(pose) {             // 원본 부품들이 읽는 POSE 에 이번 프레임 값을 넣는다 (끝나면 반드시 restore)
    POSE_KEYS.forEach(k => { POSE[k] = clone(pose[k]); });
    ['L', 'R'].forEach(s => { const l = pose.leg[s]; Object.assign(POSE.leg[s], { hip: l.hip.slice(), a1: l.a1, a2: l.a2, T: l.T, fa: l.fa }); });
  }
  const BASE = clone(POSE);
  function restorePose() { POSE_KEYS.forEach(k => { POSE[k] = clone(BASE[k]); }); ['L', 'R'].forEach(s => { POSE.leg[s] = clone(BASE.leg[s]); }); }

  function legGeom(l) {                  // 원본 legPose 와 같은 모양의 관절 좌표 (정강이 길이는 고정)
    const H = l.hipWorld, K = [H[0] + Math.sin(l.a1) * l.T, H[1] + Math.cos(l.a1) * l.T], a2 = l.a1 + l.a2;
    return { H: H, K: K, A: [K[0] + Math.sin(a2) * l.S, K[1] + Math.cos(a2) * l.S], T: l.T, S: l.S, a1: l.a1, a2: a2 };
  }
  function drawLegsRun(ctx, pose) {      // 원본 drawLegs 와 같은 순서(속옷 천 → 왼다리 → 오른다리). 두 발 모두 앞(왼쪽)을 향하도록 사바톤은 'L' 형태로 그린다
    const gL = legGeom(pose.leg.L), gR = legGeom(pose.leg.R), tl = boneFrame(gL.H, gL.a1, gL.T), tr = boneFrame(gR.H, gR.a1, gR.T);
    const a = tl.P(10, 20), b = tr.P(-10, 20), c = tr.P(-22, 150), e = tl.P(22, 150), mid = [(c[0] + e[0]) / 2, Math.min(c[1], e[1]) + 30];
    I.cloth(ctx, I.jag([a, b, c, [mid[0] + 22, mid[1] + 10], [mid[0], mid[1] + 34], [mid[0] - 22, mid[1] + 8], e], 4, 5, 1), '#2b2826', '#0a0a0b', 33, 6, { dir: 1 });
    const foot = (side, g) => { const keep = POSE.leg.L.fa; POSE.leg.L.fa = pose.leg[side].fa; try { I.drawSabaton(ctx, 'L', g); } finally { POSE.leg.L.fa = keep; } };
    I.legBody(ctx, 'L', gL); foot('L', gL);
    I.legBody(ctx, 'R', gR); foot('R', gR);
  }
  function riggedArms(pose) {            // 활·시위·양팔의 연결점 (원본 computeRig 와 같은 계산 · 오른팔만 FK 로 펌핑)
    const P = POSE, bp = p => { const q = rotPt(p, GRIP0, P.bow.a); return [q[0] + P.bow.dx, q[1] + P.bow.dy]; };
    const nock = t => { const i = Math.round(t * (BOW.n - 1)), nm = BOW.nm[i], w = BOW.ws[i]; return bp([BOW.D[i][0] - nm[0] * w * .9, BOW.D[i][1] - nm[1] * w * .9]); };
    const top = nock(P.string.top), bot = nock(P.string.bot), cx = bot[0] - top[0], cy = bot[1] - top[1], cl = Math.hypot(cx, cy) || 1;
    const anchor = [top[0] + cx * P.string.hand + cy / cl * P.string.pull, top[1] + cy * P.string.hand - cx / cl * P.string.pull];
    const aL = P.armL, aR = P.armR, E = [aR.S[0] + Math.sin(aR.aU) * aR.U, aR.S[1] + Math.cos(aR.aU) * aR.U], Wr = [E[0] + Math.sin(aR.aF) * aR.F, E[1] + Math.cos(aR.aF) * aR.F];
    return { bp: bp, grip0: GRIP0, top: top, bot: bot, anchor: anchor, L: reach(aL.S, bp(WRIST_L), aL.U, aL.F, 0, 0, aL.side), R: { S: aR.S, E: E, Wr: Wr, aU: aR.aU, aF: aR.aF, aH: aR.aF + aR.wr } };
  }
  function scene(ctx, pose) {            // 원본 scene 과 같은 레이어 순서 (망토·화살통 → 다리 → 치마 → 활 → 몸통 → 왼팔 → 오른팔 윗부분 → 머리 → 견갑 → 땋은머리 → 시위 → 오른팔 아랫부분)
    const P = POSE, W = P.W, rot = (a, p) => { ctx.translate(p[0], p[1]); ctx.rotate(a); ctx.translate(-p[0], -p[1]); }, rig = riggedArms(pose), sec = pose.sec;
    const torso = () => { ctx.translate(P.torso.dx, P.torso.dy); rot(P.torso.a, W); };
    const bowT = () => { ctx.translate(P.bow.dx, P.bow.dy); rot(P.bow.a, rig.grip0); };
    const part = (s, f) => { ctx.save(); rot(s.a, s.piv); ctx.translate(s.dx, s.dy); f(); ctx.restore(); };
    ctx.save(); torso(); part(sec.cloak, () => I.drawCloak(ctx)); part(sec.quiver, () => I.drawQuiver(ctx)); ctx.restore();
    drawLegsRun(ctx, pose);
    ctx.save(); ctx.translate(P.pelvis.dx, P.pelvis.dy); rot(pose.skirtRot, W); I.drawSkirt(ctx); ctx.restore();
    ctx.save(); torso();
    ctx.save(); bowT(); I.drawBow(ctx); ctx.restore();
    I.drawBody(ctx);
    I.drawArm(ctx, rig.L.S, rig.L.E, rig.L.Wr, { seed: 71, sw: 1 });
    ctx.save(); bowT(); I.drawHandL(ctx); ctx.restore();
    I.drawArm(ctx, rig.R.S, rig.R.E, rig.R.Wr, { seed: 41, sw: 1, part: 'upper' });
    I.drawCowl(ctx);
    ctx.save(); rot(P.head.a, P.head.P); ctx.translate(P.head.dx, P.head.dy); ctx.translate(440, 286); ctx.scale(HEAD_SCALE, HEAD_SCALE); ctx.translate(-440, -286); I.drawHead(ctx); ctx.restore();
    I.drawPauldrons(ctx); part(sec.braid, () => I.drawBraid(ctx));
    I.drawString(ctx, rig);
    I.drawArm(ctx, rig.R.S, rig.R.E, rig.R.Wr, { seed: 41, sw: 1, part: 'fore' });
    I.drawHandR(ctx, boneFrame(rig.R.Wr, rig.R.aH, 0));
    ctx.restore();
  }
  function renderPose(ctx, pose) { applyPose(pose); try { scene(ctx, pose); } finally { restorePose(); } }

  /* ───────── 구워 두기: (버킷 수, 버킷 번호, 배율) 별 프레임 캐시 ───────── */
  const cache = new Map(), CACHE_MAX = 96;
  function bakeFrame(n, i, q) {
    const key = n + ':' + i + ':' + q, hit = cache.get(key); if (hit) { cache.delete(key); cache.set(key, hit); return hit; }
    const F = RUN.frame, oc = I.mkCanvas(); oc.width = Math.ceil(F.w * q); oc.height = Math.ceil(F.h * q);
    const c = oc.getContext('2d'), pose = buildPose(i / n); I.setATOP(true);
    try { c.scale(q, q); c.translate(F.fx, 566); c.scale(K, K); c.translate(-430, -1100); renderPose(c, pose); } finally { I.setATOP(false); }
    c.setTransform(1, 0, 0, 1, 0, 0); I.lightPass(c, oc.width, oc.height, q); I.finishPass(c, oc.width, oc.height); I.gradePass(c, oc.width, oc.height);
    cache.set(key, oc); while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value); return oc;
  }
  function clearCache() { cache.clear(); }
  function preload(scale, n) { n = n || RUN.buckets; const q = qFor(scale); for (let i = 0; i < n; i++) bakeFrame(n, i, q); return cache.size; }
  function qFor(sc) { return Math.min(3, Math.max(SS, Math.ceil(sc * 2) / 2)); }

  function phaseOf(o, s) {               // o.phase 우선, 아니면 시간으로 계산. groundSpeed 가 있으면 발이 그 속도로 땅에 붙도록 사이클 속도를 정한다
    if (o.phase != null) return frac(o.phase);
    const t = o.t || 0; let rate = (o.speed || 1) / RUN.cycle;
    if (o.groundSpeed) rate = o.groundSpeed / (RUN.stride * K * s);   // 화면 px/초 ÷ (한 사이클에 나아가는 화면 px)
    return frac(t * rate);
  }
  function shadowBlob(ctx, F, air) {     // 공중 구간에서는 그림자가 작고 옅어진다
    const r = 120 * SIZE * (1 - 0.1 * air), g = ctx.createRadialGradient(F.fx, FY - 2, 4, F.fx, FY - 2, r);
    g.addColorStop(0, 'rgba(0,0,0,' + (0.6 - 0.14 * air).toFixed(3) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(F.fx, FY - 2); ctx.scale(1, .16); ctx.translate(-F.fx, -(FY - 2)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(F.fx, FY - 2, r, 0, 6.3); ctx.fill(); ctx.restore();
  }
  function draw(ctx, fx, fy, s, o) {
    o = o || {}; s = s || 1; const F = RUN.frame, ph = phaseOf(o, s), n = Math.max(2, o.buckets | 0 || RUN.buckets), idx = Math.round(ph * n) % n;
    const pose = buildPose(o.exact ? ph : idx / n), air = (!pose.leg.L.stance && !pose.leg.R.stance) ? 1 : 0;
    ctx.save(); ctx.translate(fx, fy); ctx.scale(o.flip ? -s : s, s); ctx.translate(-F.fx, -FY);
    if (o.shadow !== false) shadowBlob(ctx, F, air);
    if (o.light !== false && I.mkCanvas()) {
      let sc = 1; try { const m = ctx.getTransform(); sc = Math.hypot(m.a, m.b) || 1; } catch (e) { sc = 1; }
      ctx.imageSmoothingEnabled = true; try { ctx.imageSmoothingQuality = 'high'; } catch (e) { }
      ctx.drawImage(bakeFrame(n, idx, Math.min(3, Math.max(SS, Math.ceil(sc * 2) / 2))), 0, 0, F.w, F.h);
    } else { ctx.translate(F.fx, 566); ctx.scale(K, K); ctx.translate(-430, -1100); renderPose(ctx, pose); }
    ctx.restore();
  }
  /* createSpriteSheet(scale, frames): 가로 스트립 캔버스 1장 + 메타데이터. 프레임 i 는 phase = i / frames (0 = 왼발 접지) */
  function createSpriteSheet(scale, frames, opts) {
    scale = scale || 1; frames = frames || 8; opts = opts || {};
    const F = RUN.frame, fw = Math.ceil(F.w * scale), fh = Math.ceil(F.h * scale), cv = I.mkCanvas(); cv.width = fw * frames; cv.height = fh;
    const c = cv.getContext('2d'), q = qFor(scale); c.imageSmoothingEnabled = true; try { c.imageSmoothingQuality = 'high'; } catch (e) { }
    for (let i = 0; i < frames; i++) { c.save(); c.translate(i * fw, 0); c.scale(fw / F.w, fh / F.h); if (opts.shadow) shadowBlob(c, F, 0); c.drawImage(bakeFrame(frames, i, q), 0, 0, F.w, F.h); c.restore(); }
    const strideScreen = RUN.stride * K * scale;
    return { canvas: cv, frameW: fw, frameH: fh, frames: frames, footX: Math.round(F.fx * scale), footY: Math.round(FY * scale), scale: scale,
      cycle: RUN.cycle, fps: frames / RUN.cycle, strideScreen: strideScreen, groundSpeed: strideScreen / RUN.cycle,   // 화면 px/초: 스프라이트를 이 속도로 움직이면 발이 미끄러지지 않는다
      facing: 'left', phases: Array.from({ length: frames }, (_, i) => i / frames) };
  }
  function groundSpeed(scale, speed) { return RUN.stride * K * (scale || 1) * (speed || 1) / RUN.cycle; }

  const API = { draw, createSpriteSheet, getPose, groundSpeed, preload, clearCache, RUN, W: RUN.frame.w, H: RUN.frame.h, footX: RUN.frame.fx, footY: FY,
    _internal: { buildPose, footTarget, legGeom, SOLE_Y, HEEL, TOE, renderPose, bakeFrame } };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.DarkRangerRun = API;
})(typeof window !== 'undefined' ? window : globalThis);
