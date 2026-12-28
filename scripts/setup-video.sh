#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
TOOLS="${LF_VIDEO_TOOLS:-local-data/video-tools}"
for tool in ffprobe ffmpeg curl; do
  command -v "$tool" >/dev/null || { echo "Thiếu $tool trong PATH"; exit 1; }
done
if [ ! -x "$TOOLS/bin/python" ]; then
  "${PYTHON:-python3.13}" -m venv "$TOOLS"
fi
"$TOOLS/bin/python" -m pip install --only-binary=:all: pywhispercpp==1.5.1 youtube-transcript-api==1.2.6
target="$TOOLS/ggml-base.en.bin"
if [ ! -f "$target" ]; then
  if [ -n "${WHISPER_SOURCE:-}" ]; then
    cp "$WHISPER_SOURCE" "$target.partial"
  else
    curl -fL --retry 2 https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin -o "$target.partial"
  fi
  digest="a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002"
  if command -v sha256sum >/dev/null; then
    echo "$digest  $target.partial" | sha256sum -c -
  else
    echo "$digest  $target.partial" | shasum -a 256 -c -
  fi
  mv "$target.partial" "$target"
fi
echo "Đã sẵn sàng xử lý video tiếng Anh."
