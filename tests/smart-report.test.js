/* 스마트리포트 성적 가져오기 — 가짜 본사 화면에서 북마크를 눌러 끝까지 돌려 봅니다
 * 실행: npx http-server -p 8899 -s . 를 켜 두고  node tests/smart-report.test.js */
const { chromium } = require('./playwright');
let bad = 0;
const ok = (n, c, d) => { if (!c) bad++; console.log(c ? '  ✓ ' : '  ✗ 실패 ', n, d ? '— ' + d : ''); };
const row = (id, name, exam) => `<tr ged_idx="${id}"><td>${id}</td><td>${name}</td><td>초전초</td><td>4</td><td>${exam}</td><td>보기</td><td>2026-12-2${id} 10:00:00</td></tr>`;
const rep = v => '<table><tr><th>영역</th><th>내 점수</th><th>학원평균</th><th>전국평균</th></tr>' +
  ['Listening', 'Reading', 'Voca'].map((a, i) => `<tr><td>${a}</td><td>${v + i}</td><td>90</td><td>88</td></tr>`).join('') + '</table>';
(async () => {
  const b = await chromium.launch(), c = await b.newContext();
  let list = row(1, '김하나', 'Phonics vol.3') + row(2, '없는애', '240 vol.1'), read = 0;
  await c.route('https://englishwhale.com/**', r => {
    const u = r.request().url();
    if (/grade_list/.test(u)) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<table>' + list + '</table>' });
    read++; return r.fulfill({ contentType: 'text/html; charset=utf-8', body: rep(90) });
  });
  const p = await c.newPage();
  await p.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; });
  await p.goto('http://127.0.0.1:8899/index.html#/grades?tab=records');
  await p.evaluate(() => { Store.saveStudent({ name: '김하나', status: 'active' }); });
  await p.click('#gr-hq');
  const href = await p.getAttribute('#gr-bm', 'href');
  ok('북마크 주소', /^javascript:/.test(href), href.length + '자');
  await p.close();
  await c.addInitScript(() => { window.GORAE_LOCAL_ONLY = true; });
  const press = async () => {
    const hq = await c.newPage();
    await hq.goto('https://englishwhale.com/pt/grade_list.php');
    const [st] = await Promise.all([c.waitForEvent('page'), hq.evaluate(s => { (0, eval)(s); }, decodeURIComponent(href.slice(11)))]);
    await hq.waitForFunction(() => /저장했습니다|없습니다/.test(document.body.lastElementChild.textContent), null, { timeout: 20000 });
    const text = await hq.evaluate(() => document.body.lastElementChild.textContent);
    const g = await st.evaluate(() => Store.grades().map(x => [x.name, x.exam, !!x.studentId, x.score, x.areas, x.links[0].url]));
    await hq.close(); await st.close();
    return { text, g };
  };
  let r = await press();
  ok('새 성적 2건 저장', /새 성적 2건/.test(r.text) && r.g.length === 2, r.text);
  const h = r.g.find(x => x[0] === '김하나');
  ok('명부 연결 · 영역 점수 · 총점 · 성적표 링크', h && h[2] && h[4].length === 3 && h[4][0].join() === 'Listening,90,90,88' && h[3] === '273/300점' && /idx=1$/.test(h[5]), JSON.stringify(h));
  ok('명부에 없는 이름은 연결 안 함', r.g.find(x => x[0] === '없는애')[2] === false);
  read = 0; list += row(3, '김하나', 'Phonics vol.4');
  r = await press();
  ok('다시 누르면 새 것만 읽음', read === 1 && r.g.length === 3, read + '건 · ' + r.text);
  read = 0; r = await press();
  ok('새 것이 없으면 아무것도 안 바뀜', read === 0 && r.g.length === 3, r.text);
  const x = await c.newPage(); await x.goto('http://127.0.0.1:8899/index.html#/grades');
  await x.evaluate(() => new Promise(d => { window.postMessage({ type: 'gorae-hq-grades', rows: [{ name: '가짜', exam: '240 vol.1', registeredAt: '2026-01-01' }] }, '*'); setTimeout(d, 300); }));
  ok('본사 화면이 아닌 곳에서 온 메시지는 무시', await x.evaluate(() => Store.grades().length) === 3);
  await b.close();
  console.log(bad ? '실패 ' + bad + '건' : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
