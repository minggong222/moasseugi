// 지난 "오늘의 문제" 정답·해설 페이지를 만드는 코드.
// 정답 계산은 index.html의 @@puzzle / @@pick 표시 사이 코드를 그대로 읽어서 써요.
// 그래서 게임의 단어 목록이나 뽑는 방식이 바뀌어도 이 파일을 따로 고칠 필요가 없어요.
// 브라우저와 Node 양쪽에서 쓸 수 있게 파일 읽기·쓰기는 build-daily.mjs에 따로 둬요.

export const SITE = 'https://moasseugi.com';
export const LAUNCH_DATE = '2026-11-28';
const DAY_MS = 864e5;

export function loadPuzzle(html) {
  const cut = (a, b) => {
    const i = html.indexOf(a), k = html.indexOf(b);
    if (i < 0 || k < 0 || k < i) throw new Error(`index.html에서 ${a} 표시를 찾지 못했어요`);
    return html.slice(html.indexOf('\n', i) + 1, k);
  };
  const code = cut('// @@puzzle-begin', '// @@puzzle-end') + '\n' + cut('// @@pick-begin', '// @@pick-end');
  return new Function(code + '\nreturn { dailyPool, pickFrom, rng, hashStr, decompose };')();
}

export function addDays(d, k) { return new Date(Date.parse(d + 'T00:00:00Z') + k * DAY_MS).toISOString().slice(0, 10); }
export function dayNo(d) { return Math.floor((Date.parse(d + 'T00:00:00Z') - Date.parse(LAUNCH_DATE + 'T00:00:00Z')) / DAY_MS) + 1; }
export function todayKST(now = Date.now()) { return new Date(now + 9 * 36e5).toISOString().slice(0, 10); }

// 그날 보드 1~4개 문제의 정답. 게임의 start()와 같은 방식이에요.
export function answersFor(P, day) {
  const out = {};
  for (let n = 1; n <= 4; n++) out[n] = P.pickFrom(P.dailyPool(day), n, P.rng(P.hashStr(`moa:${day}:${n}`))).map(x => ({ w: x.w, j: x.j }));
  return out;
}

