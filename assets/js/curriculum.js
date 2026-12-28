/* ===== 본사 교재 36권 학습 내용 (2026-12-29 추가) =====
 * 센텐스뱅크 1,680문장과 파닉스카드(dailytest/cards)의 권 · 유닛별 실제 내용을 학부모님이 읽기 쉽게 요약한 것입니다.
 * u: 유닛 1~4 주제 · x: 그 교재에 실제로 나오는 문장(파닉스는 단어) · s: 패턴 문장 수
 * 여섯 레벨 × 6권 = 36권. 한 권이 21회차(약 한 달)라 36권이면 약 3년이고, 끝나면 중3 문법까지 배웁니다.
 *
 * ROAD: 학교 교과 구분은 본사 교재 소개(englishwhale.com/bbsnew/introduction_text.php)의 표를 따릅니다.
 *   파닉스 · 240 · 520 초등영어 완성 / 860 중1 문법 / 1240 중2 문법 / 1680 · 슈퍼노바 중3 문법  (W-MATRIX 는 그 표에 없습니다)
 * us: 레벨에서 배우는 문법 · 파닉스 항목이 미국 공통 교육과정(CCSS) 어느 학년에 나오는지 견준 참고값입니다. 읽기 수준이 아닙니다.
 *   파닉스  RF.K.3 · RF.1.3(이중자음 · 장모음)        240  L.K.1(의문사 · 복수 · 전치사) · L.1.1(this/that · 소유)
 *   520   L.1.1(현재 · 과거 · 미래) · L.2.1(불규칙 복수)  860  L.1.1(대명사 · 소유 · 전치사) · L.2.1(불규칙 복수)
 *   1240  L.2.1(불규칙 과거 · 형용사/부사) · L.4.1(진행 · 조동사)   1680  L.3.1(비교급 · 접속사) ~ L.5.1(완료) */
