/* 슈퍼노바 — 자료 불러오기 → 반 수업 방식·배정 → 학생 태블릿에서 풀기 → 원장님 화면에서 결과 확인
 * 준비: npx http-server -p 8899 -s .  /  node tests/fake-cloud-server.js &  /  curl -s http://127.0.0.1:8902/reset
 */
const { chromium } = require('./playwright');
const ROOT = 'http://127.0.0.1:8899/';
const SHOT = process.env.SHOT_DIR;

// 가짜 전송 계층 (cloud-sync.test.js 와 같은 것)
const INIT = `
window.addEventListener('DOMContentLoaded', function () {
  Cloud.setTransport({
    name: 'fake',
    connect: function () {
      var u = null;
      try { u = JSON.parse(localStorage.getItem('__fakeuser') || 'null'); } catch (e) {}
      return Promise.resolve(u);
    },
    signIn: function (email, password) {
      return fetch('http://127.0.0.1:8902/signin', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email, password: password })
      }).then(function (r) { return r.json().then(function (j) {
        if (!r.ok) throw new Error(Cloud.translateAuthError(j.error));
        localStorage.setItem('__fakeuser', JSON.stringify(j.user));
        return j.user;
      }); });
    },
    signOut: function () { localStorage.removeItem('__fakeuser'); return Promise.resolve(); },
    fetchSince: function (since) {
      return fetch('http://127.0.0.1:8902/since?ts=' + encodeURIComponent(since || '')).then(function (r) {
        if (!r.ok) throw new Error('연결 실패'); return r.json();
      }).then(function (list) {
        return list.map(function (r) {
          return { kind: r.kind, id: r.id, data: r.data, updatedAt: r.updated_at, deleted: !!r.deleted };
        });
      });
    },
    upsert: function (rows) {
      return fetch('http://127.0.0.1:8902/upsert', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rows: rows })
      }).then(function (r) { if (!r.ok) throw new Error('전송 실패'); });
    }
  }, true);
}, true);
`;

// 두 기기 모두 이미 학원 계정으로 로그인해 둔 상태로 시작합니다.
const SIGNED_IN = `
if (!localStorage.getItem('gorae-academy-sync')) {
  localStorage.setItem('gorae-academy-sync', JSON.stringify({ mode: 'cloud', url: 'https://fake.supabase.co', anonKey: 'fake' }));
  localStorage.setItem('__fakeuser', JSON.stringify({ id: 'u-1', email: 'wonjang@gorae.kr' }));
}
`;