// 오늘(한국 시간)보다 앞선 날짜만. 오늘 문제의 정답은 절대 만들지 않아요.
export function pastDays(today) {
  const out = [];
  for (let d = LAUNCH_DATE; d < today; d = addDays(d, 1)) out.push(d);
  return out;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const krDate = d => { const [y, m, dd] = d.split('-').map(Number); return `${y}년 ${m}월 ${dd}일`; };
const WEEK = '일월화수목금토';
const weekday = d => WEEK[new Date(d + 'T00:00:00Z').getUTCDay()];
const dictUrl = w => `https://stdict.korean.go.kr/search/searchResult.do?searchKeyword=${encodeURIComponent(w)}`;

const SPLIT_NAME = { 'ㄲ':'ㄱㄱ','ㄸ':'ㄷㄷ','ㅃ':'ㅂㅂ','ㅆ':'ㅅㅅ','ㅉ':'ㅈㅈ','ㅐ':'ㅏㅣ','ㅔ':'ㅓㅣ','ㅒ':'ㅑㅣ','ㅖ':'ㅕㅣ','ㅘ':'ㅗㅏ','ㅙ':'ㅗㅏㅣ','ㅚ':'ㅗㅣ','ㅝ':'ㅜㅓ','ㅞ':'ㅜㅓㅣ','ㅟ':'ㅜㅣ','ㅢ':'ㅡㅣ','ㄳ':'ㄱㅅ','ㄵ':'ㄴㅈ','ㄶ':'ㄴㅎ','ㄺ':'ㄹㄱ','ㄻ':'ㄹㅁ','ㄼ':'ㄹㅂ','ㄽ':'ㄹㅅ','ㄾ':'ㄹㅌ','ㄿ':'ㄹㅍ','ㅀ':'ㄹㅎ','ㅄ':'ㅂㅅ' };
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
const VOWELS = new Set('ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ');

// 단어 모양을 설명하는 문장들(자동). 사람이 쓴 뜻풀이와 함께 보여 줘요.
export function shapeNotes(w, j) {
  const notes = [];
  const parts = [...w].map(ch => { const c = ch.charCodeAt(0) - 0xAC00; return [CHO[Math.floor(c / 588)], JUNG[Math.floor((c % 588) / 28)], JONG[c % 28]]; });
  const syl = parts.length, withFinal = parts.filter(p => p[2]).length;
  const v = j.filter(x => VOWELS.has(x)).length;
  notes.push(`${syl}글자 단어이고, 자모 6칸 중 자음이 ${6 - v}칸, 모음이 ${v}칸이에요.`);
  notes.push(withFinal === 0 ? '받침이 하나도 없어서 자음과 모음이 번갈아 나와요.'
    : withFinal === syl ? `${syl}글자 모두 받침이 있어요.` : `${syl}글자 중 ${withFinal}글자에 받침이 있어요.`);
  const splits = [];
  for (const p of parts) for (const x of p) if (x && SPLIT_NAME[x]) splits.push(`${x} → ${SPLIT_NAME[x]}`);
  if (splits.length) notes.push(`${[...new Set(splits)].join(', ')}처럼 나뉘어서 칸을 더 차지해요. 이런 단어는 글자 수만 보고 짐작하기 어려워요.`);
  const cnt = {}; j.forEach(x => cnt[x] = (cnt[x] || 0) + 1);
  const rep = Object.entries(cnt).filter(([, k]) => k > 1).map(([x, k]) => `${x}(${k}번)`);
  if (rep.length) notes.push(`${rep.join(', ')}처럼 같은 자모가 두 번 이상 들어 있어요. 노란 칸이 하나뿐이어도 같은 자모가 또 있을 수 있어요.`);
  else notes.push('여섯 칸의 자모가 모두 달라요.');
  return notes;
}

const CSS = `:root{--bg:#edf0f4;--paper:#f8f9fb;--ink:#1b2433;--muted:#5f6b7d;--line:#c9d0db;--grid:#d65a3a;--hit:#1f8a6e;--font-display:"Black Han Sans","IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;--font-body:"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif}
@media (prefers-color-scheme:dark){:root{--bg:#11151c;--paper:#181e28;--ink:#e6eaf1;--muted:#98a2b3;--line:#2e3746;--grid:#e0714f;--hit:#2a9d7f;color-scheme:dark}}
*{box-sizing:border-box}html{touch-action:manipulation}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.75 var(--font-body);-webkit-text-size-adjust:100%;padding:max(16px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(24px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px))}
.page{max-width:720px;margin:0 auto}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 0 18px}
.logo{font-family:var(--font-display);font-size:1.6rem;color:var(--ink);text-decoration:none;line-height:1}.logo span{color:var(--grid)}
.play{font:700 .9rem var(--font-body);background:var(--grid);color:#fff;border-radius:8px;padding:8px 14px;text-decoration:none;white-space:nowrap}
article{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:24px 22px}
h1{font-family:var(--font-display);font-weight:400;font-size:1.8rem;line-height:1.3;margin:0 0 8px}
.lead,.small{color:var(--muted)}.small{font-size:.88rem}
h2{font-size:1.15rem;margin:32px 0 8px;border-top:1px solid var(--line);padding-top:22px}
h3{font-size:1.02rem;margin:22px 0 4px}
p,li{margin:8px 0}ul,ol{padding-left:1.3em}a{color:var(--grid)}
.tiles{display:flex;gap:4px;margin:8px 0}
.tiles span{width:34px;height:34px;display:grid;place-items:center;border-radius:6px;background:var(--hit);color:#fff;font-weight:700}
.warn{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px 14px;font-size:.92rem}
.list{list-style:none;padding:0}.list li{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding:8px 2px;margin:0}
.nav{display:flex;justify-content:space-between;gap:12px;margin-top:28px;flex-wrap:wrap}
footer{text-align:center;color:var(--muted);font-size:.85rem;margin:22px 0 4px}footer a{color:var(--muted)}footer .sep{margin:0 6px}
@media (max-width:480px){article{padding:20px 16px}h1{font-size:1.5rem}.tiles span{width:30px;height:30px}}`;

function page({ title, desc, path, body, type = 'article', ld }) {
  const url = SITE + path;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="모아쓰기">
<meta property="og:locale" content="ko_KR">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og.png?v=2">
<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#edf0f4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#11151c" media="(prefers-color-scheme: dark)">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=IBM+Plex+Sans+KR:wght@400;500;700&display=swap">
<style>
${CSS}
</style>${ld ? `\n<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
<script data-goatcounter="https://moasseugi.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</head>
<body>
<div class="page">
  <div class="top">
    <a class="logo" href="/">모아<span>쓰기</span></a>
    <a class="play" href="/">게임 하러 가기</a>
  </div>
  <article>
${body}
  </article>
  <footer>
    <a href="/">게임</a><span class="sep">·</span><a href="/daily/">지난 문제 정답</a><span class="sep">·</span><a href="/guide.html">공략</a><span class="sep">·</span><a href="/about.html">소개</a><span class="sep">·</span><a href="/privacy.html">개인정보처리방침</a>
  </footer>
</div>
</body>
</html>
`;
}

const tiles = j => `<div class="tiles" aria-hidden="true">${j.map(x => `<span>${x}</span>`).join('')}</div>`;

function wordBlock(x, words, featured) {
  const info = words[x.w];
  const meaning = info && info[0], example = info && info[1];
  let h = `    <h3>${esc(x.w)} <span class="small">(${x.j.join(' ')})</span></h3>\n    ${tiles(x.j)}\n`;
  h += meaning ? `    <p><b>뜻</b> · ${esc(meaning)}</p>\n` : '';
  if (featured && example) h += `    <p><b>예문</b> · ${esc(example)}</p>\n`;
  if (featured) h += `    <ul>\n${shapeNotes(x.w, x.j).map(t => `      <li>${esc(t)}</li>`).join('\n')}\n    </ul>\n`;
  h += `    <p class="small"><a href="${dictUrl(x.w)}" target="_blank" rel="noopener">표준국어대사전에서 "${esc(x.w)}" 찾아보기</a></p>\n`;
  return h;
}

export function dayPage(P, day, words, days) {
  const no = dayNo(day), a = answersFor(P, day);
  const i = days.indexOf(day), prev = days[i - 1], next = days[i + 1];
  const main = a[1][0];
  const desc = `모아쓰기 오늘의 문제 #${no}(${krDate(day)}) 정답과 풀이. 보드 1개 정답 ${main.w}의 뜻과 자모 구성, 보드 2~4개 정답까지 정리했어요.`;
  let body = `    <h1>모아쓰기 #${no} 정답과 해설</h1>
    <p class="lead">${krDate(day)}(${weekday(day)}) 오늘의 문제 · 보드 1~4개 정답</p>
    <p class="warn">아직 이 문제를 안 풀었다면 정답이 바로 아래에 있어요. 게임의 <b>지난 문제</b>에서 #${no}를 먼저 풀어 볼 수 있어요.</p>
    <h2>보드 1개 정답: ${esc(main.w)}</h2>
${wordBlock(main, words, true)}`;
  for (let n = 2; n <= 4; n++) {
    body += `    <h2>보드 ${n}개 정답: ${a[n].map(x => esc(x.w)).join(', ')}</h2>\n    <p class="small">기회 ${4 + 2 * n}번 안에 ${n}개 보드를 모두 맞혀야 했던 문제예요.</p>\n`;
    for (const x of a[n]) body += wordBlock(x, words, false);
  }
  body += `    <h2>이 문제를 푸는 요령</h2>
    <p>모아쓰기는 받침과 겹자모까지 기본 자모로 나눠 6칸을 채워요. 첫 추측은 ㅏ·ㅣ·ㅗ 같은 자주 나오는 모음과 ㄱ·ㄴ·ㄹ·ㅇ 같은 흔한 자음이 고르게 들어간 단어가 좋아요. 자세한 방법은 <a href="/guide.html">모아쓰기 공략</a>에 정리해 두었어요.</p>
    <div class="nav">
      <span>${prev ? `<a href="/daily/${prev}.html">← #${dayNo(prev)} 정답</a>` : ''}</span>
      <a href="/daily/">지난 문제 전체 목록</a>
      <span>${next ? `<a href="/daily/${next}.html">#${dayNo(next)} 정답 →</a>` : ''}</span>
    </div>`;
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: `모아쓰기 #${no} 정답과 해설`, datePublished: addDays(day, 1), inLanguage: 'ko', mainEntityOfPage: `${SITE}/daily/${day}.html`, publisher: { '@type': 'Organization', name: '모아쓰기' } };
  return page({ title: `모아쓰기 #${no} 정답 (${krDate(day)}) - 뜻과 풀이`, desc, path: `/daily/${day}.html`, body, ld });
}

export function indexPage(days) {
  const rows = days.slice().reverse().map(d => `      <li><a href="/daily/${d}.html">#${dayNo(d)} 정답과 해설</a><span class="small">${krDate(d)}(${weekday(d)})</span></li>`).join('\n');
  const body = `    <h1>지난 문제 정답과 해설</h1>
    <p class="lead">모아쓰기 오늘의 문제는 한국 시간 자정마다 바뀌어요. 지난 날짜의 보드 1~4개 정답, 단어 뜻, 자모 구성을 날짜별로 모았어요.</p>
    <p class="warn">오늘의 문제 정답은 다음 날 자정이 지나야 여기에 올라와요. 지난 문제는 게임의 <b>지난 문제</b> 버튼으로 직접 풀어 볼 수도 있어요.</p>
    <h2>날짜별 목록</h2>
    <ul class="list">
${rows}
    </ul>`;
  return page({ title: '모아쓰기 지난 문제 정답 모음 - 날짜별 정답과 뜻', desc: '한글 단어 퍼즐 모아쓰기의 지난 오늘의 문제 정답 모음. 날짜별 보드 1~4개 정답과 단어 뜻, 자모 구성을 볼 수 있어요.', path: '/daily/', body, type: 'website' });
}

export function sitemap(days, today, staticPages) {
  const u = (loc, mod) => `  <url>\n    <loc>${SITE}${loc}</loc>\n    <lastmod>${mod}</lastmod>\n  </url>`;
  const latest = days.length ? addDays(days[days.length - 1], 1) : today;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticPages.map(([p, m]) => u(p, m)), u('/daily/', latest), ...days.slice().reverse().map(d => u(`/daily/${d}.html`, addDays(d, 1)))].join('\n')}
</urlset>
`;
}

// 만들 파일 전체: { 경로: 내용 }. missing은 뜻풀이가 아직 없는 단어.
export function buildAll({ html, words, today, staticPages }) {
  const P = loadPuzzle(html);
  const days = pastDays(today);
  const files = {}, missing = new Set();
  for (const d of days) {
    for (const xs of Object.values(answersFor(P, d))) for (const x of xs) if (!words[x.w]) missing.add(x.w);
    files[`daily/${d}.html`] = dayPage(P, d, words, days);
  }
  files['daily/index.html'] = indexPage(days);
  files['sitemap.xml'] = sitemap(days, today, staticPages);
  return { files, missing: [...missing] };
}
