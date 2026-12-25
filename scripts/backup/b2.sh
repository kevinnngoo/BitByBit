#!/usr/bin/env bash
# Backblaze B2 helpers. Source this; it reads the AWS_*/B2_* environment variables.
# Pasted secrets often carry a stray line break, which makes an invalid HTTP header,
# so every value is stripped of whitespace (none of them can legitimately contain any).
b2_clean() {
  local v="${!1//[[:space:]]/}"
  # The trimmed value differs from the stored secret, so ask GitHub to mask it too.
  if [ -n "$v" ]; then echo "::add-mask::$v"; fi
  export "$1=$v"
}
for b2_var in AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY B2_BUCKET B2_ENDPOINT; do b2_clean "$b2_var"; done

B2_ENDPOINT="https://${B2_ENDPOINT#*://}"
export B2_ENDPOINT="${B2_ENDPOINT%/}"
# https://s3.<region>.backblazeb2.com: requests must be signed for that region.
b2_host="${B2_ENDPOINT#https://s3.}"
export AWS_DEFAULT_REGION="${b2_host%%.*}"
# Only send the checksum headers S3-compatible services are required to support.
export AWS_REQUEST_CHECKSUM_CALCULATION=when_required
export AWS_RESPONSE_CHECKSUM_VALIDATION=when_required

s3() { aws s3 --endpoint-url "$B2_ENDPOINT" "$@"; }

# Prints yes or no. A storage error is a failure, never "no".
b2_exists() {
  local n
  n="$(aws s3api list-objects-v2 --endpoint-url "$B2_ENDPOINT" --bucket "$B2_BUCKET" \
    --prefix "$1" --query 'length(Contents || `[]`)' --output text)" || return 1
  if [ "$n" -gt 0 ]; then echo yes; else echo no; fi
}
