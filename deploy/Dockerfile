# Build context is the private, filtered folder from scripts/build-server.mjs.
FROM node:24-bookworm-slim
ENV NODE_ENV=production LF_HOSTED=1 COOKIE_SECURE=1 HOST=0.0.0.0 PORT=5179 \
    VIDEO_DATA_DIR=/data/linguaflow LF_VIDEO_TOOLS=/opt/video-tools \
    PYTHONDONTWRITEBYTECODE=1 OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl ffmpeg python3 python3-venv libgomp1 espeak-ng gosu \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY scripts/setup-video.sh scripts/setup-vietnamese.sh scripts/
COPY backend/vietnamese.py backend/vietnamese.py
RUN PYTHON=python3 PIP_NO_CACHE_DIR=1 sh scripts/setup-video.sh \
    && PYTHON=python3 PIP_NO_CACHE_DIR=1 sh scripts/setup-vietnamese.sh \
    && /opt/video-tools/bin/python -c 'from pywhispercpp.model import Model; from youtube_transcript_api import YouTubeTranscriptApi' \
    && espeak-ng -v en-us -w /tmp/voice-test.wav 'Welcome to LinguaFlow' && test -s /tmp/voice-test.wav && rm /tmp/voice-test.wav
COPY ./ /app/
RUN node --check server.js && sh -n deploy/start.sh && mkdir -p /data
EXPOSE 5179
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 CMD curl -fsS http://127.0.0.1:$PORT/api/health || exit 1
ENTRYPOINT ["/bin/sh", "/app/deploy/start.sh"]
