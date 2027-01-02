/* 도서관 운영 안내 탭 · 라벨 위치 맞추기 · 레벨 색 띠 — 브라우저 없이 확인합니다
 *   node tests/library-plan.test.js
 */
const vm = require('vm'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..') + '/';
const ctx = { console, setTimeout, localStorage: { _: {}, getItem(k) { return this._[k] || null; }, setItem(k, v) { this._[k] = v; } } };
ctx.window = ctx; vm.createContext(ctx);
['assets/js/util.js', 'assets/js/worksheet-style.js', 'assets/js/worksheet.js', 'assets/js/books.js', 'assets/js/library-plan.js']
  .forEach(f => vm.runInContext(fs.readFileSync(R + f, 'utf8'), ctx, { filename: f }));
vm.runInContext("var Store = { get: function () { return { academy: { name: '고래영어학원' } }; }, books: function () { return [{ code: 'Lv3-RD-001' }, { code: 'Lv3-RD-007' }]; } };", ctx);

let fail = 0;
const ok = (name, v) => { console.log((v ? '✓ ' : '✗ ') + name); if (!v) fail++; };
const B = ctx.Books;

ok('청구기호 다음 번호', B.nextCode({ level: 'AR 2.0', category: '리더스' }) === 'Lv3-RD-008');
ok('라벨 레벨은 청구기호의 LvN 을 따름', B.labelLevel({ code: 'Lv4-CB-002', level: 'AR 0.5' }) === 4);
ok('청구기호가 없으면 책 정보로 판정', B.labelLevel({ level: 'AR 0.8' }) === 1);

const h = B.labelsHtml([{ code: 'Lv3-RD-001', title: 'Frog and Toad' }, { code: 'Lv5-NV-010', title: 'Charlotte' }],
  { color: true, border: true, dx: -1.5, dy: 2, sheet: '4x10' });
ok('라벨 2칸', (h.match(/class="cell"/g) || []).length === 2);
ok('레벨 색 띠 2개', (h.match(/class="lb-lv"/g) || []).length === 2);
ok('Lv3 파랑 · Lv5 주황', h.indexOf(B.LEVEL_COLORS[3].hex) > 0 && h.indexOf(B.LEVEL_COLORS[5].hex) > 0);
ok('위치 맞추기 적용', /\.grid\{position:relative;left:-1.5mm;top:2mm\}/.test(h));
ok('칸 테두리 인쇄', /\.page\{margin:0\}\.cell\{outline:0\.2mm solid/.test(h));

const h2 = B.labelsHtml([{ code: 'Lv3-RD-001', title: 'x' }], { dx: 'abc', dy: 99 });
ok('잘못된 위치 값은 0', /left:0mm;top:0mm/.test(h2));
ok('색 띠를 끄면 없음', !/class="lb-lv"/.test(h2));
ok('테두리를 끄면 인쇄에서 숨김', /\.cell\{outline:none\}/.test(h2));

const g = ctx.LibraryPlan.html();
ok('운영 안내: 한 장 요약 인쇄 버튼', /id="lp-print"/.test(g));
ok('운영 안내: 정리 순서 8단계', (g.match(/<li><b>/g) || []).length >= 8 && /바코드로 등록/.test(g));
ok('운영 안내: 복사 상자 3개', (g.match(/data-copy=/g) || []).length === 3);
ok('운영 안내: 레벨표 5줄', ctx.LibraryPlan.LEVEL_ROWS.length === 5);
const pr = ctx.LibraryPlan.printHtml('고래영어학원 초전캠퍼스');
ok('한 장 요약 인쇄 문서', /<h1>고래영어학원 초전캠퍼스 영어도서관 운영 요약<\/h1>/.test(pr));

console.log(fail ? '\n실패 ' + fail + '건' : '\n모두 통과');
process.exit(fail ? 1 : 0);
