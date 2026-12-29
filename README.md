# invisiblecity

보이지 않는 도시연구소(invisiblecity.co.kr)를 워드프레스에서 Astro 정적 사이트로 옮긴 저장소.

- 글: `src/content/posts/*.md` (프런트매터 + 마크다운)
- 도구·지도 페이지: `src/content/pages/*.html` (원본 HTML 그대로)
- 이미지: `public/uploads/` (워드프레스 경로 유지)
- 글쓰기: https://admin.invisiblecity.co.kr/ (`admin-site/`, 따로 배포하는 Worker — 설정을 바꾸면 `npx wrangler@4 deploy -c admin-site/wrangler.jsonc`. Sveltia CMS, GitHub 로그인 → main에 커밋 → 자동 배포)

## 명령

```sh
pnpm dev                 # 로컬 미리보기
pnpm build               # dist/ 생성 + 이미지 WebP 변환 + 검색 색인
pnpm convert [백업폴더]   # 워드프레스 백업에서 글·이미지 다시 생성 (기존 글을 덮어씀)
```

배포: Cloudflare Workers(`wrangler.jsonc`)가 main에 푸시될 때마다 `pnpm build` 후 dist/를 올린다.
invisiblecity.co.kr·www가 이 Worker에 연결되어 있다. `_redirects`가 옛 워드프레스 주소를 넘겨준다.
(2026-10-31까지 쓰던 GitHub Pages 미리보기는 BASE=/invisiblecity/ 로 빌드했고, 지금은 껐다.)

## 정기 글 자동 게시 (월·수·금)

`scripts/weekly-post.sh` 가 매일 22:00(맥 launchd, `kr.co.invisiblecity.posts`)에 한 번 돌아 그날이 월·수·금이면 글을 만들어 바로 게시(커밋·푸시 → Workers Builds 배포)한다(2026-11-21부터 초안 단계 없음). 그날 못 돌았으면(맥이 꺼져 있었으면) 다음 날 22:00에 보충하고, 이틀 넘게 밀린 슬롯은 건너뛰며 알림만 보낸다. 글 끝 HTML 주석(지도 데이터 메모)은 페이지 소스에 드러나지 않게 `docs/architect-map-notes.md` 로 옮긴 뒤 올린다.

- 월: 매달 첫 월요일 지난달 재개발 단계 변화 / 그 밖의 월요일 자치구 정비사업 현황(`gu next`)
- 수: 홀수 주 서울 대장아파트(`apt next`) / 짝수 주 산업용지 공급 공고
- 금: 홀수 주 국내 건축가 / 짝수 주 해외 건축가 (`claude -p`가 조사해 작성, 끝에 '작성 메모' 주석으로 확인 못 한 사실을 남김)

건축가 글에는 '건축, 걷다' 지도로 가는 링크와 카드가 자동으로 붙는다(제목의 건축가 이름으로 찾음, `src/lib/architect-links.ts`). 지도에 건물이 늘면 `node scripts/build-architect-links.mjs`로 데이터(`src/data/architect-links.json`)를 다시 만든다.
- 글 제목에는 콜론(:)을 쓰지 않고 ` - `를 쓴다(검증 단계에서 막는다).
- launchd는 ~/Documents에 접근 못 하므로(macOS TCC) 전용 복제본에서 돈다:
  `git clone https://github.com/py-yoon/invisiblecity ~/.invisiblecity-sync`, `git clone --depth 1 https://github.com/py-yoon/retrack ~/.retrack-sync`, `git clone --depth 1 https://github.com/py-yoon/archi2 ~/.archi2-sync` (factory-map은 `~/.factory-map-sync` 공용) 후
  `cp scripts/invisiblecity-posts.plist ~/Library/LaunchAgents/kr.co.invisiblecity.posts.plist && launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/kr.co.invisiblecity.posts.plist`. 로그 ~/Library/Logs/invisiblecity-posts.log
- 시험: `DRY=1 FORCE_SLOT=mon|wed|fri scripts/weekly-post.sh` (커밋·푸시 안 함)

## 텔레그램 채널 알림

새 글이 공개되면 봇이 채널에 "제목 + 한 줄 요약 + 링크"를 올린다(`scripts/telegram.mjs`). 대상은 청약 결과, 분양 일정, 주간 브리핑 카테고리다.

- 청약 글은 `applyhome.yml` 끝에서, 사람이 푸시한 글은 `telegram.yml`에서 보낸다. 글 주소가 200이 된 뒤 보내고, 밤 10시~아침 8시에는 무음이다.
- 초안(`draft: true`)은 안 나가고 초안이 풀릴 때 나간다. 공개된 글을 고쳐 푸시해도 다시 나가지 않는다.
- 설정: `gh secret set TELEGRAM_BOT_TOKEN`(토큰은 파일·커밋에 적지 않는다), `gh variable set TELEGRAM_CHAT_ID --body "@채널이름"`. 둘 중 하나라도 없으면 보내지 않는다.
- 놓친 글: `gh workflow run telegram.yml -f post=주간-개발-브리핑-2026-12-28`
- 문구 미리 보기: `DRY=1 node scripts/telegram.mjs post <글 파일 이름>`, 검사: `node scripts/telegram.test.mjs`
