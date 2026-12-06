#!/usr/bin/env bash
# Lightweight AIDL sanity check (no AOSP tree needed): every .aidl declares a
# package, every interface/parcelable/enum filename matches its declared type,
# and imports resolve within the package. Full codegen happens in the image job.
set -euo pipefail

AIDL_DIR="device-api/aidl/one/openglass/device"
fail=0

shopt -s nullglob
aidl_files=("$AIDL_DIR"/*.aidl)
if [ "${#aidl_files[@]}" -eq 0 ]; then
  echo "FAIL: no AIDL interfaces found under $AIDL_DIR"
  exit 1
fi

for f in "${aidl_files[@]}"; do
  base="$(basename "$f" .aidl)"
  grep -q '^package one.openglass.device;' "$f" || { echo "FAIL $f: missing/incorrect package"; fail=1; }
  if ! grep -Eq "(interface|parcelable|enum)[[:space:]]+$base\b" "$f"; then
    echo "FAIL $f: no type named '$base' (filename must match declared type)"; fail=1
  fi
done

# Imports must point at a sibling type that exists.
while read -r line; do
  type="$(echo "$line" | sed -E 's/.*import one\.openglass\.device\.([A-Za-z0-9_]+);.*/\1/')"
  [ -f "$AIDL_DIR/$type.aidl" ] || { echo "FAIL: import of missing type $type"; fail=1; }
done < <(grep -rh '^import one.openglass.device' "$AIDL_DIR" || true)

[ "$fail" -eq 0 ] && echo "AIDL sanity: OK (${#aidl_files[@]} files)"
exit "$fail"
