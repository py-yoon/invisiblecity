// 건축가 글 ↔ '건축, 걷다' 지도. 글 제목에 나온 이름으로 건축가를 찾는다(새 정기 글도 자동으로 붙는다).
import data from '../data/architect-links.json';

export interface ArchitectLink { name: string; href: string; kr: number; world: number; works: { name: string; href: string }[] }

const CATEGORIES = ['국내건축가', '해외건축가'];
// 글과 지도의 이름 표기가 다른 건축가: 글에 쓴 표기 → 지도의 대표 영문 이름
const ALIASES: Record<string, string> = {
  '비야케 잉겔스': 'Bjarke Ingels',
  '알바루 시자': 'Álvaro Siza',
  '벤 판 베르컬': 'Ben van Berkel',
  '대니얼 리버스킨드': 'Daniel Libeskind',
  '노먼 포스터': 'Norman Foster',
  '르 코르뷔지에': 'Le Corbusier',
  '헤르조그 & 드 뫼롱': 'Herzog & de Meuron',
  '최욱': 'Choi Wook',
  '시저 펠리': 'César Pelli',
};
const norm = (s: string) => s.normalize('NFC').replace(/[\s·&.,-]/g, '');
const table = [
  ...Object.entries(ALIASES).map(([name, canon]) => ({ name, a: data.find((d) => d.canon === canon) })),
  ...data.flatMap((a) => a.names.map((name) => ({ name, a }))),
].filter((r) => r.a).sort((x, y) => norm(y.name).length - norm(x.name).length);

export function architectOf(title: string, categories: string[]): ArchitectLink | undefined {
  if (!categories.some((c) => CATEGORIES.includes(c))) return undefined;
  const hay = norm(title);
  const hit = table.find((r) => hay.includes(norm(r.name)));
  if (!hit?.a) return undefined;
  const { canon, kr, world, works } = hit.a;
  return {
    name: hit.name,
    href: `/architect/map?country=${world ? 'WORLD' : 'KR'}&architect=${encodeURIComponent(canon)}`,
    kr,
    world,
    works: works.map((w) => ({ name: w.name, href: `/architect/map?building=${w.id}` })),
  };
}
