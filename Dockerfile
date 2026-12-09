FROM public.ecr.aws/docker/library/node:24-bookworm-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install --global pnpm@11.6.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM public.ecr.aws/docker/library/node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN groupadd --gid 1001 adaba && useradd --uid 1001 --gid 1001 --no-create-home adaba
COPY --from=builder --chown=adaba:adaba /app/.next/standalone ./
COPY --from=builder --chown=adaba:adaba /app/.next/static ./.next/static
COPY --from=builder --chown=adaba:adaba /app/public ./public
USER adaba
EXPOSE 3000
CMD ["node", "server.js"]
