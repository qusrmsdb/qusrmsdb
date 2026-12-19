/* 레벨별 필요 경험치 표 — config.js 의 EXP_NEED 를 바꾼 뒤 결과를 한눈에 보는 도구 (게임 실행에는 불필요)
   사용: node tools/exp_table.js [최고레벨=MAX_LEVEL] [간격=자동]
   예)   node tools/exp_table.js 600 50        → 1, 50, 100, … 600 레벨의 필요 경험치 */
const fs = require('fs'), vm = require('vm'), path = require('path');
const dir = path.join(__dirname, '..');
const ctx = { state: { lvl: 1 } }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(dir, 'config.js'), 'utf8') + ';' + fs.readFileSync(path.join(dir, 'stats.js'), 'utf8')
  .split('\n').filter(l => !/^const (isMax|weaponAtk)/.test(l)).join('\n').split('// 직업 배율')[0]
  + ';this.__r={MAX_LEVEL,EXP_NEED,expNeed,expPower}', ctx);
const R = ctx.__r, top = Math.min(+process.argv[2] || R.MAX_LEVEL, R.MAX_LEVEL), step = +process.argv[3] || Math.max(1, Math.round(top / 20));
const fmt = n => n >= 1e12 ? (n / 1e12).toFixed(2) + 'T' : n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n);
console.log('레벨'.padEnd(8) + '필요 경험치'.padEnd(16) + '적용 지수'.padEnd(10) + '누적 경험치');
let sum = 0, L = 1;
const show = new Set([1]); for (let l = step; l <= top; l += step) show.add(l); show.add(top);
for (; L <= top; L++) { const n = R.expNeed(L); if (show.has(L)) console.log(String(L).padEnd(8) + fmt(n).padEnd(16) + ('^' + R.expPower(L).toFixed(3)).padEnd(10) + fmt(sum)); sum += n; }
