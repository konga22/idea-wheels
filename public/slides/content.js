// 발표 슬라이드 내용. 글자는 h()로 넣으므로 태그를 쓰지 않는다. **굵게** · `코드`만 알아본다.
// scene: 오른쪽 앱 화면에 틀 장면 (js/demo/scenes.js). null이면 앞 슬라이드의 화면을 그대로 둔다.
// 내용의 원본은 노션 1팀 「기말 제출」이다. 표와 숫자는 노션 표를 그대로 옮기고, 노션에 없는 말은 본편에 넣지 않는다.
// 순서는 기말평가 안내의 발표 순서(설명 3분 → 시연 5분 → 숫자 2분 → 질문 5분). 설명의 주인공은 우리 팀 기능 난반사 랜덤.
// 숫자는 노션 '기말 제출' · GitHub Actions · scripts/results/ 의 실제 기록이다.

/**
 * @typedef {{ type: 'steps', items: { title: string, text?: string }[] }
 *   | { type: 'list', items: string[] }
 *   | { type: 'cards', items: { title: string, text: string, tone?: 'blue' | 'orange' }[] }
 *   | { type: 'table', head: string[], rows: string[][], mark?: number, status?: number, size?: 'small' }
 *   | { type: 'mash', mash: string, picks: { jamo: string, reading: string }[], result: string }
 *   | { type: 'stats', items: { value: string, label: string }[] }
 *   | { type: 'words', words: string[], result: string }
 *   | { type: 'branch', words: string[], by: string, result: string, tone?: 'blue' | 'orange' }
 *   | { type: 'people', items: { name: string, role: string }[] }
 *   | { type: 'route', url: string, items: string[] }
 *   | { type: 'notice', text: string }
 *   | { type: 'pipeline', items: { title: string, text: string }[] }
 *   | { type: 'metrics', items: { label: string, value: string, unit?: string, note: string, tone?: 'blue' | 'orange' }[] }
 *   | { type: 'case', steps: { label: string, text: string, tone?: 'blue' | 'orange' }[] }
 *   | { type: 'flow', columns: { title: string, items: string[], tone?: 'blue' | 'orange' | 'ink' }[] }
 *   | { type: 'quote', text: string, by?: string }} Block
 *   | { type: 'shot', srcs: string[], alt: string, caption?: string }
 * @typedef {{ id: string, section: string, title: string, lead?: string, blocks?: Block[], hint?: string, scene: string | null, cover?: boolean, live?: boolean }} Slide
 * live: 이 슬라이드에 오면 앱이 녹화 답 대신 서버에 직접 묻는다 (마지막 '직접 써 보기')
 */

