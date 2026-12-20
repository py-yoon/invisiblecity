// 공시가격 찾기: 주소·단지 이름 → 필지(PNU) → 공동주택가격 또는 개별주택가격 (국토교통부, 브이월드 국가중점데이터).
// 브이월드는 CORS 헤더가 없고 해외 서버(Cloudflare)에서는 막혀서, 브라우저가 JSONP로 직접 부른다.
// 키는 공개 저장소에 두지 않고 사이트 Worker(/api/vworld-key, 시크릿 VWORLD_KEY)에서 받아 온다.
const DOMAIN = 'invisiblecity.co.kr';
const BASES = {
  search: { url: 'https://api.vworld.kr/req/search', fixed: { service: 'search', request: 'search', version: '2.0' } },
  apt: { url: 'https://api.vworld.kr/ned/data/getApartHousingPriceAttr', fixed: {} },
  house: { url: 'https://api.vworld.kr/ned/data/getIndvdHousingPriceAttr', fixed: {} },
};
let keyP: Promise<string> | null = null;
const getKey = () => (keyP ??= fetch('/api/vworld-key').then((r) => r.json()).then((j) => {
  if (!j.key) throw new Error('공시가격 조회를 준비하지 못했습니다');
  return j.key as string;
}).catch((e) => { keyP = null; throw e; }));
let seq = 0;

async function vw<T>(api: keyof typeof BASES, p: Record<string, string>, timeoutMs = 15000): Promise<T> {
  const key = await getKey(), b = BASES[api];
  const qs = new URLSearchParams({ ...b.fixed, ...p, key, domain: DOMAIN, format: 'json' });
  return new Promise((resolve, reject) => {
    const cb = `__gs${Date.now().toString(36)}${seq++}`;
    const s = document.createElement('script');
    const w = window as unknown as Record<string, unknown>;
    const done = () => { clearTimeout(timer); delete w[cb]; s.remove(); };
    const timer = setTimeout(() => { done(); reject(new Error('공시가격 서버가 응답하지 않습니다')); }, timeoutMs);
    w[cb] = (data: T) => { done(); resolve(data); };
    s.onerror = () => { done(); reject(new Error('공시가격 서버를 부르지 못했습니다')); };
    s.src = `${b.url}?${qs}&callback=${cb}`;
    document.head.appendChild(s);
  });
}

export interface Hit { pnu: string; road: string; parcel: string; bldg: string }
type Item = { id: string; title?: string; address: { road?: string; parcel?: string; bldnm?: string } };
type SearchRes = { response: { status: string; result?: { items: Item[] } } };

// 붙여 쓴 번지에 띄어쓰기: "송월길99" → "송월길 99"
const tidy = (q: string) => q.trim().replace(/([로길동리가])(\d+(?:-\d+)?)(?![\d가길])/g, '$1 $2').replace(/\s+/g, ' ');

async function searchAddr(query: string, category: 'road' | 'parcel', size = 10) {
  const r = await vw<SearchRes>('search', { size: String(size), query, type: 'address', category });
  return r.response.result?.items ?? [];
}

/** 주소(도로명 → 지번)로 찾고, 없으면 장소(아파트 이름)로 찾아 그 도로명 주소를 다시 찾는다. */
export async function search(raw: string): Promise<Hit[]> {
  const q = tidy(raw), hits: Hit[] = [];
  const add = (it: Item) => {
    if (!/^\d{19}$/.test(it.id) || hits.some((h) => h.pnu === it.id)) return;
    hits.push({ pnu: it.id, road: it.address.road ?? '', parcel: it.address.parcel ?? '', bldg: it.address.bldnm ?? '' });
  };
  for (const cat of ['road', 'parcel'] as const) {
    (await searchAddr(q, cat)).forEach(add);
    if (hits.length) return hits;
  }
  const r = await vw<SearchRes>('search', { size: '15', query: q, type: 'place' });
  const roads = [...new Set((r.response.result?.items ?? []).map((it) => it.address.road).filter(Boolean) as string[])].slice(0, 5);
  for (const road of roads) (await searchAddr(road, 'road', 3)).forEach(add);
  return hits;
}

type Ned<K extends string, F> = { [k in K]?: { totalCount: string; field?: F[] } } & { response?: { totalCount: string } };
type AptRow = { stdrYear: string; dongNm: string; hoNm: string; prvuseAr: string; pblntfPc: string; aphusNm: string; floorNm: string };
type HouseRow = { stdrYear: string; housePc: string; buldCalcTotAr: string; ldCodeNm: string; mnnmSlno: string };

const ned = <T>(api: 'apt' | 'house', p: Record<string, string>) => vw<T>(api, { numOfRows: '1000', pageNo: '1', ...p });
// 올해 공시(4월 말) 전이면 작년 값을 쓴다
const years = () => { const y = new Date().getFullYear(); return [String(y), String(y - 1)]; };

export interface Complex { kind: 'apt'; name: string; year: string; total: number; dongs: string[] }
export interface House { kind: 'house'; year: string; price: number; area: number; addr: string }

/** 필지가 공동주택이면 단지 정보(동 목록은 첫 1,000호에서 모은 것), 단독주택이면 공시가격, 둘 다 아니면 null */
export async function probe(pnu: string): Promise<Complex | House | null> {
  for (const year of years()) {
    const a = await ned<Ned<'apartHousingPrices', AptRow>>('apt', { pnu, stdrYear: year });
    const rows = a.apartHousingPrices?.field ?? [];
    if (rows.length) {
      const dongs = [...new Set(rows.map((r) => r.dongNm))].sort((x, y) => x.localeCompare(y, 'ko', { numeric: true }));
      return { kind: 'apt', name: rows[0].aphusNm, year, total: Number(a.apartHousingPrices!.totalCount), dongs };
    }
  }
  for (const year of years()) {
    const h = await ned<Ned<'indvdHousingPrices', HouseRow>>('house', { pnu, stdrYear: year });
    const row = h.indvdHousingPrices?.field?.[0];
    if (row) return { kind: 'house', year, price: Number(row.housePc), area: Number(row.buldCalcTotAr), addr: `${row.ldCodeNm} ${row.mnnmSlno}` };
  }
  return null;
}

export interface Unit { year: string; price: number; area: number; dong: string; ho: string; name: string }
const bare = (s: string, unit: string) => s.trim().replace(new RegExp(`${unit}$`), '').trim();

/** 동·호수로 공동주택 공시가격 */
export async function unitPrice(pnu: string, year: string, dong: string, ho: string): Promise<Unit | null> {
  const p: Record<string, string> = { pnu, stdrYear: year, hoNm: bare(ho, '호') };
  if (dong.trim()) p.dongNm = bare(dong, '동');
  const a = await ned<Ned<'apartHousingPrices', AptRow>>('apt', p);
  const r = a.apartHousingPrices?.field?.[0];
  return r ? { year: r.stdrYear, price: Number(r.pblntfPc), area: Number(r.prvuseAr), dong: r.dongNm, ho: r.hoNm, name: r.aphusNm } : null;
}
