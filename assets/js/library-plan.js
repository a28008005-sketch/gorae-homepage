/* =====================================================================
 * 도서관 운영 안내 — 도서 대여 메뉴의 [도서관 운영 안내] 탭 내용
 *
 * 2027-01 영어도서관 운영 프로그램 기획안(북렌디 운영 방식 참고)을
 * 선생님들이 바로 볼 수 있게 옮겨 둔 것입니다. 데이터는 건드리지 않고 글만 보여 줍니다.
 * 숫자(권수·기간·포인트)는 원장님이 정하기 전의 제안값입니다.
 * ===================================================================== */
window.LibraryPlan = (function () {

  var LEVEL_ROWS = [
    // [레벨, 이름, 책 난이도, 맞는 과정(추정), 권수]
    [1, 'Phonics · Emergent', 'AR 1.0 미만 / 200L 이하', 'Phonics Whale, 240, 520', '2권'],
    [2, 'Early Reader', 'AR 1.0~1.5 / 201~350L', '520 후반, 860', '2권'],
    [3, 'Beginning Reader', 'AR 1.5~2.2 / 351~500L', '860 후반, 1240', '2권'],
    [4, 'Developing Reader', 'AR 2.2~3.0 / 501~650L', '1240 후반, 1680', '1~2권'],
    [5, 'Fluent · Chapter', 'AR 3.0 이상 / 651L 이상', 'W-MATRIX · 슈퍼노바(중등)', '1권']
  ];

  var WEEK_ROWS = [
    ['대여 · 반납 처리', '매 수업 끝난 뒤 5분', '반 선생님 (Jinny반은 Jinny, Binny반은 Binny)'],
    ['반납 바구니 책 꽂기', '매일 마지막 수업 뒤', '그날 마지막 수업 선생님'],
    ['북리포트 확인 · 포인트', '반납한 다음 수업', '반 선생님'],
    ['연체 확인 · 문자 안내', '매주 금요일 오후', '원장님'],
    ['새 책 등록 · 라벨 붙이기', '책이 들어오는 주', '원장님'],
    ['레벨 점검 · 다독왕 발표', '매달 마지막 주', '원장님 + 두 선생님'],
    ['학부모 독서 이력표', '매달 초 (상담 주간에는 꼭)', '원장님']
  ];

  var NOTICE =
    '[고래영어 영어도서관 이용 안내]\n\n' +
    '안녕하세요, 고래영어학원 초전캠퍼스입니다.\n' +
    '아이들이 수업 밖에서도 영어책을 꾸준히 읽을 수 있도록 학원 영어도서관을 열었습니다.\n\n' +
    '아이 레벨에 맞는 원서를 한 번에 2권(챕터북 이상은 1권)까지, 7일 동안 빌려 갈 수 있습니다. ' +
    '책을 빌릴 때 함께 드리는 북리포트를 써서 반납하면, 선생님이 읽은 내용을 영어로 간단히 확인하고 고래 포인트를 드립니다.\n\n' +
    '집에서는 하루 10~15분, 소리 내어 읽도록 격려해 주세요. 어린 학년은 아이가 읽는 모습을 잠깐 들어 주시는 것만으로도 큰 힘이 됩니다.\n\n' +
    '반납이 늦어지면 먼저 아이에게 알려 주고, 그다음 주에 부모님께 문자로 안내드립니다. ' +
    '책을 잃어버리거나 읽기 어려울 만큼 망가진 경우에는 같은 책이나 정해진 금액으로 변상해 주셔야 합니다. ' +
    '모서리가 접히거나 살짝 구겨진 정도는 괜찮습니다.\n\n' +
    '매달 초에는 아이가 읽은 책 목록을 보내 드립니다. 궁금한 점은 학원으로 편하게 연락 주세요.\n' +
    '(010-3803-8335, 오후 1시~7시)';

  var OVERDUE_1 =
    '안녕하세요, 고래영어학원입니다. ○○이가 ○월 ○일에 빌려 간 영어책 "책 제목"이 아직 반납되지 않았어요. ' +
    '집에 있는지 한번 봐 주시고, 다음 수업 때 가방에 넣어 보내 주시면 감사하겠습니다.';
  var OVERDUE_2 =
    '안녕하세요, 고래영어학원입니다. 지난번 안내드린 "책 제목"을 아직 찾지 못하셨나 해서 다시 연락드려요. ' +
    '찾기 어려우시면 편하게 말씀해 주세요. 분실 처리 방법을 안내해 드리겠습니다.';

  function e(s) { return U.esc(s); }

  function levelTable() {
    return '<div class="table-wrap"><table class="tbl" style="min-width:auto"><thead><tr>' +
      '<th>책장</th><th>책 난이도 (AR / Lexile)</th><th>맞는 고래영어 과정 (추정)</th><th>한 번에</th></tr></thead><tbody>' +
      LEVEL_ROWS.map(function (r) {
        var c = Books.LEVEL_COLORS[r[0]];
        return '<tr><td><span class="lp-dot" style="background:' + c.hex + '"></span><b>Lv' + r[0] + '</b> ' + e(r[1]) +
          ' <span class="hint">' + e(c.name) + '</span></td><td>' + e(r[2]) + '</td><td>' + e(r[3]) + '</td><td>' + e(r[4]) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function weekTable() {
    return '<div class="table-wrap"><table class="tbl" style="min-width:auto"><thead><tr><th>할 일</th><th>언제</th><th>담당</th></tr></thead><tbody>' +
      WEEK_ROWS.map(function (r) {
        return '<tr><td>' + e(r[0]) + '</td><td>' + e(r[1]) + '</td><td>' + e(r[2]) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function copyBox(id, title, text) {
    return '<div class="lp-copy"><div class="lp-copy-h"><b>' + e(title) + '</b><div class="sp"></div>' +
      '<button class="btn sm" data-copy="' + id + '">복사</button></div>' +
      '<pre class="lp-text" id="lp-' + id + '">' + e(text) + '</pre></div>';
  }

  /** 탭 화면 전체 */
  function html() {
    return '<div class="lib-guide">' +

      '<div class="card"><div class="card-h"><h2>한 장 요약</h2><div class="sp"></div>' +
        '<button class="btn sm" id="lp-print">한 장 요약 인쇄</button></div><div class="card-b">' +
        '<p style="margin-top:0">고래영어 영어도서관은 <b>레벨에 맞는 원서를 일주일에 한 권 이상 집에 가져가 끝까지 읽는 습관</b>을 만드는 프로그램입니다. ' +
          '책은 바코드로 빌리고 돌려주며, 기록은 이 메뉴에 자동으로 쌓입니다.</p>' +
        summaryList() +
        '<p class="hint" style="margin-bottom:0">권수·기간·포인트는 원장님이 정하기 전의 제안값입니다. 북렌디(bookrendy.com)의 학원 도서관 운영 가이드를 참고해 고래영어에 맞게 정리했습니다.</p>' +
      '</div></div>' +

      '<div class="card"><div class="card-h"><h2>가지고 있는 원서 바코드로 정리하는 순서</h2></div><div class="card-b">' +
        '<ol class="lp-steps">' +
          '<li><b>책장 칸을 먼저 정합니다.</b> Lv1~Lv5 다섯 칸과 "시리즈" 칸, "레벨 미정" 칸을 만들고, 칸마다 아래 색 스티커를 붙입니다.</li>' +
          '<li><b>스캐너를 연결합니다.</b> USB에 꽂고 메모장에서 책 뒤 바코드를 찍어 978로 시작하는 13자리 숫자가 나오고 줄이 바뀌면 준비 끝입니다. 한글 입력 상태여도 이 메뉴가 알아서 고쳐 읽습니다.</li>' +
          '<li><b>같은 레벨·분류끼리 책을 한 무더기로 모읍니다.</b> 시리즈는 한 무더기로 둡니다.</li>' +
          '<li><b>[도서 목록 · 대여] 탭 → [바코드로 등록]</b>을 누르고, 레벨(예: AR 2.5)·분류·시리즈를 한 번만 고릅니다. ' +
            '"정보를 찾으면 확인 없이 바로 등록"을 켜 두면 책을 연달아 찍기만 하면 됩니다. 제목·지은이·표지가 자동으로 채워지고 청구기호(예: Lv3-RD-001)가 붙습니다.</li>' +
          '<li><b>무더기 하나가 끝나면 [이번에 등록한 ○권 라벨 출력]</b>을 누릅니다. 처음 한 번은 "칸 테두리도 인쇄"를 켜고 일반 종이에 뽑아 라벨지에 겹쳐 비춰 보고, 어긋나면 위치 맞추기 칸에 mm를 적습니다. 한 번 맞추면 이 컴퓨터가 기억합니다.</li>' +
          '<li><b>라벨을 붙입니다.</b> 얇은 리더스·그림책은 뒤표지 왼쪽 위(ISBN 바코드를 가리지 않게), 두꺼운 챕터북도 같은 자리에 붙이고, 책등 아래쪽에는 레벨 색 스티커를 붙입니다. 라벨 위에 투명 테이프를 한 번 붙이면 오래갑니다.</li>' +
          '<li><b>바코드가 없는 책</b>(오래된 책, 낱장 리더스)은 [+ 직접 등록]으로 제목만 넣고 청구기호 [자동 생성]을 누릅니다. 목록이 엑셀에 있으면 [CSV 일괄 등록] → [양식 내려받기]로 한꺼번에 올립니다.</li>' +
          '<li><b>빌려줄 때는</b> 목록 위 입력칸에 책 라벨 바코드를 찍고 학생을 고릅니다. 돌려받을 때 같은 라벨을 다시 찍으면 반납됩니다.</li>' +
        '</ol>' +
        '<p class="hint" style="margin-bottom:0">하루에 다 하지 않아도 됩니다. 레벨 한 칸씩, 한 번에 30~50권 정도가 라벨 한 장(40칸)과 맞아 편합니다.</p>' +
      '</div></div>' +

      '<div class="card"><div class="card-h"><h2>준비물</h2></div><div class="card-b">' +
        '<ul class="lp-list">' +
          '<li><b>바코드 스캐너:</b> USB 유선 1D 스캐너(CCD나 레이저)면 충분합니다. "키보드 입력(HID) 방식", "EAN-13·Code128 읽기", "찍은 뒤 Enter 자동 입력"이 적힌 제품을 고르세요. 선 없이 쓰려면 USB 수신기가 달린 무선형을 고르면 됩니다.</li>' +
          '<li><b>라벨지:</b> A4 한 장에 40칸(4열×10줄), 칸 크기 약 47~48×27mm인 주소용 라벨지가 기본 설정과 맞습니다. 가지고 있는 프린터(레이저·잉크젯)에 맞는 것을 고르세요. 24칸(3×8)·65칸(5×13)도 고를 수 있습니다.</li>' +
          '<li><b>색 스티커:</b> 지름 13mm 안팎의 원형 스티커 다섯 색(노랑·초록·파랑·보라·주황). 컬러 프린터가 있으면 라벨의 "레벨 색 띠"로 대신할 수도 있습니다.</li>' +
          '<li><b>그 밖에:</b> 반납 바구니 하나, 라벨 보호용 투명 테이프(선택).</li>' +
        '</ul>' +
      '</div></div>' +

      '<div class="card"><div class="card-h"><h2>책장 레벨과 대여 규칙</h2></div><div class="card-b">' +
        levelTable() +
        '<ul class="lp-list" style="margin-top:12px">' +
          '<li><b>기간:</b> 7일. 반납 예정일이 지나도 2일까지는 연체로 보지 않습니다.</li>' +
          '<li><b>연체 중:</b> 새 책은 1권만 빌립니다. 모든 선생님이 같은 기준을 씁니다.</li>' +
          '<li><b>레벨:</b> 권장 레벨보다 한 칸 위 책까지는 빌릴 수 있습니다. 대여 창에 레벨 확인 표시가 뜹니다.</li>' +
          '<li><b>다시 읽기:</b> 좋아하는 책을 다시 빌리는 건 괜찮습니다. 대여 창에 "이미 읽은 책"이 뜨고, 같은 책을 세 번째 고르면 같은 레벨의 다른 책도 권합니다.</li>' +
          '<li><b>시리즈:</b> Magic Tree House처럼 권마다 레벨이 다른 시리즈는 시리즈 칸에 모읍니다. 다음 권을 찾기 쉬워서입니다.</li>' +
          '<li><b>분실:</b> 반납 예정일에서 4주가 지나고 문자를 두 번 보냈는데도 돌아오지 않은 책입니다. 목록에서 지우지 말고 메모에 "분실"을 남깁니다. 그 청구기호는 다른 책에 다시 쓰지 않습니다.</li>' +
        '</ul>' +
        '<p class="hint" style="margin-bottom:0">과정과 레벨을 잇는 칸은 교재 Lexile을 보고, 혼자 읽는 책은 교재보다 조금 쉬워야 한다는 기준으로 정한 추정입니다. 첫 달에는 반 선생님이 아이마다 [학생별 독서 현황]에서 권장 레벨을 정해 주세요.</p>' +
      '</div></div>' +

      '<div class="card"><div class="card-h"><h2>운영 흐름과 주간 운영표</h2></div><div class="card-b">' +
        '<p style="margin-top:0"><b>고르기 → 바코드 대여 → 집에서 읽기 → 반납 + 북리포트 → 선생님 확인 → 고래 포인트</b></p>' +
        weekTable() +
        '<ul class="lp-list" style="margin-top:12px">' +
          '<li><b>보상:</b> 북리포트까지 마친 책 1권에 고래 포인트 1점(제안). 10·30·50·100권 달성 배지, 레벨마다 월간 다독왕(지난달보다 가장 많이 늘어난 아이).</li>' +
          '<li><b>첫 주:</b> 대여가 생각보다 오래 걸립니다. 1권씩만 빌리고 수업 끝 10분을 비워 두세요.</li>' +
        '</ul>' +
      '</div></div>' +

      '<div class="card"><div class="card-h"><h2>학부모 안내문 · 연체 문자</h2></div><div class="card-b">' +
        copyBox('notice', '학부모 등록 안내문', NOTICE) +
        copyBox('od1', '연체 1차 문자 (반납 예정일에서 일주일 지났을 때)', OVERDUE_1) +
        copyBox('od2', '연체 2차 문자 (1차 문자 뒤 일주일 더 지났을 때)', OVERDUE_2) +
        '<p class="hint" style="margin-bottom:0">○○ 자리에 아이 이름·날짜·책 제목을 넣어 보내세요. 연체 책과 빌려 간 날짜는 [도서 목록 · 대여] 탭의 "연체" 거르기로 볼 수 있습니다.</p>' +
      '</div></div>' +

    '</div>';
  }

  function summaryList() {
    return '<ul class="lp-list">' +
      '<li><b>대상:</b> 초전캠퍼스 재원생 전체 (파닉스반부터 중등까지)</li>' +
      '<li><b>레벨:</b> 책장 Lv1~Lv5 다섯 칸, 색 스티커로 구분. 학생마다 권장 레벨을 정해 두고 대여할 때 자동으로 비교</li>' +
      '<li><b>대여:</b> 한 번에 2권(Lv4는 1~2권, Lv5는 1권), 7일, 여유 2일. 연체 중에는 1권만</li>' +
      '<li><b>흐름:</b> 고르기 → 바코드 대여 → 집에서 읽기 → 반납 + 북리포트 → 선생님 확인 → 고래 포인트</li>' +
      '<li><b>주간 운영:</b> 대여·반납은 수업 끝나고 반 선생님(Jinny·Binny), 반납 책 꽂기는 매일, 연체 확인은 금요일</li>' +
      '<li><b>보상:</b> 북리포트까지 마친 책에 고래 포인트, 10·30·50·100권 배지, 월간 다독왕</li>' +
      '<li><b>학부모:</b> 등록 안내문 1장, 연체 문자 2단계, 월 1회 독서 이력표</li>' +
    '</ul>';
  }

  /** 한 장 요약 인쇄용 문서 */
  function printHtml(academy) {
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>영어도서관 운영 요약</title><style>' +
      '@page{size:A4 portrait;margin:14mm}' +
      'body{font-family:"Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#1a2433;font-size:10.5pt;line-height:1.55}' +
      'h1{font-size:17pt;margin:0 0 2mm}h2{font-size:12pt;margin:6mm 0 2mm;color:#173a6b}' +
      'ul{margin:0;padding-left:5mm}li{margin:1mm 0}table{border-collapse:collapse;width:100%;font-size:9.5pt}' +
      'th,td{border:0.3mm solid #c5ced8;padding:1.4mm 2mm;text-align:left}th{background:#eef2f6}' +
      '.dot{display:inline-block;width:3mm;height:3mm;border-radius:0.6mm;vertical-align:-0.4mm;margin-right:1.5mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.sub{color:#5a6778;font-size:9pt}' +
      '</style></head><body>' +
      '<h1>' + e(academy || '고래영어학원') + ' 영어도서관 운영 요약</h1>' +
      '<div class="sub">레벨에 맞는 원서를 일주일에 한 권 이상 집에 가져가 끝까지 읽는 습관을 만듭니다.</div>' +
      '<h2>핵심 규칙</h2>' + summaryList() +
      '<h2>책장 레벨</h2><table><tr><th>책장</th><th>책 난이도</th><th>맞는 과정 (추정)</th><th>한 번에</th></tr>' +
      LEVEL_ROWS.map(function (r) {
        var c = Books.LEVEL_COLORS[r[0]];
        return '<tr><td><span class="dot" style="background:' + c.hex + '"></span>Lv' + r[0] + ' ' + e(c.name) + '</td><td>' + e(r[2]) + '</td><td>' + e(r[3]) + '</td><td>' + e(r[4]) + '</td></tr>';
      }).join('') + '</table>' +
      '<h2>주간 운영표</h2><table><tr><th>할 일</th><th>언제</th><th>담당</th></tr>' +
      WEEK_ROWS.map(function (r) { return '<tr><td>' + e(r[0]) + '</td><td>' + e(r[1]) + '</td><td>' + e(r[2]) + '</td></tr>'; }).join('') +
      '</table>' +
      '<h2>분실 · 연체</h2><ul>' +
        '<li>반납 예정일 + 2일까지는 연체 아님. 금요일에 확인해 아이에게 먼저 말하고, 다음 주에 부모님께 문자</li>' +
        '<li>4주가 지나고 문자 두 번에도 안 돌아오면 분실. 같은 책이나 정한 금액으로 변상, 가벼운 손상은 변상 없음</li>' +
      '</ul>' +
      '</body></html>';
  }

  /** 탭을 그린 뒤 버튼 연결 */
  function mount(el) {
    var btn = el.querySelector('#lp-print');
    if (btn) btn.addEventListener('click', function () {
      var academy = '';
      try { academy = (Store.get().academy || {}).name || ''; } catch (err) { academy = ''; }
      var w = window.open('', '_blank');
      if (!w) { UI.toast('팝업이 막혀 인쇄 창을 열지 못했습니다. 주소창 오른쪽에서 팝업을 허용해 주세요.', true); return; }
      w.document.open();
      w.document.write(printHtml(academy));
      w.document.close();
      setTimeout(function () { w.focus(); w.print(); }, 300);
    });
    UI.on(el, '[data-copy]', 'click', function (ev, b) {
      var pre = el.querySelector('#lp-' + b.getAttribute('data-copy'));
      if (!pre) return;
      var text = pre.textContent;
      var done = function () { UI.toast('복사했습니다. 문자나 카카오톡에 붙여넣으세요.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); });
      } else { fallback(text); done(); }
    });
  }

  function fallback(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (err) { /* 복사 못 하면 직접 선택해 복사 */ }
    document.body.removeChild(ta);
  }

  return { html: html, mount: mount, printHtml: printHtml, LEVEL_ROWS: LEVEL_ROWS, NOTICE: NOTICE };
})();
