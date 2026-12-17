/**
 * render-DeathKnight-side.js — 데스나이트 이동용 그림 (오른쪽을 바라봄, 정지 그림)
 *   renderDeathKnightSide(ctx, x, y, scale)   // scale 1 = 868×1160, 배경 투명
 * render-DeathKnight.js 의 그림(왼쪽을 보며 검을 쥔 모습)을 좌우로 뒤집어 그립니다. (그 파일을 먼저 불러와야 함)
 * 왼쪽으로 갈 때는 deathknight.js 가 다시 뒤집습니다.
 */
(function (root) {
  'use strict';
  let cache = null;
  function renderDeathKnightSide(ctx, x = 0, y = 0, scale = 1) {
    if (!cache || cache.scale !== scale) {
      const cv = document.createElement('canvas');
      root.deathKnightPaint(cv, { width: 868 * scale, shadow: false });
      cache = { scale, cv };
    }
    ctx.save(); ctx.translate(x + cache.cv.width, y); ctx.scale(-1, 1); ctx.drawImage(cache.cv, 0, 0); ctx.restore();
  }
  root.renderDeathKnightSide = renderDeathKnightSide;
})(typeof window !== 'undefined' ? window : globalThis);
