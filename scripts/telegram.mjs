// 새 글을 텔레그램 채널에 올린다: 제목 + 한 줄 요약(description) + 링크.
//   node scripts/telegram.mjs diff <이전 커밋> [이후 커밋]   두 커밋 사이에 새로 공개된 글
//   node scripts/telegram.mjs post <글 파일 이름이나 slug>   글 하나를 지정해서(놓친 글, 시험)
// DRY=1 이면 보내지 않고 문구만 출력한다.
// 환경 변수: TELEGRAM_BOT_TOKEN(시크릿), TELEGRAM_CHAT_ID(@채널이름 또는 -100…). 둘 중 하나라도 없으면 아무것도 안 하고 끝난다.
//
// "새 파일"이 아니라 "공개로 바뀐 글"을 고른다. 이전 커밋에 없었거나 draft: true 였고 지금은 아닌 글이다.
// 그래서 초안은 안 나가고, 이미 공개된 글을 고쳐 다시 푸시해도 또 나가지 않는다. 따로 적어 두는 발송 기록은 없다.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const POSTS = 'src/content/posts';
const SITE = 'https://invisiblecity.co.kr';
const CATEGORIES = ['청약 결과', '분양 일정', '주간 브리핑'];
const MAX_AGE_DAYS = 7; // 옛 글의 파일 이름을 바꾸거나 한꺼번에 옮겼을 때 쏟아지지 않게
const WAIT_MINUTES = 10; // 푸시 뒤 사이트 반영은 보통 2~3분

