# 5.6 재심사 제출 (정면 돌파)

> 2026-12-08 · 거절 사유: Guideline 5.6 Developer Code of Conduct ("features intentionally hidden during review") — 12/1, 12/7 두 번
> 방향: iOS 전용 축소판을 버리고 **웹·Android와 똑같은 앱(master `aa27a49` + 버전 1.0.2)**을 그대로 낸다. 숨긴 기능이 없다는 걸 기능 목록 전체로 보여 준다.

- 빌드: EAS `ios-production` 프로필 → 운영 API, OTA 채널 `ios-production` (평소 `production` OTA는 닿지 않음)
- 심사 중에는 `ios-production`으로 OTA를 보내지 않는다

---

## 1. 심사 메모 (App Review Information → Notes)

> 실제 ASC에 저장한 최종본은 홈·운알톡 줄 등이 더 자세하다(2026-12-08 저장). 이전 메모를 언급하는 문장은 넣지 않는다.

```
[What the app is]
Woonpick is a Korean Saju (birth chart) app. The same app, with the same features,
is available on the web (woonpick.com) and on Google Play. Nothing in this build is
hidden, disabled for review, or switched on remotely. Every feature is listed below.

[Every area of the app]
Bottom tabs: 홈 (Home) · 콘텐츠 (Content) · 운알톡 (AI chat) · 궁합 (Compatibility) · 마이 (My)
- Home: today's fortune, the user's Saju summary, recommended reports
- Content: weekly / monthly / yearly fortunes; New Year, Lifetime and Detailed Saju reports;
  free content (daily tarot card, daily talisman, past-life test, Saju character,
  best-matching MBTI, celebrity match, friend compatibility invite);
  theme reports (love, money, career, lucky days); "Coming Soon" previews
- 운알톡: the user writes a personal concern and gets an AI reply based on their Saju and MBTI,
  with follow-up questions
- Compatibility: compatibility with another person, also via a shared link
- Relationship reports: child's Saju, future spouse, pet compatibility
- My: profiles, credits (알) bought with In-App Purchase, subscription, settings, account deletion

[How to review]
Sign in with the review account below. It has 10,000 free credits, so every paid report
can be opened without a purchase.

[Updates]
This build only receives over-the-air JavaScript updates on its own iOS channel. We do not
publish any update to it while it is in review, and later updates only fix the reviewed
features (Guideline 2.5.2 / 3.3.1(b)).

[AI and privacy]
Concern text in 운알톡 is sent to OpenAI (USA) to write the reply; this is disclosed in the
Privacy Policy that users accept before any profile is stored. Account deletion: My > bottom > 회원 탈퇴.

Review account: test@woonpick.com (password in the field above)
```

## 2. 해결 센터 답장 (영문)

변명·경위 설명은 빼고 지금 상태만 적는다. 운세·타로 같은 기능 이름도 굳이 꺼내지 않는다(목록은 심사 메모에 있다). 4.3(b)는 이번 반려 사유가 아니라 먼저 꺼내지 않는다(다시 나오면 그때 차별점으로 답한다).

```
Hello App Review Team,

This submission (1.0.2, build 22) is the same app we offer on the web and Google Play.
All features are visible to every user and listed in the review notes. No feature is
enabled or changed remotely.

Best regards,
Woonpick Team
```

## 3. 메타데이터 · 스크린샷

- 메타데이터 (2026-12-08 2차, 스크린샷과 같은 방향: MBTI × 일간 · 아이 · 반려동물 · 운알톡 중심, 사주·운세는 앞세우지 않음)
  - 이름 `운Pick - MBTI×일간·AI 고민상담`, 부제 `우리 아이, 반려동물과 나의 관계까지`
  - 프로모션 `MBTI와 태어난 날로 보는 나, 우리 아이에게 맞는 공부법, 반려동물과 나의 사이까지. 궁금한 건 운알이에게 대화로 물어보세요.`
  - 키워드 `MBTI,일간,MBTI궁합,성향,아이공부법,육아,반려동물,강아지,고양이,펫궁합,미래배우자,궁합,AI상담,고민상담,운알톡,운픽`
  - 설명: MBTI × 일간 → 우리 아이 → 반려동물과 나 → 운알톡 → 미래 배우자·궁합 → 그 밖에(기간별 흐름, 신년·평생 리포트, 타로·부적·전생) → 알 → 고지문. 숨기지 않도록 나머지 콘텐츠도 "그 밖에"에 한 줄로 남김
  - 심사 메모 첫 문장: "Woonpick helps users understand themselves and the people around them: MBTI combined with their birth date (Korean Saju), reports for their child and pet, future spouse and compatibility, and an AI chat (운알톡)."
- 스크린샷 (2026-12-08 방향 변경): **MBTI × 일간을 메인**으로, 문구에서 사주·운세 단어는 뺀다. 숨기는 게 아니라 다른 기능을 앞에 세우는 것(전체 기능은 심사 메모에 있음). 8장, 1206×2622.

| # | 화면 (캡처 경로) | 메인 문구 | 우상단 라벨 | 소스 |
|---|---|---|---|---|
| 1 | MBTI × 일간 결과 — 조합 카드 + "○○와 ○○이 만나면" + 상황별 나(연애·일·친구) | MBTI와 일간이 만나면? | MBTI × 일간 | 새로 캡처 |
| 2 | 반려동물 궁합 결과 — 이 아이의 강점 + 우리 사이(보호자로서의 나·호흡이 맞는 순간) | 우리 댕냥이와 나, 어떤 사이일까? | 반려동물 궁합 | 새로 캡처 |
| 3 | 우리 아이 — 기질 + 재능 TOP 3 + 맞는 공부 방식 | 우리 아이에게 맞는 공부법은 뭘까? | 우리 아이 · 공부 방식 | 기존 01, 문구만 |
| 4 | 우리 아이 — 엄마·아빠와의 관계 | 엄마에게 기댈 때, 아빠와 닮은 순간 | 우리 아이 · 보호자와의 관계 | 기존 02 (라벨만) |
| 5 | 리포트에서 이어진 운알톡 대화 | 운알이에게 더 깊게 물어보기 | 운알톡 · 리포트에서 이어 묻기 | 기존 03, 문구만 |
| 6 | 미래 배우자 리포트 — 그려 본 얼굴 + 인연 지수 | 미래의 배우자 그려보기 | 미래 배우자 | 기존 06, 문구만 |
| 7 | 운알톡 — 오늘 할 일 우선순위를 묻고 받은 답 | 오늘은 뭘 먼저 할까? 운알이에게 물어봐요 | 운알톡 | 새로 캡처 |
| 8 | 내 알 — 보유 알 + 출석 체크 + 잠긴 리포트 열기 | 매일 출석하고 받은 알로 보고 싶은 리포트 열기 | 내 알 | 기존 10, 문구만 |

이전 안(아이 → 관계 → 운알톡 순 10장)은 `~/Downloads/woonpick-family-reports-ko/`에 있다.