/** @type {Slide[]} */
export const SLIDES = [
  {
    id: "intro",
    section: "팀 낌꽌혂 · 기말 발표",
    title: "보조바퀴",
    lead: "주제만 적으면 리트리버가 친 키보드 난타에서 AI가 낱말을 읽어 아이디어를 만들어요 (팀 기능 난반사 랜덤).\n공통 주제인 단어 3개 조합도 되고, 결과는 마인드맵으로 넓혀요.",
    blocks: [
      {
        type: "branch",
        tone: "orange",
        words: [
          "애완동물",
          "귤 껍질",
          "뭐?"
        ],
        by: "Claude가 난타에서 읽은 조각",
        result: "코드 오류를 귤처럼 한 겹씩 까서 설명해 주는 디버깅 도우미"
      },
      {
        type: "people",
        items: [
          {
            name: "김관혁",
            role: "기획서 · 구성도 · API 목록, 수업 서버 이전"
          },
          {
            name: "김민상",
            role: "앱 구현 · AI 연결, CI/CD와 수업 배포"
          },
          {
            name: "남궁연제",
            role: "화면 명세 · 종이 테스트, 최종 QA"
          }
        ]
      }
    ],
    scene: "start"
  },
  {
    id: "feature",
    section: "설명 · 우리 팀 기능",
    title: "난반사 랜덤: 난타 한 줄에서 실제 낱말을 읽어요",
    lead: "‘아이디어 줘’만으로는 답이 뻔한 쪽으로 모이기 쉬워서,\n기획서의 ‘자유 입력 해석’을 이렇게 바꿨어요. 사람은 주제만 적어요.",
    blocks: [
      {
        type: "mash",
        mash: ".ㅇㅐ,ㅁㅎㅓㅅㄱㅣㅍ,ㄱㅠㄹㅛㅊ,.ㅂㅛㄷㅍ",
        picks: [
          {
            jamo: "ㅇㅐ",
            reading: "애 · 애완동물"
          },
          {
            jamo: "ㄱㅠㄹ",
            reading: "귤 · 껍질 까기"
          },
          {
            jamo: "ㅁㅎㅓ",
            reading: "머 · 뭐?"
          }
        ],
        result: "코드 오류를 귤처럼 한 겹씩 까서 설명해 주는 디버깅 도우미"
      },
      {
        type: "list",
        items: [
          "AI가 읽었다는 조각이 난타 안에 정말 있는지 **서버가 다시 확인**해요 (verified)",
          "해독은 중간값 **9.8초**라 목표 5초에 못 미쳐요. 그동안 ‘엉뚱한 리트리버가 타이핑 중’ 로딩으로 기다림을 메워요"
        ]
      }
    ],
    scene: "presenter"
  },
  {
    id: "plan-must",
    section: "설명 · 기획 대비 결과표",
    title: "꼭 할 것(Must) 5개는 모두 완료",
    lead: "4주차 기획서의 범위 표 기준이다.",
    blocks: [
      {
        type: "table",
        head: [
          "구분",
          "기능",
          "결과",
          "바뀐 점과 이유"
        ],
        rows: [
          [
            "Must",
            "카테고리 선택",
            "완료",
            "음식 개발 · 프로그램 개발 · 공모전 주제 3개"
          ],
          [
            "Must",
            "랜덤 단어 3개 추출",
            "완료",
            ""
          ],
          [
            "Must",
            "단어 리롤",
            "완료",
            ""
          ],
          [
            "Must",
            "AI 아이디어 생성 ('창조')",
            "완료",
            "결과를 글 대신 마인드맵으로 보여 준다 (5주차 화면 설계에서 결정)"
          ],
          [
            "Must",
            "결과 확인 · 반복",
            "완료",
            "같은 단어로 다시 만들기, 단어 다시 뽑기"
          ]
        ],
        status: 2
      }
    ],
    scene: null
  },
  {
    id: "plan",
    section: "설명 · 기획 대비 결과표",
    title: "하면 좋은 것과 추가한 것, 바뀐 것은 이유와 함께",
    blocks: [
      {
        type: "table",
        head: [
          "구분",
          "기능",
          "결과",
          "바뀐 점과 이유"
        ],
        rows: [
          [
            "Should",
            "아이디어 저장",
            "완료",
            "서버 DB 대신 브라우저 저장(localStorage). 6주차 결정"
          ],
          [
            "Should",
            "이전 기록 확인",
            "완료",
            "아이디어 보관함: 검색 · 고정 · 이름 바꾸기 · 삭제"
          ],
          [
            "Should",
            "사용자 정의 카테고리",
            "일부",
            "입력창에 분야 이름을 직접 적으면 그 분야로 시작한다. 모르는 분야는 전체 단어에서 뽑고, 새 분야의 단어 목록을 저장하지는 않는다"
          ],
          [
            "Should",
            "사용자 정의 단어",
            "안 함",
            "팀 기능(난반사 랜덤)과 마인드맵 넓히기에 시간을 먼저 썼다. 마인드맵에서는 '직접 쓰기'로 가지를 직접 넣을 수 있다"
          ],
          [
            "Should",
            "자유 입력 의미 해석",
            "바뀜 → 완료",
            "'난반사 랜덤'으로 바꿨다. 주제만 적으면 시스템이 무작위 키보드 난타를 만들고 AI가 그것을 해독해 아이디어로 만든다. \"랜덤 아이디어 줘\" 같은 평범한 요청은 뻔한 답으로 모이기 때문에, 바깥 잡음으로 출발점을 매번 바꾸려는 것이다"
          ],
          [
            "5주차 추가",
            "채팅 입력 · 마인드맵 보기와 편집",
            "완료",
            "이동 · 확대, 가지 넓히기(더 뻗기 · 엉뚱하게 · 직접 쓰기 · 잇기)"
          ],
          [
            "5주차 추가",
            "이미지 다운로드 · 공유",
            "완료",
            "PNG 저장, 보기 전용 공유 링크"
          ],
          [
            "Won't",
            "실시간 협업 · 결제 · AI 이미지 생성 · 커뮤니티 피드 · 자체 모델",
            "안 함",
            "계획대로 만들지 않았다"
          ]
        ],
        status: 2,
        size: "small",
        mark: 4
      }
    ],
    scene: null
  },
  {
    id: "demo",
    section: "시연 · 5분",
    title: "배포 주소에서 처음부터 끝까지",
    blocks: [
      {
        type: "route",
        url: "daelim.minq.live/team1",
        items: [
          "주제 적기",
          "리트리버 난타",
          "해독 결과",
          "마인드맵 넓히기(엉뚱하게 · 더 뻗기 · 잇기)",
          "보관함 저장",
          "공유 링크"
        ]
      },
      {
        type: "notice",
        text: "수업 서버에는 Claude API 키를 두지 않아 AI가 **예시 응답 모드**로 답해요 (화면에 표시됨). 실제 Claude 답은 `idea-wheels.onrender.com`에서 보여 드려요."
      }
    ],
    scene: "start"
  },
  {
    id: "deploy",
    section: "시연 · 배포 기록",
    title: "push 한 번이면 테스트를 거쳐 배포까지",
    blocks: [
      {
        type: "pipeline",
        items: [
          {
            title: "push",
            text: "dev · main"
          },
          {
            title: "테스트",
            text: "139개, 하나라도 실패하면 멈춤"
          },
          {
            title: "이미지",
            text: "docker.minq.live/team1"
          },
          {
            title: "배포",
            text: "dev 배포 서버 · main Argo CD"
          },
          {
            title: "health",
            text: "ok · up이 아니면 이전 버전 유지"
          }
        ]
      },
      {
        type: "list",
        items: [
          "main 최근 실행 (2026-12-16): 전체 139개 중 139개 통과, 실패 0개 → 배포까지 성공",
          "일부러 실수를 넣은 PR #13 (2026-12-02): 138개 중 1개 실패(503 !== 200) → 배포 단계를 건너뛰어 망가진 앱이 서버에 가지 않았어요"
        ]
      }
    ],
    scene: null
  },
  {
    id: "urgent",
    section: "시연 · 긴급 변경 대응",
    title: "12월 3일 수업 서버 이전(긴급 변경)에도 main 배포는 끊기지 않았어요",
    lead: "공지: AWS ECR이 없어져서, 설정을 안 바꾸면 main에 합칠 때 이미지 업로드가 실패한다. 우리는 12월 8일 PR #15로 대응했다.",
    blocks: [
      {
        type: "table",
        size: "small",
        head: [
          "",
          "이전 (12월 2일까지)",
          "이후 (12월 8일 PR #15부터)"
        ],
        rows: [
          [
            "main 서버",
            "AWS EKS classroom-main",
            "학교 서버 `k8s.minq.live`"
          ],
          [
            "이미지 창고",
            "AWS ECR `950177940921.dkr.ecr…/idea-support-server1`",
            "`docker.minq.live/team1/idea-support-server` (main 태그)"
          ],
          [
            "새 이미지를 Git에 기록",
            "EKS 안의 Image Updater",
            "Actions가 빌드 직후 `deploy: team1 image …` 커밋"
          ],
          [
            "서버 반영",
            "Argo CD · 롤링 업데이트",
            "그대로"
          ],
          [
            "학교 PC kubectl 주소",
            "EKS 주소",
            "`k8s.minq.live` (12월 16일 바꿈)"
          ]
        ]
      },
      {
        type: "shot",
        srcs: [
          "img/argocd-image-now.png"
        ],
        alt: "Argo CD에서 본 지금 main 서버의 이미지 주소",
        caption: "Argo CD · 지금 main 서버에서 도는 이미지는 `docker.minq.live` (ECR 아님)"
      }
    ],
    scene: null
  },
  {
    id: "urgent-argo",
    section: "시연 · 긴급 변경 대응",
    title: "Argo CD 기록: 대응 뒤 main 배포 6번 모두 자동 반영",
    blocks: [
      {
        type: "shot",
        srcs: [
          "img/argocd-history-1208.png"
        ],
        alt: "Argo CD 배포 기록의 12월 8일 항목",
        caption: "HISTORY AND ROLLBACK · 12월 8일 11:23 Actions가 남긴 커밋 `c74f1d8`을 28초 뒤 자동 반영"
      },
      {
        type: "shot",
        srcs: [
          "img/argocd-rs-1208-meta.png",
          "img/argocd-rs-1208-image.png"
        ],
        alt: "12월 8일에 만들어진 ReplicaSet과 그 이미지",
        caption: "ReplicaSet rev 2 · 2026-12-08 생성, 새 창고 이미지로 처음 뜬 버전"
      },
      {
        type: "list",
        items: [
          "main 배포 커밋 6개(12월 8일 `c74f1d8` → 12월 16일 `20d6f37`)를 Argo CD가 모두 자동 반영, 지금 **Healthy · Synced**"
        ]
      }
    ],
    scene: null
  },
  {
    id: "tests",
    section: "숫자 · 테스트 결과",
    title: "자동 테스트 139개 모두 통과, 화면 QA 26가지도 통과",
    blocks: [
      {
        type: "table",
        head: [
          "실행",
          "결과"
        ],
        rows: [
          [
            "main 최근 실행 (2026-12-16)",
            "SUCCESS — 전체 139개 중 139개 통과, 실패 0개. https://github.com/konga22/idea-wheels/actions/runs/49589523270 "
          ],
          [
            "일부러 실수를 넣은 PR #13 (2026-12-02)",
            "FAILURE — 138개 중 1개 실패(503 !== 200). 배포 단계는 건너뛰어 망가진 앱이 서버에 가지 않았다"
          ]
        ],
        size: "small"
      },
      {
        type: "list",
        items: [
          "대표 테스트: `GET /common/health` — DB에 닿지 않으면 503을 돌려줘서, 고장 난 버전은 수업 서버에 배포되지 않아요",
          "QA 스모크 (PR #17, 남궁연제): 실제 Chrome으로 26가지를 눌러 보니 25가지 통과. 남은 1가지(첫 화면 콘솔 /favicon.ico 404)를 테스트로 먼저 잡고 고쳐서 지금은 **테스트 139개 · QA 26가지 모두 통과**"
        ]
      }
    ],
    scene: null
  },
  {
    id: "load",
    section: "숫자 · 부하 테스트",
    title: "10명에서 30명으로 늘려도 95%ile 220ms 그대로",
    lead: "2026-12-02, team1 dev, Locust, 각 60초. 규칙대로 우리 팀 주소에만, 최대 30명, 2분 이내로 걸었다.",
    blocks: [
      {
        type: "table",
        head: [
          "사용자",
          "요청 수",
          "RPS",
          "평균",
          "중앙값",
          "95%ile",
          "99%ile",
          "실패"
        ],
        rows: [
          [
            "10명",
            "262",
            "4.4",
            "197ms",
            "210ms",
            "220ms",
            "650ms",
            "0"
          ],
          [
            "30명",
            "787",
            "13.3",
            "193ms",
            "160ms",
            "220ms",
            "630ms",
            "0"
          ]
        ]
      },
      {
        type: "list",
        items: [
          "사람을 3배로 늘리자 RPS도 약 3배가 됐고 95%ile은 220ms 그대로였다. 이 정도 부하에서는 아직 한계에 닿지 않았다. 아이디어 만들기(POST)는 뺐다. IP 하나당 1분 20번 제한이 있어서 한 PC에서 30명을 흉내 내면 대부분 429가 되기 때문이다."
        ]
      }
    ],
    scene: null
  },
  {
    id: "load-db",
    section: "숫자 · 부하 테스트",
    title: "DB까지 가는 요청만 따로 재도 30명, 1초 39번에서 실패 0",
    lead: "2026-12-16, 같은 규칙, 각 60초. /api/health(서버만 답함)와 /common/health(매번 팀 MySQL에 연결해 봄)를 반반 불러 시간을 따로 기록했다.",
    blocks: [
      {
        type: "table",
        size: "small",
        head: [
          "조건",
          "DB까지 요청",
          "서버만 요청",
          "실패",
          "중앙값 (DB까지 / 서버만)",
          "95%ile (DB까지 / 서버만)"
        ],
        rows: [
          [
            "10명, 1~3초 쉬고 다음 요청",
            "132",
            "157",
            "0",
            "14ms / 13ms",
            "44ms / 36ms"
          ],
          [
            "30명, 1~3초 쉬고 다음 요청",
            "428",
            "436",
            "0",
            "13ms / 12ms",
            "36ms / 18ms"
          ],
          [
            "30명, 0.5~1초 쉬고 다음 요청 (1초에 약 39번)",
            "1,186",
            "1,113",
            "0",
            "13ms / 12ms",
            "18ms / 24ms"
          ]
        ]
      },
      {
        type: "list",
        items: [
          "DB에 1,746번 연결해 모두 `database: up`. DB를 거치는 요청이 중앙값으로 1ms 정도만 더 걸렸다.",
          "우리 앱은 아이디어를 브라우저에 저장하고 서버는 DB에 연결 확인만 한다. 그래서 DB가 먼저 막히는 구조가 아니다.",
          "한계: 쿼리 부하는 재지 않았다(쿼리가 없다). 12월 2일과 잰 곳이 달라 시간 숫자는 직접 비교하지 않는다."
        ]
      }
    ],
    scene: null
  },
  {
    id: "goals",
    section: "숫자 · 목표 숫자 측정",
    title: "4주차 목표 숫자: 해독만 미달",
    blocks: [
      {
        type: "table",
        head: [
          "4주차 목표",
          "결과",
          "어떻게 쟀나"
        ],
        rows: [
          [
            "카테고리별 단어 30개 이상",
            "달성. 3개 분야 모두 30개씩",
            "public/data/words.json 개수"
          ],
          [
            "리롤 0.5초 이내",
            "달성. 약 0.008초",
            "브라우저 성능 측정(bb:reroll)"
          ],
          [
            "AI 결과 5초 이내 — 단어 조합",
            "거의 달성. 10번 생성해 8번이 5초 이내, 중앙값 4.6초",
            "2026-10-17, Claude Sonnet 5.5, scripts/results/latency-202610170147.md"
          ],
          [
            "AI 결과 5초 이내 — 난반사 랜덤 해독",
            "미달. 10번 생성해 5초 이내는 0번, 중앙값 9.8초",
            "같은 측정"
          ]
        ],
        size: "small"
      },
      {
        type: "list",
        items: [
          "해독이 5초를 넘는 이유: AI가 난타를 단어로 읽어 내는 생각 단계가 길다. 대응: 기다리는 동안 '리트리버가 타이핑 중' 로딩 화면과 문구를 보여 주고, 응답을 25초까지 기다린다. 남은 일: 생각 단계를 줄인 설정으로 다시 재기."
        ]
      }
    ],
    scene: null
  },
  {
    id: "contrib",
    section: "질문 대비 · 팀원별 기여",
    title: "팀원별 맡은 일과 대표 기록",
    blocks: [
      {
        type: "table",
        head: [
          "이름",
          "맡은 일",
          "대표 기록"
        ],
        rows: [
          [
            "김관혁",
            "요구사항 · 기획서 정리(4주차 기획서 A), 6주차 구성도 · API 목록, 12월 3일 수업 서버 이전 대응",
            "PR #15 (main 배포를 docker.minq.live로 전환), PR #16 (dev → main 릴리스)"
          ],
          [
            "김민상",
            "저장 데이터 · 보관함 설계, 앱 구현(뼈대 → 단어 조합 → AI 연결 → 마인드맵 → 넓히기 → 보관함 · 공유), AI 속도 측정, CI/CD와 수업 배포(10~14주차)",
            "커밋 671025a (AI 연결), 커밋 5934d0c (보관함 · 공유), PR #12 (테스트 결과 표), PR #14 (부하 테스트)"
          ],
          [
            "남궁연제",
            "화면 흐름 · 마인드맵 상호작용 설계(5주차 화면 명세 · 와이어프레임 · 종이 테스트 A), 최종 QA",
            "PR #17 (QA 스모크 자동화 npm run qa + 파비콘 404 수정, dev 머지 → PR #18로 main 반영). 결과: QA 26가지 중 25가지 통과 → 고친 뒤 26가지 모두 통과, 테스트 138개 → 139개"
          ]
        ],
        size: "small"
      }
    ],
    scene: null
  },
  {
    id: "schedule",
    section: "질문 대비 · 일정과 역할",
    title: "계획과 실제 일정",
    lead: "4주차 기획서의 일정 · 역할 표 옆에 실제로 한 일을 적었다. 실제 칸은 git 커밋과 PR 날짜(한국 시간) 기준이다.",
    blocks: [
      {
        type: "table",
        head: [
          "주차",
          "계획 (4주차 기획서)",
          "책임",
          "실제",
          "근거"
        ],
        rows: [
          [
            "5",
            "화면 명세 · 와이어프레임 · 종이 테스트",
            "남궁연제",
            "계획대로",
            "아래 이전 기록 5주차"
          ],
          [
            "6",
            "구성도 · 데이터 · API",
            "김관혁",
            "계획대로",
            "아래 이전 기록 6주차"
          ],
          [
            "7 · 9 · 10 · 12",
            "단어 풀 확정, 카테고리 · 랜덤 단어, 리롤 · AI 연동, 저장 · 보관함",
            "김관혁 · 남궁연제 · 김민상",
            "앞당김: 10월 17일 0~5단계 커밋으로 한 번에 구현 (김민상)",
            "커밋 671025a (AI 연결), 5934d0c (보관함 · 공유)"
          ],
          [
            "11",
            "중간 발표",
            "김관혁",
            "진행",
            "—"
          ],
          [
            "12",
            "중간 발표 피드백 반영",
            "김민상",
            "✏️ (팀이 채울 것)",
            "—"
          ],
          [
            "13",
            "자유 입력 · 마인드맵 검증과 오류 수정",
            "남궁연제",
            "최종 QA로 진행: 12월 16일 QA 스모크 26가지, 파비콘 404 수정",
            "PR #17"
          ],
          [
            "14",
            "최종 발표",
            "김관혁",
            "발표 예정",
            "—"
          ],
          [
            "추가",
            "수업 배포 (계획에 없던 일, 10~14주차 수업 내용)",
            "—",
            "11월 25일 CI/CD · 배포 PR #1~#11, 12월 2일 테스트 결과 표 · 부하 테스트 PR #12 · #14 (김민상), 12월 8일 수업 서버 이전 PR #15 (김관혁)",
            "https://github.com/konga22/idea-wheels/pulls?q=is%3Apr"
          ]
        ],
        size: "small"
      },
      {
        type: "list",
        items: [
          "역할이 계획과 달라진 이유: ✏️ (팀이 채울 것)"
        ]
      }
    ],
    scene: null
  },
  {
    id: "ai",
    section: "질문 대비 · AI 검증",
    title: "AI가 틀린 것을 이렇게 잡았어요",
    blocks: [
      {
        type: "quote",
        text: "팀원의 의견과 AI 결과를 무조건 받아들이지 않고 근거를 확인한다",
        by: "2주차에 정한 팀 AI 규칙"
      },
      {
        type: "table",
        head: [
          "단계",
          "내용"
        ],
        rows: [
          [
            "AI가 만든 것",
            "12월 2일 Claude와 함께 만든 테스트 요약 스크립트(scripts/ci-test-summary.mjs)가 테스트 파일 이름을 path.basename으로 잘랐다 (커밋 f2ca74c)"
          ],
          [
            "알아챈 방법",
            "로컬 Windows PC에서는 통과했는데, Linux에서 도는 GitHub Actions에서만 요약 테스트가 실패했다. Linux의 path.basename은 Windows 경로의 \\ 를 자르지 않는다"
          ],
          [
            "고친 것",
            "/ 와 \\ 둘 다로 자르게 바꾸고 같은 날 Actions에서 다시 통과했다 (커밋 bee08d6)"
          ],
          [
            "앱 안의 검증",
            "AI가 난타에서 읽었다는 조각이 난타 안에 정말 있는지 서버가 다시 대조해 verified로 표시한다"
          ]
        ],
        size: "small"
      }
    ],
    scene: null
  },
  {
    id: "expand",
    section: "부록 · 기능",
    title: "결과는 마인드맵이 되고, 가지에서도 난반사를 써요",
    blocks: [
      {
        type: "table",
        head: [
          "동작",
          "하는 일",
          "응답"
        ],
        rows: [
          [
            "더 뻗기",
            "이어지는 생각 2~3개",
            "2.7초"
          ],
          [
            "엉뚱하게",
            "새 난타에서 읽은 조각 2개",
            "2.5초"
          ],
          [
            "직접 쓰기",
            "손으로 적은 생각 하나",
            "–"
          ],
          [
            "잇기",
            "두 가지를 섞은 새 아이디어",
            "3.6초"
          ]
        ],
        mark: 1
      },
      {
        type: "list",
        items: [
          "**엉뚱하게**: 리트리버가 새로 친 난타에서 조각 2개를 읽어 주황 가지로 붙여요",
          "잇기 예: **귤 · 껍질 까기 × 애 · 애완동물** → 귤냥이 껍질 디버거"
        ]
      }
    ],
    scene: "expand"
  },
  {
    id: "mindmap",
    section: "부록 · 기능",
    title: "결과는 바로 마인드맵이 돼요",
    blocks: [
      {
        type: "list",
        items: [
          "**SVG로 직접** 그려요 — 마인드맵 라이브러리 없음",
          "끌어서 옮기고, 두 손가락으로 **50~250%** 확대",
          "조각 가지는 **주황**, 단어 · 생각 가지는 흰색"
        ]
      }
    ],
    hint: "오른쪽 가지를 눌러 보세요.",
    scene: "mindmap"
  },
  {
    id: "archive",
    section: "부록 · 기능",
    title: "모아 두고, 보내고, 내려받아요",
    blocks: [
      {
        type: "cards",
        items: [
          {
            title: "보관함",
            text: "브라우저에 100개까지. 고정 · 찾기 · 이름 바꾸기, 새로고침해도 이어져요"
          },
          {
            title: "공유 링크",
            text: "서버에 저장하지 않고 주소 뒤 #s=에 압축해서 보내요. 받는 쪽은 보기 전용"
          },
          {
            title: "PNG",
            text: "지금 테마 색 그대로 내려받기"
          }
        ]
      }
    ],
    scene: "archive"
  },
  {
    id: "model",
    section: "부록 · 측정",
    title: "해독 모델은 직접 재 보고 골랐어요",
    blocks: [
      {
        type: "table",
        head: [
          "모델",
          "해독 중간값"
        ],
        rows: [
          [
            "Haiku 5.5",
            "12.1초"
          ],
          [
            "Sonnet 5.5",
            "9.8초"
          ],
          [
            "Opus 5.5",
            "11.6초"
          ]
        ],
        mark: 1
      },
      {
        type: "list",
        items: [
          "작업마다 10번씩 불러서 쟀어요 (2026-10-17)",
          "품질은 Sonnet ≈ Opus > Haiku → **Sonnet 5.5**",
          "해독은 아직 5초를 못 맞춰서 리트리버 로딩이 기다림을 메워요"
        ]
      }
    ],
    scene: null
  },
  {
    id: "try",
    section: "직접 써 보기",
    title: "오른쪽 폰에서 직접 써 보세요",
    lead: "이 페이지의 폰은 진짜 앱이고, 진짜 Claude(Sonnet 5.5)가 답해요.\n휴대폰으로 열어도 같은 앱이에요.",
    blocks: [
      {
        type: "steps",
        items: [
          {
            title: "랜덤 아이디어",
            text: "주제를 적으면 리트리버가 난타를 치고, AI가 그 안의 낱말을 읽어 아이디어를 만들어요"
          },
          {
            title: "단어 조합",
            text: "분야를 고르면 단어 3개를 뽑아 섞어 줘요"
          },
          {
            title: "마인드맵",
            text: "결과의 가지에서 더 뻗기 · 엉뚱하게 · 잇기를 눌러 보세요"
          },
          {
            title: "보관함",
            text: "만든 아이디어는 이 브라우저에 남아요"
          }
        ]
      },
      {
        type: "notice",
        text: "휴대폰으로 열기: **daelim.minq.live/team1**"
      }
    ],
    hint: "R 키: 처음 화면으로 · Render가 30초 안에 답하지 못하면 예시 응답으로 대신 답해요",
    scene: "start",
    live: true
  }
]
