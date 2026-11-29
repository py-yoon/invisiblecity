// 대한민국 돌 지도: 1:25만 수치지질도(public/data/*.json)를 MapLibre로 칠한다.
const CLASS = [
  ['plu', '심성암', '#e2735f', '땅속 깊은 곳에서 마그마가 천천히 식은 돌. 화강암이 대부분입니다.'],
  ['vol', '화산암', '#f3ab5e', '화산에서 나온 용암·화산재가 굳은 돌. 현무암, 안산암, 유문암, 응회암.'],
  ['dyk', '맥암·반암', '#a8456d', '땅속 틈을 따라 들어간 마그마가 굳은 좁은 띠.'],
  ['sed', '퇴적암', '#e6cf78', '자갈·모래·진흙·생물 껍데기가 쌓여 굳은 돌. 사암, 셰일, 역암, 석회암.'],
  ['met', '변성암', '#7f92c9', '열과 압력을 받아 바뀐 돌. 편마암, 편암, 천매암, 규암.'],
  ['unc', '굳지 않은 퇴적층·매립지', '#f2ecd6', '강가의 모래·자갈·진흙, 사람이 메운 땅.'],
];
const AGE = [
  ['Q', '제4기', '#f6ef6c', '258만 년 전부터 지금'],
  ['N', '신진기·고진기', '#fcb45a', '6600만~258만 년 전'],
  ['K', '백악기', '#8ccb57', '1억 4500만~6600만 년 전'],
  ['J', '쥐라기', '#38b2c9', '2억 100만~1억 4500만 년 전'],
  ['T', '트라이아스기', '#a362a8', '2억 5200만~2억 100만 년 전'],
  ['P', '페름기', '#ec5a46', '2억 9900만~2억 5200만 년 전'],
  ['C', '석탄기', '#6aa79b', '3억 5900만~2억 9900만 년 전'],
  ['O', '오르도비스기', '#14a886', '4억 8500만~4억 4300만 년 전'],
  ['E', '캄브리아기', '#86a35e', '5억 3900만~4억 8500만 년 전'],
  ['PC', '선캄브리아시대', '#e06b98', '5억 3900만 년보다 오래 전'],
  ['X', '시대 미상', '#c9c4ba', '자료에 시대가 적혀 있지 않은 칸'],
];
const NA_COLOR = '#d9d6cf';
const cls = Object.fromEntries(CLASS.map((r) => [r[0], r]));
const age = Object.fromEntries(AGE.map((r) => [r[0], r]));

const state = { mode: 'c', off: new Set(), sel: null };
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 공통 띠 메뉴
const SITES = [
  ['FACTORY', '공장용지 지도', 'https://invisiblecity.co.kr/factory/'],
  ['RETRACK', '서울 재개발·재건축', 'https://retrack.invisiblecity.co.kr/'],
  ['ARCHITECT', '건축, 걷다', 'https://invisiblecity.co.kr/architect'],
  ['NIMBY MAP', '전국 기피시설 지도', 'https://invisiblecity.co.kr/nimby/'],
  ['SPIRE', '세계 최고층 빌딩 도감', 'https://invisiblecity.co.kr/spire/'],
  ['UNDERGROUND', '땅 아래 대한민국', 'https://invisiblecity.co.kr/underground/'],
  ['GEOLOGY', '대한민국 돌 지도', 'https://invisiblecity.co.kr/geology/'],
];
$('#icbar-sites').innerHTML = SITES.map(([b, t, h]) =>
  `<li><a href="${h}"${b === 'GEOLOGY' ? ' aria-current="page"' : ''}><b>${b}</b>${esc(t)}</a></li>`).join('');

const fillColor = () => {
  const rows = state.mode === 'c' ? CLASS : AGE;
  const key = state.mode;
  const m = ['match', ['get', key]];
  rows.forEach(([k, , col]) => m.push(k, state.off.has(k) ? '#ece9e2' : col));
  m.push(NA_COLOR);
  // 정보 없는 칸은 시대 보기에서도 회색
  return ['case', ['==', ['get', 'c'], 'na'], NA_COLOR, m];
};

