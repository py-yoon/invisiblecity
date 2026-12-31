// 첫 화면 카드 그림(public/home/rail.svg): 지금 있는 철도망은 회색, 5차 계획 노선은 분홍으로 그린다.
// 쓰는 법: node scripts/home-rail-art.mjs <seoul-redev/web/public/rail-app> public/home/rail.svg
import fs from 'node:fs'; import vm from 'node:vm';
const [dir, out] = process.argv.slice(2);
const ctx = {}; vm.createContext(ctx);
const src = ['base.js', 'real.js', 'data.js'].map((f) => fs.readFileSync(`${dir}/${f}`, 'utf8')).join('\n');
vm.runInContext(src + '\nthis.LINES = LINES; this.BASE = BASE;', ctx);
// 서울 중심 틀(400x260). 위도 1도 ≈ 경도 1.26도
const cy = 37.5, cx = 126.99, hw = 0.5, hh = hw * (260 / 400) / 1.26;
const X = (lng) => (lng - (cx - hw)) / (2 * hw) * 400;
const Y = (lat) => ((cy + hh) - lat) / (2 * hh) * 260;
const d = (p) => 'M' + p.map(([lat, lng]) => X(lng).toFixed(1) + ' ' + Y(lat).toFixed(1)).join('L');
const g = (paths, style) => `<path d="${paths.map(d).join('')}" ${style} stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const plan = ctx.LINES.flatMap((l) => l.paths);
const dots = plan.flatMap((p) => [p[0], p[p.length - 1]])
  .map(([lat, lng]) => `<circle cx="${X(lng).toFixed(1)}" cy="${Y(lat).toFixed(1)}" r="3.4"/>`).join('');
fs.writeFileSync(out, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">'
  + g(ctx.BASE.flatMap((l) => l.p), 'stroke="#d3d6db" stroke-width="1.8"')
  + g(plan, 'stroke="#e2456b" stroke-width="3.2"')
  + `<g fill="#fff" stroke="#e2456b" stroke-width="2">${dots}</g></svg>`);