var Curriculum = (function () {
  var PER = { 1: 40, 2: 48, 3: 56, 4: 64, 5: 72 };   // 권마다 배우는 패턴 문장 수 (240 · 288 · 336 · 384 · 432)
  var BOOKS = {
    'WE-L0V1': { u: ['알파벳 A~I 소리', '알파벳 J~L 소리와 복습', '알파벳 M~V 소리', '알파벳 W~Z 소리와 전체 복습'], x: ['apple', 'monkey', 'zebra'] },
    'WE-L0V2': { u: ['단모음 a · e · i', '단모음 o · u', '짧은 단어 이어 읽기', '단모음 전체 복습'], x: ['hat', 'pig', 'sun'] },
    'WE-L0V3': { u: ['단모음 다지기', '장모음 a_e · i_e', '장모음 o_e · u_e', '장모음 전체 복습'], x: ['cake', 'bike', 'rose'] },
    'WE-L0V4': { u: ['이중자음 bl · cl · cr · fr', '이중자음 dr · tr · sm · sn · st · sw', '끝소리 nd · nt · ng · nk', 'ch · sh · th · wh 소리'], x: ['clock', 'smile', 'cherry'] },
    'WE-L0V5': { u: ['이중모음 ee · ea · oa · ai', '이중모음 oi · oy · ou · ow', '모음+r 소리 (ar · er · ir · or)', 'ie · oo 소리와 복습'], x: ['tree', 'cloud', 'star'] },
    'WE-L0V6': { u: ['헷갈리는 소리 구별하기', 'c · g의 두 가지 소리와 묵음', '장모음과 단모음 비교', '파닉스 전체 마무리'], x: ['city', 'giraffe', 'knee'] },
    'WE-L1V1': { u: ['사물 이름과 자기 이름 말하기', '나이와 숫자', 'This와 That', '아니라고 말하고 되묻기'], x: ['My name is Lily.', 'This is a butterfly.'] },
    'WE-L1V2': { u: ['색깔과 모양', '날씨와 Let\'s로 제안하기', 'These와 신체 이름', 'Those와 여러 개 말하기'], x: ['How\'s the weather?', 'Let\'s go to the park.'] },
    'WE-L1V3': { u: ['나와 너를 소개하기', '가족 소개하기', '직업 말하기', 'We와 They로 말하기'], x: ['He\'s my grandpa.', 'She\'s a doctor.'] },
    'WE-L1V4': { u: ['몇 개인지 세어 말하기', '장소와 출신 말하기', '좋아하는 음식', '원하는 것 말하기'], x: ['Where are you?', 'I want a sandwich.'] },
    'WE-L1V5': { u: ['보이는 것 말하기', '할 수 있는 일과 없는 일', '지금 하고 있는 일', '요일 말하기'], x: ['I can see a dolphin.', 'She\'s reading.'] },
    'WE-L1V6': { u: ['누구의 물건인지', '가진 것 말하기', '하루 일과', '좋아하는 과목과 활동'], x: ['Whose coat is this?', 'I get up in the morning.'] },
    'WE-L2V1': { u: ['옷과 색깔', '사람 소개하기', '감정 표현', '물건의 위치'], x: ['Those are yellow socks.', 'Is there a ball next to the bed?'] },
    'WE-L2V2': { u: ['아픈 곳과 놀이', '내 것 · 네 것 말하기', 'some과 any', '물건값 묻고 답하기'], x: ['My foot hurts.', 'How much is it?'] },
    'WE-L2V3': { u: ['원하는 동물과 음식', '좋아하는 것과 싫어하는 것', '하루 일과와 시각', '주말에 하는 일'], x: ['She doesn\'t like hippos.', 'I go to school by bus.'] },
    'WE-L2V4': { u: ['길과 건물의 위치', '직업과 일하는 곳', '비교해서 말하기', '집안일과 순서'], x: ['Where\'s the park?', 'The boy is younger.'] },
    'WE-L2V5': { u: ['지금 하고 있는 일', '집에서 하는 활동', '요일 · 날짜 · 순서', '아플 때 묻고 조언하기'], x: ['She\'s shutting the window.', 'You should see a dentist.'] },
    'WE-L2V6': { u: ['여러 개 중에서 고르기', '앞으로 할 일 (will)', '시각과 어제 날씨', '어제 있었던 곳 (was · were)'], x: ['Which one do you want?', 'Where was he yesterday?'] },
    'WE-L3V1': { u: ['명사의 단수와 복수', '사람을 나타내는 be동사 문장', '직업과 장소', 'be동사로 묻고 부정하기'], x: ['I see four tomatoes.', 'Is he a dentist?'] },
    'WE-L3V2': { u: ['소유 나타내기', 'this · these로 묻고 답하기', '시각 · 요일 · 날씨의 It', 'There is · There are'], x: ['Whose jacket is this?', 'There is a notebook in my bag.'] },
    'WE-L3V3': { u: ['하고 싶고 좋아하는 일', '일반동사로 일상 말하기', 'don\'t와 doesn\'t', 'Do와 Does로 묻기'], x: ['He likes to go hiking.', 'Does it snow in your country?'] },
    'WE-L3V4': { u: ['What과 When', 'Who와 Where', 'How와 Why', 'Which와 Whose'], x: ['When does she exercise?', 'Which do you prefer, meat or fish?'] },
    'WE-L3V5': { u: ['생김새 묘사하기', '얼마나 자주 하는지', 'can과 may', 'have to · should · must'], x: ['My dad looks like a movie star.', 'May I borrow the book?'] },
    'WE-L3V6': { u: ['시간 전치사 at · on · in', '위치 전치사', '장소와 길 설명하기', '움직임과 방향'], x: ['It is under the couch.', 'It goes from London to Paris.'] },
    'WE-L4V1': { u: ['과거의 모습과 성격', 'be동사 과거로 묻고 답하기', '필요한 것과 수량', 'There was · There were'], x: ['She was very cheerful.', 'What was there in the park?'] },
    'WE-L4V2': { u: ['과거에 한 일 (규칙동사)', '과거에 한 일 (불규칙동사)', '과거로 묻고 부정하기', '잘하는 일 말하기'], x: ['I danced in a contest.', 'Did she buy a dress?'] },
    'WE-L4V3': { u: ['현재진행으로 말하기', '현재진행으로 묻고 부정하기', '늘 하는 일과 지금 하는 일', '과거진행으로 말하기'], x: ['Anne is swimming at the beach.', 'I was watching a soccer game.'] },
    'WE-L4V4': { u: ['미래 계획 will', '미래 계획 be going to', '미래의 부정', '미래로 묻고 답하기'], x: ['I will babysit my sister.', 'I\'m not going to watch TV.'] },
    'WE-L4V5': { u: ['생각과 느낌 말하기', '부사로 자세히 말하기', '과거의 능력 could', '규칙과 허락'], x: ['I think playing chess is boring.', 'Can I bring a dog here?'] },
    'WE-L4V6': { u: ['감탄문', '명령문', '명령문 뒤 and · or', '부가의문문'], x: ['What a lovely boy!', 'Hurry up, and you\'ll catch the train.'] },
    'WE-L5V1': { u: ['문장의 기본 구조', '목적어와 보어가 있는 문장', '4형식을 3형식으로 바꾸기', '지각동사'], x: ['Exercise made me healthier.', 'I heard my brother clapping.'] },
    'WE-L5V2': { u: ['취미와 관사', 'some과 any 구별하기', 'all · every · somebody', '수와 양 나타내기'], x: ['Do you know how to play the violin?', 'There is a little pie.'] },
    'WE-L5V3': { u: ['감각동사와 형용사', '부사로 자세히 말하기', '형용사의 비교급과 최상급', '부사의 비교급과 최상급'], x: ['It tastes bitter.', 'The sun is brighter than the moon.'] },
    'WE-L5V4': { u: ['and · but · or로 잇기', 'because와 so', 'when과 if', 'before와 after'], x: ['It rained all day, so we played inside.', 'When I was young, I lived in London.'] },
    'WE-L5V5': { u: ['동명사', 'to부정사로 하고 싶은 일 말하기', 'to부정사로 꾸며 말하기', 'to부정사로 목적 말하기'], x: ['She enjoys reading fairy tales.', 'I got up early to see the sunrise.'] },
    'WE-L5V6': { u: ['현재완료로 경험 말하기', '현재완료로 완료와 계속 말하기', '가 본 곳 묻고 답하기', '수동태'], x: ['I have already read the book.', 'Portuguese is spoken in Brazil.'] }
  };
  var ROAD = [
    { name: '파닉스', from: 1, kr: '초등', us: 'K~1학년' },
    { name: '240', from: 7, kr: '초등', us: 'K~1학년' },
    { name: '520', from: 13, kr: '초등 완성', us: '1~2학년' },
    { name: '860', from: 19, kr: '중1 문법', us: '1~2학년' },
    { name: '1240', from: 25, kr: '중2 문법', us: '2~4학년' },
    { name: '1680', from: 31, kr: '중3 문법', us: '3~5학년' }
  ];
  var AFTER = [{ name: 'W-MATRIX', vols: '1.1 ~ 1.5', kr: '중등 심화' }, { name: '슈퍼노바', vols: '1 ~ 4권', kr: '중3 심화' }];
  var ORDER = Object.keys(BOOKS), TOTAL = ORDER.length;

  function get(key) { return BOOKS[key] || null; }
  function indexOf(key) { return ORDER.indexOf(key) + 1; }                     // 1~36, 없으면 0
  function next(key) { var i = ORDER.indexOf(key); return i >= 0 ? ORDER[i + 1] || '' : ''; }
  function sentences(key) { var m = /^WE-L(\d)V/.exec(key || ''); return m ? PER[+m[1]] || 0 : 0; }
  function place(key) { var n = indexOf(key); return n ? { n: n, total: TOTAL } : null; }
  return { ROAD: ROAD, AFTER: AFTER, ORDER: ORDER, TOTAL: TOTAL, get: get, indexOf: indexOf, next: next, sentences: sentences, place: place };
})();
