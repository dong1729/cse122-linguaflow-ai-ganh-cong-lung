#!/bin/sh
set -eu
umask 077
if [ "$VIDEO_DATA_DIR" != /data/linguaflow ]; then
  echo "Cần đặt VIDEO_DATA_DIR=/data/linguaflow, gắn ổ tại /data." >&2
  exit 1
fi
if ! awk '$5=="/data"{found=1} END{exit !found}' /proc/self/mountinfo; then
  echo "Chưa có volume tại /data. Gắn ổ trước khi nhận tài khoản để tránh mất dữ liệu khi cập nhật." >&2
  exit 1
fi
test ! -L "$VIDEO_DATA_DIR"
install -d -m 0700 -o node -g node "$VIDEO_DATA_DIR"
exec gosu node node /app/server.js
