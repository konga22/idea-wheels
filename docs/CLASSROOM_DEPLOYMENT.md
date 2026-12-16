# 수업 배포 실습 가이드 (프로젝트관리지원기술 10~14주차, team1)

보조바퀴를 수업 서버에 올리는 전 과정을 **처음 보는 사람이 그대로 따라 할 수 있게** 적은 문서예요.
2026-11-25에 team1이 실제로 끝까지 해 본 순서와 결과, 막혔던 곳을 그대로 담았어요.

> **2026-12-03 긴급 변경**: 수업 main 서버가 AWS에서 학교 서버로 옮겨졌어요. 바뀐 점은 [0-1](#0-1-2026-12-03-긴급-변경--수업-서버가-aws에서-학교-서버로)에 모았어요.

> 비밀값(키·토큰·비밀번호)은 이 문서에 하나도 적지 않아요. 값은 교수님께 받아 GitHub·Argo CD·내 PC에만 넣어요.

---

## 이 실습이 보여 주려는 것

교수님 설명을 한 줄로 줄이면 **"AI라는 도구를 안전하게 쓰고 있다"를 보여 주는 실습**이에요.

1. **문제**: AI가 코드를 빨리, 많이 만들면서 이전에 잘 되던 기능을 모르게 망가뜨린 코드도 빨리 나와요. AI 코드는 매끈해서 눈으로 읽어서는 잘 안 잡히고, 사람이 매번 전부 다시 확인할 수도 없어요.
2. **해결**: 검사를 사람의 기억에 맡기지 않고 **기계가 매번** 해요.
   - CI: 코드를 합칠 때마다 깨끗한 컴퓨터에서 테스트를 돌리고, 실패하면 막아요.
   - CD: 테스트를 통과한 코드만 이미지가 되고, 그 이미지만 서버에 자동으로 올라가요.
3. **왜 회사가 이걸 보나**: 회사에는 이미 돌아가는 서비스가 있어요. 새로 뽑는 사람에게 기대하는 건 그 서비스를 **안정적으로 유지하면서 바꾸는 것**이에요. 비전공자는 AI로 만들 수는 있어도 이런 안전장치를 모르는 경우가 많아요.

| 관문 | 망가진 코드가 여기서 멈춤 | 이 저장소에서 |
|---|---|---|
| ① PR 검사 | 테스트 실패 → 합치기 전에 빨간불 | `Dev Test`, `Test Node.js API` (테스트 135개) |
| ② 통과해야 이미지 | 실패한 코드는 이미지가 안 만들어짐 | `needs: test` |
| ③ dev 먼저 | 진짜 배포(main) 전에 dev 서버에서 먼저 실행 | `dev-registry.yaml` → team1 dev |
| ④ health 관문 | 새 앱이 ok·up을 못 주면 이전 앱으로 자동 되돌림 | 수업 배포 서버, k8s readiness |
| ⑤ 끊김 없는 교체·되돌리기 | 새 Pod 준비 후 기존 Pod 종료, 되돌리기는 커밋 되돌리기 | `maxUnavailable: 0`, Argo CD |

- 실제로 막힌 기록: 2026-11-25 첫 dev 배포가 이미지 단계에서 실패하자 배포 단계는 실행되지 않았고 team1 서버는 이전 앱 그대로였어요.
- 주의: **초록불 ≠ 코드가 맞음.** 정해 둔 검사를 통과했다는 뜻일 뿐이에요. AI가 빨간불을 없애려고 테스트를 꺼 버리면(`-x test`, `|| true`) 관문이 사라지니, 테스트와 워크플로 파일은 사람이 검토해요(10주차 점검 항목).
- 교수님 예제 파이프라인은 테스트 전에 스타일 검사(lint, `ktlintCheck`)도 해서 Actions 요약에 `Dev Lint and Test`로 보여요. 이 저장소는 아직 lint 없이 테스트만 돌려요.

### 그래서 프로젝트는 TDD로
교수님 말씀: 이렇게 하면 **이미 만든 프로덕트를 해치지 않고 계속 개발**할 수 있고, 프로젝트는 **TDD(Test-Driven Development, 테스트 주도 개발)**로 하라.

1. 🔴 **Red**: 원하는 동작을 테스트로 먼저 쓰고, 실패하는 걸 직접 본다.
2. 🟢 **Green**: 그 테스트만 통과시키는 최소 코드를 쓴다(AI에게 맡겨도 된다). 전체 테스트도 통과해야 한다.
3. 🔵 **Refactor**: 통과를 유지하며 정리한다.

파이프라인이 지킬 수 있는 건 테스트가 있는 동작뿐이라, TDD로 기능마다 테스트를 먼저 만들면 관문도 기능과 함께 늘어나요. 이미 통과하는 테스트를 나중에 붙여 놓고 TDD라고 부르지 않아요(교수님 저장소 기준). 자세한 내용은 [README의 TDD 절](../README.md#새-기능은-tdd로--관문이-기능과-함께-자라게).

---

## 0. 한눈에 보기

```text
               ┌─ dev 브랜치 (11주차) ───────────────────────────────────────────┐
코드 수정 ──PR──▶ GitHub Actions(dev-registry.yaml): 테스트 → 이미지 → 수업 Registry  │
               │   → 배포 창구에 "team1 앱 바꿔 줘" → health 확인                   │
               │   결과: https://daelim.minq.live/team1/  (Lightsail, Docker Compose)│
               └──────────────────────────────────────────────────────────────────┘
                     │ dev에서 확인되면 PR(base: main / compare: dev)
                     ▼
               ┌─ main 브랜치 (10·12주차) ───────────────────────────────────────┐
               │ GitHub Actions(deploy.yaml): 테스트 → 이미지 → docker.minq.live/team1 (main 태그)
               │   → 새 digest 를 deploy/classroom-eks/apps/team1/kustomization.yaml 에 자동 커밋
               │ Argo CD(classroom-team1): 그 커밋을 보고 classroom-main 의 team1 에 적용
               │ 학교 서버 k8s: 새 Pod → Ready → 10초 뒤 기존 Pod 종료 (끊김 없는 교체)│
               │ Render: main 검사가 통과하면 https://idea-wheels.onrender.com 도 갱신 │
               └──────────────────────────────────────────────────────────────────┘
```

| 어디 | 무엇이 뜨나 | 누가 바꾸나 | 확인 주소 |
|---|---|---|---|
| Render | 실제 서비스 (Claude) | main 검사 통과 시 Render | https://idea-wheels.onrender.com |
| Lightsail (dev) | team1 dev 앱 (Claude, Render를 거침. 12-16부터) | dev push → `dev-registry.yaml` | https://daelim.minq.live/team1/ |
| classroom-main (학교 서버, 12주차엔 EKS) | team1 namespace 앱 (Claude, Render를 거침. 12-16부터) | main push → `deploy.yaml` → Argo CD | Lens, Argo CD 화면 |

> **수업 서버의 AI (2026-12-16부터)**
> - 수업 서버에는 Claude 키를 넣지 않아요. 레포가 공개이고, 팀별 비밀값은 교수님이 관리하는 곳에만 들어가요.
> - 대신 AI 요청만 키가 있는 Render로 넘겨 진짜 Claude 답을 받아요(`server/lib/relay.js`). 넘길 주소는 Dockerfile의 `AI_RELAY_URL`에 있어요. 비밀값이 아니라 이미지에 넣어도 돼요.
> - Render가 꺼졌거나 잠들어 30초(해독은 50초) 안에 답하지 못하면, 수업 서버가 예시 응답으로 대신 답하고 화면에 "예시 응답"이 표시돼요.
> - 그래서 수업 서버는 `/api/health`가 불릴 때(슬라이드나 앱을 열 때) Render를 미리 깨워요. 5분에 한 번만 부르고 답은 기다리지 않아요. 깨는 데 30~60초 걸리니 발표 시작 1분 전쯤 슬라이드를 열어 두면 돼요.
> - Render는 IP마다 1분에 20번까지 받아요. 수업 서버를 거친 요청은 모두 같은 IP로 세져요. 그래서 여럿이 한꺼번에 많이 쓰면 넘친 요청은 예시 응답으로 답해요.
> - `/api/health`의 `provider`가 `relay`면 이 방식으로 돌고 있는 거예요.

---

## 0-1. 2026-12-03 긴급 변경 — 수업 서버가 AWS에서 학교 서버로

12월 3일부터 main 클러스터 `classroom-main`이 **AWS EKS → 학교 서버(`https://k8s.minq.live`)** 로 옮겨졌고, **ECR이 없어졌어요.**
dev 서버·Registry·계정·Argo CD 비밀번호·AWS 조회용 키는 그대로예요. team1이 바꾼 것은 아래뿐이에요.

| 무엇 | 12주차 | 지금 |
|---|---|---|
| main 이미지 보관 | ECR `idea-support-server1` (`latest`, 커밋 태그) | `docker.minq.live/team1/idea-support-server` (`main`, `main-<커밋>` 태그) |
| Actions 로그인 | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | 저장소 시크릿 **`REGISTRY_USER`, `REGISTRY_PASSWORD`** (dev 의 `DEV_REGISTRY_*` 와 같은 값) |
| digest 읽기 | `aws ecr describe-images` | `docker buildx imagetools inspect` |
| 새 이미지를 Git에 기록 | `deploy.yaml` 마지막 단계 | 그대로 (`deploy: team1 image …` 커밋) |
| Git → 서버 반영 / 교체 방식 | Argo CD `classroom-team1` / 롤링 업데이트 | 그대로 |
| 내 PC kubectl 주소 | EKS 주소 | `https://k8s.minq.live` (아래 5-1) |

바꾼 파일: `.github/workflows/deploy.yaml`, `deploy/classroom-eks/apps/team1/kustomization.yaml`, `deploy/classroom-eks/apps/team1/app.yaml`
(교수님 예제 [MinQDU014/idea-support-server](https://github.com/MinQDU014/idea-support-server) 커밋 `de2b6fc`와 같은 방식).

**GitHub에서 사람이 한 번 해야 하는 일**: 저장소 **Settings → Secrets and variables → Actions → New repository secret**에서
`REGISTRY_USER`(예: `team1`), `REGISTRY_PASSWORD`를 만든다. 없으면 main Merge 뒤 **Build and Push Image** 단계가
`저장소 시크릿 REGISTRY_USER 가 없어요`로 멈춰요. 지금 떠 있는 team1 앱은 그대로 동작해요.
`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` 시크릿은 더 이상 쓰지 않으니 지워도 되고 둬도 돼요.

---

## 1. 준비물

### 내 PC에 설치
| 도구 | 쓰는 곳 | 확인 명령 |
|---|---|---|
| Git, GitHub CLI(`gh`) | 코드·PR | `git --version`, `gh auth status` |
| Node.js 22 | 테스트 | `node --version` |
| Docker Desktop | 내 PC에서 이미지 확인(선택) | `docker info` |
| AWS CLI v2 | main 클러스터 로그인 토큰 받기 | `aws --version` |
| kubectl | main 클러스터 조회 | `kubectl version --client` (Docker Desktop에 들어 있는 것도 됨) |
| Lens | main 클러스터 화면, Argo CD 포트 연결 | — |

### 교수님께 받는 것 (팀별)
| 값 | 넣는 곳 | 용도 |
|---|---|---|
| ~~ECR 업로드용 AWS 키 2개~~ | (12-03부터 안 씀) | — |
| Registry 계정·비밀번호 (dev 와 같은 값) | GitHub → Settings → Secrets and variables → **Actions** → `REGISTRY_USER`, `REGISTRY_PASSWORD` | main 이미지 업로드 (12-03부터) |
| Registry 계정·비밀번호 | GitHub → Settings → **Environments → dev** → Secrets | dev 이미지 업로드 (11주차) |
| 배포 토큰 | 같은 곳 | dev 배포 창구 (11주차) |
| AWS 조회용 키 | 내 PC `aws configure --profile classroom-team1` | Lens·kubectl (12주차, 학교 서버 로그인에도 그대로 씀) |
| Argo CD 관리자 계정 | Lens → Config → Secrets → `argocd-login` | Argo CD 로그인 (12주차) |

Registry 계정·비밀번호와 배포 토큰은 교수님 11주차 노션 맨 아래의 JSON 두 블록에 팀별로 있어요(`team1` 값을 쓰세요).

---

## 2. 앱을 수업 서버에 맞추기 (한 번만)

교수님 배포 서버는 Spring 예제를 기준으로 만들어져 있어서, Node.js 앱인 보조바퀴를 **그 규칙에 맞췄어요.** 이미 저장소에 들어 있어요.

| 수업 서버의 규칙 | 맞춘 방법 | 파일 |
|---|---|---|
| 이미지 이름이 `docker.minq.live/team1/idea-support-server:dev-<커밋 40자>` | Actions에서 그 이름으로 빌드 | `.github/workflows/dev-registry.yaml` |
| 컨테이너가 **8080** 포트 | 이미지 안에서 `PORT=8080` | `Dockerfile` |
| `/common/health`가 `status: ok` + `database: up` 이어야 함 (아니면 이전 앱으로 자동 되돌림) | 서버가 주는 `DB_HOST`에 실제로 닿는지 확인해 알려 주는 주소 추가 | `server/routes/commonHealth.js` |
| `/team1/` 아래로 들어오고 앞부분이 잘린 채 전달됨 | 화면·모듈·API 경로를 전부 **상대 경로**로 | `public/**` |
| (12주차) 버전과 Pod 이름을 보는 주소 | `/common/deploy-demo` → `{"version":"team1-v2","pod":"…"}` | `server/routes/commonHealth.js` |

- 이미지는 `docker build --provenance=false --sbom=false`로 **단일 이미지**로 만들어요. 기본값(출처 정보 포함)으로 만들면 수업 Registry가 `latest` 태그를 `400 Bad Request`로 거절해요.
- 내 PC에서 확인: `npm test`, `docker build -t idea-wheels:local .`

---

## 3. 10주차 — main → ECR

> 2026-12-03부터 ECR 대신 `docker.minq.live/team1/idea-support-server`에 올려요([0-1](#0-1-2026-12-03-긴급-변경--수업-서버가-aws에서-학교-서버로)). 아래는 10주차에 한 기록이에요.

1. GitHub 저장소 **Settings → Secrets and variables → Actions**에 `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`(업로드용) 등록
2. `.github/workflows/deploy.yaml`이 하는 일
   - `main` 대상 PR: 테스트만
   - `main` push: 테스트 → 이미지 → ECR **`idea-support-server1`**(team1 전용)에 `latest`와 커밋 번호 태그로 업로드
   - `deploy/classroom-eks/**`, `docs/**`만 바뀐 커밋은 건너뜀(`paths-ignore`)
3. 확인: Actions의 **Build and Push Image to ECR** 성공, 또는
   ```bash
   aws ecr describe-images --repository-name idea-support-server1 --region ap-southeast-2 --profile classroom-team1
   ```

> 공용 예제 ECR `idea-support-server`는 학생 키로 **올릴 수 없어요**(`explicit deny`). 팀 전용 ECR을 써야 해요.

---

## 4. 11주차 — dev → Lightsail team1

1. GitHub **Settings → Environments → New environment → `dev`**
2. Environment variables 3개
   | 이름 | 값 |
   |---|---|
   | `DEV_REGISTRY_HOST` | `docker.minq.live` |
   | `DEV_REGISTRY_NAMESPACE` | `team1` |
   | `DEV_DEPLOY_URL` | `https://daelim.minq.live/_cd/team1` |
3. Environment secrets 3개: `DEV_REGISTRY_USER`(`team1`), `DEV_REGISTRY_PASSWORD`, `DEV_DEPLOY_TOKEN`
4. `dev` 브랜치가 없으면 main에서 만들기: `git push origin origin/main:refs/heads/dev`
5. 작업 브랜치 → **dev로 PR** → 테스트만 돌고(배포는 건너뜀) → Merge
6. dev push에서 `.github/workflows/dev-registry.yaml`이 실행: 테스트 → 값 확인 → 이미지 업로드(`dev-<커밋>`, `latest`) → 배포 창구 요청 → health 확인
7. 확인
   - https://daelim.minq.live/team1/common/health → `{"status":"ok","database":"up",…}`
   - https://daelim.minq.live/team1/ 에서 단어 조합 → 창조까지 눌러 보기

---

## 5. 12주차 — main → Argo CD → classroom-main team1 (12주차엔 EKS, 12-03부터 학교 서버)

### 5-1. main 클러스터 연결 (PowerShell)

> 2026-12-03부터 `classroom-main`은 학교 서버 `https://k8s.minq.live`예요. `aws eks update-kubeconfig`는 EKS가 없어져서 더 이상 안 돼요.

**12주차에 이미 연결해 둔 경우** (두 줄, 팀 번호 안 바꿈):
```powershell
kubectl config set-cluster arn:aws:eks:ap-southeast-2:950177940921:cluster/classroom-main --server=https://k8s.minq.live
kubectl config unset clusters.arn:aws:eks:ap-southeast-2:950177940921:cluster/classroom-main.certificate-authority-data
```

**처음 연결하거나 kubeconfig를 지운 경우**:
```powershell
aws configure --profile classroom-team1      # 조회용 키, 리전 ap-southeast-2, 출력 json (이미 했으면 생략)
kubectl config set-cluster classroom-main --server=https://k8s.minq.live
kubectl config set-credentials classroom-team1 --exec-api-version=client.authentication.k8s.io/v1beta1 --exec-command=aws --exec-arg=eks --exec-arg=get-token --exec-arg=--region --exec-arg=ap-southeast-2 --exec-arg=--cluster-name --exec-arg=classroom-main --exec-env=AWS_PROFILE=classroom-team1
kubectl config set-context classroom-team1 --cluster=classroom-main --user=classroom-team1
```

확인 (둘 다): `mysql-0`, `spring-…`이 보이면 성공
```powershell
kubectl --context classroom-team1 get pods -n team
```
Lens: **Local Kubeconfigs → Add kubeconfig → Sync file(s)** → `%USERPROFILE%\.kube\config` → `classroom-team1` 연결.

- `.kube` 폴더 안에 `config.bak` 같은 다른 파일을 두면 Lens가 클러스터를 두 개로 보여 줘요. 백업은 폴더 밖에 두세요.
- Lens에 ⚠가 뜨면 AWS CLI 설치 전에 Lens가 켜져 있었던 것이에요. 재접속하거나 Lens를 다시 켜세요.

### 5-2. Argo CD 로그인 (Lens 포트 연결)
1. Lens → Workloads → Pods → namespace **`argocd`** → **`argocd-server-…`** Pod
2. Containers → server → Ports → **`server:8080/TCP`** 옆 **Forward…** → Local port **`18080`**, **https** 체크 → Start
3. 브라우저 **https://localhost:18080/** (인증서 안내가 나오면 주소 확인 후 진행)
4. 계정: Lens → **Config → Secrets** → namespace **`argocd-login`** → `argocd-admin-credentials` → Username `admin`, Password는 거기 값

> `kubectl proxy` 주소로 연 Argo CD는 로그인이 안 돼요. 꼭 Lens 포트 연결로 여세요.

### 5-3. 배포 설정 파일 (이미 저장소에 있음)
`deploy/classroom-eks/apps/team1/`
- `app.yaml`: Deployment + Service. 교수님 예제와 같은 교체 방식
  - `maxSurge: 1` (교체 중 잠깐 2개), `maxUnavailable: 0` (항상 1개 이상), `minReadySeconds: 10`
  - startup·readiness 검사 `/common/health`, 포트 8080, `runAsUser: 1000`
- `kustomization.yaml`: namespace `team1`, 이미지 `docker.minq.live/team1/idea-support-server`의 **digest**

조합 결과 미리 보기: `kubectl kustomize deploy/classroom-eks/apps/team1`

### 5-4. Argo CD에 연결 (한 번만, 브라우저에서 클릭)
저장소가 비공개라 Argo CD가 읽을 수 있게 토큰부터 만들어요.

1. **GitHub 토큰**: 계정 Settings(저장소 Settings 아님) → Developer settings → Personal access tokens → **Fine-grained tokens → Generate new token**
   (바로가기: https://github.com/settings/personal-access-tokens/new)
   - Repository access: **Only select repositories → idea-wheels**
   - Permissions → **Add permissions**에서 `contents` 검색 → **Contents: Read-only**
   - 만든 `github_pat_…` 값을 복사 (화면을 벗어나면 다시 못 봄)
2. **프로젝트**: Argo CD Settings → Projects → **NEW PROJECT** `classroom-team1`
   - Source repositories: `https://github.com/konga22/idea-wheels.git`
   - Destinations: Server `https://kubernetes.default.svc` (in-cluster), Namespace `team1`
3. **저장소 연결**: Settings → Repositories → **CONNECT REPO** → VIA HTTPS, Type `git`, Project `classroom-team1`, URL `https://github.com/konga22/idea-wheels.git`, Username `konga22`, Password = **토큰** → **Successful** 확인
   - `Password authentication is not supported`가 나오면 GitHub 비밀번호를 넣은 것이에요. 토큰을 넣으세요.
4. **Application**: Applications → **NEW APP → EDIT AS YAML** → 아래를 붙여넣기 → SAVE → CREATE
   ```yaml
   apiVersion: argoproj.io/v1alpha1
   kind: Application
   metadata:
     name: classroom-team1
   spec:
     project: classroom-team1
     source:
       repoURL: https://github.com/konga22/idea-wheels.git
       targetRevision: main
       path: deploy/classroom-eks/apps/team1
     destination:
       server: https://kubernetes.default.svc
       namespace: team1
     syncPolicy:
       automated:
         prune: true
         selfHeal: true
   ```
5. 확인: `classroom-team1` 카드가 **Healthy + Synced**
   ```bash
   kubectl --context classroom-team1 get deploy,pods -n team1
   ```

### 5-5. 왜 digest를 Actions가 커밋하나
12주차 교수님 `team` 예제는 **Image Updater**가 ECR을 보고 digest를 커밋했지만, team1에는 그 설정이 없어요(12-03부터는 교수님 예제도 Actions가 직접 기록해요).
그래서 `deploy.yaml`의 마지막 단계가 같은 일을 해요: `docker.minq.live`에 방금 올린 이미지의 digest를 읽어 `kustomization.yaml`에 적고 main에 커밋 → Argo CD가 그 커밋을 보고 교체.
이 커밋은 `deploy/classroom-eks/**`만 바꾸므로 다시 빌드되지 않아요(무한 반복 없음).

### 5-6. 교체 배포 해 보기
1. `server/routes/commonHealth.js`의 `DEPLOY_DEMO_VERSION`을 다음 번호로 (`team1-v2` → `team1-v3` …)
2. `npm test` → 작업 브랜치 → **dev PR·Merge** → https://daelim.minq.live/team1/common/deploy-demo 에서 새 버전 확인
3. **기록기 켜기** (새 PowerShell, 저장소의 `scripts/classroom` 폴더에서)
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\watch-rollout.ps1 -Namespace team1 -App idea-wheels -Service idea-wheels -HealthMode endpoints
   ```
4. **main으로 PR(base: main / compare: dev)·Merge** → Actions가 `docker.minq.live/team1` 업로드 후 `deploy: team1 image …` 커밋을 남김
5. Argo CD가 최대 약 3분 안에 감지 → Lens·Argo CD·기록기에서 교체를 봐요
6. 끝나면 기록기 `Ctrl+C` → 같은 폴더에 `rollout-team1-<시각>.md` 기록이 남아요

> 학생 권한으로는 team1 Service의 health 주소를 열 수 없어요(교수님 `team/spring`만 허용). 그래서 기록기는 **Service의 Ready 연결 대상 수**를 봐요. 이 수가 한 번도 0이 되지 않으면 요청이 끊기지 않은 거예요.

### 5-7. 실제 결과 (2026-11-25, `team1-v1` → `team1-v2`)
| 시각 (쿠버네티스 이벤트) | 무슨 일 | Pod 수 |
|---|---|---|
| 12:22:07 | 새 ReplicaSet·새 Pod 생성 | 2 |
| 12:22:12 | 이미지 받기 약 4초 → 시작 | 2 |
| 12:22:14 무렵 | 새 Pod Ready 1/1 | 2 |
| 12:22:24 | Ready 10초 유지 후 기존 Pod 종료 시작 | 2 → |
| 12:23:11 무렵 | 기존 Pod 정리 끝 | 1 |

Service Ready 연결 대상: **1 → 2 → 1, 0이 된 적 없음.**

---

## 5-8. 14주차 — 초록불 안을 열어 보고, 부하를 줘 보기

### 1부: 테스트 리포트 (GitHub Actions)
초록불만 보면 "몇 개를 돌렸고 무엇이 깨졌는지"를 모릅니다. 그래서 테스트 결과를 남기게 했어요.

| 무엇 | 어디 |
|---|---|
| `npm run test:ci` | 화면 출력 + `test-results/junit.xml` |
| `scripts/ci-test-summary.mjs` | junit.xml → Actions 실행 화면 아래 **Summary 표** + `test-results/index.html` |
| 아티팩트 `test-report` | 실행 기록에서 zip으로 받기 (14일 보관). 실패해도 올림(`if: always()`) |

내 PC에서 리포트 보기: `npm run test:ci` 후 `npm run test:report` → `test-results/index.html` 열기.

**일부러 실수 넣기 (2026-12-02)**: `/common/health`의 `database !== 'down'`을 `database === 'up'`으로 바꾼 PR(#13, 합치지 않고 닫음)

| | 결과 |
|---|---|
| 정상 (PR #12) | `SUCCESS` 전체 138, 통과 138 |
| 실수 넣은 PR #13 | `FAILURE` 전체 138, 통과 137, 실패 1 — `503 !== 200` |
| 배포 단계 | `Push dev image and deploy team app` **건너뜀** → 망가진 앱은 서버에 안 감 |

### 2부: Locust 부하 테스트
교수님 locustfile은 Spring API(회원가입·로그인·피드)용이라 우리 앱에 맞게 `load-test/locustfile.py`를 새로 썼어요.

```powershell
python -m pip install locust
python -m locust -f load-test/locustfile.py --host https://daelim.minq.live/team1 --headless -u 10 -r 2 -t 60s --csv load-test/results/u10
python -m locust -f load-test/locustfile.py --host https://daelim.minq.live/team1 --headless -u 30 -r 5 -t 60s --csv load-test/results/u30
```
화면으로 보려면 `--headless` 이하를 빼고 http://localhost:8089 를 엽니다.

- 규칙: **우리 팀 주소에만, 최대 30명, 한 번에 2분 이내.** 파일이 다른 주소면 시작하지 않게 막아 두었어요.
- 사용자 흉내: 첫 화면 5 : 단어 목록 3 : `/api/health` 2 : `/common/health`(DB까지) 1, 사이에 1~3초 쉼.
- 아이디어 만들기(POST)는 뺐어요. IP 하나당 1분 20번 제한이 있어 한 PC에서 30명을 흉내 내면 대부분 429가 되기 때문이에요.

결과 (2026-12-02, team1 dev, 각 60초):

| 사용자 | 요청 수 | RPS | 평균 | 중앙값 | 95%ile | 99%ile | 실패 |
|---|---|---|---|---|---|---|---|
| 10명 | 262 | 4.4 | 197ms | 210ms | 220ms | 650ms | 0 |
| 30명 | 787 | 13.3 | 193ms | 160ms | 220ms | 630ms | 0 |

읽는 법: 사용자를 3배로 늘리자 RPS도 약 3배가 됐고 95%ile은 그대로 220ms예요. 이 정도 부하에서는 **아직 한계에 닿지 않았다**는 뜻이에요. 응답 시간 대부분은 학교→서버 네트워크 왕복이에요. 끝난 뒤 `/common/health`도 ok·up이었어요.

#### DB까지 따로 재기 (2026-12-16)
"서버 말고 DB는 괜찮았냐"는 질문에 답하려고, DB를 거치는 주소와 안 거치는 주소를 반반 불러 시간을 따로 쟀어요(`load-test/locustfile_db.py`, 같은 규칙, 각 60초).

- `/api/health`: 서버만 답해요.
- `/common/health`: 매번 수업 서버가 넣어 준 팀 MySQL(`DB_HOST`)에 연결이 열리는지 보고 답해요.

| 조건 | DB까지 요청 | 서버만 요청 | 실패 | 중앙값 (DB까지 / 서버만) | 95%ile (DB까지 / 서버만) |
|---|---|---|---|---|---|
| 10명, 1~3초 쉬고 다음 요청 | 132 | 157 | 0 | 14ms / 13ms | 44ms / 36ms |
| 30명, 1~3초 쉬고 다음 요청 | 428 | 436 | 0 | 13ms / 12ms | 36ms / 18ms |
| 30명, 0.5~1초 쉬고 다음 요청 (1초에 약 39번) | 1,186 | 1,113 | 0 | 13ms / 12ms | 18ms / 24ms |

- DB에 1,746번 연결해 모두 `database: up`. DB를 거치는 요청이 중앙값으로 1ms 정도만 더 걸렸어요.
- 우리 앱은 아이디어를 브라우저에 저장하고, 서버는 DB에 연결 확인만 해요. 그래서 DB 연결 수 제한(팀마다 3개)이나 공유 MySQL이 먼저 막히는 구조가 아니에요.
- 한계: 쿼리 부하는 재지 않았어요(쿼리가 없어요). 12월 2일과 잰 곳이 달라 시간 숫자는 직접 비교하지 않아요. 연결만 열고 닫는 확인이라 MySQL이 우리 주소를 막아도(`max_connect_errors`) health는 `up`으로 나와요. MySQL 기록은 볼 권한이 없어 확인하지 못했어요.

#### 증거 파일 (`load-test/results/2026-12-16/`)
12월 2일 측정은 원본 파일이 남지 않았어요. 그래서 12월 16일에 잰 것은 원본 기록을 모두 레포에 남겼어요.

| 파일 | 무엇 |
|---|---|
| `first-db-u10_*.csv`, `first-db-u30_*.csv`, `first-db-u30fast_*.csv` | 위 DB 표의 원본 (10:35~10:38 측정) |
| `basic-u10.html`, `basic-u30.html` (+ 같은 이름 `.csv`) | 기본 시나리오(`locustfile.py`)를 같은 방법으로 다시 잰 Locust 보고서 (10:51, 10:52) |
| `db-u10.html`, `db-u30.html`, `db-u30-fast.html` (+ `.csv`) | DB 시나리오를 한 번 더 잰 Locust 보고서 (10:53~10:57) |

보고서 HTML은 브라우저로 열면 측정 시각, 대상 주소(`https://daelim.minq.live/team1`), 주소별 요청·실패 수, 시간별 그래프가 나와요. 다시 잰 결과도 같았어요.
- 기본 10명: 289번 요청, 실패 0번, 95%ile 35ms
- 기본 30명: 877번 요청, 실패 0번, 95%ile 36ms
- DB 시나리오 세 번: DB 연결 1,696번이 모두 `up`, 실패 0번

### 3부: HPA (교수님 시연)
HPA(Horizontal Pod Autoscaler)는 Pod의 CPU 사용률이 목표(예: 50%)를 넘으면 Pod 수를 늘리고, 내려가면 줄여요. 부하가 몰리면 "느려진다 → Pod가 늘어난다 → 다시 빨라진다"를 보는 실습이에요.

- team1 main 앱은 외부 주소가 없고 학생 권한은 조회만 가능해서, 부하를 주거나 HPA를 만드는 건 교수님 시연으로 봐요.
- 우리 쪽에서 볼 수 있는 것: Lens에서 team1 Pod 수와 이벤트. 5-6의 교체 배포처럼 **Pod가 2개 이상일 때 끊기지 않는다**는 원칙이 HPA에도 그대로 적용돼요(최소 Pod 수를 1이 아니라 2로 두는 이유).

---

## 6. 자주 막히는 곳

| 증상 | 원인 | 해결 |
|---|---|---|
| dev 배포가 `latest` 업로드에서 `400 Bad Request` | Actions 기본 빌드가 출처 정보를 붙인 이미지 목록을 만듦 | `--provenance=false --sbom=false` (이미 반영) |
| 공용 ECR에 업로드 `AccessDenied ... explicit deny` | (12주차) 교수님 예제 ECR은 학생 업로드 금지 | 12-03부터 ECR 없음. `docker.minq.live/team1` 사용 |
| main Merge 뒤 **Build and Push Image**가 `REGISTRY_USER 가 없어요` / 로그인 실패 | 저장소(Actions) 시크릿이 없음. dev 시크릿은 Environment `dev`에만 묶여 있음 | `REGISTRY_USER`, `REGISTRY_PASSWORD`를 저장소 시크릿으로 추가, 철자 확인 |
| `Unable to connect to the server` 뒤에 `eks.amazonaws.com` | kubectl이 예전 EKS 주소를 봄 | 5-1의 `set-cluster … --server=https://k8s.minq.live` |
| `x509` / `certificate` 오류 | 예전 EKS 인증서 정보가 남아 있음 | 5-1의 `unset … certificate-authority-data` |
| `Unauthorized` / `provide credentials` | 조회용 키가 프로필에 없음 | `aws configure --profile classroom-team1` |
| `kubectl proxy --port=8001`이 바로 꺼짐 | 8001을 Docker Desktop이 사용 | `--port=8011` 등 다른 포트 |
| proxy 주소의 Argo CD에서 로그인 안 됨 | Argo CD가 주소 맨 앞 `/` 기준 | Lens 포트 연결 `https://localhost:18080/` |
| Lens에 클러스터가 두 개 | `.kube` 폴더 안 백업 파일까지 동기화 | 백업을 폴더 밖으로, 동기화 항목은 하나만 |
| Argo CD 저장소 연결 실패 `Invalid username or token` | 비밀번호를 넣었거나 토큰 권한 없음 | Fine-grained 토큰, Contents Read-only, idea-wheels 선택 |
| `team1`에 직접 `kubectl apply` 하면 `Forbidden` | 학생은 조회만 가능 | Argo CD Application으로 배포 |
| `/team1/` 화면이 깨짐(흰 화면·스타일 없음) | 절대 경로(`/css/…`)가 도메인 맨 앞으로 감 | 상대 경로 사용 (이미 반영) |
| dev health가 503 / 이전 앱으로 되돌아감 | `/common/health`가 ok·up이 아님 | DB_HOST 연결 확인, Actions 로그의 배포 결과 확인 |

---

## 7. 할 수 있는 것과 없는 것 (학생 권한)

| 할 수 있음 | 할 수 없음 |
|---|---|
| team1 Pod·로그·이벤트·ReplicaSet·EndpointSlice 조회 | team1에 직접 만들기·지우기 |
| 팀 Registry(`docker.minq.live/team1`)에 업로드 | 다른 팀·교수님 `team` Registry에 업로드 |
| Argo CD에서 팀 프로젝트·Application 만들기(공유 관리자 계정) | 다른 팀 namespace 조회 |
| 교수님 `team/spring` health 열기 | team1 Service health를 proxy로 열기 |

다른 팀의 Application·프로젝트와 교수님 `classroom` 프로젝트는 건드리지 않아요.

---

## 8. 끝난 뒤 정리 (공용 PC일 때)
- `kubectl proxy`, 기록기, Lens 포트 연결 종료
- `%USERPROFILE%\.aws\credentials`의 조회용 키 지우기
- 필요하면 `%USERPROFILE%\.kube\config`에서 `classroom-team1` 지우기
- GitHub 토큰은 학기가 끝나면 Settings → Fine-grained tokens에서 삭제
