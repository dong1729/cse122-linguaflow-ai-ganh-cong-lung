# Disposable Campus classroom on Render Free. Persistent deployments use deploy/Dockerfile.
FROM node:24-bookworm-slim AS build
WORKDIR /src
COPY scripts scripts
COPY assets assets
COPY js js
COPY css css
COPY backend backend
COPY pages pages
COPY docs/host-server.md docs/
COPY deploy deploy
COPY index.html 404.html server.js package.json ./
RUN node scripts/build-server.mjs /filtered

FROM node:24-bookworm-slim
ENV NODE_ENV=production LF_HOSTED=1 COOKIE_SECURE=1 HOST=0.0.0.0 PORT=10000 \
    VIDEO_DATA_DIR=/tmp/lf-campus OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 \
    NODE_OPTIONS=--max-old-space-size=220
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates ffmpeg espeak-ng python3 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /filtered/ ./
COPY deploy/demo.mjs deploy/demo.mjs
USER node
EXPOSE 10000
CMD ["node","deploy/demo.mjs"]
