// 철도 지도를 retrack(seoul-redev) 의 public/rail-app 으로 복사한다. 지도를 고친 뒤 실행: node scripts/rail-to-retrack.mjs
import fs from 'node:fs';
const from = new URL('../public/rail/', import.meta.url), to = new URL('../../seoul-redev/web/public/rail-app/', import.meta.url);
fs.mkdirSync(to, { recursive: true });
for (const f of ['base.js', 'real.js', 'data.js']) fs.copyFileSync(new URL(f, from), new URL(f, to));
let h = fs.readFileSync(new URL('index.html', from), 'utf8');
// 블로그 안쪽 주소 둘만 바꾼다. canonical 은 블로그 원본을 그대로 가리킨다(중복 문서 방지)
const rep = (a, b) => { if (h.split(a).length !== 2) throw new Error('못 찾음: ' + a); h = h.replace(a, b); };
rep('href="/제5차-', 'href="https://invisiblecity.co.kr/제5차-');
rep('href="/rail/" target', 'href="/rail-app/" target');
fs.writeFileSync(new URL('index.html', to), h);
console.log('rail-app 복사 완료');
