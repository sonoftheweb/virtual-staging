#!/bin/sh
set -eu

: "${MINIO_ROOT_USER:?MINIO_ROOT_USER is required}"
: "${MINIO_ROOT_PASSWORD:?MINIO_ROOT_PASSWORD is required}"
: "${S3_BUCKET:?S3_BUCKET is required}"

alias_name="local"
endpoint="http://minio:9000"

attempt=1
while [ "$attempt" -le 30 ]; do
  if mc alias set "$alias_name" "$endpoint" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null 2>&1; then
    break
  fi
  echo "minio-init: waiting for MinIO (attempt $attempt/30)"
  attempt=$((attempt + 1))
  sleep 2
done

if [ "$attempt" -gt 30 ]; then
  echo "minio-init: MinIO did not become ready" >&2
  exit 1
fi

mc mb --ignore-existing "$alias_name/$S3_BUCKET"
mc anonymous set private "$alias_name/$S3_BUCKET"
echo "minio-init: bucket $S3_BUCKET is ready and private"
