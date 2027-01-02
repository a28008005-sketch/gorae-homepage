# 검증 스크립트

브라우저(Chromium)를 띄워 실제로 클릭해 보는 방식의 확인 스크립트입니다.
단위 테스트 프레임워크는 쓰지 않고, 통과 여부를 `✓ / ✗` 로 출력합니다.

## 준비

```bash
npm i -g playwright        # 이미 있으면 생략
npx http-server -p 8899 -s .   # 저장소 최상위에서 정적 서버 실행
```

## 실행

```bash
node tests/classes-attitude.test.js          # 반·시간표, 수업 태도, 삭제된 메뉴
node tests/homework-vocab-library.test.js    # 숙제, 단어학습 가져오기, 도서 대여
node tests/vocab-live.test.js                # 단어 학습 · 오늘 실시간 현황 (웨일리 보카 진행 기록)
node tests/library-books.test.js             # 바코드(ISBN) 등록 · 도서 자동 조회 · 청구기호 · CSV 일괄 등록 · 라벨
node tests/library-plan.test.js              # 도서관 운영 안내 탭 · 라벨 위치 맞추기 · 레벨 색 띠 (브라우저 없이)
node tests/worksheet.test.js                 # 워크시트 레벨 판정·생성·대여 연동
node tests/library-reading.test.js           # 도서 대여 탭 · 학생별 독서 현황 · 권장 레벨 · 북리포트 상태 · 워크시트 자료실
node tests/grades-counsel.test.js            # 성적 관리 (통계·학부모 리포트 합침) · 시험 기록 가져오기 · 상담 이력 · 팔로우업
node tests/points.test.mjs                   # 고래 포인트 · 사용(빼기)·적립·내역 지우기·잔액 전부 고래카드로 (hwvideo-server 필요)
node tests/resources-voca-install.test.mjs   # 학원자료실 · 보카 앱 설치 안내 · 학부모 안내문 복사 (hwvideo-server 필요)
node tests/dashboard-brief.test.js            # 대시보드 · 학생 한눈에 보기 · 먼저 챙길 학생 · 학부모 피드백 · 할 일 기한 · 달력
node tests/growth.test.js                      # 교재별 성장 분석표 · 점수가 학부모용에 새지 않는지 · 개선 추적
node tests/shell.test.js                       # 메뉴 묶음 · 묶음 탭 · 원장/실장/강사/알바 보기 · 바탕화면 설치
node tests/leveltest.test.js                   # 입회 레벨테스트 끝까지 풀기 · 명부 자동 올리기 · 정회원/일반회원/대기회원 등록
node tests/pads.test.js                        # 대시보드 · 오늘 학습 앱 현황 (보카·스피킹·카드 모아 보기)
node tests/dailynews.test.js                   # Daily News 탭 · 학생용 신문 페이지 · 호마다 파일이 다 있는지
node tests/bundle-check.js                   # dist 단일 파일이 제대로 동작하는지
```

클라우드플레어 워커는 브라우저 없이 확인합니다. 정적 서버도 필요 없습니다.

```bash
node tests/kakao-homework.test.mjs          # 카카오 채널 숙제 창구 (gorae-homework 워커)
node tests/worker.test.js                    # 비밀번호 문지기 · 공개 통로 · 노션 창구
```

클라우드 동기화 확인은 가짜 백엔드를 먼저 띄웁니다.

```bash
node tests/fake-cloud-server.js &            # 8902 포트
curl -s http://127.0.0.1:8902/reset          # 매 실행 전 초기화 (중요)
node tests/cloud-sync.test.js                # 두 기기 양방향 전파 · 오프라인 · 충돌
```

> `fake-cloud-server.js` 는 Supabase 의 `records` 표 동작만 흉내 낸 것입니다.
> 실제 Supabase 와 주고받는 부분은 이 스크립트로 검증되지 않습니다.

## 알아둘 것

- 워크시트 테스트에서 `ERR_CERT_AUTHORITY_INVALID` 가 콘솔에 찍힐 수 있습니다.
  워크시트가 Google Fonts 를 불러오는데 일부 실행 환경에서 인증서를 못 믿어서 나는 것이고,
  **앱 문제가 아닙니다.** 글꼴은 대체 글꼴로 떨어지고 판정 결과에는 영향이 없습니다.
- `cloud-sync.test.js` 는 실행 전에 반드시 `/reset` 을 부르세요. 앞 회차 자료가 남아 있으면
  학생 수가 두 배로 잡혀 엉뚱하게 실패합니다.

## 스크린샷

`SHOT_DIR` 을 주면 그 폴더에 화면을 저장합니다.

```bash
SHOT_DIR=/tmp/shots node tests/worksheet.test.js
```

## 숙제 영상

학부모 제출(`/hw`) → 원생관리 "숙제 영상" 화면까지 이어서 확인합니다.
가짜 저장소를 쓰는 전용 서버를 먼저 띄웁니다(8899 포트, 정적 서버 대신).

```bash
node tests/hwvideo-server.mjs &
node tests/hwvideo.test.mjs
node tests/kakao-hwvideo.test.mjs     # 카카오로 온 숙제가 대시보드·숙제 영상에 보이는지
# ↑ 같은 서버에 기록이 쌓이면 건수 확인이 어긋납니다. 스크립트마다 서버를 새로 띄워 주세요.
```

## 태블릿 등하원 출결

학부모 번호 뒤 4자리 입력 → 등원·하원 → 원생관리 [출결 · 일일학습]에 시각이 뜨는지까지 확인합니다.
정적 서버(8899)와 가짜 백엔드(8902)를 모두 띄우고, 실행 전에 `/reset` 을 부르세요.

```bash
curl -s http://127.0.0.1:8902/reset
node tests/checkin.test.js
node tests/checkin-notify.test.js        # 등하원 카톡 알림 (설정 · 발송 요청 · 끊김 재전송 · 출결 화면 표시)
node tests/auto-checkout.test.js         # 하원 안 누른 아이 → 등원 90분 뒤 자동 하원 (카톡 없음)
```

## 학원자료실 파일 첨부

숙제 영상과 같은 서버(`tests/hwvideo-server.mjs`, 8899 포트)를 씁니다.

```bash
node tests/hwvideo-server.mjs &
node tests/resources-file.test.mjs    # 파일 올리기·열기·내려받기·교체·삭제, 데일리 시트지 인쇄 연결
node tests/resources-many.test.mjs    # 여러 파일 한 번에 올리기 (폴더 자동 나누기 · 이어 올리기)
```

## 배포 뒤 새 화면이 바로 반영되는지

테스트 서버는 GitHub Pages 처럼 10분 캐시 머리글을 붙여 보냅니다.

```bash
node tests/hwvideo-server.mjs &
node tests/sw-update.test.js          # 열어 둔 탭 새로고침·새 탭·오프라인·큰 파일 보관 안 함
```

> `classes-attitude.test.js` 의 영자신문 2건(워크시트 개수·레벨 거르기)은 2026-09-28 버전부터 실패합니다.
> 테스트가 기대하는 개수와 목록이 어긋난 것으로, 화면 동작 문제는 아닙니다.

```bash
node tests/report-card.test.js    # 먼슬리 리포트카드 · 점수 계산 · 별 모드 · 인쇄 장수
node tests/smart-report.test.js   # 스마트리포트 북마크 (가짜 본사 화면으로 끝까지)
```
