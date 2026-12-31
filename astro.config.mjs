// @ts-check
import { defineConfig } from 'astro/config';
import fs from 'node:fs';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';

// GitHub Pages 미리보기는 /invisiblecity/ 아래에서, 실제 도메인은 루트에서 돈다.
const SITE = process.env.SITE ?? 'https://invisiblecity.co.kr';
const BASE = process.env.BASE ?? '/';

// 사이트맵에 넣을 글별 수정일·대표 이미지 (Rank Math 사이트맵처럼)
const postInfo = new Map();
const noindexPaths = new Set();
for (const f of fs.readdirSync('src/content/posts')) {
  const fm = fs.readFileSync(`src/content/posts/${f}`, 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const get = (k) => fm.match(new RegExp(`^${k}: *"?([^"\n]*)"?$`, 'm'))?.[1];
  if (get('draft') === 'true') continue;
  const slug = get('slug') || f.replace(/\.md$/, '');
  if (get('noindex') === 'true') noindexPaths.add(encodeURI(`/${slug}/`));
  postInfo.set(encodeURI(`/${slug}/`), { lastmod: get('updated') || get('date'), cover: get('cover') });
}
const base = BASE.replace(/\/$/, '');

// 글의 범위 표기(1~9, 10~49)가 취소선으로 바뀌지 않게, 물결표로 만든 취소선을 원래 글자로 되돌린다.
// shortcut: ~~두 개~~로 쓴 진짜 취소선도 물결표 한 쌍으로 풀린다(쓰는 글 없음). 처리기에 취소선만 끄는 옵션이 생기면 그걸로 바꾼다.
const noStrike = { name: 'no-strike', delete(node, ctx) {
  ctx.replaceNode(node, [{ type: 'text', value: '~' }, ...node.children, { type: 'text', value: '~' }]);
} };

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'always',
  integrations: [
    sitemap({
      // public/ 아래 정적 앱 페이지는 Astro가 모르니 직접 넣는다.
      customPages: ['underground/', 'geology/', 'rail/'].map((p) => new URL(p, SITE + BASE).href),
      // 워드프레스(Rank Math) 사이트맵처럼 글·페이지·카테고리만. 태그·목록 쪽수는 색인은 허용하되 사이트맵에는 넣지 않는다.
      // 날짜별 자동 글(청약 결과·분양 일정·산업용지 공고)은 noindex라 빼고, 고정 페이지(/청약-결과/ 등)만 넣는다. site.ts HUBS와 같은 규칙.
      filter: (page) => !noindexPaths.has(new URL(page).pathname.slice(base.length)) && !/\/(search|admin|tags|categories)\/$|\/tag\/|\/page\/\d+\/$/.test(page)
        && !/\/(청약-결과|분양-일정|산업용지-공급-공고)-\d{4}-/.test(decodeURI(page))
        // 자동 글만 모인 카테고리 목록도 noindex라 뺀다.
        && !/\/category\/(청약-결과|분양-일정)\/$/.test(decodeURI(page)),
      serialize(item) {
        const info = postInfo.get(new URL(item.url).pathname.slice(base.length));
        if (info?.lastmod) item.lastmod = new Date(info.lastmod).toISOString();
        if (info?.cover) item.img = [{ url: new URL(base + info.cover, SITE).href }];
        return item;
      },
    }),
  ],
  // 스타일을 페이지 안에 넣는다: 배포가 퍼지는 1분 동안 새 페이지가 아직 없는 CSS 파일을 찾아 깨지는 일을 막는다
  markdown: { processor: satteri({ mdastPlugins: [noStrike] }) },
  build: { format: 'directory', inlineStylesheets: 'always' },
});
