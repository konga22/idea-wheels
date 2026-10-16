# 보조바퀴

단어를 뽑아 섞거나 주제만 적으면, 엉뚱한 아이디어를 마인드맵으로 넓혀 주는 발상 도구.

- **메인 기능 (공통 주제)**: 카테고리 → 단어 3개 뽑기 → 다시 뽑기 → 창조(AI)
- **팀 기능 (낌꽌혂)**: 랜덤 아이디어(난반사 랜덤), 마인드맵, 넓히기, 보관함, 발표 모드

설계는 [기술 스펙](.codex/temp/bojobakwi-technical-spec.md)에 있다.

## 실행

Node.js 20.19 이상이 필요하다.

```bash
npm install
```

```bash
npm run dev
```

브라우저에서 http://localhost:3000 을 연다. 파일을 고치면 서버가 알아서 다시 뜬다.

키가 있어도 크레딧을 쓰지 않고 예시 응답으로 띄우려면(발표 리허설 · 화면 작업) 아래 명령을 쓴다. http://localhost:3001 에서 뜬다.

```bash
npm run dev:mock
```

API 키가 없으면 **예시 응답 모드(mock)** 로 뜬다. 시작화면 인사말 위에 `예시 응답 모드` 표시가 보이고, 결과 카드에도 `예시 응답`이 붙는다. Claude에 연결하려면 `.env.example`을 `.env`로 복사하고 `ANTHROPIC_API_KEY`를 채운 뒤 서버를 다시 띄운다. 터미널에 `(AI: anthropic claude-opus-5-5)`가 보이면 연결된 것이다.

```bash
cp .env.example .env
```

## 테스트

```bash
npm test
```

`node:test`로 돈다. 단어 풀, 단어 뽑기, 서버 응답·에러 봉투·보안 헤더, 예시 응답 형식, 설정 읽기를 확인한다.

## 폴더

```txt
server/            Express 서버. API 키는 여기서만 쓴다.
  ai/              AI 연결: anthropic(Claude) · mock(예시 응답) · prompts · schemas · normalize(재검증)
  lib/             에러 봉투, 요청 id, 보안 헤더, 요청 제한, AI 호출 공통
  routes/          /api 주소 (main.js = 메인: /ideas/combo, team.js = 팀: /ideas/random · /map/grow · wild · bridge)
shared/            서버와 화면이 같이 쓰는 것: icons.js(아이콘), mash.js(난타)
public/            브라우저로 가는 파일
  css/             tokens(라이트/다크 색) · base · glass · start · chat · retriever · mindmap · archive
  data/words.json  카테고리별 단어 풀
  js/core/         dom, storage, theme, api, store, chatState, aiGate(AI 요청 하나씩 · 멈추기), session(자동 저장) (양쪽 공용)
  js/ui/           화면 틀, 시작화면, 채팅 목록, 입력창, 결과 카드, 토스트 (양쪽 공용)
  js/main/         [메인 기능] 단어장, 단어 뽑기, 단어 조합 · 창조 흐름
  js/team/         [팀 기능] 랜덤 아이디어(난타 · 리트리버 로딩) · 보관함(archive · keeper · archiveDrawer) · 공유 링크(share) · 발표 모드(presenter)
  js/team/mindmap/ [팀 기능] 마인드맵: model(트리) · layout(크기 · 빈자리) · viewport(이동·확대 계산) · render(SVG)
                   · gestures · actions(넓히기) · mapControls(아래 막대) · export(PNG) · mapView
scripts/           measure-latency.js (모델별 응답 시간 재기)
tests/             node:test
```

**메인 / 팀 나누기 규칙**: `js/main/`은 `js/team/`을 import하지 않는다. 두 기능은 `js/app.js`에서만 만난다. 테스트가 이 규칙을 검사한다.

## 보안 규칙

- API 키는 서버 환경변수(`.env`, 배포 때는 Render 환경변수)에만 둔다. `public/`에 키가 들어가면 테스트가 실패한다.
- 화면에 글을 넣을 때 `innerHTML`을 쓰지 않는다. `js/core/dom.js`의 `h()`로 만든다.
- CSP가 인라인 스크립트·스타일을 막는다. 스타일은 CSS 파일에 쓰거나 `setStyle()`로 넣는다.

## 진행 단계

| 단계 | 주차 | 내용 | 상태 |
|---|---|---|---|
| 0. 뼈대 | 7~8 | Express + 정적 파일, 디자인 토큰, mock, 단어 풀, 시작화면 | 완료 |
| 1. 메인 흐름 (AI 없이) | 9 | 채팅 UI, 카테고리, 단어 뽑기, 다시 뽑기 | 완료 |
| 2. AI 연결 | 10 | Claude provider, 창조 · 랜덤 아이디어 API, 리트리버 로딩, 모델 확정 | 완료 (Sonnet 5.5) |
| 3. 마인드맵 보기 | 10~11 | SVG 마인드맵, 확대·이동, 채팅 ⇄ 마인드맵 전환 (중간 발표) | 완료 |
| 4. 넓히기 | 12 | 더 뻗기, 엉뚱하게, 직접 쓰기, 잇기, 접기 · 이름 고치기 · 지우기 | 완료 |
| 5. 보관 · 공유 | 12~13 | 보관함, 공유 링크, PNG, 발표 모드, 새로고침해도 이어 보기 | 완료 |
| 6. 다듬기 · 배포 | 13~14 | Render 배포, 측정 스크립트, 리허설 (최종 발표) | |

## 다시 뽑기 속도 재기

목표는 0.5초 이하다. 다시 뽑기를 누를 때마다 버튼을 누른 순간부터 화면에 반영될 때까지 걸린 시간이 `bb:reroll`로 남는다. 개발자 도구 콘솔에서 본다.

```js
performance.getEntriesByName('bb:reroll').map((e) => e.duration)
```

## 모델별 응답 시간 재기

목표는 창조 · 랜덤 아이디어 5초 이하(10번 중 9번)다. 실제 API를 부르므로 돈이 든다. `--yes` 없이 돌리면 예상 비용만 보여 준다.

```bash
npm run measure -- --models claude-opus-5-5,claude-sonnet-5-5,claude-haiku-5-5 --runs 10
```

```bash
npm run measure -- --models claude-opus-5-5,claude-sonnet-5-5,claude-haiku-5-5 --runs 10 --yes
```

모델은 `.env`의 `AI_MODEL` 하나로 바꾼다.

## 저장 · 공유

- 서버에 아무것도 저장하지 않는다. 모두 브라우저 localStorage(`bb.v1.*`)에 있다.
  - `bb.v1.current` 지금 대화와 마인드맵 (자동 저장, 새로고침해도 이어진다)
  - `bb.v1.index`, `bb.v1.idea.<id>` 보관함 (최대 100개, 넘으면 고정하지 않은 가장 오래된 것부터 지운다)
  - `bb.v1.settings` 테마 · 발표 모드
- 공유 링크는 마인드맵을 압축해 주소 뒤 `#s=`에 담는다. `#` 뒤는 서버로 보내지지 않는다. 받는 쪽은 보기 전용으로 열리고, "내 보관함에 담기"로 자기 것으로 만든다.
- 발표 모드는 보관함 서랍의 스위치, 또는 주소에 `?presenter=1`을 붙여 켠다.
