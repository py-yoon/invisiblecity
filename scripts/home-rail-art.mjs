// 첫 화면 카드 그림: 철도 지도 자료(data.js)의 노선을 그대로 그린다
import fs from 'node:fs'; import vm from 'node:vm';
const [dir, out] = process.argv.slice(2);
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(dir + '/real.js', 'utf8') + '\n' + fs.readFileSync(dir + '/data.js', 'utf8') + '\nthis.LINES = LINES;', ctx);
// 서울 중심 틀(400x260 비율). 위도 1도 ≈ 경도 1.26도
const cy = 37.43, cx = 127.0, hw = 0.66, hh = hw * (260 / 400) / 1.26;
const X = (lng) => ((lng - (cx - hw)) / (2 * hw) * 400).toFixed(1);
const Y = (lat) => (((cy + hh) - lat) / (2 * hh) * 260).toFixed(1);
let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">';
for (const l of ctx.LINES) for (const p of l.paths)
  s += `<path d="M${p.map(([lat, lng]) => X(lng) + ' ' + Y(lat)).join('L')}" stroke="${l.color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
fs.writeFileSync(out, s + '</svg>');
console.log(ctx.LINES.length, 'lines', s.length, 'bytes');