const git = (...args) => execFileSync('git', ['-c', 'core.quotepath=off', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function unquote(s) {
  s = s.trim();
  if (s.startsWith('"')) return JSON.parse(s);
  if (s.startsWith("'")) return s.slice(1, -1).replaceAll("''", "'");
  return s;
}

// digest.mjs 가 쓰는 한 줄짜리 머리말과, 글쓰기 화면(CMS)이 쓰는 "- 항목" 목록을 읽는다.
export function parsePost(raw, file) {
  const head = raw.replaceAll('\r\n', '\n').match(/^---\n([\s\S]*?)\n---(\n|$)/)?.[1];
  if (!head) throw new Error(`머리말을 읽지 못했다: ${file}`);
  const field = (k) => unquote(head.match(new RegExp(`^${k}:[ \\t]*(.*)$`, 'm'))?.[1] ?? '');
  const inline = head.match(/^categories:[ \t]*\[(.*)\]/m)?.[1];
  const block = head.match(/^categories:[ \t]*\n((?:[ \t]*-[ \t].*(?:\n|$))+)/m)?.[1];
  const categories = inline !== undefined
    ? inline.split(',').filter((s) => s.trim()).map(unquote)
    : (block ?? '').split('\n').filter((s) => s.trim()).map((s) => unquote(s.replace(/^\s*-/, '')));
  return {
    file,
    title: field('title'),
    description: field('description'),
    slug: field('slug') || file.split('/').pop().replace(/\.md$/, ''),
    date: new Date(field('date')),
    draft: field('draft') === 'true',
    categories,
  };
}

export function shouldSend(before, after, now = new Date()) {
  if (after.draft || (before && !before.draft)) return false;
  if (!after.categories.some((c) => CATEGORIES.includes(c))) return false;
  return now - after.date < MAX_AGE_DAYS * 864e5;
}

const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export const postUrl = (p) => `${SITE}/${encodeURIComponent(p.slug)}/`;
export function message(p) {
  return [`<b>${esc(p.title)}</b>`, esc(p.description), `<a href="${postUrl(p)}">블로그에서 보기</a>`].filter(Boolean).join('\n\n');
}

// 청약 글은 새벽에 올라오는 날이 많다. 밤 10시~아침 8시(한국 시간)에는 알림음 없이 보낸다.
export function isQuiet(now = new Date()) {
  const h = (now.getUTCHours() + 9) % 24;
  return h >= 22 || h < 8;
}

function published(base, head) {
  // --no-renames: 이름을 바꾼 글은 삭제 + 추가로 보고 MAX_AGE_DAYS 로 거른다
  const files = git('diff', '--name-only', '--no-renames', '--diff-filter=AM', '-z', base, head, '--', POSTS)
    .split('\0').filter((f) => f.endsWith('.md'));
  const existed = new Set(git('ls-tree', '-r', '--name-only', '-z', base, '--', POSTS).split('\0'));
  return files
    .map((f) => ({
      before: existed.has(f) ? parsePost(git('show', `${base}:${f}`), f) : null,
      after: parsePost(git('show', `${head}:${f}`), f),
    }))
    .filter(({ before, after }) => shouldSend(before, after))
    .map(({ after }) => after)
    .sort((a, b) => a.date - b.date);
}

async function waitLive(url) {
  const until = Date.now() + WAIT_MINUTES * 60e3;
  let status;
  for (;;) {
    try {
      status = (await fetch(url, { headers: { 'user-agent': 'invisiblecity-telegram' }, signal: AbortSignal.timeout(15e3) })).status;
    } catch (e) { status = e.name; }
    if (status === 200) return;
    if (Date.now() > until) throw new Error(`${WAIT_MINUTES}분을 기다려도 글이 열리지 않아 보내지 않았다(응답 ${status}): ${url}`);
    await sleep(15e3);
  }
}

async function send(p, token, chat) {
  for (let i = 0; i < 3; i++) {
    let r;
    try {
      r = await (await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text: message(p), parse_mode: 'HTML', disable_notification: isQuiet() }),
        signal: AbortSignal.timeout(30e3),
      })).json();
    } catch (e) {
      // 응답을 못 받은 것일 뿐 이미 올라갔을 수 있다. 다시 보내면 겹치므로 멈춘다(토큰이 든 주소는 출력하지 않는다)
      throw new Error(`텔레그램 응답을 받지 못했다(${e.name}). 채널에 올라갔는지 보고 post 로 다시 보낼 것: ${p.slug}`);
    }
    if (r.ok) return;
    if (r.error_code !== 429) throw new Error(`텔레그램 오류 ${r.error_code}: ${r.description}`);
    await sleep(((r.parameters?.retry_after ?? 5) + 1) * 1000);
  }
  throw new Error(`텔레그램 전송 한도에 걸려 보내지 못했다: ${p.slug}`);
}

async function main() {
  const [mode, a, b = 'HEAD'] = process.argv.slice(2);
  let posts;
  if (mode === 'diff' && a) {
    if (/^0+$/.test(a)) return console.log('이전 커밋이 없어 건너뜀');
    posts = published(a, b);
  } else if (mode === 'post' && a) {
    const f = `${POSTS}/${a.split('/').pop().replace(/\.md$/, '')}.md`;
    const p = parsePost(fs.readFileSync(f, 'utf8'), f);
    if (p.draft) throw new Error(`초안은 보내지 않는다: ${f}`);
    posts = [p];
  } else {
    console.error('사용법: node scripts/telegram.mjs diff <이전 커밋> [이후 커밋] | post <글 파일 이름>');
    process.exit(1);
  }
  if (!posts.length) return console.log('보낼 글 없음');

  if (process.env.DRY === '1') {
    for (const p of posts) console.log(`${message(p)}\n${isQuiet() ? '(무음)' : '(알림음)'}\n`);
    return;
  }
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env;
  if (!token || !chat) return console.log(`텔레그램 설정이 없어 ${posts.length}편을 보내지 않음`);
  let failed = 0;
  for (const p of posts) {
    try {
      await waitLive(postUrl(p));
      await send(p, token, chat);
      console.log(`보냄: ${p.title}`);
    } catch (e) { failed++; console.error(e.message); }
  }
  if (failed) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
