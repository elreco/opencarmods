FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY apps/web apps/web
COPY apps/connector apps/connector
COPY LICENSE ./
COPY packages packages
COPY tsconfig.json .
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ARG REVISION=unknown
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 REVISION=$REVISION
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/apps/web/dist apps/web/dist
COPY packages packages
COPY apps/server apps/server
COPY package.json LICENSE ./
USER node
EXPOSE 8080
CMD ["node","apps/server/index.mjs"]
