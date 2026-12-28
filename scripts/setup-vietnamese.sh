#!/bin/sh
# Isolated local translator. No need to change the video or Whisper Python packages.
set -eu
cd "$(dirname "$0")/.."
VI="${LF_VI_TOOLS:-${LF_VIDEO_TOOLS:-local-data/video-tools}/vi}"
name=translate-en_vi-1_9
if [ ! -x "$VI/bin/python" ]; then
  "${PYTHON:-python3.13}" -m venv "$VI"
fi
py="$VI/bin/python"
"$py" -m pip install --only-binary=:all: ctranslate2==4.9.3 sentencepiece==0.2.3
if [ ! -f "$VI/$name/model/model.bin" ]; then
  archive="${LF_VI_SOURCE:-$VI/$name.argosmodel}"
  if [ -z "${LF_VI_SOURCE:-}" ]; then
    curl -fLsS --proto '=https' --proto-redir '=https' --retry 2 \
      "https://argos-net.com/v1/$name.argosmodel" -o "$archive"
  fi
  "$py" -I - "$archive" "$VI" <<'PY'
import hashlib, sys, zipfile
from pathlib import Path
source, folder = map(Path, sys.argv[1:])
with source.open('rb') as file:
    if hashlib.file_digest(file,'sha256').hexdigest() != '86957101aa4099aa9a1a7492e41987d938d3cf0fdaf4fb684c0797a9d567dd16':
        sys.exit('Sai mã kiểm tra gói dịch Anh–Việt.')
with zipfile.ZipFile(source) as z:
    for item in ['README.md','metadata.json','sentencepiece.model','model/config.json','model/shared_vocabulary.json','model/model.bin']:
        z.extract('translate-en_vi-1_9/'+item, folder)
PY
fi
echo '["Welcome to the library."]' | "$py" -I -B backend/vietnamese.py
