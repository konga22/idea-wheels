// 발표 슬라이드 내용. 글자는 h()로 넣으므로 태그를 쓰지 않는다. **굵게** · `코드`만 알아본다.
// scene: 오른쪽 앱 화면에 틀 장면 (js/demo/scenes.js). null이면 앞 슬라이드의 화면을 그대로 둔다.
// 틀은 기말평가 안내의 발표 순서(설명 3분 → 시연 5분 → 숫자 2분 → 질문 5분).
// 설명의 주인공은 우리 팀 기능 난반사 랜덤: 공통 주제는 모든 팀이 같고, 기획에서 바뀐 것도 난반사라서.
// 숫자는 노션 '기말 제출' · GitHub Actions · scripts/results/ 의 실제 기록이다.

/**
 * @typedef {{ type: 'steps', items: { title: string, text?: string }[] }
 *   | { type: 'list', items: string[] }
 *   | { type: 'cards', items: { title: string, text: string, tone?: 'blue' | 'orange' }[] }
 *   | { type: 'table', head: string[], rows: string[][], mark?: number, status?: number }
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
 * @typedef {{ id: string, section: string, title: string, lead?: string, blocks?: Block[], hint?: string, scene: string | null, cover?: boolean }} Slide
 */

/** @type {Slide[]} */
export const SLIDES = [
  {
    id: "intro",
    section: "팀 낌꽌혂 · 기말 발표",
    title: "보조바퀴",
    lead: "공통 주제 ‘아이디어 보조 시스템’에 우리 팀은 난반사 랜덤을 더했어요.\n리트리버가 친 키보드 난타에서 AI가 낱말을 읽어 아이디어의 출발점으로 써요.",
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
    id: "expand",
    section: "설명 · 마인드맵으로 넓히기",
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
    id: "plan",
    section: "설명 · 기획 대비 결과",
    title: "공통 주제의 꼭 할 것은 모두, 바뀐 것은 이유와 함께",
    blocks: [
      {
        type: "table",
        head: [
          "구분",
          "기능",
          "결과",
          "바뀐 점과 이유"
        ],
        status: 2,
        rows: [
          [
            "Must",
            "분야 선택 · 단어 3개 · 다시 뽑기",
            "완료",
            "분야 3개, 분야마다 단어 30개"
          ],
          [
            "Must",
            "AI 아이디어 생성 · 반복",
            "완료",
            "결과를 글 대신 마인드맵으로 (5주차 화면 설계)"
          ],
          [
            "Should",
            "저장 · 이전 기록",
            "완료",
            "서버 DB 대신 브라우저 저장 (6주차 결정)"
          ],
          [
            "Should",
            "자유 입력 해석",
            "바뀜 → 완료",
            "‘난반사 랜덤’으로. 평범한 요청은 뻔한 답으로 모여서"
          ],
          [
            "Should",
            "사용자 정의 분야",
            "일부",
            "분야 이름으로 시작은 되지만 단어 목록은 저장 안 함"
          ],
          [
            "Should",
            "사용자 정의 단어",
            "안 함",
            "넓히기에 먼저 시간을 씀. 대신 가지 ‘직접 쓰기’"
          ],
          [
            "추가",
            "마인드맵 넓히기 · PNG · 공유 링크",
            "완료",
            "5주차 화면 설계에서 추가"
          ]
        ],
        mark: 3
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
          "랜덤 아이디어 · 주제 적기",
          "리트리버 난타 → 해독 결과",
          "마인드맵 · 엉뚱하게",
          "단어 조합 · 다시 뽑기 · 창조",
          "보관함 저장",
          "공유 링크"
        ]
      },
      {
        type: "notice",
        text: "수업 서버에는 Claude 키를 두지 않아 **예시 응답 모드**로 답해요. 실제 Claude 답은 `idea-wheels.onrender.com`에서 보여 드려요."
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
          "오늘 main 실행 #20: 테스트 13초 → 이미지 20초, 모두 성공",
          "일부러 실수를 넣은 PR #13: 테스트 1개 실패 → 배포 단계를 건너뛰어 서버는 그대로"
        ]
      }
    ],
    scene: null
  },
  {
    id: "numbers",
    section: "숫자 · 2분",
    title: "제대로 돈다는 것을 숫자로",
    blocks: [
      {
        type: "metrics",
        items: [
          {
            label: "자동 테스트",
            value: "139",
            unit: "개 통과 · 실패 0",
            note: "대표: health가 DB에 못 닿으면 503 → 고장 난 버전은 배포되지 않음",
            tone: "blue"
          },
          {
            label: "QA · 실제 화면",
            value: "26",
            unit: "가지 모두 통과",
            note: "첫 실행 26가지 중 25가지 통과. 첫 화면 콘솔 404를 찾아 테스트 먼저 쓰고 고침",
            tone: "orange"
          },
          {
            label: "부하 · 10명 → 30명",
            value: "220",
            unit: "ms 그대로 (95%ile)",
            note: "RPS 4.4 → 13.3, 실패 0. 사람이 3배면 처리량도 3배",
            tone: "blue"
          },
          {
            label: "4주차 목표 4개",
            value: "2",
            unit: "달성 · 1 거의 · 1 미달",
            note: "단어 30개 · 다시 뽑기 달성, 창조는 10번 중 8번 5초 이내. 우리 기능 해독은 중앙값 9.8초로 미달",
            tone: "orange"
          }
        ]
      }
    ],
    scene: null
  },
  {
    id: "schedule",
    section: "질문 대비 · 일정과 역할",
    title: "계획과 실제는 이렇게 달라졌어요",
    lead: "구현은 10월 17일에 앞당겨 끝냈고, 남은 주차는 배포와 검증에 썼어요.",
    blocks: [
      {
        type: "table",
        head: [
          "계획 (4주차 기획서)",
          "책임",
          "실제",
          "기록"
        ],
        status: 2,
        rows: [
          [
            "5주차 화면 명세 · 종이 테스트",
            "남궁연제",
            "계획대로",
            "노션 5주차"
          ],
          [
            "6주차 구성도 · API 목록",
            "김관혁",
            "계획대로",
            "노션 6주차"
          ],
          [
            "9~12주차 단어 · AI 연동 · 저장",
            "남궁연제 · 김민상",
            "앞당김",
            "10월 17일 0~5단계 커밋 (김민상)"
          ],
          [
            "13주차 검증과 오류 수정",
            "남궁연제",
            "최종 QA로",
            "12월 15일 PR #17, 버그 1개 수정"
          ],
          [
            "계획에 없던 일: 수업 배포",
            "—",
            "추가",
            "11~12월 CI/CD, 12월 8일 서버 이전 PR #15 (김관혁)"
          ]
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
        type: "case",
        steps: [
          {
            label: "AI가 만든 것",
            text: "Claude가 짠 테스트 요약 스크립트가 파일 이름을 `path.basename`으로 잘랐어요 (커밋 f2ca74c)"
          },
          {
            label: "알아챈 방법",
            text: "로컬에서는 통과했는데 Linux에서 도는 Actions에서만 테스트가 실패했어요",
            tone: "orange"
          },
          {
            label: "고친 것",
            text: "`/`와 `\\` 둘 다로 자르게 바꾸고, 같은 날 다시 통과 (커밋 bee08d6)",
            tone: "blue"
          }
        ]
      },
      {
        type: "list",
        items: [
          "앱 안에서도 같은 원칙: AI가 난타에서 읽었다는 조각이 **정말 있는지 서버가 다시 확인**해요 (verified)"
        ]
      },
      {
        type: "quote",
        text: "팀원의 의견과 AI 결과를 무조건 받아들이지 않고 근거를 확인한다",
        by: "2주차에 정한 팀 AI 규칙"
      }
    ],
    scene: null
  },
  {
    id: "words",
    section: "부록 · 공통 주제",
    title: "분야를 고르면 단어 3개",
    blocks: [
      {
        type: "list",
        items: [
          "**음식 개발 · 프로그램 개발 · 공모전 주제** 중에 고르거나 직접 적어요",
          "**다시 뽑기**는 방금 나온 단어를 피해서 뽑아요",
          "다시 뽑기 목표 **0.5초** — 1000번 뽑아도 0.5초보다 한참 빨라요 (테스트)"
        ]
      }
    ],
    hint: "오른쪽에서 ‘다시 뽑기’나 ‘창조’를 눌러 보세요.",
    scene: "words"
  },
  {
    id: "combo",
    section: "부록 · 공통 주제",
    title: "세 단어를 모두 쓴 아이디어 하나",
    blocks: [
      {
        type: "words",
        words: [
          "고구마",
          "바닐라",
          "김치"
        ],
        result: "김치 국물 소스를 곁들인 바닐라 군고구마 아이스크림"
      },
      {
        type: "list",
        items: [
          "단어마다 가지가 하나씩 생겨서 그대로 **마인드맵 씨앗**이 돼요",
          "Claude Sonnet 5.5 · 중간값 **4.6초**"
        ]
      }
    ],
    scene: "combo"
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
    title: "모델은 직접 재 보고 골랐어요",
    blocks: [
      {
        type: "table",
        head: [
          "모델",
          "창조 중간값",
          "해독 중간값",
          "1회 비용 (창조)"
        ],
        rows: [
          [
            "Haiku 5.5",
            "3.3초",
            "12.1초",
            "$0.0002"
          ],
          [
            "Sonnet 5.5",
            "4.6초",
            "9.8초",
            "$0.0047"
          ],
          [
            "Opus 5.5",
            "7.0초",
            "11.6초",
            "$0.0090"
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
  }
]
