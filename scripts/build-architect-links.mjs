// 건축가 글에 붙는 '지도에서 보기' 카드 데이터(src/data/architect-links.json)를 만든다.
// node scripts/build-architect-links.mjs [archi2 저장소 경로]  (archi2 에 node_modules 가 있어야 한다)
// '건축, 걷다' 지도에 건물이 늘면 다시 돌린다. 글과 건축가를 잇는 규칙은 src/lib/architect-links.ts.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const archi = path.resolve(process.argv[2] ?? process.env.ARCHI_DIR ?? path.resolve(ROOT, '../../Final Virsion/ghmun-archi2'));
const { createJiti } = await import(pathToFileURL(path.join(archi, 'node_modules/jiti/lib/jiti.mjs')));
const jiti = createJiti(path.join(archi, 'scripts/x.mjs'), { alias: { '@/': path.join(archi, 'src') + '/' } });
const { getArchitectExplorerItems, matchesArchitect } = await jiti.import(path.join(archi, 'src/lib/architects.ts'));
const { getAppBuildings } = await jiti.import(path.join(archi, 'src/lib/buildings.ts'));
const buildings = getAppBuildings('ko');

// 해외 작품은 지도 순서대로면 덜 알려진 곳이 먼저 나와, 글이 있는 건축가는 대표작을 앞에 둔다(한국 작품은 항상 맨 앞)
const PICKS = {
  'Norman Foster': 'gb-30-st-mary-axe de-reichstag-dome hk-hsbc-main-building fr-millau-viaduct us-apple-park',
  'Renzo Piano': 'fr-centre-pompidou gb-the-shard us-whitney-museum jp-kansai-international-airport us-menil-collection',
  'Le Corbusier': 'fr-villa-savoye fr-notre-dame-du-haut-ronchamp fr-unite-habitation-marseille fr-sainte-marie-de-la-tourette in-chandigarh-palace-of-assembly jp-national-museum-western-art',
  'Philip Johnson': 'us-glass-house us-seagram-building us-550-madison-avenue us-christ-cathedral-crystal-cathedral us-pennzoil-place us-ppg-place',
  'Herzog & de Meuron': 'gb-tate-modern de-elbphilharmonie cn-beijing-national-stadium de-allianz-arena jp-prada-aoyama',
  'Zaha Hadid': 'az-heydar-aliyev-center it-maxxi-rome cn-guangzhou-opera-house gb-london-aquatics-centre',
  'Jean Nouvel': 'fr-institut-du-monde-arabe ae-louvre-abu-dhabi es-torre-glories-barcelona fr-philharmonie-de-paris us-guthrie-theater',
  'Bjarke Ingels': 'dk-8-house-orestad dk-amager-bakke-copenhill dk-lego-house-billund us-via-57-west dk-superkilen-copenhagen dk-mountain-dwellings-orestad',
  'Rem Koolhaas': 'cn-cctv-headquarters us-seattle-central-library pt-casa-da-musica nl-kunsthal',
  'Daniel Libeskind': 'de-juedisches-museum-berlin ca-rom-michael-lee-chin-crystal us-hamilton-building-denver-art-museum gb-imperial-war-museum-north',
  'Kevin Roche': 'us-ford-foundation-building us-oakland-museum-of-california us-met-sackler-wing ie-convention-centre-dublin us-60-wall-street us-knights-of-columbus-building',
  'Richard Rogers': 'fr-centre-pompidou gb-lloyds-building gb-millennium-dome es-madrid-barajas-terminal-4 gb-senedd-building-cardiff',
  'David Chipperfield': 'de-neues-museum de-james-simon-galerie gb-hepworth-wakefield mx-museo-jumex de-literaturmuseum-der-moderne',
  'Álvaro Siza': 'pt-piscinas-das-mares-leca-da-palmeira pt-casa-de-cha-da-boa-nova pt-museu-serralves-porto',
};
for (const id of Object.values(PICKS).join(' ').split(' ')) if (!buildings.some((b) => b.id === id)) throw new Error(`PICKS: 지도에 없는 건물 ${id}`);
const bare = (s) => s.replace(/\s*\(.*$/, '').trim();
const out = getArchitectExplorerItems('ko').filter((a) => a.profile || a.count >= 2).map((a) => {
  const all = buildings.filter((b) => matchesArchitect(b, a.canon)); // 지도를 열었을 때 보이는 목록과 같은 규칙
  const picks = PICKS[a.canon]?.split(' ') ?? [];
  const rank = (w) => (picks.includes(w.id) ? picks.indexOf(w.id) : 99);
  const kr = all.filter((w) => w.country === 'KR');
  return {
    canon: a.canon,
    names: [...new Set([a.name, ...a.names].map(bare))].filter((n) => /^[가-힣 ]{3,}$/.test(n)),
    kr: kr.length,
    world: all.length - kr.length,
    works: [...kr, ...all.filter((w) => w.country !== 'KR').sort((x, y) => rank(x) - rank(y))].slice(0, 6).map((w) => ({ id: w.id, name: bare(w.name) })),
  };
});
fs.writeFileSync(path.join(ROOT, 'src/data/architect-links.json'), `[\n${out.map((a) => JSON.stringify(a)).join(',\n')}\n]\n`);
console.log(`건축가 ${out.length}명`);
