#!/usr/bin/env bash
# Download observed C04 from the official endpoints already used by the IERS audit.
# Print only the chosen source URL to stdout; callers audit the raw bytes.
set -euo pipefail
if [[ $# -ne 1 ]]; then
  echo 'Usage: fetch-iers-c04.sh OUTPUT_FILE' >&2
  exit 2
fi
output="$1"
partial="$(mktemp "${output}.part.XXXXXX")"
trap 'rm -f -- "$partial"' EXIT
for source in \
  'https://datacenter.iers.org/data/254/eopc04_20u24.1962-now.txt' \
  'https://hpiers.obspm.fr/iers/eop/eopc04/eopc04.1962-now'; do
  : > "$partial"
  if curl --fail --location --retry 2 --retry-all-errors --connect-timeout 15 --max-time 90 --retry-max-time 90 --proto '=https' --proto-redir '=https' "$source" -o "$partial" && [[ -s "$partial" ]]; then
    mv -- "$partial" "$output"
    printf '%s\n' "$source"
    exit 0
  fi
  echo "C04 download unavailable: $source" >&2
done
echo 'Both official C04 endpoints were unavailable.' >&2
exit 1
