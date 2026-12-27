FROM node:26.15.1-slim AS build
WORKDIR /repo
RUN npm install --global pnpm@12.31.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/core/package.json packages/core/
COPY packages/db/package.json packages/db/
COPY packages/transit/package.json packages/transit/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build
RUN pnpm --filter @hns/server deploy --prod --legacy /server

FROM node:26.15.1-slim AS server
ENV NODE_ENV=production
WORKDIR /server
RUN install --directory --owner=node --group=node /data
COPY --from=build /server ./
USER node
CMD ["node", "dist/api.js"]

FROM nginxinc/nginx-unprivileged:1.30-alpine AS web
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
