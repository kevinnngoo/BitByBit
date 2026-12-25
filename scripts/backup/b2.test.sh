#!/usr/bin/env bash
# Tests for b2.sh with a stand-in `aws`. No network, no secrets.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
fail() { echo "FAIL: $1"; exit 1; }

export AWS_ACCESS_KEY_ID=$'\nkey-id\r\n' AWS_SECRET_ACCESS_KEY=$' app-key\n'
export B2_BUCKET=$'my-bucket\r\n' B2_ENDPOINT=$'s3.us-east-005.backblazeb2.com/\n'
# shellcheck source=/dev/null
source "$here/b2.sh" > /dev/null

[ "$AWS_ACCESS_KEY_ID" = key-id ] || fail "key id not trimmed"
[ "$AWS_SECRET_ACCESS_KEY" = app-key ] || fail "app key not trimmed"
[ "$B2_BUCKET" = my-bucket ] || fail "bucket not trimmed"
[ "$B2_ENDPOINT" = https://s3.us-east-005.backblazeb2.com ] || fail "endpoint not normalized: $B2_ENDPOINT"
[ "$AWS_DEFAULT_REGION" = us-east-005 ] || fail "region not taken from the endpoint: $AWS_DEFAULT_REGION"

aws() { echo 1; }
[ "$(b2_exists latest-counts.json)" = yes ] || fail "existing file not found"
aws() { echo 0; }
[ "$(b2_exists latest-counts.json)" = no ] || fail "missing file reported as present"
aws() { echo "AccessDenied" >&2; return 254; }
if b2_exists latest-counts.json > /dev/null 2>&1; then fail "a storage error must not look like a missing file"; fi
echo "b2 tests passed"
