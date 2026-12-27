FROM node:26.15.1-slim AS base

FROM base AS build
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install --global "$(node -p "require('./package.json').packageManager")"
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile
RUN pnpm build
RUN pnpm --filter @hns/server deploy --prod --legacy /server

FROM base AS server
ENV NODE_ENV=production
WORKDIR /server
RUN install --directory --owner=node --group=node /data
COPY --from=build /server ./
USER node

FROM nginxinc/nginx-unprivileged:1.30-alpine AS web
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
