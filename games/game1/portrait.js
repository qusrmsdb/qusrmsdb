/* ==============================================================
   portrait.js — 캐릭터 초상화 (하단 UI 왼쪽 상자 + 로비 카드)

   ★ 초상화를 내 그림으로 바꾸는 법 (sounds 폴더와 같은 방식)
       game/portraits/players/ 폴더에  knight.png · archer.png · mage.png  파일을 넣으면 끝.  (보스 초상화는 portraits/boss/ — boss.js)
       (직업 id 이름 그대로 — 기사 knight / 궁수 archer / 마법사 mage. 같은 이름으로 덮어쓰면 바로 교체됨)
       · 정사각형 그림 권장 (예: 512×512). 상자에 꽉 차게 잘려 보이니 얼굴·상체를 가운데 위쪽에 두세요.
       · 파일이 없거나 이름이 틀리면 아래 임시 SVG 그림으로 자동 대체됩니다 (게임이 멈추지 않음).
       · 폴더 이름을 바꾸고 싶으면 config.js 의 PORTRAIT.dir (보스는 PORTRAIT.bossDir).  모든 직업이 같은 그림 한 장을 쓰고 싶으면 PORTRAIT.src.
   portraitSVG(직업, id접두어) 는 이름은 그대로지만 지금은 <img> 를 돌려준다 (로비 카드와 하단 UI 가 같이 씀).
   (게임 규칙 없이 화면 표시만 담당)
   ============================================================== */
"use strict";

const KNIGHT_SVG = (u) =>
  '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMin slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<defs>' +
    '<radialGradient id="'+u+'pbg" cx="50%" cy="36%" r="78%"><stop offset="0" stop-color="#6a1b22"/><stop offset=".55" stop-color="#26121a"/><stop offset="1" stop-color="#080406"/></radialGradient>' +
    '<linearGradient id="'+u+'pst" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#80849a"/><stop offset=".5" stop-color="#3b3d4c"/><stop offset="1" stop-color="#15151c"/></linearGradient>' +
    '<linearGradient id="'+u+'phm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#101016"/><stop offset=".36" stop-color="#66697f"/><stop offset=".64" stop-color="#32344a"/><stop offset="1" stop-color="#0e0e14"/></linearGradient>' +
    '<linearGradient id="'+u+'pcp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a1520"/><stop offset="1" stop-color="#2a0709"/></linearGradient>' +
    '<filter id="'+u+'pgl" x="-30%" y="-300%" width="160%" height="700%"><feGaussianBlur stdDeviation="1.6"/></filter>' +
  '</defs>' +
  '<rect width="100" height="100" fill="url(#'+u+'pbg)"/>' +
  '<g fill="#ff7a4a" opacity=".55"><circle cx="14" cy="30" r=".9"/><circle cx="86" cy="22" r="1.1"/><circle cx="78" cy="44" r=".7"/><circle cx="22" cy="48" r=".7"/></g>' +
  /* 망토 */
  '<path d="M2 100 L7 72 Q26 58 50 62 Q74 58 93 72 L98 100 Z" fill="url(#'+u+'pcp)"/>' +
  /* 가슴 갑옷 */
  '<path d="M24 100 Q26 72 50 67 Q74 72 76 100 Z" fill="url(#'+u+'pst)" stroke="#0b0b10" stroke-width="1"/>' +
  '<path d="M50 70 V100 M40 84 H60" stroke="#d9b45a" stroke-width="1.6" fill="none"/>' +
  /* 어깨 갑옷 */
  '<ellipse cx="19" cy="79" rx="16" ry="11" fill="url(#'+u+'pst)" stroke="#d9b45a" stroke-width="1.3"/>' +
  '<ellipse cx="81" cy="79" rx="16" ry="11" fill="url(#'+u+'pst)" stroke="#d9b45a" stroke-width="1.3"/>' +
  '<path d="M9 79 Q19 72 29 79 M71 79 Q81 72 91 79" stroke="#0b0b10" stroke-width="1" fill="none" opacity=".6"/>' +
  /* 목 보호대 */
  '<path d="M36 64 Q50 76 64 64 L64 56 L36 56 Z" fill="#1d1d26" stroke="#0b0b10" stroke-width="1"/>' +
  /* 붉은 깃털 */
  '<path d="M50 15 Q64 0 86 14 Q92 19 90 26 Q70 12 52 25 Z" fill="#b83b30" stroke="#5a0f14" stroke-width="1"/>' +
  '<path d="M52 18 Q68 8 84 17" stroke="#e5675a" stroke-width="1.2" fill="none" opacity=".8"/>' +
  /* 투구 */
  '<path d="M29 57 L29 36 Q29 14 50 14 Q71 14 71 36 L71 57 Q71 67 60 67 L40 67 Q29 67 29 57 Z" fill="url(#'+u+'phm)" stroke="#07070b" stroke-width="1.3"/>' +
  '<path d="M50 14 V39" stroke="#d9b45a" stroke-width="1.8"/>' +
  /* 눈구멍(바이저) + 붉은 빛 */
  '<path d="M32 38 H68 V47 H32 Z" fill="#040406"/>' +
  '<rect x="36" y="40.6" width="28" height="2.6" rx="1.2" fill="#ff3b2a" filter="url(#'+u+'pgl)"/>' +
  '<rect x="36" y="41" width="28" height="1.8" rx=".9" fill="#ff8a6a"/>' +
  /* 숨구멍 + 장식 */
  '<path d="M43 53 H57 M43 57 H57 M44 61 H56" stroke="#07070b" stroke-width="1.3" stroke-linecap="round"/>' +
  '<path d="M31 36 Q50 31 69 36" stroke="#d9b45a" stroke-width="1" fill="none" opacity=".75"/>' +
  '<g fill="#d9b45a"><circle cx="33" cy="52" r="1.2"/><circle cx="67" cy="52" r="1.2"/><circle cx="33" cy="60" r="1.2"/><circle cx="67" cy="60" r="1.2"/></g>' +
  '</svg>';


