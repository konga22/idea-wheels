"""보조바퀴 DB 부하 테스트: DB를 거치는 주소와 안 거치는 주소를 같은 비율로 불러 시간 차이를 본다.

/api/health    : 서버만 답한다 (DB 안 거침)
/common/health : 수업 서버가 넣어 준 팀 MySQL(DB_HOST)에 연결이 열리는지 보고 답한다 (DB 거침)
규칙: 우리 팀 주소에만, 최대 30명, 한 번에 2분 이내.
쉬는 시간은 환경 변수 WAIT="최소,최대"(초)로 정한다. 기본 1~3초(12월 2일 테스트와 같음).
"""
import os
from locust import HttpUser, between, task

ALLOWED = "https://daelim.minq.live/team1"
lo, hi = (float(x) for x in os.environ.get("WAIT", "1,3").split(","))


class DbUser(HttpUser):
    wait_time = between(lo, hi)

    def on_start(self):
        if self.host.rstrip("/") != ALLOWED:
            raise RuntimeError(f"허락받지 않은 주소에는 부하를 주지 않는다: {self.host}")

    @task
    def server_only(self):
        with self.client.get("/api/health", name="서버만 /api/health", catch_response=True) as res:
            if res.status_code == 200 and res.json().get("ok") is True:
                res.success()
            else:
                res.failure(f"{res.status_code}")

    @task
    def with_db(self):
        with self.client.get("/common/health", name="DB까지 /common/health", catch_response=True) as res:
            body = res.json() if res.headers.get("content-type", "").startswith("application/json") else {}
            if res.status_code == 200 and body.get("database") == "up":
                res.success()
            else:
                res.failure(f"{res.status_code} database={body.get('database')}")
