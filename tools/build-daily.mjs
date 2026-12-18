// 지난 문제 정답·해설 페이지(daily/)와 sitemap.xml을 다시 만들어요.
// GitHub Actions(.github/workflows/daily-pages.yml)가 매일 한국 시간 자정 직후에 실행해요.
// 직접 돌릴 때: node tools/build-daily.mjs   (날짜를 정하려면 node tools/build-daily.mjs 2026-12-20)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { buildAll, todayKST } from './daily.mjs';

// 손으로 관리하는 페이지와 마지막 수정일. 페이지 내용을 바꾸면 날짜도 고쳐 주세요.
const STATIC_PAGES = [
  ['/', '2026-12-18'],
  ['/guide.html', '2026-12-18'],
  ['/about.html', '2026-12-18'],
  ['/privacy.html', '2026-12-18'],
];

const today = process.argv[2] || todayKST();
const html = readFileSync('index.html', 'utf8');
const words = JSON.parse(readFileSync('tools/words.json', 'utf8'));
const { files, missing } = buildAll({ html, words, today, staticPages: STATIC_PAGES });

mkdirSync('daily', { recursive: true });
let changed = 0;
for (const [path, body] of Object.entries(files)) {
  if (existsSync(path) && readFileSync(path, 'utf8') === body) continue;
  writeFileSync(path, body);
  changed++;
}
console.log(`기준일 ${today}: 페이지 ${Object.keys(files).length}개 중 ${changed}개 바뀜`);
if (missing.length) console.log(`::warning::뜻풀이가 없는 정답 ${missing.length}개: ${missing.join(' ')} (tools/words.json에 추가해 주세요)`);