const ARCHER_SVG = (u) =>
  '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMin slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<defs>' +
    '<radialGradient id="'+u+'abg" cx="50%" cy="36%" r="78%"><stop offset="0" stop-color="#3f6a2c"/><stop offset=".55" stop-color="#16261a"/><stop offset="1" stop-color="#050a06"/></radialGradient>' +
    '<linearGradient id="'+u+'acl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f6a35"/><stop offset="1" stop-color="#101d0e"/></linearGradient>' +
    '<linearGradient id="'+u+'ahd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a8f46"/><stop offset=".6" stop-color="#2b4a24"/><stop offset="1" stop-color="#0f1c0d"/></linearGradient>' +
    '<filter id="'+u+'agl" x="-40%" y="-300%" width="180%" height="700%"><feGaussianBlur stdDeviation="1.4"/></filter>' +
  '</defs>' +
  '<rect width="100" height="100" fill="url(#'+u+'abg)"/>' +
  '<g fill="#b9f08a" opacity=".5"><circle cx="13" cy="28" r=".9"/><circle cx="87" cy="24" r="1.1"/><circle cx="80" cy="46" r=".7"/><circle cx="20" cy="50" r=".7"/></g>' +
  /* 등 뒤 화살통 + 화살 깃 */
  '<g stroke="#2a1a0e" stroke-width="1.2"><path d="M66 56 L78 30" stroke="#7a5a32" stroke-width="2.4"/><path d="M72 58 L84 36" stroke="#7a5a32" stroke-width="2.4"/><path d="M60 54 L70 28" stroke="#7a5a32" stroke-width="2.4"/></g>' +
  '<path d="M77 31 L82 27 L80 34 Z M83 37 L88 33 L86 40 Z M69 29 L73 24 L72 31 Z" fill="#e8ddc4" stroke="#3a2a1a" stroke-width=".6"/>' +
  /* 망토 · 가죽 흉갑 */
  '<path d="M2 100 L7 74 Q26 60 50 64 Q74 60 93 74 L98 100 Z" fill="url(#'+u+'acl)"/>' +
  '<path d="M25 100 Q27 74 50 68 Q73 74 75 100 Z" fill="#6a4726" stroke="#1b110a" stroke-width="1"/>' +
  '<path d="M30 70 L74 100" stroke="#2a1a0e" stroke-width="4" stroke-linecap="round"/><circle cx="52" cy="84" r="2" fill="#d9b45a"/>' +
  '<path d="M50 70 V100 M38 86 H62" stroke="#3a2412" stroke-width="1.2" opacity=".7"/>' +
  /* 두건 */
  '<path d="M24 62 Q18 28 50 12 Q82 28 76 62 Q68 54 50 54 Q32 54 24 62 Z" fill="url(#'+u+'ahd)" stroke="#07100a" stroke-width="1.2"/>' +
  '<path d="M50 12 Q40 30 36 50 M50 12 Q60 30 64 50" stroke="#0f1c0d" stroke-width="1" fill="none" opacity=".6"/>' +
  /* 얼굴(그늘) + 복면 + 빛나는 눈 */
  '<ellipse cx="50" cy="44" rx="14" ry="13" fill="#caa078"/>' +
  '<path d="M33 40 Q50 26 67 40 L67 33 Q50 20 33 33 Z" fill="#0f1c0d" opacity=".75"/>' +
  '<path d="M35 48 Q50 64 65 48 L65 60 Q50 72 35 60 Z" fill="#2b4a24" stroke="#07100a" stroke-width="1"/>' +
  '<ellipse cx="43.5" cy="42.5" rx="3" ry="1.7" fill="#bfff9a" filter="url(#'+u+'agl)"/><ellipse cx="56.5" cy="42.5" rx="3" ry="1.7" fill="#bfff9a" filter="url(#'+u+'agl)"/>' +
  '<ellipse cx="43.5" cy="42.5" rx="2" ry=".9" fill="#f2ffd9"/><ellipse cx="56.5" cy="42.5" rx="2" ry=".9" fill="#f2ffd9"/>' +
  '</svg>';

