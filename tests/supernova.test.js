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
    return out;
  });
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
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-8-teach.png', fullPage: true });
  const wb = await A.evaluate(() => { const h = Views.supernova._workbookHtml(1, 6, ['chunk', 'gram', 'order', 'blank', 'voca'], true, '고래영어 초전동캠퍼스');
    return { sections: (h.match(/<section>/g) || []).length, camp: h.includes('고래영어 초전동캠퍼스'), noDate: !/2026-|2026\./.test(h) }; });
  ok('워크북: 6지문 + 정답지 6장, 캠퍼스명 있음, 날짜 없음', wb.sections === 12 && wb.camp && wb.noDate, JSON.stringify(wb));
  await A.click('#sn-present'); await A.waitForTimeout(200);
  await A.click('.sn-pres [data-pen]'); await A.mouse.move(400, 400); await A.mouse.down(); await A.mouse.move(600, 450); await A.mouse.up();
  if (SHOT) await A.screenshot({ path: SHOT + '/sn-9-present.png' });
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '));
  await browser.close();
})();