let stats = null;
function renderLegend() {
  const rows = state.mode === 'c' ? CLASS : AGE;
  const pct = stats ? stats[state.mode] : {};
  $('#legend').innerHTML = rows.filter(([k]) => state.mode === 'c' || (pct[k] ?? 0) > 0).map(([k, name, col, d]) => `
    <li data-k="${k}" class="${state.off.has(k) ? 'off' : ''}" role="button" tabindex="0" aria-pressed="${!state.off.has(k)}">
      <span class="sw" style="background:${col}"></span>
      <b>${esc(name)}${state.mode === 'a' ? `<span class="yr">${esc(d)}</span>` : ''}</b>
      <span class="pct">${pct[k] != null ? pct[k].toFixed(1) + '%' : ''}</span>
      ${state.mode === 'c' ? `<span class="d">${esc(d)}</span>` : ''}
    </li>`).join('');
}

function toggleKey(k) {
  const rows = (state.mode === 'c' ? CLASS : AGE).map((r) => r[0]);
  const visible = rows.filter((x) => !state.off.has(x));
  if (visible.length === rows.length) {
    // 처음 누르면 그것만 남긴다
    rows.forEach((x) => x !== k && state.off.add(x));
  } else if (state.off.has(k)) {
    state.off.delete(k);
  } else {
    state.off.add(k);
    if (state.off.size === rows.length) state.off.clear();
  }
  apply();
}

$('#legend').addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) toggleKey(li.dataset.k); });
$('#legend').addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.k) { e.preventDefault(); toggleKey(e.target.dataset.k); }
});
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.mode; state.off.clear();
  document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  apply();
  if (state.sel) showCard(state.sel);
}));

let map;
function apply() {
  renderLegend();
  if (map && map.getLayer('litho')) map.setPaintProperty('litho', 'fill-color', fillColor());
}

// 바탕 지도: OpenFreeMap positron, 지명은 한글 우선
const KO = ['coalesce', ['get', 'name:ko'], ['get', 'name']];
const HIDE = /^(park|landcover_|landuse_|building|highway_path|highway_minor|road_|aeroway|railway_service|tunnel_)/;

map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/positron',
  bounds: [[125.0, 33.0], [130.0, 38.65]],
  fitBoundsOptions: { padding: 20 },
  minZoom: 5, maxZoom: 14,
  maxBounds: [[120, 30], [136, 42]],
  hash: 'm',
  attributionControl: { compact: true },
  localIdeographFontFamily: '"Pretendard Variable", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
});
map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');

map.on('load', async () => {
  const style = map.getStyle();
  for (const l of style.layers) {
    if (HIDE.test(l.id)) map.setLayoutProperty(l.id, 'visibility', 'none');
    else if (l.type === 'line' && l['source-layer'] === 'transportation') map.setPaintProperty(l.id, 'line-opacity', 0.4);
    if (l.type === 'symbol' && l.layout && l.layout['text-field'] && /label|name/.test(l.id) && !/shield/.test(l.id)) {
      map.setLayoutProperty(l.id, 'text-field', KO);
    }
  }
  const [lt, ft, st] = await Promise.all(['litho', 'fault', 'stats'].map((n) => fetch(`data/${n}.json`).then((r) => r.json())));
  stats = st;
  renderLegend();
  const litho = topojson.feature(lt, lt.objects[Object.keys(lt.objects)[0]]);
  const fault = topojson.feature(ft, ft.objects[Object.keys(ft.objects)[0]]);
  litho.features.forEach((f, i) => {
    f.id = i;
    const b = [180, 90, -180, -90];
    const rings = f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.coordinates.map((p) => p[0]);
    for (const r of rings) for (const [x, y] of r) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
    f.bbox = b;
  });
  LITHO = litho; readyRes();
  frames = await fetch('data/frame.json').then((r) => r.json());

  map.addSource('litho', { type: 'geojson', data: litho, tolerance: 0.2 });
  map.addSource('fault', { type: 'geojson', data: fault });
  const before = 'water';
  map.addLayer({ id: 'litho', type: 'fill', source: 'litho', paint: { 'fill-color': fillColor(), 'fill-opacity': 0.9 } }, before);
  map.addLayer({ id: 'litho-line', type: 'line', source: 'litho', minzoom: 8,
    paint: { 'line-color': 'rgba(40,30,20,.28)', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.2, 12, 0.7] } }, before);
  const fw = ['interpolate', ['linear'], ['zoom'], 6, 0.6, 12, 1.8];
  map.addLayer({ id: 'fault', type: 'line', source: 'fault', filter: ['!=', ['get', 't'], '추정단층'],
    paint: { 'line-color': '#2b2320', 'line-width': fw } }, before);
  map.addLayer({ id: 'fault-est', type: 'line', source: 'fault', filter: ['==', ['get', 't'], '추정단층'],
    paint: { 'line-color': '#2b2320', 'line-width': fw, 'line-dasharray': [3, 2] } }, before);
  map.addLayer({ id: 'litho-sel', type: 'line', source: 'litho',
    paint: { 'line-color': '#111', 'line-width': ['case', ['boolean', ['feature-state', 'sel'], false], 2.6, 0] } });
  map.setPaintProperty('water', 'fill-color', '#d4e2ea');
  await addSites();
  $('#loading').remove();
  // 다른 앱에서 온 주소: ?at=위도,경도
  const at = new URLSearchParams(location.search).get('at');
  const m = at && at.match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/);
  if (m) flyPick(+m[2], +m[1], 13);
});