const MAGE_SVG = (u) =>
  '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMin slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<defs>' +
    '<radialGradient id="'+u+'mbg" cx="50%" cy="36%" r="78%"><stop offset="0" stop-color="#5a3aa8"/><stop offset=".55" stop-color="#1d1236"/><stop offset="1" stop-color="#07040f"/></radialGradient>' +
    '<linearGradient id="'+u+'mrb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b3aa6"/><stop offset="1" stop-color="#170c33"/></linearGradient>' +
    '<linearGradient id="'+u+'mht" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6c4cc4"/><stop offset=".6" stop-color="#35206a"/><stop offset="1" stop-color="#120a29"/></linearGradient>' +
    '<radialGradient id="'+u+'mor" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#c9b4ff"/><stop offset="1" stop-color="#7a56ff" stop-opacity="0"/></radialGradient>' +
  '</defs>' +
  '<rect width="100" height="100" fill="url(#'+u+'mbg)"/>' +
  '<g fill="#d9c9ff" opacity=".6"><circle cx="12" cy="32" r="1"/><circle cx="24" cy="14" r=".7"/><circle cx="92" cy="60" r=".9"/><circle cx="16" cy="56" r=".7"/><circle cx="78" cy="12" r=".8"/></g>' +
  /* 지팡이 + 마력 구슬 */
  '<path d="M87 46 V100" stroke="#6b4a2a" stroke-width="3" stroke-linecap="round"/>' +
  '<circle cx="87" cy="38" r="12" fill="url(#'+u+'mor)"/><circle cx="87" cy="38" r="4.2" fill="#f1e8ff" stroke="#b79cff" stroke-width="1"/>' +
  /* 로브 · 금빛 장식 */
  '<path d="M2 100 L7 76 Q26 62 50 66 Q74 62 93 76 L98 100 Z" fill="url(#'+u+'mrb)"/>' +
  '<path d="M28 72 Q50 88 72 72" stroke="#d9b45a" stroke-width="2" fill="none"/>' +
  '<path d="M50 80 V100" stroke="#d9b45a" stroke-width="1.4" opacity=".8"/>' +
  '<g fill="#d9b45a"><circle cx="22" cy="88" r="1.4"/><circle cx="36" cy="94" r="1"/><circle cx="66" cy="92" r="1.3"/><circle cx="78" cy="84" r="1"/></g>' +
  /* 얼굴 · 흰 수염 */
  '<ellipse cx="50" cy="47" rx="12.5" ry="13" fill="#e0bf9c"/>' +
  '<path d="M37 50 Q50 84 63 50 Q57 62 50 62 Q43 62 37 50 Z" fill="#ece8f4" stroke="#b9b4c8" stroke-width=".8"/>' +
  '<path d="M41 43 H47 M53 43 H59" stroke="#2a1840" stroke-width="2" stroke-linecap="round"/>' +
  '<circle cx="44" cy="43.2" r="1" fill="#7fe9ff"/><circle cx="56" cy="43.2" r="1" fill="#7fe9ff"/>' +
  /* 뾰족 모자 */
  '<ellipse cx="50" cy="35" rx="31" ry="7" fill="#2a1858" stroke="#d9b45a" stroke-width="1.3"/>' +
  '<path d="M29 34 Q44 30 49 12 Q52 -2 70 6 Q58 10 64 34 Q47 40 29 34 Z" fill="url(#'+u+'mht)" stroke="#0b0618" stroke-width="1.2"/>' +
  '<path d="M30 33 Q48 39 64 33" stroke="#d9b45a" stroke-width="2" fill="none"/>' +
  '<circle cx="47" cy="36.4" r="2.2" fill="#7fe9ff" stroke="#d9b45a" stroke-width=".8"/>' +
  '</svg>';

