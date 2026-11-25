# 수업 배포 서버(daelim.minq.live/teamN)와 ECR에 올릴 이미지.
# 수업 서버는 컨테이너의 8080 포트로 요청을 보내고, /common/health 로 상태를 확인한다.
# Render 는 이 파일을 쓰지 않는다(render.yaml 의 npm 빌드를 그대로 쓴다).
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production \
    PORT=8080

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server ./server
COPY shared ./shared
COPY public ./public

USER node
EXPOSE 8080
CMD ["node", "server/index.js"]
