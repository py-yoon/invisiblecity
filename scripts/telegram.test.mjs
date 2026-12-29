// node scripts/telegram.test.mjs
import assert from 'node:assert/strict';
import { parsePost, shouldSend, message, isQuiet, postUrl } from './telegram.mjs';

const now = new Date('2026-12-29T12:00:00+09:00');
const md = (extra = '', cat = 'categories: ["주간 브리핑"]') =>
  `---\ntitle: "A & B <1>"\nslug: "글-1"\ndate: 2026-12-29T09:00:00+09:00\n${cat}\ndescription: "요약"\n${extra}---\n본문\ndraft: true\n`;
const p = (...a) => parsePost(md(...a), 'src/content/posts/x.md');
const pub = p(), dr = p('draft: true\n');

assert.equal(pub.draft, false); // 본문에 적힌 draft 는 무시
assert.equal(dr.draft, true);
assert.equal(shouldSend(null, pub, now), true); // 새 글
assert.equal(shouldSend(dr, pub, now), true); // 초안 → 게시
assert.equal(shouldSend(null, dr, now), false); // 새 초안
assert.equal(shouldSend(pub, pub, now), false); // 게시본 수정
assert.equal(shouldSend(null, p('', 'categories: ["건축"]'), now), false);
assert.equal(shouldSend(null, p('', 'categories:\n  - 청약 결과\n  - 기타'), now), true); // CMS 형식
assert.equal(shouldSend(null, pub, new Date('2027-02-01')), false); // 옛 글
assert.equal(message(pub), `<b>A &amp; B &lt;1&gt;</b>\n\n요약\n\n<a href="${postUrl(pub)}">블로그에서 보기</a>`);
assert.equal(postUrl(pub), 'https://invisiblecity.co.kr/%EA%B8%80-1/');
assert.equal(parsePost(md().replaceAll('\n', '\r\n'), 'x.md').title, 'A & B <1>');
for (const [t, q] of [['03:00', true], ['07:59', true], ['08:00', false], ['21:59', false], ['22:00', true]])
  assert.equal(isQuiet(new Date(`2026-12-29T${t}:00+09:00`)), q);
console.log('ok');