const ok = (label, cond, extra = '') => { console.log(`  ${cond ? '✓' : '✗ 실패'}  ${label}${extra ? ' — ' + extra : ''}`); if (!cond) process.exitCode = 1; };
// 교재 자료 파일은 저작권 자료라 저장소에 없습니다. 원장님께 받은 파일 경로를 넘겨 주세요.
const DATA = process.env.SN_DATA || '/tmp/supernova1-data.json';

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  const mk = async (name, viewport) => {
    const ctx = await browser.newContext({ viewport });
    await ctx.addInitScript(INIT); await ctx.addInitScript(SIGNED_IN);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(name + ': ' + e.message)); return p;
  };
  const A = await mk('원생관리', { width: 1380, height: 900 });
  await A.goto(ROOT + 'index.html#/supernova', { waitUntil: 'networkidle' }); await A.waitForTimeout(500);
  await A.click('.sn-tabs [data-tab=data]');
  await A.setInputFiles('#sn-file', DATA); await A.waitForTimeout(600);
  ok('자료 파일 불러오기', await A.evaluate(() => SN.hasContent() && SN.unitCount('R') === 69 && SN.unitCount('G') === 69 && SN.unitCount('N') === 22));
  await A.evaluate(() => {
    Store.saveClass({ name: '중1 슈퍼노바반', time: '4시', days: ['월', '수'] });
    var cid = Store.classes()[0].id;
    Store.saveStudent({ name: '김하늘', status: '등록생', classId: cid, parentPhone: '010-1234-5678' });
    Store.saveStudent({ name: '이바다', status: '등록생', classId: cid, parentPhone: '010-2222-3333' });
  });
  await A.click('.sn-tabs [data-tab=plan]'); await A.waitForTimeout(200);
  const cid = await A.evaluate(() => Store.classes()[0].id);
  await A.selectOption(`[data-unit="${cid}|R"]`, '1'); await A.waitForTimeout(200);
  await A.evaluate(() => Sync.push()); await A.waitForTimeout(800);
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-1-plan.png', fullPage: true });

  const T = await mk('학생 태블릿', { width: 1180, height: 820 });
  await T.goto(ROOT + 'supernova.html', { waitUntil: 'networkidle' }); await T.waitForTimeout(1200);
  ok('태블릿이 교재 자료를 클라우드로 받음', await T.evaluate(() => SN.hasContent()));
  for (const k of '5678') await T.click(`[data-k="${k}"]`);
  await T.waitForTimeout(300);
  ok('번호로 들어가면 네 교재 카드가 보임', (await T.$$('.snk-book')).length === 4);
  ok('A방식: 리딩은 반이 정한 범위 1~6번', (await T.textContent('.snk-book')).includes('1~6번'));
  if (SHOT) await T.screenshot({ path: SHOT + '/sn-2-home.png', fullPage: true });

  // 모든 유닛·활동을 정답대로 풀면 100점, 빈 답은 0점
  const res = await T.evaluate(() => {
    const out = { n: 0, bad: [] };
    const solve = (book, u, st) => {
      const act = SN.build(book, u, st), el = document.createElement('div');
      el.innerHTML = act.html(); document.body.appendChild(el); SN.bindActivity(el);
      if (st === 'voca' || st === 'trans') act.items.forEach((it, i) => [...el.querySelectorAll('.sn-ch[data-i="' + i + '"]')].find(b => b.textContent === it.answer).click());
      if (st === 'spell') act.items.forEach((x, i) => { el.querySelector('[data-sp="' + i + '"]').value = x.answer; });
      if (st === 'gram' || st === 'gpoint') act.items.forEach((q, i) => el.querySelector('.sn-opt[data-g="' + i + '"]').children[q.ans].click());
      if (st === 'blank') act.items.forEach((x, i) => { el.querySelector('.sn-bl[data-b="' + i + '"]').value = x.a; });
      if (st === 'order' || st === 'gorder') el.querySelectorAll('.sn-q').forEach(q => [...q.querySelectorAll('.sn-tiles .sn-tile')].sort((a, b) => a.dataset.ix - b.dataset.ix).forEach(t => t.click()));
      if (st === 'slash') act.items.forEach((s, n) => { let pos = 0; s.ch.forEach((c, i) => { pos += c.split(' ').length; if (i < s.ch.length - 1) el.querySelector('[data-sl="' + n + '"] .sn-gap[data-gap="' + (pos - 1) + '"]').click(); }); });
      if (st === 'chunk') act.items.forEach((q, i) => { el.querySelector('.sn-sel[data-c="' + i + '"]').value = q.ans; });
      if (st === 'gmap') act.items.forEach((x, i) => { el.querySelector('.sn-map[data-m="' + i + '"]').value = x.answer; });
      if (st === 'comp') act.items.forEach((x, i) => { if (x.kind === 'tf') el.querySelector('.sn-opt[data-g="' + i + '"] button[data-j="' + (x.answer ? 1 : 0) + '"]').click(); else el.querySelector('.sn-ch[data-i="' + i + '"][data-j="' + x.answer + '"]').click(); });
      if (st === 'svoc') act.items.forEach((x, i) => el.querySelector('.sn-opt[data-g="' + i + '"] button[data-r="' + x.answer + '"]').click());
      if (st === 'book') act.items.forEach((x, i) => { if (x.kind === 'cz') el.querySelector('.sn-cz[data-z="' + x.k + '"]').value = x.answer; else el.querySelector('.sn-ch[data-i="' + i + '"][data-j="' + x.answer + '"]').click(); });
      const r = SN.grade(act, el); el.remove(); return r;
    };
    ['R', 'S', 'G', 'N'].forEach(book => { for (let u = 1; u <= SN.unitCount(book); u++) SN.stepsOf(book, u).forEach(st => { out.n++; const r = solve(book, u, st); if (r.pct !== 100 || !r.total) out.bad.push(book + u + st + ':' + r.pct + '/' + r.total); }); });
    const a = SN.build('R', 1, 'gram'), el = document.createElement('div'); el.innerHTML = a.html(); out.empty = SN.grade(a, el).pct;
    // 문법 예문 어법 문항의 정답을 넣으면 원문 문장이 되는지
    out.gramText = 0;
    Object.keys(SN.content().passages).forEach(p => SN.content().passages[p].forEach(s => {
      const ps = SN.gparts(s); if (!ps) return;
      const txt = ps.map(x => typeof x === 'string' ? x : x.opts[x.ans]).join('').replace(/\s+([,.!?])/g, '$1').replace(/\s+/g, ' ').trim();
      if (txt !== s.en.replace(/\s+/g, ' ').trim()) out.gramText++;
    }));
    // 새 활동: 리딩 내용 확인 · 신택스 문장 성분
    const c = SN.content();
    out.compUnits = Object.keys(c.rq || {}).filter(p => SN.compOf(+p)).length;
    out.compR1 = SN.stepsOf('R', 1).indexOf('comp') >= 0; out.svS1 = SN.stepsOf('S', 1).indexOf('svoc') >= 0;
    // 리딩 교재 문제: 지문 69개 모두, 근거 문장이 실제 지문에 있는지, 빈칸 정답이 보기에 있는지
    out.bookUnits = Object.keys(c.bq || {}).filter(p => SN.bookQOf(+p)).length; out.bookQ = 0; out.bookBad = [];
    Object.keys(c.bq || {}).forEach(p => c.bq[p].forEach((q, i) => { out.bookQ++; const t = c.reading[p].t;
      if (!(q[2] >= 0 && q[2] < q[1].length) || !q[4]) out.bookBad.push(p + '-' + i);
      q[3].forEach(e => { if (t.indexOf(e) < 0) out.bookBad.push(p + '-' + i + ' ev'); }); }));
    Object.keys(c.bz || {}).forEach(p => { const t = c.reading[p].t; c.bz[p].s.forEach(sp => { if (c.bz[p].w.indexOf(t.slice(sp[0], sp[1])) < 0) out.bookBad.push(p + ' cz'); }); });
    const bk = SN.build('R', 40, 'book'), e3 = document.createElement('div'); e3.innerHTML = bk.html(); const g3 = SN.grade(bk, e3);
    out.bookEmpty = g3.pct; out.bookEv = g3.wrong.filter(w => (w.ev && w.ev.length) || w.ex).length; out.bookTotal = g3.total;
    out.svSent = 0; out.svBad = 0;
    Object.keys(c.passages).forEach(p => c.passages[p].forEach(s => { if (s.sv && s.sv.length) out.svSent++; (s.sv || []).forEach(x => { if (x[0] < 0 || x[0] >= s.en.split(' ').length || SN.ROLES.indexOf(x[1]) < 0) out.svBad++; }); }));
    const sv = SN.build('S', 1, 'svoc'), e2 = document.createElement('div'); e2.innerHTML = sv.html(); out.svEmpty = SN.grade(sv, e2).pct;
    // 문장 성분 예: 011 It looks rather frightening, but it is actually quite harmless.
    const s11 = SN.sentences(+c.kToP[11]).filter(s => s.k === 11)[0]; out.s11 = s11 ? s11.sv.map(x => s11.en.split(' ')[x[0]] + ':' + x[1]).join(' ') : '';
    return out;
  });
  ok('리딩 내용 확인 문항이 있는 지문 69개, 1번 지문에 활동이 붙음', res.compUnits === 69 && res.compR1, res.compUnits);
  ok('리딩 교재 문제: 지문 69개 · 140문항, 정답 번호·해설·근거 문장이 모두 지문과 맞음', res.bookUnits === 69 && res.bookQ === 140 && !res.bookBad.length, res.bookUnits + '/' + res.bookQ + ' ' + res.bookBad.slice(0, 5));
  ok('교재 문제 빈 답은 0점, 틀린 문제마다 근거 문장이나 해설이 붙음 (40번: 빈칸 10 + 객관식 1)', res.bookEmpty === 0 && res.bookTotal === 11 && res.bookEv === 11, res.bookEmpty + '/' + res.bookTotal + '/' + res.bookEv);
  ok('신택스 문장 성분: 459문장 모두 표시, 범위·성분 이름 이상 없음, 1번 지문에 활동이 붙음', res.svSent === 459 && res.svBad === 0 && res.svS1, res.svSent + '/' + res.svBad);
  ok('문장 성분 011 = 본사 표시 (It S · looks V · frightening C · it S · is V · harmless C)', res.s11 === 'It:S looks:V frightening,:C it:S is:V harmless.:C', res.s11);
  ok('문장 성분 빈 답은 0점', res.svEmpty === 0);
  ok('모든 활동을 정답대로 풀면 100점 (' + res.n + '개 활동)', res.bad.length === 0, res.bad.slice(0, 5).join(', '));
  ok('아무것도 안 고르면 0점', res.empty === 0);
  ok('리딩 어법 문항 정답 = 교재 원문', res.gramText <= 3, '원문과 다른 문항 ' + res.gramText + '개 (본사 문항이 원문을 바꿔 낸 경우)');

  // 실제로 눌러서 풀기 (일부러 첫 보기만 골라 틀리게)
  await T.click('.snk-step[data-book=G][data-step=gram]'); await T.waitForTimeout(200);
  for (const o of await T.$$('.sn-opt')) await (await o.$$('button'))[0].click();
  if (SHOT) await T.screenshot({ path: SHOT + '/sn-3-activity.png' });
  await T.click('[data-act=grade]'); await T.waitForTimeout(200);
  ok('채점 후 틀린 문제와 정답이 보임', (await T.$$('.sn-wrong')).length > 0);
  if (SHOT) await T.screenshot({ path: SHOT + '/sn-4-result.png' });
  await T.click('[data-act=after]'); await T.waitForTimeout(200);
  // 신택스 개별 진도: 1번을 모두 끝내면 2번이 열림
  const next = await T.evaluate(() => { const me = Store.students().find(s => s.name === '김하늘'); SN.stepsOf('S', 1).forEach(st => SN.saveResult(me, 'S', 1, st, { score: 1, total: 1, pct: 100, wrong: [] })); return SN.current(me, 'S').unit; });
  ok('개별 진도: 한 유닛을 마치면 다음 유닛이 열림', next === 2);
  await T.evaluate(() => Sync.push()); await T.waitForTimeout(800);

  await A.evaluate(() => Sync.syncNow && Sync.syncNow()); await A.waitForTimeout(1200);
  await A.click('.sn-tabs [data-tab=review]'); await A.waitForTimeout(300);
  ok('원장님 화면에 학생 결과가 올라옴', (await A.$$('[data-check]')).length >= 1);
  await A.click('[data-retry]'); await A.waitForTimeout(200);
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-5-review.png', fullPage: true });
  await A.evaluate(() => Sync.push()); await A.waitForTimeout(800);
  await T.evaluate(() => Sync.syncNow && Sync.syncNow()); await T.waitForTimeout(1200);
  ok('"다시 풀기"를 보내면 학생 화면에 표시됨', await T.evaluate(() => !!document.querySelector('.snk-step.retry')));
  await A.click('.sn-tabs [data-tab=progress]'); await A.waitForTimeout(200);
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-6-progress.png', fullPage: true });
  await A.click('.sn-tabs [data-tab=report]'); await A.waitForTimeout(200);
  ok('리포트: 학습 1명 / 2명, 미학습 표시', (await A.textContent('.sn-root')).includes('학습 1명 / 2명') && (await A.$$('.tag.bad')).length >= 1);
  ok('리포트: 학부모 안내 문장이 만들어짐', (await A.inputValue('#sn-msg')).includes('김하늘 학생의 슈퍼노바 학습 소식'));
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-7-report.png', fullPage: true });
  await A.click('.sn-tabs [data-tab=teach]'); await A.waitForTimeout(200);
  await A.click('[data-part=text]'); await A.waitForTimeout(150);
  await A.click('[data-tg=sv]'); await A.waitForTimeout(100);
  ok('수업 화면: 문장 성분 켜면 S·V 표시가 보임', await A.evaluate(() => { const b = document.querySelector('#sn-text'); return !b.classList.contains('no-sv') && b.querySelectorAll('.sn-svw em').length > 5; }));
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-8-teach.png', fullPage: true });
  await A.click('[data-part=comp]'); await A.waitForTimeout(150);
  await A.click('[data-reveal]'); await A.waitForTimeout(100);
  ok('수업 화면: 내용 확인 T/F 정답 보기', (await A.$$('.sn-opt button[data-ans="1"].on')).length === 1);
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-8b-comp.png', fullPage: true });
  await A.click('.sn-tabs [data-tab=progress]'); await A.waitForTimeout(150);
  await A.click('#sn-qr'); await A.waitForTimeout(200);
  await A.click('#sn-qr-all'); await A.waitForTimeout(200);
  const qr = await A.evaluate(() => {
    const kids = Store.students({ active: true }), codes = kids.map(s => SN.studentPlan(s.id).homeCode);
    const fakeQ = function () { return { addData() {}, make() {}, createSvgTag() { return '<svg></svg>'; } }; };
    const h = Views.supernova._qrCardsHtml(fakeQ, kids);
    return { codes, ok: codes.every(c => /^[A-HJKMNP-Z2-9]{8}$/.test(c)), uniq: new Set(codes).size === codes.length, cards: (h.match(/class="c"/g) || []).length, url: Views.supernova._homeUrl(codes[0]) };
  });
  ok('집 접속 코드: 학생마다 8자리, 서로 다름, 카드 인쇄 HTML', qr.ok && qr.uniq && qr.cards === qr.codes.length && /supernova\.html#h=/.test(qr.url), JSON.stringify(qr));
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-10-qr.png' });
  await A.click('[data-close]'); await A.waitForTimeout(100);
  await A.evaluate(() => Sync.push()); await A.waitForTimeout(800);

  // 집 접속: 학원 계정 없이 코드로 들어와 풀고 결과 보내기 (서버 함수는 SQL 과 같은 규칙으로 흉내)
  const H = await browser.newPage({ viewport: { width: 390, height: 844 } });
  H.on('pageerror', e => errs.push('집: ' + e.message));
  await H.addInitScript(`
    window.addEventListener('DOMContentLoaded', function () {
      Cloud.setRpc(function (name, args) {
        return fetch('http://127.0.0.1:8902/since?ts=').then(function (r) { return r.json(); }).then(function (all) {
          var plan = all.filter(function (r) { return r.kind === 'snplan' && r.data.homeCode === String(args.p_code).toUpperCase(); })[0];
          if (!plan) return name === 'sn_home_get' ? null : false;
          var sid = plan.data.studentId, stu = all.filter(function (r) { return r.kind === 'student' && r.id === sid; })[0];
          if (name === 'sn_home_get') {
            var rows = [{ kind: 'student', id: sid, updatedAt: stu.updated_at, data: { id: sid, name: stu.data.name, classId: stu.data.classId, active: true } }];
            all.forEach(function (r) {
              if ((r.kind === 'snplan' && (r.id === 'stu_' + sid || r.id === 'cls_' + stu.data.classId)) || r.kind === 'sncontent' || (r.kind === 'snwork' && r.data.studentId === sid))
                rows.push({ kind: r.kind, id: r.id, updatedAt: r.updated_at, data: r.data });
            });
            return { student: sid, rows: rows };
          }
          var d = Object.assign({}, args.p_data, { id: args.p_id, studentId: sid, studentName: stu.data.name, from: 'home', checked: false, retry: false });
          return fetch('http://127.0.0.1:8902/upsert', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rows: [{ kind: 'snwork', id: args.p_id, data: d }] }) }).then(function () { return true; });
        });
      });
    }, true);`);
  await H.goto(ROOT + 'supernova.html#h=WRONG123', { waitUntil: 'networkidle' }); await H.waitForTimeout(600);
  ok('집: 틀린 코드면 다시 넣으라는 안내', (await H.textContent('#sn-body')).includes('코드가 맞지 않아요'));
  await H.fill('#sn-hcode', qr.codes[0]); await H.click('[data-act=hgo]'); await H.waitForTimeout(1200);
  ok('집: 코드로 들어가면 학원 계정 없이 네 교재 카드가 보임', (await H.$$('.snk-book')).length === 4 && !(await H.$('.auth-gate, #auth-gate')));
  await H.click('.snk-step[data-book=R][data-step=comp]'); await H.waitForTimeout(200);
  if (SHOT) await H.screenshot({ path: SHOT + '/sn-11-home-comp.png', fullPage: true });
  await H.click('[data-act=grade]'); await H.waitForTimeout(800);
  ok('집: 결과를 선생님께 보냄', (await H.textContent('#sn-status')).includes('보냈어요'));
  await H.click('[data-act=after]'); await H.waitForTimeout(200);
  await H.click('.snk-step[data-book=S][data-step=svoc]'); await H.waitForTimeout(200);
  if (SHOT) await H.screenshot({ path: SHOT + '/sn-12-home-svoc.png', fullPage: true });
  await A.evaluate(() => Sync.syncNow && Sync.syncNow()); await A.waitForTimeout(1200);
  await A.click('.sn-tabs [data-tab=review]'); await A.waitForTimeout(300);
  ok('원장님 화면: 집에서 푼 결과가 "집" 표시로 올라옴', (await A.textContent('.sn-root')).includes('내용 확인') && (await A.$$('.sn-root .tag')).length > 0 && (await A.textContent('.sn-root')).includes('집'));
  const wb = await A.evaluate(() => { const h = Views.supernova._workbookHtml(1, 6, ['chunk', 'gram', 'order', 'blank', 'voca'], true, '고래영어 초전동캠퍼스');
    return { sections: (h.match(/<section>/g) || []).length, camp: h.includes('고래영어 초전동캠퍼스'), noDate: !/2026-|2026\./.test(h) }; });
  ok('워크북: 6지문 + 정답지 6장, 캠퍼스명 있음, 날짜 없음', wb.sections === 12 && wb.camp && wb.noDate, JSON.stringify(wb));
  await A.click('.sn-tabs [data-tab=teach]'); await A.waitForTimeout(200);
  await A.click('#sn-present'); await A.waitForTimeout(200);
  await A.click('.sn-pres [data-pen]'); await A.mouse.move(400, 400); await A.mouse.down(); await A.mouse.move(600, 450); await A.mouse.up();
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-9-present.png' });
  // 리딩 교재 문제 화면 (스크린샷용)
  if (SHOT) {
    const open = async (P, u) => { await P.evaluate((u) => { const b = document.createElement('button'); b.className = 'snk-step'; b.dataset.book = 'R'; b.dataset.unit = u; b.dataset.step = 'book'; document.querySelector('#sn-body').appendChild(b); b.click(); }, u); await P.waitForTimeout(250); };
    await open(H, 1); await H.screenshot({ path: SHOT + '/sn-13-book1.png', fullPage: true });
    await H.click('.sn-ch[data-i="0"][data-j="1"]'); await H.click('[data-act=grade]'); await H.waitForTimeout(250);
    await H.click('.sn-evpass summary'); await H.screenshot({ path: SHOT + '/sn-14-book1-result.png', fullPage: true });
    await open(H, 16); await H.screenshot({ path: SHOT + '/sn-15-book16.png', fullPage: true });
    await open(H, 40); await H.screenshot({ path: SHOT + '/sn-16-book40.png', fullPage: true });
    await open(H, 59); await H.screenshot({ path: SHOT + '/sn-17-book59.png', fullPage: true });
    await H.click('.sn-ch[data-i="0"][data-j="0"]'); await H.click('.sn-ch[data-i="1"][data-j="0"]'); await H.click('[data-act=grade]'); await H.waitForTimeout(250);
    await H.screenshot({ path: SHOT + '/sn-18-book59-result.png', fullPage: true });
  }
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '));
  await browser.close();
})();
