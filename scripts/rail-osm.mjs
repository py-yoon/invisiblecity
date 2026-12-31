// 철도 지도(/rail/)에서 "지금 있는 선로를 고치는 사업"의 실제 선형을 OpenStreetMap 에서 받아
// public/rail/real.js 로 쓴다. 사용: node scripts/rail-osm.mjs   (자료 © OpenStreetMap 기여자, ODbL)
// 선로 관계의 길들을 그래프로 묶어 기점~종점 최단 경로를 뽑고, 약 60m 오차로 줄인다.
import fs from 'node:fs';
const JOBS = [ // id: [OSM 관계, 기점, 종점 쪽 지점, (있으면) 기점에서 자를 거리 km — 보도자료 표의 연장]
  ['arex', 7919000, [37.5547, 126.9707], [37.4686, 126.4337]],
  ['ktx-gm-pt', 6094351, [37.4165, 126.8846], [36.951, 127.083]], // 수서평택고속선이 합쳐지는 평택 분기까지
  ['srt-2x', 6096884, [37.4874, 127.1012], [37.0189, 127.07]],
  ['gyeongbu-3x', 8842494, [37.3204, 126.9482], [36.81, 127.1465]],
  ['gyeonggang-2x', 8824194, [37.409, 127.2035], [37.2603, 127.4903]],
  ['gyeonggang-gtx', 8824194, [37.399, 127.253], [37.2828, 127.6283]], // GTX-D 가 함께 쓰는 경기광주~여주
  ['gyeongwon', 8817574, [38.1013, 127.074], [38.233, 127.163]],
];
// 계획 노선인데 OpenStreetMap 에 제안 선형(railway=proposed)이 그려져 있는 것: id: [길 번호, 기점]
const WAYS = [
  ['byeollae-ext', 888864941, [37.6454, 127.1238]],
  ['line8-osm', 888864940, [37.6698, 127.1149]], // 별가람~민락 부근까지만 그려져 있다
];
const HOSTS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
// 서버가 잦은 요청을 거절하므로 받은 응답은 node_modules/.rail-osm 에 두고 다시 쓴다(새로 받으려면 그 폴더를 지운다)
const CACHE = new URL('../node_modules/.rail-osm/', import.meta.url); fs.mkdirSync(CACHE, { recursive: true });
async function overpass(q, key) {
  const file = new URL(key + '.json', CACHE);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const j = await ask(q); fs.writeFileSync(file, JSON.stringify(j)); return j;
}
async function ask(q) {
  for (let k = 0; k < 3; k++, await new Promise(r => setTimeout(r, 15000))) for (const h of HOSTS) try { // 잦은 요청은 거절되므로 쉬었다 다시
    const r = await fetch(h, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'rail-map/1.0' }, signal: AbortSignal.timeout(60000) });
    if (r.ok) return await r.json();
  } catch {}
  throw new Error('Overpass 응답 없음');
}
const dist = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos(a[0] * Math.PI / 180)); // km
function route(ways, from, to, cut) {
  const pos = new Map(), adj = new Map();
  for (const w of ways) w.nodes.forEach((n, i) => {
    pos.set(n, [w.geometry[i].lat, w.geometry[i].lon]);
    if (i) { const m = w.nodes[i - 1], d = dist(pos.get(m), pos.get(n)); (adj.get(m) ?? adj.set(m, []).get(m)).push([n, d]); (adj.get(n) ?? adj.set(n, []).get(n)).push([m, d]); }
  });
  const near = p => [...pos].reduce((b, [n, q]) => { const d = dist(p, q); return d < b[1] ? [n, d] : b; }, [null, 1e9]);
  const [s, ds] = near(from);
  const D = new Map([[s, 0]]), prev = new Map(), done = new Set();
  for (;;) { // 노드 수가 수천 개라 단순 탐색으로 충분하다
    let u = null, best = 1e9; for (const [n, d] of D) if (!done.has(n) && d < best) { best = d; u = n; }
    if (u === null) break; done.add(u);
    for (const [v, d] of adj.get(u) || []) if (best + d < (D.get(v) ?? 1e9)) { D.set(v, best + d); prev.set(v, u); }
  }
  // 상·하행 선로가 서로 이어져 있지 않으므로, 종점은 기점과 이어진 노드 가운데서 고른다
  let t = null, dt = 1e9; for (const n of done) { const d = dist(to, pos.get(n)); if (d < dt) { dt = d; t = n; } }
  let path = []; for (let n = t; n !== undefined; n = prev.get(n)) path.push([...pos.get(n), D.get(n)]);
  path.reverse(); if (cut) path = path.filter(p => p[2] <= cut);
  return { path, km: path.at(-1)[2], gap: cut ? ds : Math.max(ds, dt) };
}
function simplify(p, tol) { // Douglas-Peucker, tol km
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]], k = Math.cos(a[0] * Math.PI / 180);
  let mi = 0, md = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const x = (p[i][1] - a[1]) * k, y = p[i][0] - a[0], bx = (b[1] - a[1]) * k, by = b[0] - a[0], L = bx * bx + by * by;
    const u = L ? Math.max(0, Math.min(1, (x * bx + y * by) / L)) : 0, d = Math.hypot(x - u * bx, y - u * by) * 111.2;
    if (d > md) { md = d; mi = i; }
  }
  return md <= tol ? [a, b] : [...simplify(p.slice(0, mi + 1), tol).slice(0, -1), ...simplify(p.slice(mi), tol)];
}
const out = {}, cache = new Map();
for (const [id, rel, from, to, cut] of JOBS) {
  if (!cache.has(rel)) cache.set(rel, (await overpass(`[out:json][timeout:120];relation(${rel});way(r)[railway](36.7,126.3,38.3,128.0);out geom;`, 'r' + rel)).elements);
  const r = route(cache.get(rel), from, to, cut), s = simplify(r.path, 0.06).map(p => [+p[0].toFixed(4), +p[1].toFixed(4)]);
  console.log(id, s.at(-1).join(','), r.km.toFixed(1) + 'km', '끝점 오차 ' + (r.gap * 1000).toFixed(0) + 'm', s.length + '점');
  if (r.gap > 1.5) throw new Error(id + ': 끝점이 선로에서 너무 멂');
  out[id] = s;
}
for (const [id, way, from] of WAYS) {
  const [w] = (await overpass(`[out:json][timeout:60];way(${way});out geom;`, 'w' + way)).elements;
  let p = w.geometry.map(g => [g.lat, g.lon]); if (dist(p[0], from) > dist(p.at(-1), from)) p.reverse();
  out[id] = simplify(p, 0.03).map(q => [+q[0].toFixed(4), +q[1].toFixed(4)]);
  console.log(id, w.tags.name, out[id].length + '점');
}
fs.writeFileSync(new URL('../public/rail/real.js', import.meta.url),
  '// scripts/rail-osm.mjs 가 만든 파일. 손으로 고치지 말 것. 선형 자료 © OpenStreetMap 기여자(ODbL)\nconst REAL = ' + JSON.stringify(out).replace(/"([\w-]+)":/g, '\n  "$1":') .replace(/}$/, '\n}') + ';\n');