// 직업 id → 초상화 SVG 문자열(임시 그림). u 는 gradient id 접두어(같은 화면에 여러 장이 있어도 id 가 겹치지 않게 장마다 다르게 줄 것)
function portraitFallback(cls, u){
  u = u || 'p';
  return cls === 'archer' ? ARCHER_SVG(u) : cls === 'mage' ? MAGE_SVG(u) : KNIGHT_SVG(u);
}

// 직업 id → 초상화 파일 경로 (PORTRAIT.src 가 있으면 모든 직업 공통)
function portraitSrc(cls){
  const P = (typeof PORTRAIT !== 'undefined') ? PORTRAIT : {};
  if (P.src) return P.src;
  return (P.dir || 'portraits/players').replace(/\/+$/, '') + '/' + (CLASSES[cls] ? cls : 'knight') + '.png';
}

// 로비 카드·하단 UI 가 쓰는 초상화 HTML: portraits/players/<직업>.png 를 보여 주고, 파일이 없으면 임시 SVG 로 되돌린다
function portraitSVG(cls, u){
  cls = CLASSES[cls] ? cls : 'knight'; u = u || 'p';
  return '<img src="' + portraitSrc(cls) + '" alt="" draggable="false" onerror="this.outerHTML=portraitFallback(\'' + cls + '\',\'' + u + '\')">';
}

(function(){
  const box = document.getElementById('portrait');
  if (!box || IN_LOBBY) return;                      // 로비에서는 게임 하단 UI 를 안 쓰므로 그리지 않음
  box.innerHTML = portraitSVG(ACTIVE.cls, 'hud');
  box.title = ACTIVE.name + ' · ' + classDef().name;
  const nm = document.getElementById('uName');
  if (nm) nm.textContent = ACTIVE.name;               // 하단 정보창 이름 = 로비에서 만든 캐릭터 이름
})();
