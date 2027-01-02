/* ===== 데이터 저장소 (localStorage) =====
 * 노션 [프리미엄] 고래영어 학생관리의 데이터 구조를 그대로 옮겼습니다.
 *  - 학생 명부      -> students
 *  - 일일 학습 관리  -> attendance (출결 + 플래너/계획실천/숙제)
 *  - 순회 점검 기록  -> 일일학습 안의 '수업 태도'로 합쳤습니다
 *  - 메모           -> memos
 *  - 업무 메모       -> tasks
 */
var Store = (function () {
  var KEY = 'gorae-academy-v1';

  // 회원 분류. 저장되는 값은 예전 그대로 두고(출결·수강료·다른 앱이 '등록생' 을 기준으로 씁니다)
  // 화면에 보이는 이름만 STATUS_LABEL 로 바꿉니다.
  var STATUS = ['등록생', '일반회원', '대기생', '휴원생', '퇴원생'];
  var STATUS_LABEL = { '등록생': '정회원', '대기생': '대기회원' };
  function statusLabel(v) { return STATUS_LABEL[v] || v || ''; }
  var GRADES = ['유치', '1학년', '2학년', '3학년', '4학년', '5학년', '6학년', '중1', '중2', '중3'];
  var FLAGS = ['지각', '외출', '조퇴'];
  // 결석 사유 빠른 선택 (직접 쓰기도 됩니다 → attendance.absentReason)
  var ABSENT_REASONS = ['아파서', '가족 일정', '학교 행사', '여행·체험학습', '연락 없음'];
  // 수업 태도 (예전 '순회 점검 기록'을 일일학습 안으로 합쳤습니다)
  // 이모지를 뺀 글자만 씁니다. 예전에 이모지가 붙어 저장된 기록은 migrateAttitudes() 가 옮깁니다.
  var ATTITUDES = ['집중', '졸음', '이탈/부재', '휴대폰 사용', '잡담/소란'];
  var HOMEWORK_TYPES = ['단어', '원서 읽기', '워크북', '녹음', '기타'];
  var SUBMIT_STATUS = ['미제출', '제출', '확인'];
  var BOOK_CATEGORIES = ['리더스', '챕터북', '노블', '논픽션', '그림책', '워크북'];
  // 학원자료실 — 노션 '고래영어 - 학원자료실' 의 분류를 그대로 씁니다.
  var RESOURCE_CATEGORIES = ['원서', '워크시트', '책', '리포트', '학습앱', '원본데일리테스트지QR'];
  // 영자신문 워크시트 — 노션 '영자신문 워크시트 마스터 목록' 의 값을 그대로 씁니다.
  var NEWS_LEVELS = ['K1', 'G2', 'G3-4', 'G5-6'];
  var NEWS_TOPICS = ['Space', 'Science', 'History', 'Animals', 'Environment', 'Sports',
                     'Arts', 'Entertainment', 'Government', 'Business', 'Culture', 'Technology'];
  var NEWS_STATUS = ['완성', '진행중', '계획'];
  var NEWS_PROGRESS = ['진행중', '완료'];
  var LOAN_DAYS = 7;
  var CLASS_COLORS = ['#215a86', '#357f73', '#a8894f', '#6b5f96', '#a8453f', '#2e7a57', '#96607a', '#4a6577'];
  var WEEKDAYS = ['월', '화', '수', '목', '금', '토'];
  var PAY_METHODS = ['계좌이체', '현금', '카드', '기타'];
  // 상담 이력 — 누구와, 어떻게, 무엇을 이야기했는지
  var COUNSEL_WITH = ['학부모', '학생', '학부모+학생'];
  var COUNSEL_CHANNELS = ['대면', '전화', '문자·카톡', '온라인'];
  var COUNSEL_TOPICS = ['성적', '학습태도', '진도·레벨', '진로·진학', '수강·행정', '생활', '기타'];

  var DEFAULTS = {
    version: 1,
    academy: {
      name: '고래영어',
      enName: 'GORAE ENGLISH',   // 워크시트 등 영어 인쇄물에 쓰는 이름
      campus: '초전동캠퍼스',
      address: '경남 진주시 초전동 1639-2',
      phone: '010-3803-8335',
      site: 'https://whalejinju.kr',
      publicBase: '',           // 학부모 공개 링크의 기준 주소 (비우면 지금 주소)
      seatCount: 20,
      times: ['1시', '2시', '3시', '4시', '5시', '6시', '7시', '8시'],
      defaultFee: 250000,
      billingDay: 10,
      bankName: '',
      bankAccount: '',
      bankHolder: '',
      notifyIn: false,          // 출결 태블릿에서 등원하면 학부모님께 카톡 (worker 의 솔라피 설정 필요)
      notifyOut: false,         // 하원하면 카톡
      autoCheckoutMin: 90       // 태블릿 등원 뒤 하원을 안 누르면 이만큼 지나 자동 하원 (0 이면 끔)
    },
    meta: {},
    classes: [],
    students: [],
    attendance: [],
    patrols: [],   // 예전 순회 점검 기록 — 일일학습으로 옮긴 뒤 사용하지 않습니다
    memos: [],
    tasks: [],
    payments: [],
    homeworks: [],    // 숙제 (반/학생에게 낸 과제)
    submissions: [],  // 숙제별 학생 제출 상태
    vocabLogs: [],    // 단어학습앱에서 넘어온 학습 기록
    books: [],        // 도서 목록
    loans: [],        // 도서 대여 기록
    resources: [],    // 학원자료실 (링크·파일 모음)
    newsItems: [],    // 영자신문 워크시트 목록
    newsProgress: [], // 학생별 영자신문 진도 (기사마다 진행중·완료)
    grades: [],       // 시험 성적 (본사 성적 목록에서 가져온 기록)
    counsels: [],     // 학생별 상담 이력 (후속 상담으로 이어집니다)
    points: [],       // 고래 포인트 — 보카 앱 적립(워커가 넣음)과 원장님 사용·적립 한 줄씩
    boards: [],       // 학습 현황판 — 학생 1명당 1줄 (웨일 프로그램·본사 교재·보유 교재·주간 숙제)
    snContents: [],   // 슈퍼노바 교재 자료 (레벨 1개 = 1줄, 원장님이 파일로 한 번 불러옴)
    snPlans: [],      // 슈퍼노바 운영 계획 — 반별(수업 방식 A/B/C·단체 배정), 학생별(개별 시작 유닛)
    snWorks: [],      // 슈퍼노바 학생 풀이 결과 — 활동 1번 = 1줄
    levelTests: []    // 입회 레벨테스트 — 테스트 1번 = 1줄. 회원으로 등록하면 studentId 가 붙습니다
  };

  var data = null;
  var listeners = [];
  var changeListeners = [];

  /** 컬렉션 이름 <-> 동기화 종류(kind) 매핑 */
  var KINDS = {
    klass: 'classes', student: 'students', attendance: 'attendance',
    memo: 'memos', task: 'tasks', payment: 'payments',
    homework: 'homeworks', submission: 'submissions',
    vocab: 'vocabLogs', book: 'books', loan: 'loans',
    resource: 'resources', news: 'newsItems', newsprog: 'newsProgress',
    grade: 'grades', counsel: 'counsels', point: 'points',
    board: 'boards',
    sncontent: 'snContents', snplan: 'snPlans', snwork: 'snWorks',
    leveltest: 'levelTests'
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /** 주의가 필요한 태도인지 (집중 외 전부) */
  function isIssue(state) { return state !== ATTITUDES[0]; }

  /** 레코드에 수정 시각을 찍습니다. 동기화의 기준값입니다. */
  function stamp(rec) {
    rec.updatedAt = new Date().toISOString();
    return rec;
  }

  /** 변경된 레코드를 구독자(동기화 엔진)에게 알립니다. */
  function emitChange(kind, id) {
    changeListeners.forEach(function (fn) {
      try { fn(kind, id); } catch (e) { /* 구독자 오류가 저장을 막지 않도록 */ }
    });
  }
  function onRecordChange(fn) { changeListeners.push(fn); }

  /** 살아있는 레코드만 (소프트 삭제 제외) */
  function alive(list) {
    return list.filter(function (r) { return !r.deleted; });
  }

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* 시크릿 모드 등 */ }
    if (!raw) {
      data = clone(DEFAULTS);
      // 처음 로드 시 newsItems.js 에서 온 데이터 사용
      if (window.NEWSLETTER_DATA && window.NEWSLETTER_DATA.length) {
        data.newsItems = window.NEWSLETTER_DATA;
      }
      return data;
    }
    try {
      var parsed = JSON.parse(raw);
      data = clone(DEFAULTS);
      // 얕은 병합 + academy 는 키 단위 병합 (새 필드가 추가돼도 안전)
      Object.keys(DEFAULTS).forEach(function (k) {
        if (k === 'academy') return;
        if (parsed[k] !== undefined) data[k] = parsed[k];
      });
      if (parsed.academy) {
        Object.keys(parsed.academy).forEach(function (k) { data.academy[k] = parsed.academy[k]; });
      }
    } catch (e) {
      data = clone(DEFAULTS);
    }
    // newsItems.js 에서 온 최신 데이터로 동기화 (URL 업데이트 등)
    syncNewsItems();
    return data;
  }

  /**
   * newsItems.js 의 워크시트 목록을 이 브라우저의 기록에 맞춰 넣습니다.
   * 기사 제목을 기준으로 찾습니다. id 는 자동화 쪽에서 바뀔 수 있어 기준으로 쓰지 않습니다.
   */
  function syncNewsItems() {
    var remote = window.NEWSLETTER_DATA;
    if (!remote || !remote.length) return;

    // 같은 기사가 두 줄로 들어가 있으면 하나만 남깁니다.
    var seen = {};
    data.newsItems = data.newsItems.filter(function (n) {
      if (seen[n.title]) return false;
      seen[n.title] = n;
      return true;
    });

    remote.forEach(function (r) {
      var local = seen[r.title];
      if (!local) { data.newsItems.push(clone(r)); return; }
      // 자동화가 채우는 값만 맞춥니다. 메모는 선생님이 고칠 수 있어 비어 있을 때만 넣습니다.
      local.id = r.id;
      local.level = r.level;
      local.topic = r.topic;
      local.date = r.date;
      local.status = r.status;
      local.sourceUrl = r.sourceUrl;
      local.articleUrl = r.articleUrl;
      local.worksheetUrl = r.worksheetUrl;
      local.answersUrl = r.answersUrl;
      if (!local.memo) local.memo = r.memo;
    });
  }

  /**
   * @param {{kind:string,id:string}|Array|undefined} changed
   *        바뀐 레코드. 넘기면 동기화 대기열에 올라갑니다.
   */
  function save(changed) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      if (window.UI) UI.toast('저장 공간이 부족합니다. 설정에서 백업 후 정리해 주세요.', true);
    }
    if (changed) {
      (Array.isArray(changed) ? changed : [changed]).forEach(function (c) {
        emitChange(c.kind, c.id);
      });
    }
    listeners.forEach(function (fn) { fn(); });
  }

  function onChange(fn) { listeners.push(fn); }
  function get() { if (!data) load(); return data; }

  /* ---------- 반 (클래스) ---------- */
  /** 담당 선생님 목록 — 반마다 이 중에서 고릅니다 */
  var TEACHERS = ['Jinny', 'Binny'];
  function teachers() {
    var t = get().academy.teachers;
    return (t && t.length) ? t : TEACHERS;
  }
  function classes() {
    return alive(get().classes).slice().sort(function (a, b) {
      var ta = get().academy.times.indexOf(a.time), tb = get().academy.times.indexOf(b.time);
      if (ta !== tb) return ta - tb;
      return String(a.name || '').localeCompare(String(b.name || ''), 'ko');
    });
  }
  function klass(id) {
    if (!id) return null;
    return alive(get().classes).filter(function (c) { return c.id === id; })[0] || null;
  }
  function saveClass(c) {
    var d = get(), rec = null;
    if (c.id) {
      for (var i = 0; i < d.classes.length; i++) {
        if (d.classes[i].id === c.id) { rec = Object.assign(d.classes[i], c); break; }
      }
    }
    if (!rec) {
      c.id = c.id || U.uid('cls');
      if (!c.color) c.color = CLASS_COLORS[d.classes.length % CLASS_COLORS.length];
      rec = c;
      d.classes.push(rec);
    }
    stamp(rec);
    save({ kind: 'klass', id: rec.id });
    return rec.id;
  }
  /** 반 삭제 — 소속 학생은 미배정으로 돌립니다 (학생 기록은 그대로) */
  function deleteClass(id) {
    var d = get(), changed = [];
    d.classes.forEach(function (c) {
      if (c.id === id && !c.deleted) {
        c.deleted = true; stamp(c);
        changed.push({ kind: 'klass', id: c.id });
      }
    });
    d.students.forEach(function (s) {
      if (s.classId === id) {
        s.classId = ''; stamp(s);
        changed.push({ kind: 'student', id: s.id });
      }
    });
    save(changed);
  }
  function studentsInClass(classId) {
    return students().filter(function (s) { return s.classId === classId; });
  }
  /**
   * 학생의 실제 수업 요일·시간.
   * 반에 속해 있으면 반의 시간표를, 아니면 학생 개인 설정을 씁니다.
   */
  function scheduleOf(s) {
    var c = s && s.classId ? klass(s.classId) : null;
    // 학생에게 요일이 따로 정해져 있으면 학생 요일이 우선입니다.
    // (같은 반이라도 화수목만 오는 학생, 월수금만 오는 학생이 섞여 있기 때문)
    var own = s && s.days && s.days.length ? s.days : null;
    return {
      days: own || (c ? (c.days || []) : []),
      time: c ? (c.time || '') : (s && s.time ? s.time : ''),
      arrive: s && s.arrive ? s.arrive : '',   // 실제 오는 시각 (예: 1:40, 화 2:30)
      teacher: c && c.teacher ? c.teacher : '',
      className: c ? c.name : '',
      color: c ? c.color : '',
      classId: c ? c.id : ''
    };
  }

  /* ---------- 학생 ---------- */
  function students(opts) {
    opts = opts || {};
    var list = alive(get().students).filter(function (s) {
      return opts.includeArchived ? true : !s.archived;
    });
    if (opts.status) list = list.filter(function (s) { return s.status === opts.status; });
    if (opts.active) list = list.filter(function (s) { return s.status === '등록생'; });
    return list.slice().sort(U.byName);
  }
  function student(id) {
    return alive(get().students).filter(function (s) { return s.id === id; })[0] || null;
  }
  function saveStudent(s) {
    var d = get();
    var rec = null;
    if (s.id) {
      for (var i = 0; i < d.students.length; i++) {
        if (d.students[i].id === s.id) { rec = Object.assign(d.students[i], s); break; }
      }
    }
    if (!rec) {
      s.id = s.id || U.uid('stu');
      s.createdAt = s.createdAt || new Date().toISOString();
      rec = s;
      d.students.push(rec);
    }
    stamp(rec);
    save({ kind: 'student', id: rec.id });
    return rec.id;
  }
  /** 보관(퇴원 처리) — 기록은 남기고 명부에서만 감춥니다 */
  function archiveStudent(id, on) {
    var s = student(id);
    if (!s) return;
    s.archived = !!on;
    if (on && s.status !== '퇴원생') s.status = '퇴원생';
    s.seat = on ? '' : s.seat;
    stamp(s);
    save({ kind: 'student', id: s.id });
  }
  /**
   * 삭제 — 학생과 연결된 모든 기록에 삭제 표시를 합니다.
   * 완전히 지우지 않고 표시만 남기는 이유는, 다른 선생님 기기에도
   * '이 기록은 지워졌다'는 사실이 전달되어야 하기 때문입니다.
   */
  function deleteStudent(id) {
    var d = get();
    var changed = [];
    function kill(list, kind, match) {
      list.forEach(function (r) {
        if (r.deleted || !match(r)) return;
        r.deleted = true;
        stamp(r);
        changed.push({ kind: kind, id: r.id });
      });
    }
    kill(d.students, 'student', function (s) { return s.id === id; });
    kill(d.attendance, 'attendance', function (a) { return a.studentId === id; });
    kill(d.memos, 'memo', function (m) { return m.studentId === id; });
    kill(d.payments, 'payment', function (p) { return p.studentId === id; });
    kill(d.submissions, 'submission', function (x) { return x.studentId === id; });
    kill(d.vocabLogs, 'vocab', function (v) { return v.studentId === id; });
    kill(d.points, 'point', function (p) { return p.studentId === id; });
    kill(d.loans, 'loan', function (l) { return l.studentId === id; });
    kill(d.newsProgress, 'newsprog', function (x) { return x.studentId === id; });
    kill(d.grades, 'grade', function (g) { return g.studentId === id; });
    kill(d.counsels, 'counsel', function (c) { return c.studentId === id; });
    kill(d.boards, 'board', function (b) { return b.studentId === id; });
    kill(d.snWorks || [], 'snwork', function (w) { return w.studentId === id; });
    kill(d.levelTests, 'leveltest', function (t) { return t.studentId === id; });
    save(changed);
  }
  /** 특정 요일에 수업이 있는 등록생 */
  function studentsOnDay(dayKo) {
    return students({ active: true }).filter(function (s) {
      return scheduleOf(s).days.indexOf(dayKo) >= 0;
    });
  }

  /** 학생 코드 — 단어학습앱 등 외부에서 학생을 지목할 때 쓰는 4자리 코드 */
  function ensureCode(id) {
    var s = student(id);
    if (!s) return '';
    if (s.code) return s.code;
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 헷갈리는 글자 제외
    var code;
    do {
      code = '';
      for (var i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    } while (studentByCode(code));
    saveStudent({ id: id, code: code });
    return code;
  }
  function studentByCode(code) {
    if (!code) return null;
    var up = String(code).trim().toUpperCase();
    return students({ includeArchived: true }).filter(function (s) {
      return String(s.code || '').toUpperCase() === up;
    })[0] || null;
  }
  /** 이름 또는 코드로 학생 찾기 (외부 데이터를 받을 때 사용) */
  function findStudent(ref) {
    if (!ref) return null;
    return studentByCode(ref) ||
      students({ includeArchived: true }).filter(function (s) {
        return s.name === String(ref).trim();
      })[0] || null;
  }

  /* ---------- 출결 · 일일학습 ---------- */
  function attendanceOn(date) {
    return alive(get().attendance).filter(function (a) { return a.date === date; });
  }
  function attendanceFor(studentId, date) {
    return alive(get().attendance).filter(function (a) {
      return a.studentId === studentId && a.date === date;
    })[0] || null;
  }
  function attendanceRange(studentId, from, to) {
    return alive(get().attendance).filter(function (a) {
      return a.studentId === studentId && a.date >= from && a.date <= to;
    }).sort(function (x, y) { return x.date < y.date ? -1 : 1; });
  }
  /** 출결 기록 저장 (없으면 생성) */
  function setAttendance(studentId, date, patch) {
    var d = get();
    var rec = attendanceFor(studentId, date);
    if (!rec) {
      rec = {
        id: U.uid('att'), studentId: studentId, date: date,
        status: '', flags: [], planner: false, planDone: false, homework: false,
        attitude: [], attitudeNote: '', note: ''
      };
      d.attendance.push(rec);
    }
    Object.keys(patch).forEach(function (k) { rec[k] = patch[k]; });
    stamp(rec);
    save({ kind: 'attendance', id: rec.id });
    return rec;
  }

  /** 자동 하원까지의 분. 예전에 저장된 학원 정보에는 값이 없어서 기본 90분으로 봅니다. */
  function autoCheckoutMin() {
    var v = get().academy.autoCheckoutMin;
    if (v === undefined || v === null || v === '') return DEFAULTS.academy.autoCheckoutMin;
    return Math.max(Number(v) || 0, 0);
  }

  /**
   * 태블릿에서 등원만 하고 하원을 안 누른 기록에 하원 시각을 채웁니다 (카톡은 보내지 않습니다).
   * 하원 시각은 '지금'이 아니라 '등원 시각 + 정해진 분'이라,
   * 태블릿과 선생님 PC 가 동시에 돌려도 같은 값이 되어 서로 덮어써도 문제가 없습니다.
   * @returns {number} 자동 하원 처리한 수
   */
  function autoCheckout(now) {
    var min = autoCheckoutMin();
    if (!min) return 0;
    now = now || new Date();
    var due = alive(get().attendance).filter(function (r) {
      if (!r.checkIn || r.checkOut || !r.checkInAt) return false;
      var at = new Date(r.checkInAt).getTime();
      return !isNaN(at) && at + min * 60000 <= now.getTime();
    });
    due.forEach(function (r) {
      var out = new Date(new Date(r.checkInAt).getTime() + min * 60000);
      setAttendance(r.studentId, r.date, {
        checkOut: (out.getHours() < 10 ? '0' : '') + out.getHours() + ':' + (out.getMinutes() < 10 ? '0' : '') + out.getMinutes(),
        checkOutAt: out.toISOString(),
        checkOutAuto: true
      });
    });
    return due.length;
  }
  /** 수업 태도 항목 켜고 끄기 */
  function toggleAttitude(studentId, date, state) {
    state = ATTITUDE_ALIAS[state] || state;
    var rec = attendanceFor(studentId, date);
    var list = (rec && rec.attitude ? rec.attitude : []).map(function (a) {
      return ATTITUDE_ALIAS[a] || a;
    });
    var i = list.indexOf(state);
    if (i >= 0) list.splice(i, 1); else list.push(state);
    return setAttendance(studentId, date, { attitude: list });
  }
  function toggleFlag(studentId, date, flag) {
    var rec = attendanceFor(studentId, date);
    var flags = rec && rec.flags ? rec.flags.slice() : [];
    var i = flags.indexOf(flag);
    if (i >= 0) flags.splice(i, 1); else flags.push(flag);
    return setAttendance(studentId, date, { flags: flags });
  }

  /* ---------- 홈페이지 주소 옮기기 ---------- */
  /** 예전에 쓰던 홈페이지 주소 — 새 도메인(whalejinju.kr)으로 한 번 옮겨줍니다. */
  var OLD_SITES = [
    'https://englishwhale.com', 'http://englishwhale.com',
    'https://www.englishwhale.com', 'http://www.englishwhale.com', 'englishwhale.com'
  ];

  /**
   * 이미 쓰고 계신 브라우저에는 예전 주소가 저장돼 있으므로,
   * 새 도메인으로 한 번만 갱신합니다.
   * 직접 다른 주소를 넣어 두신 경우에는 건드리지 않습니다.
   */
  function migrateSite() {
    var d = get();
    if (!d.meta) d.meta = {};
    if (d.meta.siteMovedToKr) return false;

    var cur = String(d.academy.site || '').trim().replace(/\/+$/, '');
    var moved = false;
    if (!cur || OLD_SITES.indexOf(cur) >= 0) {
      d.academy.site = DEFAULTS.academy.site;
      stamp(d.academy);
      moved = true;
    }
    d.meta.siteMovedToKr = true;
    save(moved ? { kind: 'academy', id: 'main' } : undefined);
    return moved;
  }

  /* ---------- 예전 순회 점검 기록 옮기기 ---------- */
  /** 예전 상태 이름 -> 지금 수업 태도 이름 */
  var ATTITUDE_ALIAS = {
    '🟢 학습중': '집중',  '🟢 집중': '집중',
    '💤 졸음': '졸음',    '🏃 이탈/부재': '이탈/부재',
    '📱 휴대폰 사용': '휴대폰 사용', '💬 잡담/소란': '잡담/소란'
  };

  /**
   * 예전에 따로 쌓아 둔 순회 점검 기록을 그날의 일일학습 기록 안으로 합칩니다.
   * 한 번만 실행되며, 옮긴 뒤 원래 기록에는 삭제 표시를 합니다.
   */
  function migratePatrols() {
    var d = get();
    if (!d.meta) d.meta = {};
    if (d.meta.patrolsMerged) return 0;
    var list = (d.patrols || []).filter(function (p) { return !p.deleted; });
    if (!list.length) { d.meta.patrolsMerged = true; return 0; }

    var moved = 0;
    list.forEach(function (p) {
      var date = String(p.at || '').slice(0, 10);
      if (!date || !p.studentId) return;
      var rec = attendanceFor(p.studentId, date);
      var attitude = (rec && rec.attitude ? rec.attitude.slice() : []);
      (p.states || []).forEach(function (st) {
        var name = ATTITUDE_ALIAS[st] || st;
        if (attitude.indexOf(name) < 0) attitude.push(name);
      });
      // 다른 기기에서 이미 옮긴 내용을 또 붙이지 않도록 중복은 걸러냅니다.
      var notes = [];
      function addNote(t) {
        t = String(t || '').trim();
        if (t && notes.indexOf(t) < 0) notes.push(t);
      }
      if (rec && rec.attitudeNote) String(rec.attitudeNote).split(' / ').forEach(addNote);
      addNote(p.action);
      addNote(p.note);
      setAttendance(p.studentId, date, {
        attitude: attitude,
        attitudeNote: notes.join(' / ')
      });
      p.deleted = true;
      stamp(p);
      moved++;
    });
    d.meta.patrolsMerged = true;
    save();
    return moved;
  }

  /* ---------- 메모 ---------- */
  function memos(studentId) {
    var list = alive(get().memos).slice();
    if (studentId) list = list.filter(function (m) { return m.studentId === studentId; });
    return list.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  function addMemo(m) {
    m.id = m.id || U.uid('memo');
    m.date = m.date || U.ymd();
    stamp(m);
    get().memos.push(m);
    save({ kind: 'memo', id: m.id });
  }
  function deleteMemo(id) {
    return softDelete('memos', 'memo', id);
  }

  /* ---------- 업무 메모 ---------- */
  function tasks(bucket) {
    var list = alive(get().tasks).slice();
    if (bucket) list = list.filter(function (t) { return t.bucket === bucket; });
    return list;
  }
  function addTask(text, bucket, due) {
    var t = stamp({ id: U.uid('task'), text: text, bucket: bucket || 'today', done: false, at: new Date().toISOString() });
    if (due) t.due = due;   // 기한 (선택)
    get().tasks.push(t);
    save({ kind: 'task', id: t.id });
  }
  function updateTask(id, patch) {
    get().tasks.forEach(function (t) {
      if (t.id === id) { Object.assign(t, patch); stamp(t); }
    });
    save({ kind: 'task', id: id });
  }
  function deleteTask(id) {
    return softDelete('tasks', 'task', id);
  }

  /** 컬렉션에서 한 레코드에 삭제 표시 */
  function softDelete(collection, kind, id) {
    var list = get()[collection];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        list[i].deleted = true;
        stamp(list[i]);
        save({ kind: kind, id: id });
        return true;
      }
    }
    return false;
  }

  /* ---------- 수강료 납부 ---------- */
  /** 청구서 목록 (월 / 학생 / 상태로 필터) */
  function payments(opts) {
    opts = opts || {};
    var list = alive(get().payments).slice();
    if (opts.month) list = list.filter(function (p) { return p.month === opts.month; });
    if (opts.studentId) list = list.filter(function (p) { return p.studentId === opts.studentId; });
    return list.sort(function (a, b) { return a.month < b.month ? 1 : -1; });
  }
  function paymentFor(studentId, month) {
    return alive(get().payments).filter(function (p) {
      return p.studentId === studentId && p.month === month;
    })[0] || null;
  }

  /** 학생의 월 수강료 (개인 설정 > 학원 기본값) */
  function feeOf(s) {
    var v = (s && s.fee !== undefined && s.fee !== '') ? Number(s.fee) : Number(get().academy.defaultFee);
    return isNaN(v) ? 0 : v;
  }
  /** 청구서의 납부 기한 계산 */
  function dueDateFor(month, billingDay) {
    var p = month.split('-');
    var last = new Date(+p[0], +p[1], 0).getDate();
    var day = Math.min(Math.max(parseInt(billingDay, 10) || get().academy.billingDay || 10, 1), last);
    return month + '-' + U.pad(day);
  }

  /**
   * 청구서 상태 판정
   *  면제(청구액 0) / 완납 / 부분납부 / 연체 / 청구
   */
  function paymentStatus(p, today) {
    today = today || U.ymd();
    var amount = Number(p.amount) || 0;
    var paid = Number(p.paidAmount) || 0;
    if (amount <= 0) return { key: 'exempt', label: '면제', tag: 'gray', overdue: 0 };
    if (paid >= amount) return { key: 'paid', label: '완납', tag: 'ok', overdue: 0 };
    var overdue = p.dueDate && today > p.dueDate ? U.dayDiff(p.dueDate, today) : 0;
    if (paid > 0) {
      return {
        key: 'partial',
        label: overdue ? '부분납부 · ' + overdue + '일 경과' : '부분납부',
        tag: 'warn', overdue: overdue
      };
    }
    if (overdue) return { key: 'overdue', label: '미납 ' + overdue + '일', tag: 'bad', overdue: overdue };
    return { key: 'due', label: '청구', tag: 'blue', overdue: 0 };
  }

  function savePayment(p) {
    var d = get();
    var rec = null;
    if (p.id) {
      for (var i = 0; i < d.payments.length; i++) {
        if (d.payments[i].id === p.id) { rec = Object.assign(d.payments[i], p); break; }
      }
    }
    if (!rec) {
      p.id = p.id || U.uid('pay');
      p.createdAt = p.createdAt || new Date().toISOString();
      rec = p;
      d.payments.push(rec);
    }
    stamp(rec);
    save({ kind: 'payment', id: rec.id });
    return rec.id;
  }
  function deletePayment(id) {
    return softDelete('payments', 'payment', id);
  }

  /**
   * 해당 월 청구서 일괄 생성.
   * 이미 청구서가 있는 학생은 건드리지 않고, 등록생만 대상으로 합니다.
   * @return 새로 만든 청구서 수
   */
  function generateBills(month) {
    var made = 0;
    students({ active: true }).forEach(function (s) {
      if (paymentFor(s.id, month)) return;
      savePayment({
        studentId: s.id, month: month,
        amount: feeOf(s),
        paidAmount: 0, paidDate: '', method: '', note: '',
        dueDate: dueDateFor(month, s.billingDay)
      });
      made++;
    });
    return made;
  }

  /** 월 전체 수납 집계 */
  function paymentSummary(month) {
    var list = payments({ month: month });
    var billed = 0, collected = 0, counts = { paid: 0, partial: 0, overdue: 0, due: 0, exempt: 0 };
    list.forEach(function (p) {
      billed += Number(p.amount) || 0;
      collected += Number(p.paidAmount) || 0;
      counts[paymentStatus(p).key]++;
    });
    return {
      list: list, billed: billed, collected: collected,
      outstanding: Math.max(0, billed - collected),
      rate: U.pct(collected, billed), counts: counts,
      unpaidCount: counts.overdue + counts.partial + counts.due
    };
  }

  /** 한 학생의 납부 이력 요약 */
  function paymentHistory(studentId) {
    var list = payments({ studentId: studentId });
    var billed = 0, collected = 0, unpaidMonths = [];
    list.forEach(function (p) {
      billed += Number(p.amount) || 0;
      collected += Number(p.paidAmount) || 0;
      var st = paymentStatus(p);
      if (st.key === 'overdue' || st.key === 'partial') unpaidMonths.push(p.month);
    });
    return { list: list, billed: billed, collected: collected, outstanding: billed - collected, unpaidMonths: unpaidMonths };
  }

  /* ---------- 숙제 ---------- */
  function homeworks(opts) {
    opts = opts || {};
    var list = alive(get().homeworks).slice();
    if (opts.classId) list = list.filter(function (h) { return h.classId === opts.classId; });
    if (opts.open) list = list.filter(function (h) { return !h.dueDate || h.dueDate >= U.ymd(); });
    return list.sort(function (a, b) {
      return String(b.assignedDate || '').localeCompare(String(a.assignedDate || ''));
    });
  }
  function homework(id) {
    return alive(get().homeworks).filter(function (h) { return h.id === id; })[0] || null;
  }
  function submissions(opts) {
    opts = opts || {};
    var list = alive(get().submissions).slice();
    if (opts.homeworkId) list = list.filter(function (x) { return x.homeworkId === opts.homeworkId; });
    if (opts.studentId) list = list.filter(function (x) { return x.studentId === opts.studentId; });
    return list;
  }
  function submissionFor(homeworkId, studentId) {
    return alive(get().submissions).filter(function (x) {
      return x.homeworkId === homeworkId && x.studentId === studentId;
    })[0] || null;
  }

  /**
   * 숙제 저장. 대상 학생(반 또는 지정 학생)에게 제출 칸을 함께 만듭니다.
   * @param {Array} studentIds 대상 학생. 없으면 반 소속 학생 전체.
   */
  function saveHomework(h, studentIds) {
    var d = get(), rec = null, changed = [];
    if (h.id) {
      for (var i = 0; i < d.homeworks.length; i++) {
        if (d.homeworks[i].id === h.id) { rec = Object.assign(d.homeworks[i], h); break; }
      }
    }
    if (!rec) {
      h.id = h.id || U.uid('hw');
      h.assignedDate = h.assignedDate || U.ymd();
      rec = h;
      d.homeworks.push(rec);
    }
    stamp(rec);
    changed.push({ kind: 'homework', id: rec.id });

    var targets = studentIds || (rec.classId ? studentsInClass(rec.classId).map(function (s) { return s.id; }) : []);
    targets.forEach(function (sid) {
      if (submissionFor(rec.id, sid)) return;
      var sub = stamp({
        id: U.uid('sub'), homeworkId: rec.id, studentId: sid,
        status: '미제출', score: '', submittedAt: '', note: ''
      });
      d.submissions.push(sub);
      changed.push({ kind: 'submission', id: sub.id });
    });
    save(changed);
    return rec.id;
  }
  function setSubmission(homeworkId, studentId, patch) {
    var d = get();
    var rec = submissionFor(homeworkId, studentId);
    if (!rec) {
      rec = { id: U.uid('sub'), homeworkId: homeworkId, studentId: studentId,
              status: '미제출', score: '', submittedAt: '', note: '' };
      d.submissions.push(rec);
    }
    Object.keys(patch).forEach(function (k) { rec[k] = patch[k]; });
    stamp(rec);
    save({ kind: 'submission', id: rec.id });
    return rec;
  }
  function deleteHomework(id) {
    var d = get(), changed = [];
    d.homeworks.forEach(function (h) {
      if (h.id === id && !h.deleted) { h.deleted = true; stamp(h); changed.push({ kind: 'homework', id: h.id }); }
    });
    d.submissions.forEach(function (x) {
      if (x.homeworkId === id && !x.deleted) { x.deleted = true; stamp(x); changed.push({ kind: 'submission', id: x.id }); }
    });
    save(changed);
  }
  /** 한 숙제의 제출 현황 */
  function homeworkProgress(id) {
    var subs = submissions({ homeworkId: id });
    var done = subs.filter(function (x) { return x.status !== '미제출'; }).length;
    return { total: subs.length, done: done, rate: U.pct(done, subs.length), list: subs };
  }

  /* ---------- 단어 학습 ---------- */
  function vocabLogs(opts) {
    opts = opts || {};
    var list = alive(get().vocabLogs).slice();
    if (opts.studentId) list = list.filter(function (v) { return v.studentId === opts.studentId; });
    if (opts.from) list = list.filter(function (v) { return v.date >= opts.from; });
    if (opts.to) list = list.filter(function (v) { return v.date <= opts.to; });
    return list.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  function saveVocabLog(v) {
    var d = get(), rec = null;
    // 앱이 보낸 세션 아이디가 같으면 같은 기록으로 봅니다 (두 번 들어와도 안 쌓임)
    if (v.sessionId) {
      rec = d.vocabLogs.filter(function (x) { return x.sessionId === v.sessionId; })[0] || null;
    }
    if (!rec && v.id) {
      rec = d.vocabLogs.filter(function (x) { return x.id === v.id; })[0] || null;
    }
    if (rec) Object.assign(rec, v, { id: rec.id });
    else {
      v.id = v.id || U.uid('voc');
      rec = v;
      d.vocabLogs.push(rec);
    }
    stamp(rec);
    save({ kind: 'vocab', id: rec.id });
    return rec.id;
  }
  function deleteVocabLog(id) { return softDelete('vocabLogs', 'vocab', id); }

  /** 한 학생의 단어 학습 요약 */
  function vocabSummary(studentId, from, to) {
    var list = vocabLogs({ studentId: studentId, from: from, to: to });
    var total = 0, correct = 0, seconds = 0;
    list.forEach(function (v) {
      total += Number(v.total) || 0;
      correct += Number(v.correct) || 0;
      seconds += Number(v.durationSec) || 0;
    });
    return {
      list: list, sessions: list.length, total: total, correct: correct,
      accuracy: U.pct(correct, total), minutes: Math.round(seconds / 60),
      lastDate: list.length ? list[0].date : ''
    };
  }

  /* ---------- 고래 포인트 ----------
   * 보카 앱에서 하루 학습을 끝내면 워커가 적립 줄(source: whaley-voca)을 넣습니다.
   * 원장님이 마켓데이·고래카드로 바꿔 주면 음수 줄(source: staff)로 뺍니다.
   * 잔액은 줄을 모두 더한 값입니다. 규칙은 dailytest 저장소 worker/hello-world.js 의 POINT_RULES 와 같게 둡니다. */
  var POINT_RULES = { won: 10, day: 8, high: 2, highPct: 90, streak: 7, streakBonus: 10, monthCap: 300 };
  function points(opts) {
    opts = opts || {};
    var list = alive(get().points).slice();
    if (opts.studentId) list = list.filter(function (p) { return p.studentId === opts.studentId; });
    if (opts.month) list = list.filter(function (p) { return String(p.date || '').slice(0, 7) === opts.month; });
    return list.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return String(a.updatedAt || '') < String(b.updatedAt || '') ? 1 : -1;
    });
  }
  /** 한 학생의 잔액 · 이번 달 앱 적립 · 이번 달 사용 */
  function pointSummary(studentId, month) {
    month = month || U.ymd().slice(0, 7);
    var balance = 0, earned = 0, used = 0, last = '';
    points({ studentId: studentId }).forEach(function (p) {
      var n = Number(p.amount) || 0;
      balance += n;
      if (String(p.date || '').slice(0, 7) === month) {
        if (n < 0) used += -n;
        else if (p.source === 'whaley-voca') earned += n;
      }
      if (p.source === 'whaley-voca' && n > 0 && p.date > last) last = p.date;
    });
    return { balance: balance, earned: earned, used: used, lastEarned: last };
  }
  function savePoint(p) {
    var d = get();
    p.id = p.id || U.uid('pt');
    p.date = p.date || U.ymd();
    p.amount = Math.round(Number(p.amount) || 0);
    p.source = p.source || 'staff';
    d.points.push(p);
    stamp(p);
    save({ kind: 'point', id: p.id });
    return p.id;
  }
  function deletePoint(id) { return softDelete('points', 'point', id); }

  /* ---------- 도서 대여 ---------- */
  function books(opts) {
    opts = opts || {};
    var list = alive(get().books).slice();
    if (opts.q) {
      var q = String(opts.q).toLowerCase();
      list = list.filter(function (b) {
        return [b.code, b.title, b.author, b.series, b.level, b.isbn, b.publisher].join(' ').toLowerCase().indexOf(q) >= 0;
      });
    }
    if (opts.category) list = list.filter(function (b) { return b.category === opts.category; });
    return list.sort(function (a, b) {
      return String(a.title || '').localeCompare(String(b.title || ''), 'ko');
    });
  }
  function book(id) {
    return alive(get().books).filter(function (b) { return b.id === id; })[0] || null;
  }
  function bookByCode(code) {
    if (!code) return null;
    var up = String(code).trim().toLowerCase();
    return alive(get().books).filter(function (b) {
      return String(b.code || '').trim().toLowerCase() === up;
    })[0] || null;
  }
  /** 같은 ISBN 의 책들 (같은 책을 여러 권 가지고 있을 수 있어 목록으로 돌려줍니다) */
  function booksByIsbn(isbn) {
    if (!isbn) return [];
    return alive(get().books).filter(function (b) { return b.isbn && b.isbn === isbn; });
  }
  function saveBook(b) {
    var d = get(), rec = null;
    if (b.id) {
      for (var i = 0; i < d.books.length; i++) {
        if (d.books[i].id === b.id) { rec = Object.assign(d.books[i], b); break; }
      }
    }
    if (!rec) { b.id = b.id || U.uid('bk'); b.addedAt = b.addedAt || U.ymd(); rec = b; d.books.push(rec); }
    stamp(rec);
    save({ kind: 'book', id: rec.id });
    return rec.id;
  }
  function deleteBook(id) { return softDelete('books', 'book', id); }

  /* ---------- 학원자료실 ---------- */
  function resources(opts) {
    opts = opts || {};
    var list = alive(get().resources).slice();
    if (opts.category) list = list.filter(function (r) { return r.category === opts.category; });
    if (opts.q) {
      var q = String(opts.q).toLowerCase();
      list = list.filter(function (r) {
        return [r.title, r.desc, r.category].join(' ').toLowerCase().indexOf(q) >= 0;
      });
    }
    return list.sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
  }
  function resource(id) {
    return alive(get().resources).filter(function (r) { return r.id === id; })[0] || null;
  }
  function saveResource(r) {
    var d = get(), rec = null;
    if (r.id) {
      for (var i = 0; i < d.resources.length; i++) {
        if (d.resources[i].id === r.id) { rec = Object.assign(d.resources[i], r); break; }
      }
    }
    if (!rec) { r.id = r.id || U.uid('res'); rec = r; d.resources.push(rec); }
    stamp(rec);
    save({ kind: 'resource', id: rec.id });
    return rec.id;
  }
  function deleteResource(id) { return softDelete('resources', 'resource', id); }

  /* ---------- 영자신문 워크시트 ---------- */
  function newsItems(opts) {
    opts = opts || {};
    var list = alive(get().newsItems).slice();
    if (opts.level) list = list.filter(function (n) { return n.level === opts.level; });
    if (opts.status) list = list.filter(function (n) { return n.status === opts.status; });
    if (opts.q) {
      var q = String(opts.q).toLowerCase();
      list = list.filter(function (n) {
        return [n.title, n.topic, n.memo, n.level].join(' ').toLowerCase().indexOf(q) >= 0;
      });
    }
    return list.sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
  }
  function newsItem(id) {
    return alive(get().newsItems).filter(function (n) { return n.id === id; })[0] || null;
  }
  function saveNewsItem(n) {
    var d = get(), rec = null;
    if (n.id) {
      for (var i = 0; i < d.newsItems.length; i++) {
        if (d.newsItems[i].id === n.id) { rec = Object.assign(d.newsItems[i], n); break; }
      }
    }
    if (!rec) { n.id = n.id || U.uid('news'); rec = n; d.newsItems.push(rec); }
    stamp(rec);
    save({ kind: 'news', id: rec.id });
    return rec.id;
  }
  function deleteNewsItem(id) { return softDelete('newsItems', 'news', id); }
  /** 목록에서 지운 워크시트 (되살리기용) */
  function deletedNewsItems() {
    return get().newsItems.filter(function (n) { return n.deleted; });
  }
  /** 지운 워크시트를 다시 목록에 올립니다. 지움 표시만 걷어 내므로 다른 기기에도 전달됩니다. */
  function restoreNewsItem(id) {
    var list = get().newsItems;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id && list[i].deleted) {
        list[i].deleted = false;
        stamp(list[i]);
        save({ kind: 'news', id: id });
        return true;
      }
    }
    return false;
  }

  /* ---------- 학생별 영자신문 진도 ---------- */
  /**
   * 학생의 신문 레벨. 학년으로 짐작하지 않습니다.
   * 학원 아이들의 영어 읽기 수준은 학년과 다른 경우가 많아, 원장님이 정한 값만 씁니다.
   */
  function newsLevelOf(s) {
    return (s && s.newsLevel) || '';
  }
  /** 학생 한 명의 진도 기록 (지워진 기사의 기록은 뺍니다) */
  function newsProgressOf(studentId) {
    return alive(get().newsProgress).filter(function (x) {
      return x.studentId === studentId && newsItem(x.newsId);
    });
  }
  function newsProgressFor(newsId) {
    return alive(get().newsProgress).filter(function (x) { return x.newsId === newsId; });
  }
  /**
   * 진도 바꾸기. status 는 '진행중' · '완료' · '' (기록 지우기)
   * 같은 학생·같은 기사는 한 줄만 둡니다.
   */
  function setNewsProgress(studentId, newsId, status) {
    var d = get(), rec = null;
    for (var i = 0; i < d.newsProgress.length; i++) {
      var x = d.newsProgress[i];
      if (!x.deleted && x.studentId === studentId && x.newsId === newsId) { rec = x; break; }
    }
    if (!status) {
      if (!rec) return;
      rec.deleted = true;
      stamp(rec);
      save({ kind: 'newsprog', id: rec.id });
      return;
    }
    if (!rec) {
      rec = { id: U.uid('np'), studentId: studentId, newsId: newsId };
      d.newsProgress.push(rec);
    }
    rec.status = status;
    if (status === '진행중') { rec.startedAt = rec.startedAt || U.ymd(); rec.doneAt = ''; }
    if (status === '완료') { rec.startedAt = rec.startedAt || U.ymd(); rec.doneAt = U.ymd(); }
    stamp(rec);
    save({ kind: 'newsprog', id: rec.id });
  }
  /**
   * 학생의 영자신문 진도 요약.
   * 다음 차례 = 학생 레벨의 기사 중 아직 손대지 않은 것을 오래된 순으로 첫 번째.
   */
  function newsPlan(studentId) {
    var s = student(studentId);
    var level = newsLevelOf(s);
    var recs = newsProgressOf(studentId);
    var byNews = {};
    recs.forEach(function (x) { byNews[x.newsId] = x; });
    var pool = level ? newsItems({ level: level }).filter(function (n) { return n.status === '완성'; }) : [];
    pool.sort(function (a, b) {
      return String(a.date || '').localeCompare(String(b.date || '')) || String(a.title).localeCompare(String(b.title));
    });
    var doing = recs.filter(function (x) { return x.status === '진행중'; })
      .map(function (x) { return newsItem(x.newsId); });
    var done = recs.filter(function (x) { return x.status === '완료'; })
      .sort(function (a, b) { return String(b.doneAt || '').localeCompare(String(a.doneAt || '')); });
    var next = null;
    for (var i = 0; i < pool.length; i++) { if (!byNews[pool[i].id]) { next = pool[i]; break; } }
    var doneInLevel = pool.filter(function (n) { return byNews[n.id] && byNews[n.id].status === '완료'; }).length;
    return {
      level: level,
      pool: pool, byNews: byNews, doing: doing, done: done,
      lastDone: done.length ? newsItem(done[0].newsId) : null, lastDoneAt: done.length ? done[0].doneAt : '',
      next: next, doneInLevel: doneInLevel, total: pool.length
    };
  }

  function loans(opts) {
    opts = opts || {};
    var list = alive(get().loans).slice();
    if (opts.bookId) list = list.filter(function (l) { return l.bookId === opts.bookId; });
    if (opts.studentId) list = list.filter(function (l) { return l.studentId === opts.studentId; });
    if (opts.open) list = list.filter(function (l) { return !l.returnDate; });
    return list.sort(function (a, b) { return a.outDate < b.outDate ? 1 : -1; });
  }
  /** 이 책이 지금 대출 중이면 그 기록 */
  function openLoanOf(bookId) {
    return alive(get().loans).filter(function (l) {
      return l.bookId === bookId && !l.returnDate;
    })[0] || null;
  }
  /** 책 상태 — 대출가능 / 대출중 / 연체 */
  function bookStatus(b) {
    var l = openLoanOf(b.id);
    if (!l) return { key: 'in', label: '대출 가능', tag: 'ok', loan: null, overdue: 0 };
    var over = l.dueDate && U.ymd() > l.dueDate ? U.dayDiff(l.dueDate, U.ymd()) : 0;
    return over
      ? { key: 'overdue', label: '연체 ' + over + '일', tag: 'bad', loan: l, overdue: over }
      : { key: 'out', label: '대출 중', tag: 'blue', loan: l, overdue: 0 };
  }
  function lendBook(bookId, studentId, dueDate) {
    if (openLoanOf(bookId)) throw new Error('이미 대출 중인 책입니다.');
    var out = U.ymd();
    var rec = stamp({
      id: U.uid('ln'), bookId: bookId, studentId: studentId,
      outDate: out, dueDate: dueDate || U.daysAgo(-LOAN_DAYS), returnDate: '', note: ''
    });
    get().loans.push(rec);
    save({ kind: 'loan', id: rec.id });
    return rec.id;
  }
  function returnBook(loanId, date) {
    var d = get();
    for (var i = 0; i < d.loans.length; i++) {
      if (d.loans[i].id === loanId) {
        d.loans[i].returnDate = date || U.ymd();
        stamp(d.loans[i]);
        save({ kind: 'loan', id: loanId });
        return true;
      }
    }
    return false;
  }
  function deleteLoan(id) { return softDelete('loans', 'loan', id); }
  /** 대여 기록의 일부 값만 바꿉니다 (워크시트 발행 표시 등) */
  function updateLoan(id, patch) {
    var d = get();
    for (var i = 0; i < d.loans.length; i++) {
      if (d.loans[i].id === id) {
        Object.assign(d.loans[i], patch);
        stamp(d.loans[i]);
        save({ kind: 'loan', id: id });
        return true;
      }
    }
    return false;
  }

  /* ---------- 북리포트 · 학생 독서 현황 ---------- */
  var BOOK_REPORT = ['미제출', '작성중', '제출완료'];
  /** 대여 기록의 북리포트 상태 — 값이 없으면 미제출 */
  function bookReportOf(l) {
    return (l && BOOK_REPORT.indexOf(l.brStatus) >= 0) ? l.brStatus : '미제출';
  }
  function setBookReport(loanId, status) {
    if (BOOK_REPORT.indexOf(status) < 0) return false;
    return updateLoan(loanId, { brStatus: status, brDate: status === '제출완료' ? U.ymd() : '' });
  }
  /**
   * 학생 한 명의 독서 요약.
   * 북리포트 제출률 = 제출완료 / 빌려간 책 전체
   */
  function readingOf(studentId) {
    var list = loans({ studentId: studentId });
    var done = list.filter(function (l) { return bookReportOf(l) === '제출완료'; }).length;
    return {
      loans: list,
      open: list.filter(function (l) { return !l.returnDate; }),
      total: list.length,
      done: done,
      waiting: list.length - done,
      rate: U.pct(done, list.length)
    };
  }

  /** 지금 연체된 대출 목록 */
  function overdueLoans() {
    var today = U.ymd();
    return loans({ open: true }).filter(function (l) {
      return l.dueDate && today > l.dueDate;
    });
  }

  /* ---------- 시험 성적 ----------
   * 본사 성적 목록(englishwhale.com)에서 크롬 확장 프로그램이나 표 붙여넣기로 가져옵니다.
   * 같은 기록을 두 번 가져와도 한 줄만 남도록 '학생명|시험명|등록일시' 로 같은 기록을 찾습니다.
   */
  function gradeKey(g) {
    return [String(g.name || '').trim(), String(g.exam || '').trim(), String(g.registeredAt || '').trim()].join('|');
  }
  function grades(opts) {
    opts = opts || {};
    var list = alive(get().grades).slice();
    if (opts.studentId) list = list.filter(function (g) { return g.studentId === opts.studentId; });
    if (opts.unlinked) list = list.filter(function (g) { return !g.studentId || !student(g.studentId); });
    if (opts.from) list = list.filter(function (g) { return String(g.registeredAt || '').slice(0, 10) >= opts.from; });
    if (opts.to) list = list.filter(function (g) { return String(g.registeredAt || '').slice(0, 10) <= opts.to; });
    if (opts.q) {
      var q = String(opts.q).toLowerCase();
      list = list.filter(function (g) {
        return [g.name, g.school, g.grade, g.exam, g.score, g.memo].join(' ').toLowerCase().indexOf(q) >= 0;
      });
    }
    return list.sort(function (a, b) {
      return String(b.registeredAt || '').localeCompare(String(a.registeredAt || ''));
    });
  }
  function gradeRecord(id) {
    return alive(get().grades).filter(function (g) { return g.id === id; })[0] || null;
  }
  function saveGrade(g) {
    var d = get(), rec = null;
    if (g.id) {
      for (var i = 0; i < d.grades.length; i++) {
        if (d.grades[i].id === g.id) { rec = Object.assign(d.grades[i], g); break; }
      }
    }
    if (!rec) { g.id = g.id || U.uid('grd'); g.createdAt = g.createdAt || new Date().toISOString(); rec = g; d.grades.push(rec); }
    stamp(rec);
    save({ kind: 'grade', id: rec.id });
    return rec.id;
  }
  function deleteGrade(id) { return softDelete('grades', 'grade', id); }

  /**
   * 가져온 성적을 학생에게 연결합니다. 이름이 같고 학교·학년까지 맞는 학생을 먼저 찾습니다.
   * 같은 이름이 둘 이상인데 구별이 안 되면 연결하지 않습니다 (잘못 붙는 것보다 비워 두는 게 낫습니다).
   */
  function matchGradeStudent(row) {
    var name = String(row.name || '').trim();
    if (!name) return null;
    var same = students({ includeArchived: true }).filter(function (s) { return s.name === name; });
    if (same.length <= 1) return same[0] || null;
    var school = String(row.school || '').trim();
    var grade = String(row.grade || '').replace(/학년$/, '').trim();
    // 학생 명부에 적힌 값만 비교합니다 (명부에 학교가 없으면 학교로는 거르지 않습니다)
    var narrowed = same.filter(function (s) {
      return (!school || !s.school || String(s.school).trim() === school) &&
             (!grade || !s.grade || String(s.grade).indexOf(grade) >= 0);
    });
    return narrowed.length === 1 ? narrowed[0] : null;
  }

  /** 성적표의 영역별 점수 [[영역, 내 점수, 학원평균, 전국평균]] — 숫자가 아닌 값이 섞이면 버립니다 */
  function gradeAreas(list) {
    if (!Array.isArray(list) || !list.length || list.length > 8) return null;
    var out = list.map(function (x) { return [String(x[0]).slice(0, 20), +x[1], +x[2], +x[3]]; });
    return out.every(function (x) { return x.slice(1).every(function (v) { return v >= 0 && v <= 100; }); }) ? out : null;
  }

  /**
   * 여러 줄을 한 번에 넣습니다.
   * @return {{added:number, updated:number, unchanged:number, unlinked:number}}
   */
  function importGrades(rows, source) {
    var d = get();
    var byKey = {};
    alive(d.grades).forEach(function (g) { byKey[gradeKey(g)] = g; });
    var changed = [], res = { added: 0, updated: 0, unchanged: 0, unlinked: 0 };
    var now = new Date().toISOString();
    (rows || []).forEach(function (r) {
      if (!r || !String(r.name || '').trim() || !String(r.exam || '').trim()) return;
      var row = {
        no: String(r.no || '').trim(),
        name: String(r.name).trim(),
        school: String(r.school || '').trim(),
        grade: String(r.grade || '').trim(),
        exam: String(r.exam).trim(),
        registeredAt: String(r.registeredAt || '').trim(),
        links: (r.links || []).filter(function (l) { return l && l.url; })
                 .map(function (l) { return { label: String(l.label || '링크').trim(), url: String(l.url) }; })
      };
      var areas = gradeAreas(r.areas), score = areas ? U.num(areas.reduce(function (a, x) { return a + x[1]; }, 0)) + '/' + areas.length * 100 + '점' : '';
      var local = byKey[gradeKey(row)];
      if (local) {
        // 본사 쪽 값만 맞춥니다. 선생님이 적은 점수·메모·연결된 학생은 건드리지 않습니다.
        var before = JSON.stringify([local.no, local.school, local.grade, local.links, local.areas, local.score]);
        if (areas) { local.areas = areas; if (!local.score) local.score = score; }
        local.no = row.no; local.school = row.school; local.grade = row.grade;
        if (row.links.length) local.links = row.links;
        if (!local.studentId) { var m0 = matchGradeStudent(row); if (m0) local.studentId = m0.id; }
        if (before === JSON.stringify([local.no, local.school, local.grade, local.links, local.areas, local.score])) { res.unchanged++; return; }
        stamp(local);
        changed.push({ kind: 'grade', id: local.id });
        res.updated++;
      } else {
        var m = matchGradeStudent(row);
        row.id = U.uid('grd');
        row.studentId = m ? m.id : '';
        row.score = score;
        if (areas) row.areas = areas;
        row.memo = '';
        row.source = source || '';
        row.importedAt = now;
        row.createdAt = now;
        stamp(row);
        d.grades.push(row);
        byKey[gradeKey(row)] = row;
        changed.push({ kind: 'grade', id: row.id });
        res.added++;
      }
      if (!byKey[gradeKey(row)].studentId) res.unlinked++;
    });
    if (changed.length) save(changed);
    return res;
  }

  /* ---------- 상담 이력 ----------
   * 상담 한 건마다 '다음에 확인할 날(followUpDate)' 을 정해 둘 수 있습니다.
   * 후속 상담은 parentId 로 앞 상담에 이어 붙고, 이어 쓰면 앞 상담의 팔로우업은 완료로 바뀝니다.
   */
  function counsels(opts) {
    opts = opts || {};
    var list = alive(get().counsels).slice();
    if (opts.studentId) list = list.filter(function (c) { return c.studentId === opts.studentId; });
    if (opts.topic) list = list.filter(function (c) { return c.topic === opts.topic; });
    if (opts.pending) list = list.filter(isFollowUpPending);
    if (opts.q) {
      var q = String(opts.q).toLowerCase();
      list = list.filter(function (c) {
        var s = student(c.studentId);
        return [s ? s.name : '', c.topic, c.content, c.plan].join(' ').toLowerCase().indexOf(q) >= 0;
      });
    }
    return list.sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) ||
             String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }
  function counsel(id) {
    return alive(get().counsels).filter(function (c) { return c.id === id; })[0] || null;
  }
  function isFollowUpPending(c) { return !!c.followUpDate && !c.followUpDone; }
  function saveCounsel(c) {
    var d = get(), rec = null, changed = [];
    if (c.id) {
      for (var i = 0; i < d.counsels.length; i++) {
        if (d.counsels[i].id === c.id) { rec = Object.assign(d.counsels[i], c); break; }
      }
    }
    if (!rec) {
      c.id = c.id || U.uid('csl');
      c.date = c.date || U.ymd();
      c.createdAt = c.createdAt || new Date().toISOString();
      rec = c; d.counsels.push(rec);
      // 후속 상담을 남기면 앞 상담에서 기다리던 확인은 끝난 것으로 봅니다.
      var parent = c.parentId ? counsel(c.parentId) : null;
      if (parent && isFollowUpPending(parent)) {
        parent.followUpDone = true;
        stamp(parent);
        changed.push({ kind: 'counsel', id: parent.id });
      }
    }
    stamp(rec);
    changed.push({ kind: 'counsel', id: rec.id });
    save(changed);
    return rec.id;
  }
  function setFollowUpDone(id, done) {
    var c = counsel(id);
    if (!c) return;
    c.followUpDone = !!done;
    stamp(c);
    save({ kind: 'counsel', id: c.id });
  }
  function deleteCounsel(id) { return softDelete('counsels', 'counsel', id); }

  /** 상담을 첫 상담부터 이어진 순서대로 묶습니다 (가장 최근 흐름이 위로) */
  function counselThreads(studentId) {
    var list = counsels({ studentId: studentId });
    var byId = {};
    list.forEach(function (c) { byId[c.id] = c; });
    function rootOf(c) {
      var seen = {};
      while (c.parentId && byId[c.parentId] && !seen[c.id]) { seen[c.id] = 1; c = byId[c.parentId]; }
      return c;
    }
    var threads = {}, order = [];
    list.slice().reverse().forEach(function (c) {
      var r = rootOf(c);
      if (!threads[r.id]) { threads[r.id] = []; order.push(r.id); }
      threads[r.id].push(c);
    });
    return order.map(function (id) { return threads[id]; }).sort(function (a, b) {
      return String(b[b.length - 1].date).localeCompare(String(a[a.length - 1].date));
    });
  }

  /* ---------- 집계 ---------- */
  /** 한 학생의 기간 통계 (노션의 출석률 / 체크사항 수식과 동일한 의미) */
  function summarize(studentId, from, to) {
    var recs = attendanceRange(studentId, from, to);
    var present = 0, absent = 0, planner = 0, planDone = 0, homework = 0;
    var flagCount = { '지각': 0, '외출': 0, '조퇴': 0 };
    recs.forEach(function (r) {
      if (r.status === '출석') present++;
      else if (r.status === '결석') absent++;
      if (r.planner) planner++;
      if (r.planDone) planDone++;
      if (r.homework) homework++;
      (r.flags || []).forEach(function (f) { if (flagCount[f] !== undefined) flagCount[f]++; });
    });
    var marked = present + absent;
    // 수업 태도에 주의 항목(졸음 · 이탈 · 휴대폰 · 잡담)이 찍힌 날 수
    var issues = 0, attitudeCount = {};
    ATTITUDES.forEach(function (a) { attitudeCount[a] = 0; });
    recs.forEach(function (r) {
      var list = r.attitude || [];
      list.forEach(function (a) { if (attitudeCount[a] !== undefined) attitudeCount[a]++; });
      if (list.some(isIssue)) issues++;
    });
    return {
      records: recs, total: marked, present: present, absent: absent,
      rate: U.pct(present, marked),
      planner: planner, planDone: planDone, homework: homework,
      plannerRate: U.pct(planner, marked), homeworkRate: U.pct(homework, marked),
      flags: flagCount, attitude: attitudeCount, attitudeIssues: issues
    };
  }

  /** 특정 날짜의 학원 전체 현황 */
  function dayOverview(date) {
    var day = U.dayOf(date);
    var expected = studentsOnDay(day);
    var present = 0, absent = 0, late = 0, unmarked = 0;
    expected.forEach(function (s) {
      var r = attendanceFor(s.id, date);
      if (!r || !r.status) { unmarked++; return; }
      if (r.status === '출석') present++;
      if (r.status === '결석') absent++;
      if ((r.flags || []).indexOf('지각') >= 0) late++;
    });
    return {
      date: date, day: day, expected: expected,
      present: present, absent: absent, late: late, unmarked: unmarked,
      rate: U.pct(present, present + absent)
    };
  }

  /* ---------- 동기화 지원 ---------- */
  /** 모든 레코드를 {kind, id, data, updatedAt, deleted} 형태로 펼칩니다. */
  function allRecords() {
    var d = get(), out = [];
    Object.keys(KINDS).forEach(function (kind) {
      (d[KINDS[kind]] || []).forEach(function (r) {
        out.push({
          kind: kind, id: r.id, data: r,
          updatedAt: r.updatedAt || '1970-01-01T00:00:00.000Z',
          deleted: !!r.deleted
        });
      });
    });
    out.push({
      kind: 'academy', id: 'main', data: d.academy,
      updatedAt: d.academy.updatedAt || '1970-01-01T00:00:00.000Z',
      deleted: false
    });
    return out;
  }

  /** 한 레코드를 kind+id 로 찾습니다. */
  function findRecord(kind, id) {
    var d = get();
    if (kind === 'academy') return d.academy;
    var list = d[KINDS[kind]];
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /**
   * 서버에서 받은 레코드를 병합합니다.
   * 같은 레코드가 양쪽에서 바뀐 경우 updatedAt 이 나중인 쪽을 남깁니다.
   * @return 실제로 반영된 건수
   */
  function applyRemote(rows) {
    var d = get(), n = 0;
    (rows || []).forEach(function (row) {
      if (!row || !row.kind) return;
      var incoming = row.data || {};
      incoming.updatedAt = row.updatedAt || incoming.updatedAt;
      if (row.deleted) incoming.deleted = true;

      if (row.kind === 'academy') {
        if (!d.academy.updatedAt || d.academy.updatedAt < incoming.updatedAt) {
          d.academy = incoming; n++;
        }
        return;
      }
      var list = d[KINDS[row.kind]];
      if (!list) return;
      var local = findRecord(row.kind, row.id);
      if (!local) {
        incoming.id = row.id;
        list.push(incoming); n++;
      } else if (!local.updatedAt || local.updatedAt < incoming.updatedAt) {
        // 제자리 교체 — 다른 참조가 깨지지 않도록 키를 덮어씁니다.
        Object.keys(local).forEach(function (k) { delete local[k]; });
        Object.assign(local, incoming, { id: row.id });
        n++;
      }
    });
    if (n) save();
    return n;
  }

  /** 모든 레코드에 새 수정 시각을 찍습니다 (백업 복원 · 최초 업로드용) */
  function stampAll() {
    var recs = allRecords();
    var now = new Date().toISOString();
    recs.forEach(function (r) { r.data.updatedAt = now; r.updatedAt = now; });
    save();
    return recs.map(function (r) { return { kind: r.kind, id: r.id }; });
  }

  /* ---------- 학습 현황판 (학생 1명당 1줄, id = 학생 id) ---------- */
  function board(studentId) {
    var list = get().boards || (get().boards = []);
    for (var i = 0; i < list.length; i++) if (list[i].id === studentId && !list[i].deleted) return list[i];
    return null;
  }
  /** 바뀐 현황판 기록을 저장합니다. 없으면 새로 만듭니다. */
  function saveBoard(rec) {
    var d = get();
    if (!d.boards) d.boards = [];
    rec.id = rec.studentId;
    var found = null;
    for (var i = 0; i < d.boards.length; i++) if (d.boards[i].id === rec.id) { found = d.boards[i]; break; }
    if (found && found !== rec) { Object.keys(found).forEach(function (k) { delete found[k]; }); Object.assign(found, rec); rec = found; }
    if (!found) d.boards.push(rec);
    if (rec.deleted) delete rec.deleted;
    stamp(rec);
    save({ kind: 'board', id: rec.id });
    return rec;
  }


  /* ---------- 슈퍼노바 (교재 자료 · 운영 계획 · 풀이 결과) ---------- */
  function snList(name) { var d = get(); if (!d[name]) d[name] = []; return d[name]; }
  function snFind(name, id) {
    var list = snList(name);
    for (var i = 0; i < list.length; i++) if (list[i].id === id && !list[i].deleted) return list[i];
    return null;
  }
  function snUpsert(name, kind, rec) {
    var list = snList(name), found = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === rec.id) { found = list[i]; break; }
    if (found && found !== rec) { Object.keys(found).forEach(function (k) { delete found[k]; }); Object.assign(found, rec); rec = found; }
    if (!found) list.push(rec);
    if (rec.deleted) delete rec.deleted;
    stamp(rec);
    save({ kind: kind, id: rec.id });
    return rec;
  }
  function snContent(id) { return snFind('snContents', id); }
  function saveSnContent(rec) { return snUpsert('snContents', 'sncontent', rec); }
  function snPlan(id) { return snFind('snPlans', id); }
  function saveSnPlan(rec) { return snUpsert('snPlans', 'snplan', rec); }
  /** opts: studentId, book, unit, step */
  function snWorks(opts) {
    opts = opts || {};
    return alive(snList('snWorks')).filter(function (w) {
      if (opts.studentId && w.studentId !== opts.studentId) return false;
      if (opts.book && w.book !== opts.book) return false;
      if (opts.unit && w.unit !== opts.unit) return false;
      if (opts.step && w.step !== opts.step) return false;
      return true;
    }).sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
  }
  function snWork(id) { return snFind('snWorks', id); }
  function saveSnWork(rec) {
    if (!rec.id) rec.id = U.uid('snw');
    return snUpsert('snWorks', 'snwork', rec);
  }

  /* ---------- 입회 레벨테스트 ---------- */
  /** opts: studentId, pending(아직 회원으로 등록하지 않은 것만). 최근에 본 순서 */
  function levelTests(opts) {
    opts = opts || {};
    return alive(get().levelTests).filter(function (t) {
      if (opts.studentId && t.studentId !== opts.studentId) return false;
      if (opts.pending && t.studentId) return false;
      return true;
    }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
  }
  function levelTest(id) { return snFind('levelTests', id); }
  /** 같은 테스트를 다시 저장하면(채점·의견 수정) 연결된 학생은 그대로 두고 내용만 바꿉니다 */
  function saveLevelTest(rec) {
    var old = findRecord('leveltest', rec.id);
    return snUpsert('levelTests', 'leveltest', Object.assign({ studentId: old ? old.studentId : '' }, rec));
  }
  function deleteLevelTest(id) { return softDelete('levelTests', 'leveltest', id); }

  /* ---------- 백업 / 복원 ---------- */
  function exportJson() { return JSON.stringify(get(), null, 2); }
  function importJson(text) {
    var parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.students)) {
      throw new Error('고래영어 원생관리 백업 파일이 아닙니다.');
    }
    localStorage.setItem(KEY, JSON.stringify(parsed));
    load();
    // 복원한 기록이 클라우드로도 올라가도록 전부 새 시각을 찍습니다.
    save(stampAll());
  }
  function resetAll() {
    // 삭제 표시를 남겨야 다른 기기에도 초기화가 전달됩니다.
    var changed = [];
    var d = get();
    Object.keys(KINDS).forEach(function (kind) {
      (d[KINDS[kind]] || []).forEach(function (r) {
        if (r.deleted) return;
        r.deleted = true; stamp(r);
        changed.push({ kind: kind, id: r.id });
      });
    });
    save(changed);
    data = clone(DEFAULTS);
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    listeners.forEach(function (fn) { fn(); });
  }
  /**
   * '이 작업은 한 번만' 을 기록해 두는 표시입니다.
   * 이미 표시돼 있으면 false 를 돌려주고, 아니면 표시한 뒤 true 를 돌려줍니다.
   */
  function markOnce(key) {
    var d = get();
    if (!d.meta) d.meta = {};
    if (d.meta[key]) return false;
    d.meta[key] = true;
    save();
    return true;
  }

  function saveAcademy(patch) {
    Object.assign(get().academy, patch);
    stamp(get().academy);
    save({ kind: 'academy', id: 'main' });
  }

  /**
   * 수업 태도 이름에서 이모지를 뺀 뒤, 이미 저장된 기록의 이름도 새 이름으로 맞춥니다.
   * 한 번만 실행됩니다. 이 과정이 없으면 예전 기록이 통계에서 빠집니다.
   */
  function migrateAttitudes() {
    var d = get();
    if (!d.meta) d.meta = {};
    if (d.meta.attitudesRenamed) return 0;

    var moved = 0;
    (d.attendance || []).forEach(function (r) {
      if (!r.attitude || !r.attitude.length) return;
      var next = [], changed = false;
      r.attitude.forEach(function (a) {
        var name = ATTITUDE_ALIAS[a] || a;
        if (name !== a) changed = true;
        if (next.indexOf(name) < 0) next.push(name);
      });
      if (!changed) return;
      r.attitude = next;
      stamp(r);
      save({ kind: 'attendance', id: r.id });
      moved++;
    });
    d.meta.attitudesRenamed = true;
    if (!moved) save();   // 옮길 것이 없어도 '끝냈다' 표시는 남겨 둡니다
    return moved;
  }

  load();
  migratePatrols();
  migrateSite();
  migrateAttitudes();

  return {
    STATUS: STATUS, statusLabel: statusLabel, GRADES: GRADES, FLAGS: FLAGS, ABSENT_REASONS: ABSENT_REASONS,
    ATTITUDES: ATTITUDES, WEEKDAYS: WEEKDAYS, PAY_METHODS: PAY_METHODS,
    COUNSEL_WITH: COUNSEL_WITH, COUNSEL_CHANNELS: COUNSEL_CHANNELS, COUNSEL_TOPICS: COUNSEL_TOPICS,
    grades: grades, gradeRecord: gradeRecord, saveGrade: saveGrade, deleteGrade: deleteGrade,
    importGrades: importGrades, matchGradeStudent: matchGradeStudent,
    counsels: counsels, counsel: counsel, saveCounsel: saveCounsel, deleteCounsel: deleteCounsel,
    setFollowUpDone: setFollowUpDone, isFollowUpPending: isFollowUpPending, counselThreads: counselThreads,
    HOMEWORK_TYPES: HOMEWORK_TYPES, SUBMIT_STATUS: SUBMIT_STATUS,
    BOOK_CATEGORIES: BOOK_CATEGORIES,
    RESOURCE_CATEGORIES: RESOURCE_CATEGORIES,
    NEWS_LEVELS: NEWS_LEVELS, NEWS_TOPICS: NEWS_TOPICS, NEWS_STATUS: NEWS_STATUS, NEWS_PROGRESS: NEWS_PROGRESS,
    newsLevelOf: newsLevelOf, newsProgressOf: newsProgressOf,
    newsProgressFor: newsProgressFor, setNewsProgress: setNewsProgress, newsPlan: newsPlan,
    resources: resources, resource: resource, saveResource: saveResource, deleteResource: deleteResource,
    newsItems: newsItems, newsItem: newsItem, saveNewsItem: saveNewsItem, deleteNewsItem: deleteNewsItem,
    deletedNewsItems: deletedNewsItems, restoreNewsItem: restoreNewsItem, LOAN_DAYS: LOAN_DAYS,
    CLASS_COLORS: CLASS_COLORS,
    get: get, save: save, onChange: onChange, onRecordChange: onRecordChange,
    allRecords: allRecords, findRecord: findRecord, applyRemote: applyRemote, stampAll: stampAll,
    students: students, student: student, saveStudent: saveStudent,
    archiveStudent: archiveStudent, deleteStudent: deleteStudent,
    studentsOnDay: studentsOnDay,
    attendanceOn: attendanceOn, attendanceFor: attendanceFor, attendanceRange: attendanceRange,
    setAttendance: setAttendance, toggleFlag: toggleFlag,
    autoCheckout: autoCheckout, autoCheckoutMin: autoCheckoutMin,
    isIssue: isIssue, toggleAttitude: toggleAttitude,
    teachers: teachers,
    classes: classes, klass: klass, saveClass: saveClass, deleteClass: deleteClass,
    studentsInClass: studentsInClass, scheduleOf: scheduleOf,
    memos: memos, addMemo: addMemo, deleteMemo: deleteMemo,
    tasks: tasks, addTask: addTask, updateTask: updateTask, deleteTask: deleteTask,
    payments: payments, paymentFor: paymentFor, feeOf: feeOf, dueDateFor: dueDateFor,
    paymentStatus: paymentStatus, savePayment: savePayment, deletePayment: deletePayment,
    generateBills: generateBills, paymentSummary: paymentSummary, paymentHistory: paymentHistory,
    homeworks: homeworks, homework: homework, submissions: submissions,
    submissionFor: submissionFor, saveHomework: saveHomework, setSubmission: setSubmission,
    deleteHomework: deleteHomework, homeworkProgress: homeworkProgress,
    vocabLogs: vocabLogs, saveVocabLog: saveVocabLog, deleteVocabLog: deleteVocabLog,
    vocabSummary: vocabSummary,
    POINT_RULES: POINT_RULES, points: points, pointSummary: pointSummary, savePoint: savePoint, deletePoint: deletePoint,
    books: books, book: book, bookByCode: bookByCode, booksByIsbn: booksByIsbn, saveBook: saveBook, deleteBook: deleteBook,
    loans: loans, openLoanOf: openLoanOf, bookStatus: bookStatus,
    lendBook: lendBook, returnBook: returnBook, deleteLoan: deleteLoan,
    updateLoan: updateLoan, overdueLoans: overdueLoans,
    BOOK_REPORT: BOOK_REPORT, bookReportOf: bookReportOf, setBookReport: setBookReport, readingOf: readingOf,
    ensureCode: ensureCode, studentByCode: studentByCode, findStudent: findStudent,
    summarize: summarize, dayOverview: dayOverview,
    exportJson: exportJson, importJson: importJson, resetAll: resetAll, saveAcademy: saveAcademy,
    markOnce: markOnce,
    board: board, saveBoard: saveBoard,
    snContent: snContent, saveSnContent: saveSnContent, snPlan: snPlan, saveSnPlan: saveSnPlan,
    levelTests: levelTests, levelTest: levelTest, saveLevelTest: saveLevelTest, deleteLevelTest: deleteLevelTest,
    snWorks: snWorks, snWork: snWork, saveSnWork: saveSnWork,
    migratePatrols: migratePatrols, migrateSite: migrateSite,
    migrateAttitudes: migrateAttitudes
  };
})();