// ===== 지질 명소: 국가유산(지구과학 천연기념물·명승) + 국가지질공원 지질명소 =====
const KINDS = {
  dino: ['공룡·익룡·새 발자국과 알', '#1f1b18'],
  fossil: ['그 밖의 화석', '#6b4f3a'],
  cave: ['동굴', '#5b5fa8'],
  land: ['지형·암석 천연기념물', '#0f7a6a'],
  geo: ['지질공원 명소', '#ffffff'],
};
const kindOf = (s) => (s.dino ? 'dino' : s.k);
const siteOn = Object.fromEntries(Object.keys(KINDS).map((k) => [k, true]));
let SITES_DATA = [];
async function addSites() {
  const [sites, ss] = await Promise.all(['sites', 'sites_stats'].map((n) => fetch(`data/${n}.json`).then((r) => r.json())));
  SITES_DATA = sites;
  const fc = { type: 'FeatureCollection', features: sites.map((s, i) => ({ type: 'Feature', id: i,
    geometry: { type: 'Point', coordinates: [s.lng, s.lat] }, properties: { i, k: kindOf(s) } })) };
  map.addSource('sites', { type: 'geojson', data: fc });
  const r = ['interpolate', ['linear'], ['zoom'], 6, ['match', ['get', 'k'], 'geo', 2.6, 3.8], 11, ['match', ['get', 'k'], 'geo', 5, 7]];
  map.addLayer({ id: 'sites', type: 'circle', source: 'sites', paint: {
    'circle-radius': r,
    'circle-color': ['match', ['get', 'k'], ...Object.entries(KINDS).flatMap(([k, v]) => [k, v[1]]), '#888'],
    'circle-stroke-color': ['match', ['get', 'k'], 'geo', '#1f1b18', '#ffffff'],
    'circle-stroke-width': ['case', ['boolean', ['feature-state', 'sel'], false], 3, 1.3],
  } });
  map.addLayer({ id: 'sites-label', type: 'symbol', source: 'sites', minzoom: 10,
    layout: { 'text-field': ['get', 'name'], 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true },
    paint: { 'text-color': '#1f1b18', 'text-halo-color': '#fff', 'text-halo-width': 1.4 } });
  // 이름 라벨용 속성
  fc.features.forEach((f) => { f.properties.name = sites[f.properties.i].name.replace(/\s*화석산지$/, ''); });
  map.getSource('sites').setData(fc);

  const cnt = (k) => sites.filter((s) => kindOf(s) === k).length;
  $('#kinds').innerHTML = Object.entries(KINDS).map(([k, [n, c]]) =>
    `<button class="btn kind on" data-k="${k}" aria-pressed="true"><i style="background:${c}"></i>${esc(n)} <span>${cnt(k)}</span></button>`).join('');
  $('#dino-fact').textContent = `공룡·익룡·새 발자국과 공룡알 화석산지 ${ss.dino}곳 가운데 지질도 칸에 들어오는 ${ss.dinoIn}곳을 보면 ${ss.dinoK}곳이 백악기(1억 4500만~6600만 년 전) 땅 위에 있습니다(나머지는 바닷가 칸 밖이거나 강가 퇴적층에 덮인 칸). 공룡이 살던 때 남해안과 경상도 일대는 큰 호수와 강이 있던 낮은 땅이었고, 그때 쌓인 진흙과 모래가 굳은 돌에 발자국이 남았습니다.`;
  map.on('click', 'sites', (e) => selectSite(e.features[0].id));
  map.on('mouseenter', 'sites', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'sites', () => { map.getCanvas().style.cursor = ''; });
}
function applySites() {
  const on = Object.keys(siteOn).filter((k) => siteOn[k]);
  for (const id of ['sites', 'sites-label']) map.setFilter(id, ['in', ['get', 'k'], ['literal', on]]);
  document.querySelectorAll('#kinds .kind').forEach((b) => { b.classList.toggle('on', siteOn[b.dataset.k]); b.setAttribute('aria-pressed', siteOn[b.dataset.k]); });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('#kinds .kind'); if (!b) return;
  siteOn[b.dataset.k] = !siteOn[b.dataset.k]; applySites();
});
$('#dino-go').addEventListener('click', () => {
  Object.keys(siteOn).forEach((k) => { siteOn[k] = k === 'dino'; }); applySites();
  if (state.mode !== 'a') document.querySelector('.tabs button[data-mode=a]').click();
  const d = SITES_DATA.filter((s) => s.dino);
  const b = d.reduce((b, s) => [Math.min(b[0], s.lng), Math.min(b[1], s.lat), Math.max(b[2], s.lng), Math.max(b[3], s.lat)], [180, 90, -180, -90]);
  map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 60 });
  gtag('event', 'dino');
});
$('#sites-all').addEventListener('click', () => { Object.keys(siteOn).forEach((k) => { siteOn[k] = true; }); applySites(); });

