// 예약작업 brief-weekly(월 09:00, 회사 PC): 이번 주 주간 개발·PF 브리핑 초안(draft: true)을 만들어 푸시한다.
// 초안은 사이트에 안 나온다. 게시: "이번 주 볼 것" 3줄을 메모로 쓰고 `node scripts/digest.mjs brief <월요일> 메모.md` 로 다시 만든 뒤 커밋·푸시.
// 시험: DRY=1 이면 커밋·푸시하지 않는다.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RETRACK = process.env.RETRACK_DIR ?? path.resolve(ROOT, '../seoul-redev');
const LOG = path.join(ROOT, 'node_modules/.brief-weekly.log');
const log = (s) => { console.log(s); fs.appendFileSync(LOG, `${new Date().toISOString()} ${s}\n`); };
const run = (cwd, cmd, ...args) => execFileSync(cmd, args, { cwd, encoding: 'utf8', env: { ...process.env, DRAFT: '1' } }).trim();

try {
  for (const d of [RETRACK, ROOT]) run(d, 'git', 'pull', '--rebase', '--autostash', '-q');
  const out = run(ROOT, process.execPath, 'scripts/digest.mjs', 'brief', 'week');
  log(out);
  const file = out.match(/^썼다: (.+)$/m)?.[1].replaceAll('\\', '/');
  if (file && process.env.DRY !== '1') {
    run(ROOT, 'git', 'add', '--', file);
    run(ROOT, 'git', 'commit', '-q', '-m', 'auto: 주간 개발·PF 브리핑 초안', '--', file);
    run(ROOT, 'git', 'push', '-q');
    log('초안 푸시 완료');
  }
} catch (e) {
  log(`실패: ${e.stderr || e.message}`);
  process.exit(1);
}
