# One image: the API, which also serves the web app.
# The build only makes JavaScript, so it runs once, on the builder's own architecture.
FROM --platform=$BUILDPLATFORM node:26.3.0-alpine AS build
RUN npm install -g pnpm@11.5.2
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build
RUN pnpm --filter @coreloom-crew/api deploy --legacy --prod --ignore-scripts /deploy
RUN mv /deploy/node_modules apps/api/build/node_modules && mv apps/web/dist apps/api/build/public

FROM node:26.3.0-alpine
ARG CREW_VERSION
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3333 CREW_VERSION=$CREW_VERSION
COPY --from=build /repo/apps/api/build /app
COPY hub/start.sh /app/start.sh
WORKDIR /app
USER node
EXPOSE 3333
CMD ["sh", "start.sh"]
