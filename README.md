<a id="top"></a>

<div align="center">

# 🚲 보조바퀴

### 단어 세 개, 아니면 키보드 난타 한 줄.<br>엉뚱한 아이디어를 마인드맵으로 넓혀 주는 발상 도구예요.

**Vanilla JS · Express 5 · Claude Sonnet 5.5 · SVG 마인드맵 · 빌드 없음**

[![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-5.3-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Claude](https://img.shields.io/badge/Claude-Sonnet_5.5-D97757?logo=anthropic&logoColor=white)](https://docs.claude.com)
[![Vanilla JS](https://img.shields.io/badge/Vanilla_JS-no_build-F7DF1E?logo=javascript&logoColor=black)](#-사용-환경)
[![Tests](https://img.shields.io/badge/tests-129_passing-2ea44f)](#-테스트)
[![Team](https://img.shields.io/badge/team-%EB%82%8C%EA%BD%8C%ED%98%82-8A2BE2)](#-작업-기록)

[빠른 시작](#-빠른-시작) · [화면 안내](#-화면-안내) · [발표 페이지](#-발표-페이지) · [동작 원리](#-동작-원리) · [실제 테스트](#-실제-테스트) · [작업 기록](#-작업-기록)

<table>
  <tr>
    <td align="center"><img src="docs/images/02-combo.png" width="250" alt="단어 조합: 고구마 · 바닐라 · 김치로 만든 아이디어 카드"></td>
    <td align="center"><img src="docs/images/03-retriever.png" width="250" alt="리트리버가 친 난타에서 조각을 찾는 로딩 화면"></td>
    <td align="center"><img src="docs/images/05-expand.png" width="250" alt="더 뻗기 · 엉뚱하게 · 잇기로 넓힌 마인드맵"></td>
  </tr>
  <tr>
    <td align="center"><sub>🎲 <b>단어 조합</b><br>고구마 · 바닐라 · 김치 → 창조</sub></td>
    <td align="center"><sub>🐕 <b>난반사 랜덤</b><br>리트리버가 친 난타에서 조각 찾기</sub></td>
    <td align="center"><sub>🌱 <b>가지 넓히기</b><br>더 뻗기 · 엉뚱하게 · 잇기</sub></td>
  </tr>
</table>

<sub>화면은 모두 <code>npm run capture</code>가 Chrome으로 앱을 직접 눌러 가며 찍었어요. AI 답은 Sonnet 5.5가 실제로 낸 답을 녹화해 둔 것이라, 몇 번을 다시 찍어도 크레딧이 들지 않아요.</sub>

</div>

---

## ✨ 특징

- 🎲 **단어 조합 (공통 주제)** — 분야를 고르면 단어 3개를 뽑아요. 마음에 안 들면 다시 뽑고, `창조`를 누르면 AI가 세 단어를 다 쓴 아이디어 하나를 만들어요.
- 🐕 **난반사 랜덤 (팀 기능)** — 주제만 적으면 리트리버가 키보드를 마구 두드려요. AI는 그 난타 한 줄을 **암호 해독가처럼** 읽어 낱말 조각 3개를 찾고, 그 조각으로 아이디어를 엮어요.
- 🧠 **마인드맵** — 결과는 곧바로 SVG 마인드맵이 돼요. 끌어서 옮기고, 집어서 확대하고, 새 가지는 빈자리를 찾아 놓여요.
- 🌱 **가지 넓히기** — 고른 가지에서 `더 뻗기` · `엉뚱하게` · `직접 쓰기` · `잇기`를 할 수 있어요. 접기 · 이름 고치기 · 지우기도 돼요.
- 🗂 **보관함** — 아이디어를 브라우저에 100개까지 모아 둬요. 고정 · 찾기 · 이름 바꾸기가 되고, 새로고침해도 하던 대화가 이어져요.
- 🔗 **공유 링크 · PNG** — 서버에 아무것도 저장하지 않고, 마인드맵을 압축해 주소 뒤에 담아 보내요. 그림 파일로 내려받을 수도 있어요.
- 🎤 **발표 모드** — AI가 난타의 어느 글자를 어떻게 읽었는지 칠해서 보여 줘요. 발표장에서 "이게 왜 귤이야?"에 바로 답할 수 있어요.
- 🖥 **발표 페이지** — `/slides`에서 슬라이드 옆 폰 화면에 진짜 앱이 돌아가요. 슬라이드를 넘기면 앱도 그 장면으로 가고, 녹화된 Sonnet 답을 써서 발표에 크레딧이 들지 않아요.
- 🔑 **API 키 없이도 실행** — 키가 없으면 예시 응답 모드로 떠요. 화면 작업과 발표 리허설에 크레딧이 들지 않아요.

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 🚀 빠른 시작

Node.js **20.19 이상**이 필요해요.

```bash
git clone https://github.com/konga22/idea-wheels.git
```

```bash
cd idea-wheels && npm install
```

키 없이 먼저 띄워 보려면 예시 응답 모드로 시작해요. http://localhost:3001 을 열면 돼요.

```bash
npm run dev:mock
```

Claude에 연결하려면 `.env.example`을 `.env`로 복사하고 `ANTHROPIC_API_KEY`를 채운 뒤 띄워요. http://localhost:3000 에서 열려요.

```bash
cp .env.example .env
```

```bash
npm run dev
```

터미널에 `(AI: anthropic claude-sonnet-5-5)`가 보이면 연결된 거예요.

> [!IMPORTANT]
> API 키는 `.env`(배포 때는 서버 환경변수)에만 둬요. 화면 코드(`public/`)에 키가 들어가면 테스트가 실패하고, 키는 응답 · 로그 어디에도 나가지 않아요.

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 서버를 띄우고, 파일을 고치면 알아서 다시 띄워요 (포트 3000) |
| `npm run dev:mock` | 키가 있어도 예시 응답으로 띄워요 (포트 3001, 리허설 · 화면 작업용) |
| `npm start` | 배포용으로 띄워요 |
| `npm test` | 테스트 129개를 돌려요 |
| `npm run measure` | 모델별 응답 시간을 재요 (`--yes` 없으면 예상 비용만 보여 줘요) |
| `npm run check-injection` | 프롬프트 인젝션 공격 문장을 실제 서버 경로로 넣어 점검해요 (`--yes` 필요, 약 $0.1) |
| `npm run capture` | README 화면을 다시 찍어요 (설치된 Chrome 사용, 크레딧 안 씀) |
| `npm run qa` | 앱을 Chrome으로 눌러 보며 QA하고 `docs/qa/<날짜>/`에 결과표·스크린샷을 남겨요 (크레딧 안 씀) |

<details>
<summary><b>환경변수 전체 보기</b></summary>

<br>

| 이름 | 기본값 | 설명 |
|---|---|---|
| `PORT` | `3000` | 서버 포트 |
| `AI_PROVIDER` | (비움) | `anthropic`, `relay`, `mock` 중 하나. 비우면 키가 있을 때 anthropic, 키가 없고 `AI_RELAY_URL`이 있으면 relay, 둘 다 없으면 mock |
| `AI_RELAY_URL` | (비움, Docker 이미지는 Render 주소) | relay일 때 AI 요청을 넘길 서버. 수업 서버처럼 키를 둘 수 없는 곳에서 Render를 거쳐 진짜 Claude 답을 받아요. Render가 답하지 못하면 예시 응답으로 대신 답해요 |
| `ANTHROPIC_API_KEY` | (비움) | Claude API 키. 서버에만 둬요 |
| `AI_MODEL` | `claude-sonnet-5-5` | 쓸 모델. 10주차 측정 뒤 Sonnet 5.5로 정했어요 |
| `AI_FALLBACK_TO_MOCK` | `false` | `true`면 Claude 호출이 실패할 때 예시 응답으로 대신 답해요. 발표 당일 비상용 |
| `AI_DAILY_LIMIT` | `500` | 서버 전체 하루 AI 호출 상한 (비용 보호) |

</details>

<details>
<summary><b>Render에 배포하기</b></summary>

<br>

설정은 [`render.yaml`](render.yaml)에 있어요. Node 버전은 [`.node-version`](.node-version)(22)을 따라요.

1. Render에서 **New → Blueprint**를 누르고 이 레포를 고른 뒤 **Apply**를 눌러요.
2. 배포가 끝나면 `https://<서비스 이름>.onrender.com/ppt`로 발표 페이지가 열려요.
3. `main`에 push하면 다시 배포돼요.

키 없이 배포하면 예시 응답 모드로 떠요. 발표 페이지는 녹화된 답으로 그대로 돌아가요. Claude를 쓰려면 서비스의 **Environment**에 `ANTHROPIC_API_KEY`를 넣어요. 키는 둔 채 크레딧을 막고 싶으면 `AI_PROVIDER=mock`으로 바꿔요. 무료 플랜은 한동안 안 쓰면 잠들어요. 그래서 발표 전에 한 번 미리 열어 두세요.

</details>

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 🖥 화면 안내

<table>
  <tr>
    <td align="center"><img src="docs/images/01-start.png" width="250" alt="시작화면"></td>
    <td align="center"><img src="docs/images/04-mindmap.png" width="250" alt="랜덤 아이디어로 만든 마인드맵"></td>
    <td align="center"><img src="docs/images/06-presenter.png" width="250" alt="발표 모드: 난타에서 읽은 글자를 칠한 화면"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>① 시작화면</b><br>단어 조합 / 랜덤 아이디어</sub></td>
    <td align="center"><sub><b>② 마인드맵</b><br>조각 가지는 주황, 나머지는 흰색</sub></td>
    <td align="center"><sub><b>③ 발표 모드</b><br>난타에서 읽은 글자를 칠해요</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/07-archive.png" width="250" alt="아이디어 보관함 서랍"></td>
    <td align="center"><img src="docs/images/09-dark-start.png" width="250" alt="다크 모드 시작화면"></td>
    <td align="center"><img src="docs/images/08-dark-mindmap.png" width="250" alt="다크 모드 마인드맵"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>④ 보관함</b><br>고정 · 찾기 · 이름 바꾸기 · 지우기</sub></td>
    <td align="center"><sub><b>⑤ 다크 모드</b><br>기기 설정을 따르고, 서랍에서 바꿔요</sub></td>
    <td align="center"><sub><b>⑥ 다크 마인드맵</b><br>PNG도 지금 테마 색으로 나와요</sub></td>
  </tr>
</table>

### 단어 조합 — 공통 주제

1. `단어 조합`을 누르고 분야(음식 개발 · 프로그램 개발 · 공모전 주제)를 골라요. 직접 적어도 돼요.
2. 단어 3개가 나와요. `다시 뽑기`는 0.5초 안에 바뀌는 것이 목표예요.
3. `창조`를 누르면 제목 · 설명 · 단어별 가지가 담긴 아이디어 카드가 와요.

### 랜덤 아이디어 — 팀 기능 "난반사 랜덤"

1. 주제를 적거나 고르면 리트리버가 자판을 두드려요. 발도장이 찍힌 자리가 난타 한 줄이 돼요.
2. AI가 그 한 줄에서 실제 낱말로 읽히는 조각 3개를 찾아요. 예: `ㄱㅠㄹ` → **귤 · 껍질 까기**
3. 서버가 조각이 정말 난타 안에 있는지 다시 대조하고, 조각을 가지로 삼은 마인드맵을 만들어요.

### 가지 넓히기

가지를 누르면 아래에 동작 막대가 떠요.

| 동작 | 하는 일 | AI |
|---|---|:---:|
| 더 뻗기 | 고른 가지 아래에 이어지는 생각 2~3개를 붙여요 | ✅ |
| 엉뚱하게 | 리트리버가 새 난타를 치고, 거기서 읽은 조각 2개를 붙여요 | ✅ |
| 직접 쓰기 | 떠오른 생각을 손으로 적어 새 가지로 붙여요 | – |
| 잇기 | 가지 두 개를 골라 둘을 섞은 새 아이디어를 점선으로 이어요 | ✅ |
| 더보기 | 가지 접기 · 이름 고치기 · 가지 지우기 | – |

<p align="center">
  <img src="docs/images/10-desktop.png" width="820" alt="넓은 화면에서 본 마인드맵">
  <br>
  <sub>넓은 화면에서도 같은 화면을 그대로 써요.</sub>
</p>

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 🎤 발표 페이지

서버를 띄우고 http://localhost:3000/ppt (또는 `/slides`)를 열어요. 왼쪽은 슬라이드 13장, 오른쪽은 폰 안에서 도는 **진짜 앱**이에요.

<p align="center">
  <img src="docs/images/11-slides.png" width="820" alt="발표 페이지: 왼쪽 해독 설명 슬라이드, 오른쪽 폰 속 앱이 같은 해독 결과를 보여 주는 화면">
  <br>
  <sub>6번 슬라이드. 왼쪽 설명과 같은 해독을 오른쪽 앱이 발표 모드로 보여 줘요.</sub>
</p>

- **슬라이드를 넘기면 앱도 그 장면으로 가요.** 앱이 실제 버튼을 차례로 눌러서 만들어요. 예를 들어 "가지 넓히기" 장에서는 더 뻗기 → 엉뚱하게 → 잇기를 눌러요.
- **발표 중에 앱을 직접 눌러도 돼요.** 다음 슬라이드로 넘기면 그 장면을 처음부터 다시 틀어요.
- **녹화 답**(기본)은 Sonnet 5.5가 실제로 낸 답(`public/data/demo-answers.json`)을 써요. 녹화에 없는 요청은 서버에 `x-bb-ai: mock`을 붙여 예시 응답으로 받아요. 그래서 키가 있어도 크레딧이 들지 않아요.
- **실제 AI**로 바꾸면 서버가 평소처럼 답해요. 키가 있으면 진짜 Claude를 불러요.
- 앱 화면은 저장소를 `bb.demo.v1.*`로 따로 써서 내 보관함 · 대화를 건드리지 않아요.

| 키 | 하는 일 |
|---|---|
| `→` · `PageDown` · `Space` | 다음 슬라이드 |
| `←` · `PageUp` | 이전 슬라이드 |
| `Home` · `End` | 처음 · 끝 |
| `F` | 전체 화면 |
| `R` | 지금 장면을 처음부터 다시 |

> [!TIP]
> 발표 리모컨은 보통 `PageUp` · `PageDown`을 보내요. 앱 화면을 누른 뒤에도 이 두 키는 늘 슬라이드를 넘겨요. 화살표 키는 앱에서 글을 쓰거나 마인드맵을 움직이는 중이면 앱이 받아요.

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 🧭 동작 원리

화면은 빌드 없이 ES 모듈로 바로 돌아요. 서버는 정적 파일을 주고 `/api`로 Claude를 대신 불러 줘요. **API 키는 서버 밖으로 나가지 않아요.**

```mermaid
flowchart LR
  subgraph Browser["브라우저 · 빌드 없음"]
    direction TB
    Main["js/main<br/>단어 조합 (공통 주제)"]
    Team["js/team<br/>난반사 랜덤 · 마인드맵 · 보관함"]
    App["js/app.js<br/>두 기능이 만나는 곳"]
    LS[("localStorage<br/>bb.v1.*")]
    Main --> App
    Team --> App
    App <--> LS
  end
  subgraph Server["Express 5 서버"]
    direction TB
    Routes["routes<br/>입력 검증 · 요청 제한"]
    Provider["ai/anthropic<br/>프롬프트 · 구조화 출력"]
    Normalize["ai/normalize<br/>서버 재검증"]
    Routes --> Provider --> Normalize
  end
  App -- "/api/*" --> Routes
  Provider -- "API 키는 여기서만" --> Claude["Claude Sonnet 5.5"]
```

난반사 랜덤 한 번은 이렇게 흘러가요.

```mermaid
sequenceDiagram
  autonumber
  participant U as 사용자
  participant B as 브라우저
  participant S as 서버
  participant C as Claude
  U->>B: 주제 "프로그램 개발"
  B->>B: 난타 한 줄 만들기 (makeMash)
  Note over B: 리트리버가 자판을 두드리는 로딩
  B->>S: POST /api/ideas/random
  S->>C: 해독 프롬프트 + 구조화 출력 형식
  C-->>S: 조각 3개 · 아이디어 · 가지
  S->>S: 조각이 난타 안에 있는지 대조 (verified)
  S-->>B: 아이디어 · 조각 · meta
  B->>B: SVG 마인드맵 그리기
```

| 부분 | 파일 | 맡은 일 |
|---|---|---|
| AI 연결 | `server/ai/anthropic.js` | `messages.create` + zod 구조화 출력, 시스템 프롬프트 캐시, 15초 제한(해독은 25초), 거절 · 이상한 답 처리 |
| 프롬프트 | `server/ai/prompts/` | 창조 · 해독 · 더 뻗기 · 엉뚱하게 · 잇기. 버전을 `meta.promptVersion`으로 남겨요 |
| 서버 재검증 | `server/ai/normalize.js` | 길이 자르기, 없는 아이콘 바꾸기, 겹친 가지 빼기, 단어와 가지 짝 맞추기 |
| 요청 제한 | `server/lib/rateLimit.js` | IP마다 1분에 20번, 서버 전체 하루 상한. 사용자가 떠나면 AI 호출도 멈춰요 |
| 난타 | `shared/mash.js` | 난타 만들기 · 대조 · 글자 위치 찾기. 서버와 화면이 같이 써요 |
| 마인드맵 | `public/js/team/mindmap/` | 트리 모델 · 빈자리 배치 · 이동/확대 계산 · SVG 그리기 · 넓히기 동작 · PNG |
| 보관 · 공유 | `public/js/team/archive.js` · `share.js` | localStorage 보관함, `#s=` 압축 링크 (deflate-raw + base64url) |
| 발표 페이지 | `public/slides/` · `public/js/demo/` | 슬라이드, 녹화 답 찾기, 장면을 버튼 눌러 틀기 (`?demo=1`일 때만 불러와요) |

> [!NOTE]
> **메인 / 팀 나누기 규칙** — `js/main/`은 `js/team/`을 import하지 않아요. 두 기능은 `js/app.js`에서만 만나고, 테스트가 이 규칙을 검사해요.

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 🧪 테스트

```bash
npm test
```

`node:test`로 **129개**가 돌아요. 실제 API는 부르지 않아요.

| 파일 | 개수 | 확인하는 것 |
|---|---:|---|
| `ai.test.js` | 27 | Claude 요청 모양(effort · 캐시 위치), 거절 · 다시 묻기 · 에러 코드, 서버 재검증 · 단어와 가지 짝, 난타 검사 |
| `routes.test.js` | 13 | `/api` 주소별 응답 · 입력 검증, 요청 제한, 연결이 끊기면 AI 호출 취소, `x-bb-ai: mock` |
| `demo.test.js` | 11 | 발표 페이지: 녹화 답 찾기 · 녹화 단어와 난타 · 보관함 장면 · 장면 이어 틀기 |
| `flows.test.js` | 11 | 창조 · 랜덤 아이디어 흐름(성공 · 실패 · 멈춤), AI 요청 하나씩 |
| `archive.test.js` | 10 | 보관함 100개 정리, 공유 링크 왕복 · 잘린 링크 거부, 대화 되살리기, 발표 모드 글자 위치 |
| `mindmap.test.js` | 10 | 트리 모델, 글자 줄바꿈 · 카드 크기, 화면 맞추기 · 확대 · 두 손가락 |
| `mapedit.test.js` | 9 | 가지 붙이기 · 잇기 · 지우기 · 접기, 새 가지 빈자리 배치 |
| `server.test.js` | 11 | 보안 헤더 · 에러 봉투 · 본문 크기 제한, 브라우저 파일에 키가 없는지, 메인 → 팀 import 금지, 발표 페이지 |
| `combo.test.js` | 8 | 분야 고르기 · 단어 카드 · 다시 뽑기 (1000번 뽑아도 0.5초 안) |
| `words.test.js` | 7 | 단어 풀 형식, 겹치지 않게 뽑기 |
| `config.test.js` | 6 | 키 유무에 따른 AI 고르기, 이상한 설정값 |
| `mock-provider.test.js` | 6 | 예시 응답의 모양 · 멈추기 |

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 📸 실제 테스트

2026년 10월 17일에 Claude를 실제로 불러 응답 시간과 품질을 쟀어요. 원본 표와 나온 아이디어는 [`scripts/results/`](scripts/results/)에 있어요.

### 모델 고르기 — 작업마다 10번

| 모델 | 작업 | p50 | p90 | 5초 이하 | 조각 대조 | 1회 비용 |
|---|---|---:|---:|---:|---:|---:|
| Haiku 5.5 | 창조 | 3.3초 | 4.7초 | 10/10 | – | $0.0002 |
| Haiku 5.5 | 해독 | 12.1초 | 14.6초 | 0/10 | 100% | $0.0013 |
| **Sonnet 5.5** | **창조** | **4.6초** | **5.4초** | **8/10** | – | **$0.0047** |
| **Sonnet 5.5** | **해독** | **9.8초** | **13.5초** | **0/10** | **100%** | **$0.0114** |
| Opus 5.5 | 창조 | 7.0초 | 8.4초 | 0/10 | – | $0.0090 |
| Opus 5.5 | 해독 | 11.6초 | 14.5초 | 0/10 | 100% | $0.0177 |

품질은 Sonnet ≈ Opus > Haiku였어요. Haiku는 "A, B, C로 만든 ○○ 키트"처럼 단어를 늘어놓은 답이 많았고, 제목이 잘린 답이 10개 중 4개였어요. 그래서 **Sonnet 5.5**로 정했어요.

### 가지 넓히기 — Sonnet 5.5, 작업마다 3번

| 작업 | p50 | 최대 | 확인한 것 |
|---|---:|---:|---|
| 더 뻗기 | 2.7초 | 5.2초 | 이미 있던 가지와 겹치지 않는지 |
| 엉뚱하게 | 2.5초 | 3.0초 | 조각이 난타 안에 있는지 (100%), 실제 낱말로 읽었는지 |
| 잇기 | 3.6초 | 4.2초 | 두 가지를 다 살린 새 아이디어인지 |

### 한 번 따라가 보기

위 스크린샷은 이 흐름을 그대로 녹화한 거예요.

| 단계 | 넣은 것 | Sonnet 5.5가 낸 답 |
|---|---|---|
| 창조 | 음식 개발 · 고구마 · 바닐라 · 김치 | 김치 국물 소스를 곁들인 바닐라 군고구마 아이스크림 |
| 해독 | 프로그램 개발 · `.ㅇㅐ,ㅁㅎㅓㅅㄱㅣㅍ,ㄱㅠㄹㅛㅊ,.ㅂㅛㄷㅍ` | `ㅇㅐ` 애 · 애완동물 / `ㄱㅠㄹ` 귤 · 껍질 까기 / `ㅁㅎㅓ` 머 · 뭐? → **코드 오류를 귤처럼 한 겹씩 까서 설명해 주는 디버깅 도우미** |
| 더 뻗기 | 귤 · 껍질 까기 | 겹겹이 벗겨지는 애니메이션 / 오류 깊이 표시 게이지 / 스택트레이스 껍질 변환 |
| 엉뚱하게 | 귤 · 껍질 까기 + 새 난타 | `ㅂㅓㅅ` 벚 · 꽃잎처럼 날리는 오류 / `ㅍㅏㅊ` 파 · 눈물 나는 오류 양파링 |
| 잇기 | 귤 · 껍질 까기 × 애 · 애완동물 | 귤냥이 껍질 디버거 |

### 고친 것과 다시 확인한 것

| 찾은 문제 | 고친 방법 | 다시 불러 본 결과 |
|---|---|---|
| 단어와 가지 짝이 가끔 뒤바뀜 | 출력 형식을 `word1 · word2 · word3` 슬롯으로 바꾸고 서버에서 짝 맞추기 | 짝 맞음 9/9 |
| 긴 라벨 하나 때문에 답 전체가 실패할 수 있음 | 출력 형식에서 길이 제한을 빼고 서버에서 자르기 | 실패 0 |
| 난타를 억지 소리로 읽음 (`ㅋㅛㅂㅡ` → 쿄브) | 해독 · 엉뚱하게 프롬프트에 "실제 낱말로 읽기" 규칙 추가 (`ㅋㅛㅂㅡ` → 큐브) | 실제 낱말 9/9 (해독), 6/6 (엉뚱하게) |

> [!NOTE]
> 해독은 아직 5초 목표를 못 맞춰요. 기다리는 동안 리트리버가 자판을 두드리고, 답이 오면 찾은 조각이 하나씩 나타나서 기다림을 메워요.

<details>
<summary><b>직접 재 보기</b></summary>

<br>

실제 API를 부르므로 돈이 들어요. `--yes` 없이 돌리면 예상 비용만 보여 줘요.

```bash
npm run measure -- --models claude-sonnet-5-5 --tasks combo,decode --runs 10
```

```bash
npm run measure -- --models claude-sonnet-5-5 --tasks combo,decode --runs 10 --yes
```

`--tasks`에는 `combo,decode,grow,wild,bridge`를 쓸 수 있어요. 결과는 `scripts/results/`에 `.md`와 `.json`으로 남아요.

</details>

> [!TIP]
> 화면을 고친 뒤 README 스크린샷을 다시 찍으려면 `npm run capture`를 돌려요. 녹화된 답을 쓰므로 키도 크레딧도 필요 없어요.

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## ☁️ 수업 배포 실습 (프로젝트관리지원기술 10~14주차)

### 왜 이렇게 하나 — AI를 안전하게 쓰고 있다는 증거

AI는 코드를 빠르게, 많이 만들어요. 그만큼 **이미 잘 돌던 기능을 모르게 망가뜨린 코드**도 빠르게 나와요. 사람이 매번 전부 다시 확인할 수는 없으니, **기계가 정해진 검사를 매번 돌리고, 통과한 것만 자동으로 배포**되게 길을 막아 둬요. 이게 CI/CD예요.

회사에는 이미 돌아가는 서비스가 있고, 새로 들어온 사람에게 기대하는 건 **새 기능을 빨리 만드는 것보다 지금 서비스를 망가뜨리지 않고 바꾸는 것**이에요. 이 실습은 "AI로 만들되, 망가진 코드가 사용자에게 가지 않게 막아 두었다"를 직접 보여 주는 과정이에요.

이 저장소에서 망가진 코드를 막는 관문은 다섯 겹이에요.

| 관문 | 막는 것 | 어디 |
|---|---|---|
| ① PR 검사 | 테스트 138개 중 하나라도 실패하면 합치기 전에 빨간불 | `Dev Test`, `Test Node.js API` |
| ② 테스트 통과 후에만 이미지 | 실패한 코드는 이미지 자체가 안 만들어짐 | `needs: test` |
| ③ dev 먼저 | main(진짜 배포) 전에 수업 dev 서버에서 먼저 돌려 봄 | `dev-registry.yaml` |
| ④ 배포 서버의 health 관문 | 새 앱이 `/common/health`에 ok·up을 못 주면 이전 앱으로 자동 되돌림 | 수업 배포 서버, k8s readiness |
| ⑤ 끊김 없는 교체 | 새 Pod가 준비된 뒤에야 기존 Pod를 끔. 되돌리기는 커밋 되돌리기 | k8s `maxUnavailable: 0`, Argo CD |

실제로 막힌 기록: 2026-11-25 첫 dev 배포([실행 45529108890](https://github.com/konga22/idea-wheels/actions/runs/45529108890))가 이미지 단계에서 실패하자 그 뒤 배포 단계는 실행되지 않았고, team1 서버는 이전 앱 그대로 정상이었어요.

14주차에는 초록불 안을 열어 봐요. 모든 실행의 Summary에 `SUCCESS/FAILURE | 전체 | 통과 | 실패` 표가 뜨고, 아티팩트 `test-report`로 HTML 리포트를 받아요. 일부러 health 코드를 틀리게 바꾼 PR은 138개 중 1개가 실패했고 배포 단계는 건너뛰었어요. Locust로 team1 dev에 30명까지 부하를 줘도 실패 0, 95%ile 220ms였어요. 자세한 내용은 [docs/CLASSROOM_DEPLOYMENT.md](docs/CLASSROOM_DEPLOYMENT.md)의 5-8을 보세요.

> [!IMPORTANT]
> 초록불은 "정해 둔 검사를 통과했다"는 뜻이지 "코드가 맞다"는 뜻이 아니에요. 테스트를 끄거나(`-x test`, `|| true`) 테스트가 아무것도 확인하지 않으면 관문이 사라져요. 그래서 **테스트와 워크플로 파일은 사람이 검토**해요. 교수님 예제에는 스타일 검사(lint)도 있지만 이 저장소는 아직 테스트만 돌려요.

### 새 기능은 TDD로 — 관문이 기능과 함께 자라게

**TDD = Test-Driven Development, 테스트 주도 개발.** 코드보다 **테스트를 먼저** 써요.

| 단계 | 하는 일 | 확인 |
|---|---|---|
| 🔴 Red | 원하는 동작을 테스트로 먼저 적고, **실패하는 것을 직접 확인** | `node --test tests/<파일>.test.js` 가 실패 |
| 🟢 Green | 그 테스트를 통과할 **최소한의 코드**만 작성 (AI에게 맡겨도 됨) | 새 테스트 통과 + `npm test` 전체 통과 |
| 🔵 Refactor | 통과를 유지한 채 중복·이름 정리 | `npm test` 다시 전체 통과 |

- **CI/CD와 이어지는 이유**: 파이프라인이 막을 수 있는 건 테스트가 있는 동작뿐이에요. TDD로 기능마다 테스트가 먼저 생기면, 그 기능도 다음부터는 관문이 지켜 줘요. 기존 테스트 138개는 이미 만든 기능을 지키고, 새 테스트는 새 기능을 지켜요.
- **AI와 같이 할 때**: 사람이 3주차 수용 기준(어떤 상황에서 / 무엇을 하면 / 무엇이 일어난다)을 테스트로 쓰고 Red를 확인한 뒤, AI에게 "이 테스트를 통과시키되 다른 테스트는 깨지 말 것"이라고 맡겨요. AI가 테스트를 고치거나 지워서 초록불을 만들지 않았는지는 사람이 diff로 봐요.
- **솔직한 현재 상태**: 이번 수업 배포 작업(`/common/health`, `/common/deploy-demo`, 상대 경로)은 테스트를 함께 추가했지만 **Red를 먼저 확인한 TDD는 아니었어요.** 교수님 기준대로, 이미 통과하는 테스트를 나중에 붙여 놓고 TDD라고 하지 않아요. 다음 기능부터 위 순서로 하고, PR 설명에 Red(실패 결과)와 Green(통과 결과)을 같이 남겨요.
- 참고: 교수님 실습 저장소의 [TDD 가이드](https://github.com/MinQDU014/idea-support-server/blob/main/docs/TDD_GUIDE.md)와 [실제 Red → Green → Refactor 기록](https://github.com/MinQDU014/idea-support-server/blob/main/docs/TESTING_AND_DEMO.md)

### 따라 하기

같은 앱을 수업 서버 두 곳에 올려요. **dev에서 먼저 확인하고, main에서 진짜로 배포**하는 순서예요.

| 주차 | 브랜치 | 흐름 | 확인 |
|---|---|---|---|
| 10 | `main` | 테스트 → 이미지 → `docker.minq.live/team1` (`main` 태그, 12주차까지는 ECR) | Actions **Build and Push Image** |
| 11 | `dev` | 테스트 → 수업 Registry → 배포 창구가 team1 앱 교체 → health | https://daelim.minq.live/team1/ |
| 12 | `main` | 이미지 업로드 → digest 자동 커밋 → Argo CD `classroom-team1` → classroom-main team1 무중단 교체 | Lens · Argo CD |

처음 하는 사람은 이 순서대로 따라 하면 돼요.

1. 교수님께 팀별 값(Registry 계정, 배포 토큰, AWS 조회 키)을 받아 GitHub Secrets(`REGISTRY_USER`, `REGISTRY_PASSWORD`)·Environment `dev`·내 PC에 넣기
2. 작업 브랜치 → **dev로 PR** → Merge → team1 dev 주소에서 확인
3. **dev → main PR** → Merge → 이미지 업로드와 `deploy: team1 image …` 자동 커밋 확인
4. (처음 한 번) Lens로 main 클러스터(`https://k8s.minq.live`) 연결, Argo CD에 `classroom-team1` 프로젝트·저장소·Application 만들기
5. `DEPLOY_DEMO_VERSION`을 올려 다시 배포하고 [`scripts/classroom/watch-rollout.ps1`](scripts/classroom/watch-rollout.ps1)로 Pod 1 → 2 → 1 교체 기록

준비물·화면별 클릭 순서·막히는 곳은 **[docs/CLASSROOM_DEPLOYMENT.md](docs/CLASSROOM_DEPLOYMENT.md)** 에 모두 있어요.

> [!WARNING]
> **2026-12-03 긴급 변경**: 수업 main 서버가 AWS EKS에서 학교 서버(`https://k8s.minq.live`)로 옮겨지고 ECR이 없어졌어요. main 이미지는 이제 dev와 같은 창고 `docker.minq.live/team1/idea-support-server`에 `main` 태그로 올라가요. 저장소 시크릿 `REGISTRY_USER`, `REGISTRY_PASSWORD`가 있어야 해요. 자세한 내용은 [가이드 0-1](docs/CLASSROOM_DEPLOYMENT.md#0-1-2026-12-03-긴급-변경--수업-서버가-aws에서-학교-서버로).

> [!NOTE]
> 2026-11-25 `team1-v1` → `team1-v2` 교체에서 새 Pod가 Ready가 된 뒤 10초 후 기존 Pod가 내려갔고, Service의 Ready 연결 대상은 1 → 2 → 1로 한 번도 0이 되지 않았어요.

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 🚧 아직 못 한 것

- [ ] Render 배포 (6단계)
- [ ] 해독 응답 5초 이하 — 지금 Sonnet p50 약 10초
- [ ] PNG 안에 웹폰트 넣기 — 지금은 기기 기본 글꼴로 그려져요
- [ ] 최종 발표 리허설

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 🩺 문제 해결

<details>
<summary><b>화면에 "예시 응답 모드"가 떠요</b></summary>

<br>

키를 찾지 못했거나 `AI_PROVIDER=mock`이에요. `.env`에 `ANTHROPIC_API_KEY`가 있는지, `npm run dev:mock`(포트 3001)으로 띄운 건 아닌지 확인해 주세요. 키를 넣은 뒤에는 서버를 다시 띄워야 해요.

</details>

<details>
<summary><b>"잠깐 쉬었다가 다시 해 주세요" / "오늘 쓸 수 있는 횟수를 다 썼어요"</b></summary>

<br>

요청 제한이에요. IP마다 1분에 20번(`RATE_LIMITED`), 서버 전체로 하루 `AI_DAILY_LIMIT`번(`DAILY_LIMIT`, 기본 500)까지 불러요. 리허설이 많은 날에는 `npm run dev:mock`을 쓰면 상한을 아낄 수 있어요.

</details>

<details>
<summary><b>"AI에 연결하지 못했어요" / "AI 답이 늦어지고 있어요"</b></summary>

<br>

Claude 호출이 실패했거나 15초(해독은 25초)를 넘겼어요(`AI_UNAVAILABLE`, `AI_TIMEOUT`). 한 번은 자동으로 다시 해 봐요. 발표 당일처럼 꼭 화면이 나와야 하는 날에는 `AI_FALLBACK_TO_MOCK=true`로 두면 실패할 때 예시 응답으로 대신 답해요.

</details>

<details>
<summary><b>"공유 링크를 열지 못했어요"가 떠요</b></summary>

<br>

링크가 중간에 잘렸거나 고쳐진 거예요. 압축을 풀어 본 내용이 맞지 않으면 열지 않아요. 메신저가 긴 주소를 자르지 않았는지, `#s=` 뒤가 끝까지 붙어 있는지 확인해 주세요.

</details>

<details>
<summary><b><code>npm run capture</code>가 Chrome을 못 찾아요</b></summary>

<br>

브라우저를 따로 내려받지 않고 이 컴퓨터에 설치된 Google Chrome을 써요. Chrome을 설치한 뒤 다시 돌려 주세요.

</details>

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 📁 프로젝트 구조

```txt
server/              Express 서버. API 키는 여기서만 써요
  ai/                anthropic(Claude) · mock(예시 응답) · prompts · schemas · normalize(재검증)
  lib/               에러 봉투 · 보안 헤더 · 요청 제한 · AI 호출 공통
  routes/            main.js = /ideas/combo · team.js = /ideas/random · /map/grow · wild · bridge
shared/              서버와 화면이 같이 쓰는 것: icons.js(아이콘) · mash.js(난타)
public/              브라우저로 가는 파일
  css/               tokens(라이트/다크 색) · base · glass · start · chat · retriever · mindmap · archive · slides
  data/              words.json(분야별 단어 풀) · demo-answers.json(녹화된 Sonnet 답)
  js/core/           dom · storage · theme · api · store · chatState · aiGate · session (양쪽 공용)
  js/ui/             화면 틀 · 시작화면 · 채팅 목록 · 입력창 · 결과 카드 · 토스트 (양쪽 공용)
  js/main/           [메인 기능] 단어장 · 단어 뽑기 · 단어 조합 흐름
  js/team/           [팀 기능] 랜덤 아이디어 · 리트리버 · 보관함 · 공유 링크 · 발표 모드
  js/team/mindmap/   [팀 기능] model · layout · viewport · render · gestures · actions · mapControls · export
  js/demo/           발표 페이지의 앱 화면: answers(녹화 답) · scenes(장면) · demo(장면 틀기)
  slides/            발표 페이지 (/slides): content(슬라이드 내용) · slides(넘기기 · 앱 잇기)
scripts/             measure-latency.js(응답 시간 재기) · capture-readme.js(README 화면 찍기)
  results/           실제 측정 결과 (.md · .json)
docs/images/         README 스크린샷
tests/               node:test 129개
```

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 🧱 사용 환경

| 구분 | 사용 |
|---|---|
| 런타임 | Node.js 20.19 이상 (`--env-file-if-exists`, `--watch`) |
| 서버 | Express 5.3.0 |
| AI | `@anthropic-ai/sdk` 0.135.0 · zod 4.6.7 구조화 출력 · Claude Sonnet 5.5 (effort low, 프롬프트 캐시) |
| 화면 | Vanilla HTML · CSS · JS (ES 모듈, 빌드 없음, 프레임워크 없음) |
| 마인드맵 | SVG를 직접 그려요 (라이브러리 없음) |
| 저장 | 브라우저 localStorage (서버 DB 없음) |
| 글꼴 | IBM Plex Sans KR · IBM Plex Mono |
| 테스트 | `node:test` |
| 스크린샷 | playwright-core 1.56.1 + 설치된 Chrome |

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 📝 작업 기록

| 단계 | 주차 | 내용 | 커밋 | 상태 |
|---|---|---|---|---|
| 0. 뼈대 | 7~8 | Express + 정적 파일, 디자인 토큰, mock, 단어 풀, 시작화면 | [`482269b`](https://github.com/konga22/idea-wheels/commit/482269b) | ✅ |
| 1. 메인 흐름 | 9 | 채팅 UI, 분야, 단어 뽑기, 다시 뽑기 | [`48b0fc1`](https://github.com/konga22/idea-wheels/commit/48b0fc1) | ✅ |
| 2. AI 연결 | 10 | Claude 연결, 창조 · 해독 API, 리트리버 로딩, 모델 측정 → Sonnet 5.5 | [`671025a`](https://github.com/konga22/idea-wheels/commit/671025a) | ✅ |
| 3. 마인드맵 보기 | 10~11 | SVG 마인드맵, 이동 · 확대, 채팅 ⇄ 마인드맵 전환 (중간 발표) | [`5b44a41`](https://github.com/konga22/idea-wheels/commit/5b44a41) | ✅ |
| 4. 넓히기 | 12 | 더 뻗기, 엉뚱하게, 직접 쓰기, 잇기, 접기 · 이름 고치기 · 지우기 | [`2832917`](https://github.com/konga22/idea-wheels/commit/2832917) | ✅ |
| 5. 보관 · 공유 | 12~13 | 보관함, 공유 링크, PNG, 발표 모드, 새로고침해도 이어 보기 | [`5934d0c`](https://github.com/konga22/idea-wheels/commit/5934d0c) | ✅ |
| 6. 다듬기 · 배포 | 13~14 | 발표 페이지 ✅, Render 배포, 리허설 (최종 발표) | – | ⏳ |

설계와 결정 기록은 [기술 스펙](.codex/temp/bojobakwi-technical-spec.md)에 있어요.

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 🔐 보안

- API 키는 서버 환경변수에만 둬요. `public/`에 키 모양 글자가 들어가면 테스트가 실패해요.
- 화면에 글을 넣을 때 `innerHTML`을 쓰지 않아요. `js/core/dom.js`의 `h()`로 만들어요.
- CSP가 인라인 스크립트 · 스타일을 막아요. 스타일은 CSS 파일에 쓰거나 `setStyle()`로 넣어요.
- 다른 사이트는 앱을 iframe으로 띄우지 못해요(`frame-ancestors 'self'`). 같은 서버의 발표 페이지만 띄워요.
- `x-bb-ai: mock` 헤더는 예시 응답으로 바꾸기만 해요. 누가 붙여도 비용이 줄 뿐 늘지 않아요.
- AI 답은 그대로 믿지 않아요. 서버가 길이 · 아이콘 · 조각 위치를 다시 확인한 뒤에 보내요.
- **프롬프트 인젝션**은 속지 않게 막는 대신, 속아도 할 수 있는 일이 없게 만들었어요.
  - 입력은 짧게(주제 30자 · 단어 12자) 받고, 난타는 자모만 받아요.
  - 사용자 글은 태그 안에 넣고 `<` `>`를 지워요. 출력은 정해진 JSON만 받고, 서버가 다시 잘라요.
  - 화면에서는 글자로만 보여요. 시스템 프롬프트에는 비밀이 없어요.
  - 출력은 2,500토큰(해독은 생각이 길어서 4,000)까지만 열고, 끊기면 다시 묻지 않아서 "길게 써" 공격으로 비용을 부풀리지 못해요.
  - 실제 Sonnet으로 공격 문장 12개를 점검했어요. 지시를 따른 답은 없었어요. ([`scripts/results/injection-*.md`](scripts/results/))
- 서버에는 아이디어를 저장하지 않아요. 공유 링크의 `#` 뒤는 서버로 보내지지 않아요.

<p align="right"><a href="#top">⬆ 맨 위로</a></p>

## 📄 라이선스

학교 팀 과제로 만든 저장소예요. 따로 라이선스를 정하지 않았어요.

## 🙏 감사

- 공통 주제 **보조바퀴**를 같이 정하고, 같은 주제로 저마다의 팀 기능을 만든 다른 팀들
- 아이디어를 만들어 준 [Claude](https://www.anthropic.com/claude)
- 글꼴 [IBM Plex Sans KR](https://fonts.google.com/specimen/IBM+Plex+Sans+KR)

<div align="center">

<sub>팀 <b>낌꽌혂</b> · 보조바퀴를 달면 엉뚱한 생각도 넘어지지 않아요 🚲</sub>

</div>
