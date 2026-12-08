"""보조바퀴(idea-wheels) 부하 테스트 — 수업 14주차 2부.

교수님 예제(load-test/locustfile.py)는 Spring API(회원가입·로그인·피드)를 부른다.
우리 앱은 로그인이 없으므로, 사용자가 실제로 하는 일을 비율로 흉내 낸다:
  첫 화면 열기 > 단어 목록 받기 > 서버 상태 확인 > DB 까지 보는 health.

아이디어 만들기(POST /api/ideas/*, /api/map/*)는 넣지 않았다.
서버가 IP 하나당 1분에 20번까지만 받기 때문에(rateLimit), 한 PC 에서 30명을 흉내 내면
대부분 429 로 거절되어 "서버가 느린지"가 아니라 "제한이 걸렸는지"만 보이게 된다.

규칙: 우리 팀 주소에만, 최대 30명까지, 한 번에 2분 이내로.
  python -m locust -f load-test/locustfile.py --host https://daelim.minq.live/team1
  (화면 없이) ... --headless -u 10 -r 2 -t 60s --csv load-test/results/u10
"""
from locust import HttpUser, between, task

ALLOWED_HOSTS = ("https://daelim.minq.live/team1", "http://localhost", "http://127.0.0.1")


class IdeaWheelsUser(HttpUser):
    # 사람은 화면을 보고 생각하느라 1~3초 쉬었다가 다음 일을 한다
    wait_time = between(1, 3)

    def on_start(self):
        if not self.host.startswith(ALLOWED_HOSTS):
            raise RuntimeError(f"허락받지 않은 주소에는 부하를 주지 않는다: {self.host}")

    @task(5)
    def open_home(self):
        self.client.get("/", name="GET / (첫 화면)")

    @task(3)
    def load_words(self):
        self.client.get("/data/words.json", name="GET /data/words.json")

    @task(2)
    def api_health(self):
        with self.client.get("/api/health", name="GET /api/health", catch_response=True) as res:
            if res.status_code == 200 and res.json().get("ok") is True:
                res.success()
            else:
                res.failure(f"api health 이상: {res.status_code}")

    @task(1)
    def common_health(self):
        # 배포 관문이 보는 주소. DB 까지 확인하므로 가장 무거운 GET 이다
        with self.client.get("/common/health", name="GET /common/health (DB)", catch_response=True) as res:
            body = res.json() if res.status_code == 200 else {}
            if body.get("status") == "ok" and body.get("database") == "up":
                res.success()
            else:
                res.failure(f"health 이상: {res.status_code} {body}")
