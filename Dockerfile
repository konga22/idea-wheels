# 수업 배포 서버(daelim.minq.live/teamN)와 ECR에 올릴 이미지.
# 수업 서버는 컨테이너의 8080 포트로 요청을 보내고, /common/health 로 상태를 확인한다.
# Render 는 이 파일을 쓰지 않는다(render.yaml 의 npm 빌드를 그대로 쓴다).
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080 \
    AI_RELAY_URL=https://idea-wheels.onrender.com
# AI_RELAY_URL: Claude 키가 없는 곳(수업 서버)에서는 AI 요청을 키가 있는 Render 로 넘겨 진짜 답을 받는다.
# 키가 있는 곳(Render)은 키가 먼저라 넘기지 않는다. 비밀값이 아니라 이미지에 넣어도 된다.

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server ./server
COPY shared ./shared
COPY public ./public

USER node
EXPOSE 8080
CMD ["node", "server/index.js"]