let selSite = null;
function selectSite(i) {
  if (selSite != null) map.setFeatureState({ source: 'sites', id: selSite }, { sel: false });
  select(null);
  selSite = i; map.setFeatureState({ source: 'sites', id: i }, { sel: true });
  const s = SITES_DATA[i], k = kindOf(s);
  const f = LITHO && featureAt(s.lng, s.lat), p = f && f.properties;
  const c = p && cls[p.c];
  const rock = p && p.c !== 'na' ? `${p.ag} ${p.r || p.n}`.replace(/\s*,\s*/g, '·') : '';
  $('#cardbody').innerHTML = `
    <span class="tag"><i style="background:${KINDS[k][1]};border:1px solid #1f1b18"></i>${esc(KINDS[k][0])}</span>
    <h3>${esc(s.name)}</h3>
    <div class="rock">${[s.her && `${s.her.kd} (${s.her.date}년 지정)`, s.park].filter(Boolean).map(esc).join(' · ')}</div>
    <dl>
      ${rock ? `<dt>이 자리 돌</dt><dd>${esc(rock)}${c ? ` <span style="color:var(--dim)">(${esc(c[1])})</span>` : ''}</dd>` : '<dt>이 자리 돌</dt><dd style="color:var(--dim)">지질도 칸 밖(바닷가·섬 가장자리)</dd>'}
      ${s.addr ? `<dt>주소</dt><dd>${esc(s.addr)}</dd>` : ''}
    </dl>
    ${s.d ? `<p class="sd">${esc(s.d)}</p>` : ''}
    ${s.approx ? '<p class="sd" style="color:#b06a00">위치는 마을·지명 기준으로 어림한 곳입니다.</p>' : ''}
    ${s.her ? `<p class="sd"><a href="${esc(s.her.url)}" target="_blank" rel="noopener">국가유산포털에서 자세히 ›</a></p>` : ''}`;
  $('#card').classList.add('show');
  map.flyTo({ center: [s.lng, s.lat], zoom: Math.max(map.getZoom(), 11), speed: 1.4 });
  gtag('event', 'site', { site: s.name });
}

let frames = null;
function frameOf(lng, lat) {
  if (!frames) return null;
  for (const f of frames.features) {
    const r = f.geometry.coordinates[0];
    const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
    if (lng >= Math.min(...xs) && lng <= Math.max(...xs) && lat >= Math.min(...ys) && lat <= Math.max(...ys)) return f.properties;
  }
  return null;
}

function showCard(sel) {
  const p = sel.p;
  const c = cls[p.c], a = age[p.a];
  const fr = frameOf(sel.lng, sel.lat);
  const tag = state.mode === 'c' || !a
    ? (c ? `<span class="tag"><i style="background:${c[2]}"></i>${esc(c[1])}</span>` : '<span class="tag">정보 없음</span>')
    : `<span class="tag"><i style="background:${a[2]}"></i>${esc(a[1])}</span>`;
  const dot = (t) => String(t || '').replace(/\s*,\s*/g, '·');
  const name = p.n && p.n !== '0' ? dot(p.n) : '';
  const rock = p.r && p.r !== '0' && dot(p.r) !== name ? dot(p.r) : '';
  $('#cardbody').innerHTML = p.c === 'na'
    ? `${tag}<h3>지질 정보가 없는 칸</h3><p style="display:block">이 칸에는 암석·시대가 적혀 있지 않습니다(호수·저수지나 도폭 가장자리 등).</p>`
    : `${tag}
      <h3>${esc(name || rock || '이름 없는 지층')}</h3>
      ${rock ? `<div class="rock">구성 암석: ${esc(rock)}</div>` : '<div class="rock"></div>'}
      <dl>
        <dt>갈래</dt><dd>${c ? esc(c[1]) : '-'}</dd>
        <dt>시대</dt><dd>${esc(p.ag)}${a && p.a !== 'X' ? ` <span style="color:var(--dim)">(${esc(a[3])})</span>` : ''}</dd>
        ${fr ? `<dt>도폭</dt><dd>1:25만 ${esc(fr.mapname)}${fr.suryear ? ` (${esc(fr.suryear)}년)` : ''}</dd>` : ''}
      </dl>
      ${c ? `<p>${esc(c[3])}</p>` : ''}
      ${nearUnderground(sel.lng, sel.lat)}`;
  $('#card').classList.add('show');
}

