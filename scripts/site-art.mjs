// 첫 화면 사이트 카드 그림을 각 사이트의 실제 자료로 그린다 → public/home/*.svg
//   node scripts/site-art.mjs     (자료가 이 컴퓨터의 옆 폴더에 있어야 한다. 결과 SVG를 커밋하므로 빌드 때는 돌지 않는다)
// 재개발(필지)과 돌 지도(지층)는 원자료가 비영리 조건이라 자료를 쓰지 않은 그림이다.
import fs from 'node:fs';
const P = new URL('../../../', import.meta.url).pathname; // ~/Documents/Project/
const read = (f) => fs.readFileSync(decodeURI(P) + f, 'utf8');
const OUT = 'public/home/';
const C = { res: '#f0b400', com: '#e2456b', ind: '#7454c4', grn: '#4c9f50', ink: '#1b1d22', mute: '#c9ccd2' };
const W = 400, H = 260;
const save = (n, body) => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}${n}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${body}</svg>\n`);
  console.log(n, fs.statSync(`${OUT}${n}.svg`).size);
};
// 좌표 [경도, 위도]들을 상자 안에 비율대로 놓고 점 하나를 길이 0인 선으로 찍는다
const dots = (pts, [w, s, e, n], color, r, pad = 14) => {
  const kx = Math.cos(((s + n) / 2) * Math.PI / 180);
  const k = Math.min((W - pad * 2) / ((e - w) * kx), (H - pad * 2) / (n - s));
  const ox = (W - (e - w) * kx * k) / 2, oy = (H - (n - s) * k) / 2;
  const seen = new Set(), d = r < 2 ? 0 : 1; // 작은 점은 정수 자리로 합쳐 파일을 줄인다
  for (const [x, y] of pts) if (x > w && x < e && y > s && y < n) seen.add(`${(ox + (x - w) * kx * k).toFixed(d)} ${(oy + (n - y) * k).toFixed(d)}`);
  if (seen.size < 20) throw new Error(`점이 너무 적다: ${seen.size}`);
  return `<path d="${[...seen].map((p) => `M${p}h0`).join('')}" stroke="${color}" stroke-width="${r}" stroke-linecap="round" fill="none"/>`;
};
// 본토가 카드 폭을 채우도록 남쪽을 조금 자른다
const KOREA = [125.9, 34.2, 129.7, 38.4];

// 자료 구조가 바뀌어도 되게, 객체를 훑어 위도·경도를 모은다
const coords = (o, out = []) => {
  if (o && typeof o === 'object') {
    const y = +(o.lat ?? o.y), x = +(o.lng ?? o.lon ?? o.x);
    if (x > 120 && x < 135 && y > 30 && y < 40) out.push([x, y]);
    for (const v of Object.values(o)) if (typeof v === 'object') coords(v, out);
  }
  return out;
};
save('factory', dots(coords(JSON.parse(read('Developing/factory-map/data/danji.json'))), KOREA, C.ind, 4.2));

const nimby = 'Final Virsion/ghmun-nimby-map/data/';
save('nimby', ['sewage', 'lpg', 'substation', 'landfill', 'incinerator'].map((f, i) =>
  dots(JSON.parse(read(`${nimby}${f}.json`)).f.map((v) => v.c), KOREA, i < 3 ? C.ink : C.com, i < 3 ? 1.5 : 4)).join(''));

const archi = [...read('Final Virsion/ghmun-archi2/src/data/architectures.ts').matchAll(/"?lat"?:\s*([\d.]+),\s*"?lng"?:\s*([\d.]+)/g)].map((m) => [+m[2], +m[1]]);
save('architect', dots(archi, [126.86, 37.485, 127.11, 37.605], C.grn, 7));

const heights = [...read('Final Virsion/city_worlds-tallest/src/data/buildings.ts').matchAll(/architecturalM:\s*([\d.]+)/g)].map((m) => +m[1]).sort((a, b) => b - a).slice(0, 34);
if (heights.length < 20) throw new Error('빌딩 높이를 읽지 못했다');
const bw = W / heights.length;
save('spire', [...heights.filter((_, i) => i % 2).reverse(), ...heights.filter((_, i) => i % 2 === 0)]
  .map((m, i) => { const h = m / heights[0] * (H - 24); return `<path d="M${(i * bw + 1.5).toFixed(1)} ${H}v-${h.toFixed(1)}h${(bw - 3).toFixed(1)}V${H}z" fill="${m === heights[0] ? C.com : C.ink}"/>`; }).join(''));

const st = JSON.parse(read('Developing/underground/data/stations.js').match(/window\.STATIONS=(\[[\s\S]*\]);?/)[1]).filter((s) => s.depth > 0).sort((a, b) => a.line - b.line || 0);
const deep = Math.max(...st.map((s) => s.depth)), sw = W / st.length;
save('underground', `<path d="M0 26H${W}" stroke="${C.ink}" stroke-width="2"/><path d="${st.map((s, i) => `M${((i + 0.5) * sw).toFixed(1)} 27v${(s.depth / deep * (H - 48)).toFixed(1)}`).join('')}" stroke="${C.res}" stroke-width="${(sw * 0.6).toFixed(2)}"/>`);

// 필지 그림: 길로 나뉜 블록, 그중 몇 곳이 정비구역
const plots = [];
for (let r = 0, y = -10; r < 6; r++, y += 48) for (let c = 0, x = -30 + r * 9; c < 10; c++) {
  const w = 34 + ((r * 7 + c * 5) % 4) * 9; const on = [[1, 2], [1, 3], [2, 2], [2, 3], [3, 6], [4, 6], [3, 7]].some(([a, b]) => a === r && b === c);
  plots.push(`<path d="M${x} ${y}h${w}v19h-${w}zM${x} ${y + 21}h${w}v19h-${w}z" fill="${on ? C.res : '#dfe1e5'}"/>`); x += w + (c % 3 === 2 ? 12 : 3);
}
save('retrack', `<g transform="rotate(-8 200 130) translate(-10 6)">${plots.join('')}</g>`);

const layer = (y, a, color) => `<path d="M0 ${y}C90 ${y - a} 150 ${y + a} 220 ${y}S340 ${y - a} 400 ${y + a / 2}V${H}H0z" fill="${color}"/>`;
save('geology', layer(40, 26, '#dfe1e5') + layer(84, 30, C.res) + layer(126, 24, C.com) + layer(166, 28, C.ind) + layer(212, 20, C.ink) + `<path d="M262 0L214 ${H}" stroke="#fff" stroke-width="5"/>`);
