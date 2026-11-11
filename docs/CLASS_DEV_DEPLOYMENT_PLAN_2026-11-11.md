# 수업용 dev 배포 환경 정리와 적용 계획 (2026-11-11)

## 문서의 범위와 출처

이 문서는 2026-11-11에 전달받은 수업 자료의 9절(실습 환경)과 10절(`deploy.yaml`과 `dev-registry.yaml` 비교)을 토대로 작성했다. 수업 자료의 명령은 **이 `idea-wheels` 저장소에 이미 적용된 설정이 아니라 별도 백엔드의 구현 지침**이다. 사용자가 이후 팀 번호를 `team1`로 확인했다. 실제 비밀값은 이 문서에 기록하지 않는다.

현재 저장소는 [`konga22/idea-wheels`](https://github.com/konga22/idea-wheels)이다. 참고 백엔드는 [`MinQDU014/idea-support-server`](https://github.com/MinQDU014/idea-support-server)이다. 2026-11-11 확인 시 참고 저장소의 기본 브랜치 `main`에는 `.github/workflows/deploy.yaml`만 있고, 수업 자료가 설명하는 `dev-registry.yaml`은 아직 없다. 아래의 Jib·Gradle·MySQL 배포 절차는 **참고 백엔드에 맞는 설계**다. `idea-wheels`의 기존 `.github/workflows/deploy.yaml`은 Node.js 테스트를 실행하고, `render.yaml`은 Render의 CI 통과 후 배포를 설정한다.

## 1. 수업 자료가 지정한 인프라

| 항목 | 수업 자료의 값 또는 규칙 |
| --- | --- |
| 실행 서버 | 8GB Lightsail VM 1대, 고정 IP `13.55.177.148` |
| 팀 서비스 | `https://daelim.minq.live/team1/`부터 `/team8/`까지 |
| 강의 예시 | `https://daelim.minq.live/example/` |
| 팀 헬스체크 | `https://daelim.minq.live/teamN/common/health` |
| 팀 Swagger | `https://daelim.minq.live/teamN/swagger-ui/index.html` |
| 이미지 레지스트리 | `docker.minq.live/teamN/idea-support-server` |
| dev 데이터베이스 | `idea_teamN_dev` 형식 |
| main 데이터베이스 | `idea_teamN_main` 형식. 자료상 다음 주부터 사용 |

여기서 `N`은 실제 팀 번호 `1`~`8`로 바꿔야 한다. 강의 예시의 네임스페이스 `team`은 학생 팀의 기본값으로 사용하지 않는다. 자료에 적힌 Lightsail 월 비용과 향후 EKS 요금은 2026-11-10 기준 설명이므로 실제 사용 전 최신 청구 정보로 다시 확인한다.

MySQL, 레지스트리, VM, 향후 EKS는 여러 팀이 공유한다. 학생 작업 범위는 자기 팀 앱이다. 배포나 롤백 시 DB 볼륨을 삭제하지 않는다. 공용 자원의 정리와 백업은 수업 운영자에게 맡긴다.

## 2. PR, push, 수동 실행의 차이

| 상황 | 현재 `idea-wheels` | 수업 자료의 목표 `dev-registry.yaml` |
| --- | --- | --- |
| `main`에 push | Node.js CI 실행, Render 설정상 CI 통과 후 배포 | 기존 `deploy.yaml`에 따라 참고 백엔드는 테스트 후 ECR 업로드 |
| `main` 대상 PR | Node.js CI 실행 | 기존 `deploy.yaml`은 테스트만 실행 |
| `dev`에 push | 현재 `idea-wheels` 워크플로는 실행되지 않음 | 새 워크플로를 추가하면 테스트 → 이미지 게시 → 팀 앱 교체 → 헬스체크 |
| `dev` 대상 PR | 현재 `idea-wheels` 워크플로는 실행되지 않음 | 새 워크플로를 추가하면 테스트만 실행, 배포는 하지 않음 |
| Actions 수동 버튼 | 현재 `idea-wheels` 워크플로에는 없음 | 새 워크플로에 `workflow_dispatch`를 넣으면 사용 가능 |

따라서 **현재 `idea-wheels`가 뜨는 데 PR은 필요하지 않다.** `main`에 직접 push한 뒤 CI가 통과하면 Render가 배포하는 구성이다. 수업 자료의 dev 배포도 완성 후에는 `dev`에 push하면 자동 실행되며, PR에서는 검증만 한다. GitHub UI의 `Run workflow` 버튼은 `workflow_dispatch`가 설정되고 해당 워크플로 파일이 기본 브랜치에도 있어야 나타난다. [GitHub 공식 이벤트 문서](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)를 기준으로 확인했다.

## 3. 수업용 `dev-registry.yaml` 목표 흐름

```text
dev push 또는 수동 실행
    → test: MySQL 8.0 서비스 준비 → JDK 17 → ktlintCheck + test
    → publish: 대상 값 검사 → Jib dev 이미지 게시
    → 팀 배포 API로 이미지 교체 → 외부 /common/health에서 앱과 DB 확인

dev 대상 PR
    → test만 수행
```

구현 위치는 **`idea-support-server/.github/workflows/dev-registry.yaml`**이다. 작업을 시작하려면 해당 저장소에 쓰기 권한과 `dev` 브랜치 운영 방침이 필요하다. `idea-wheels`의 Node.js 워크플로에 이 YAML을 그대로 복사하면 Gradle과 Jib 명령이 없어서 실패한다.

새 워크플로의 주요 구성은 다음과 같다.

1. `push`와 `pull_request`의 대상 브랜치를 `dev`로 지정하고 `workflow_dispatch`를 추가한다. `permissions: contents: read`를 사용한다.
2. `concurrency`를 저장소와 ref별로 묶고 `cancel-in-progress: false`로 설정해 같은 팀 앱 교체가 겹치지 않게 한다.
3. `test` job에 MySQL 8.0 서비스를 두고 health 옵션으로 준비 상태를 확인한다. 20분 제한, JDK 17, `./gradlew ktlintCheck test`를 적용한다.
4. `publish` job은 `needs: test`이고 PR에서는 실행되지 않게 한다. GitHub Environment `dev`의 값만 읽는다.
5. 게시 전에 레지스트리 주소, 실제 팀 네임스페이스, 로그인 값, 배포 URL, 토큰이 비어 있거나 서로 다른 팀을 가리키지 않는지 검사한다. 학생용 설정에서는 `teamN`을 명시적으로 요구하고 강의 예시용 `team`으로 자동 대체하지 않는 것이 안전하다.
6. Jib으로 dev 프로필 이미지를 게시한다. `dev-<전체 커밋 SHA>` 태그와 `latest` 태그를 함께 붙여 최신 버전과 되돌릴 버전을 모두 식별한다.
7. `https://daelim.minq.live/_cd/teamN`에 이미지 주소와 SHA를 담은 JSON을 보내 자기 팀 앱만 교체한다. 성공 응답은 `deployed` 또는 `unchanged`여야 한다.
8. `https://daelim.minq.live/teamN/common/health`를 호출해 HTTP 성공, `status == "ok"`, `database == "up"`을 검사한다. 이미지 주소, SHA, 결과, digest는 Actions 요약에 기록한다. 토큰과 비밀번호는 출력하지 않는다.

## 4. GitHub Environment `dev`에 필요한 값

| 종류 | 이름 | 용도 |
| --- | --- | --- |
| Variable | `DEV_REGISTRY_HOST` | 레지스트리 호스트. 자료의 기본 예시는 `docker.minq.live` |
| Variable | `DEV_REGISTRY_NAMESPACE` | 반드시 배정받은 `team1`~`team8` 중 하나 |
| Variable | `DEV_DEPLOY_URL` | `https://daelim.minq.live/_cd/teamN` |
| Secret | `DEV_REGISTRY_USER` | 레지스트리 사용자 이름 |
| Secret | `DEV_REGISTRY_PASSWORD` | 레지스트리 비밀번호 |
| Secret | `DEV_DEPLOY_TOKEN` | 자기 팀 배포 API의 Bearer 토큰 |

값은 GitHub 저장소의 Settings → Environments → `dev`에 등록한다. `accessKeys.csv`나 실제 비밀번호·토큰을 커밋하지 않는다. 기존 `deploy.yaml`의 `AWS_ACCESS_KEY_ID`와 `AWS_SECRET_ACCESS_KEY`는 ECR 게시용이며 위 dev 레지스트리 값과 용도가 다르다. 사용자가 과거에 “키는 모두 넣었다”고 말했지만, 어느 저장소·Environment에 위 이름으로 등록됐는지는 확인하지 않았다.

## 5. `idea-wheels`에 그대로 적용할 수 없는 지점

| 수업 자료의 전제 | 현재 `idea-wheels` | 적용하려면 필요한 일 |
| --- | --- | --- |
| Kotlin/JDK 17/Gradle/Jib | Node.js 22/Express/npm | Node 이미지 빌드 방식(Dockerfile 또는 별도 빌더)을 정하고 `npm ci`, `npm test`를 사용 |
| `/common/health`가 DB까지 검사 | `/api/health`가 서버/provider/model을 표시 | 수업 배포 API가 `/api/health`를 허용하는지 확인하거나 경로 어댑터를 설계. 현재 응답으로 DB `up`을 증명할 수 없음 |
| `docker.minq.live/teamN/idea-support-server` | Render가 Git 저장소에서 직접 빌드 | 강사가 Node 앱을 받을 레지스트리 경로와 팀 배포 API의 이미지 허용 규칙을 확인 |
| 팀별 MySQL dev DB | 현재 앱은 MySQL을 사용하지 않음 | 필요 없는 DB 검사와 계정 설정을 복사하지 않음 |
| Gemini 기반 백엔드 | Anthropic Claude 기반 앱 | 공급자 키와 AI 실행 설정을 서로 혼동하지 않음 |

`idea-wheels`를 실제로 Lightsail 수업 환경으로 옮기는 작업은 위 계약이 정해진 뒤 별도로 구현·검증해야 한다. 현재 Render 배포는 유지되고 있으며, 이 문서는 운영 대상을 바꾸지 않는다. 반대로 수업 목표가 `idea-support-server`만의 dev 배포라면 그 저장소에 워크플로를 추가해야 한다. 두 프로젝트를 하나의 배포 작업으로 취급하지 않는다.

## 6. 실행 전 확인과 완료 기준

실행 전 확인 항목은 **대상 저장소**, 배정된 **팀 번호**, `dev` 브랜치 사용 여부, GitHub Environment `dev`의 값 등록 여부, 강사 배포 API가 허용하는 **이미지 이름·헬스 경로**다. 이후 대화에서 대상은 학생 포크 `konga22/idea-support-server`, 팀 번호는 `team1`로 확정했고 아래 결과까지 검증했다.

`idea-support-server` 배포를 구현한다면 완료 기준은 다음과 같다.

- `dev` 대상 PR에서는 테스트가 성공하고 게시·배포 job은 실행되지 않는다.
- `dev` push에서는 테스트, 이미지 두 태그 게시, 팀 앱 교체, 외부 헬스체크가 모두 성공한다.
- 실패 시 멈춘 단계와 원인이 Actions 로그에 드러나고, 토큰·비밀번호는 로그와 저장소에 없다.
- 배포 결과의 SHA와 digest를 기록해 롤백 후보를 찾을 수 있다. 롤백 과정에서 DB 볼륨은 유지한다.

상태 확인 주소가 503 또는 `database != "up"`이면 앱 이미지가 올라간 것과 별개로 팀 DB 설정을 점검해야 한다. 배포 API가 401을 반환하면 `DEV_DEPLOY_TOKEN`, 레지스트리 로그인이 실패하면 `DEV_REGISTRY_USER`/`DEV_REGISTRY_PASSWORD`, 대상 검사가 실패하면 팀 번호와 URL을 각각 확인한다. 공유 VM·DB·레지스트리 자체를 조작해야 하는 문제는 수업 운영자에게 전달한다.

## 7. team1 실습 완료 기록

교수님 저장소에 직접 쓸 권한이 없어 [`konga22/idea-support-server`](https://github.com/konga22/idea-support-server) 포크에서 진행했다. `dev` Environment에 팀1 Variable과 Secret을 등록하고, 워크플로가 `team1` 이외의 대상에 게시·배포하지 않도록 검사했다. [PR #1](https://github.com/konga22/idea-support-server/pull/1)에서 테스트가 통과했고 게시 job은 건너뛰었다. PR을 `dev`에 반영한 뒤 [배포 실행 42954365300](https://github.com/konga22/idea-support-server/actions/runs/42954365300)에서 테스트, team1 이미지 게시, 앱 교체, 헬스체크가 모두 성공했다.

2026-11-11 12:46 KST에 `GET https://daelim.minq.live/team1/common/health`를 별도로 호출해 HTTP 200, `status: ok`, `database: up`, `seedReady: true`, `aiMode: mock`을 확인했다. 실제 Gemini 생성은 별도 검증 대상이다. Secret 값은 코드와 문서에 포함하지 않았다. 구체적인 설정과 결과는 포크의 [`docs/TEAM1_DEV_DEPLOYMENT.md`](https://github.com/konga22/idea-support-server/blob/dev/docs/TEAM1_DEV_DEPLOYMENT.md)에 기록했다. `idea-wheels` 자체의 Render 배포는 이 실습에서 변경하지 않았다.