// 땅 아래 대한민국(/underground/)의 장소·역 가운데 가까운 곳
const UG = { P: [], S: [] };
for (const f of ['places', 'stations']) {
  const s = document.createElement('script');
  s.src = `/underground/data/${f}.js`;
  s.onload = () => { UG.P = window.PLACES || []; UG.S = window.STATIONS || []; };
  document.head.appendChild(s);
}
const km = (lng1, lat1, lng2, lat2) => {
  const R = 6371, r = Math.PI / 180;
  const a = Math.sin((lat2 - lat1) * r / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin((lng2 - lng1) * r / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};
function nearUnderground(lng, lat) {
  const c = [
    ...UG.P.filter((p) => p.depth != null).map((p) => ({ name: p.name, depth: p.depthText, d: km(lng, lat, p.lng, p.lat), h: `#p=${p.id}`, lim: 4 })),
    ...UG.S.filter((s) => s.depth > 0).map((s) => ({ name: `${s.name}역 ${s.line}호선`, depth: `승강장 지하 ${s.depth}m`, d: km(lng, lat, s.lng, s.lat), h: `#s=${encodeURIComponent(`${s.name}|${s.line}`)}`, lim: 1.2 })),
  ].filter((x) => x.d <= x.lim).sort((a, b) => a.d - b.d).slice(0, 3);
  if (!c.length) return '';
  return `<div class="ug"><b>가까운 땅속 공간</b>${c.map((x) => `<a href="/underground/${x.h}">${esc(x.name)} <span>${esc(x.depth)} · ${x.d < 0.05 ? '바로 이 자리' : x.d < 1 ? Math.round(x.d * 1000) + 'm' : x.d.toFixed(1) + 'km'}</span></a>`).join('')}</div>`;
}
$('#card .x').addEventListener('click', () => { $('#card').classList.remove('show'); select(null); });

function select(sel) {
  if (state.sel) map.setFeatureState({ source: 'litho', id: state.sel.id }, { sel: false });
  state.sel = sel;
  if (sel) { map.setFeatureState({ source: 'litho', id: sel.id }, { sel: true }); showCard(sel); }
}

// 화면 그리기와 상관없이 데이터에서 바로 칸을 찾는다(점-다각형 판정, 경계 상자로 먼저 거름)
let LITHO = null, readyRes;
const ready = new Promise((r) => { readyRes = r; });
const inRing = (x, y, r) => {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const inPoly = (x, y, poly) => inRing(x, y, poly[0]) && !poly.slice(1).some((h) => inRing(x, y, h));
function featureAt(x, y) {
  for (const f of LITHO.features) {
    const b = f.bbox; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
    const g = f.geometry;
    if (g.type === 'Polygon' ? inPoly(x, y, g.coordinates) : g.coordinates.some((p) => inPoly(x, y, p))) return f;
  }
  return null;
}
function pickAt(lngLat) {
  const f = LITHO && featureAt(lngLat.lng, lngLat.lat);
  if (!f) { $('#card').classList.remove('show'); select(null); return false; }
  select({ id: f.id, p: f.properties, lng: lngLat.lng, lat: lngLat.lat });
  return true;
}
map.on('click', (e) => {
  if (map.getLayer('sites') && map.queryRenderedFeatures(e.point, { layers: ['sites'] }).length) return; // 명소 점은 따로 처리
  if (selSite != null) { map.setFeatureState({ source: 'sites', id: selSite }, { sel: false }); selSite = null; }
  pickAt(e.lngLat);
});
map.on('mousemove', 'litho', () => { map.getCanvas().style.cursor = 'pointer'; });
map.on('mouseleave', 'litho', () => { map.getCanvas().style.cursor = ''; });

let pin = null;
async function flyPick(lng, lat, zoom, label) {
  await ready;
  if (pin) pin.remove();
  pin = new maplibregl.Marker({ color: '#111' }).setLngLat([lng, lat]).addTo(map);
  if (label) pin.setPopup(new maplibregl.Popup({ offset: 24, closeButton: false }).setText(label));
  map.flyTo({ center: [lng, lat], zoom, speed: 1.6 });
  if (!pickAt({ lng, lat })) {
    $('#cardbody').innerHTML = '<h3>이 자리는 지질도 밖입니다</h3><p style="display:block">지질도는 남한과 북쪽 일부 도폭만 덮습니다.</p>';
    $('#card').classList.add('show');
  }
}

fetch('data/spots.json').then((r) => r.json()).then((spots) => {
  $('#spots').innerHTML = spots.map((s, i) => `<button class="btn" data-i="${i}" title="${esc(s.blurb)}">${esc(s.name)}</button>`).join('');
  $('#spots').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const s = spots[b.dataset.i];
    flyPick(s.lon, s.lat, s.zoom, `${s.name}: ${s.blurb}`);
    gtag('event', 'spot', { spot: s.id });
  });
});

// 주소·장소 검색: OSM Nominatim (이용 규칙상 입력 중 자동완성 없이 '찾기'를 눌렀을 때만, 1초에 한 번 이하)
let lastSearch = 0, found = [];
const resultsEl = $('#results');
const closeResults = () => { resultsEl.hidden = true; };
function showResults(html) { resultsEl.innerHTML = html; resultsEl.hidden = false; }
function choose(i) {
  const r = found[i]; if (!r) return;
  closeResults(); $('#q').blur();
  flyPick(+r.lon, +r.lat, r.type === 'administrative' || r.addresstype === 'city' ? 11 : 13, r.name || r.display_name.split(',')[0]);
  gtag('event', 'search');
}
$('#search').addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = $('#q').value.trim(); if (!q) return;
  const wait = 1100 - (Date.now() - lastSearch); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastSearch = Date.now();
  showResults('<li class="msg">찾는 중…</li>');
  try {
    const u = 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ q, countrycodes: 'kr', format: 'jsonv2', limit: '6', 'accept-language': 'ko' });
    found = await fetch(u).then((r) => r.json());
  } catch { found = []; return showResults('<li class="msg">검색이 잠시 안 됩니다. 조금 뒤 다시 해 보세요.</li>'); }
  if (!found.length) return showResults('<li class="msg">찾지 못했습니다. 동 이름이나 역·건물 이름으로도 해 보세요.</li>');
  if (found.length === 1) return choose(0);
  showResults(found.map((r, i) => {
    const parts = r.display_name.split(',').map((s) => s.trim()).filter((s) => s !== '대한민국' && !/^\d{5}$/.test(s));
    return `<li role="option" data-i="${i}">${esc(r.name || parts[0])}<small>${esc(parts.slice(r.name ? 1 : 0).reverse().join(' '))}</small></li>`;
  }).join(''));
});
resultsEl.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) choose(+li.dataset.i); });
document.addEventListener('click', (e) => { if (!e.target.closest('#search')) closeResults(); });
$('#q').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeResults(); });

$('#locate').addEventListener('click', () => {
  if (!navigator.geolocation) {
    $('#cardbody').innerHTML = '<h3>이 브라우저는 위치를 알려 주지 않습니다</h3>';
    return $('#card').classList.add('show');
  }
  const b = $('#locate'); b.textContent = '위치 찾는 중…';
  navigator.geolocation.getCurrentPosition((pos) => {
    b.textContent = '내 위치의 돌';
    flyPick(pos.coords.longitude, pos.coords.latitude, 12, '지금 위치');
    gtag('event', 'locate');
  }, () => { b.textContent = '내 위치의 돌'; $('#cardbody').innerHTML = '<h3>위치를 받지 못했습니다</h3><p style="display:block">브라우저에서 위치 권한을 허용해 주세요.</p>'; $('#card').classList.add('show'); },
  { enableHighAccuracy: false, timeout: 10000 });
});

$('#faults').addEventListener('click', (e) => {
  const on = e.currentTarget.classList.toggle('on');
  e.currentTarget.setAttribute('aria-pressed', on);
  for (const id of ['fault', 'fault-est']) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
});

renderLegend();
