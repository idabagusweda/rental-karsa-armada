#!/usr/bin/env bash
# Semgrep audit runner untuk Rental Karsa.
# Tanpa login: memakai Semgrep Community Edition + ruleset publik registry.
# Usage:
#   ./scripts/semgrep-audit.sh           # scan lengkap, output terminal
#   ./scripts/semgrep-audit.sh --json    # tulis laporan JSON ke /tmp/semgrep-audit.json

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

RULESETS=(
  p/php
  p/javascript
  p/react
  p/owasp-top-ten
  p/secrets
  p/command-injection
  p/xss
  p/insecure-transport
  p/jwt
  p/docker-compose
)

TARGETS=(
  backend/app
  backend/config
  backend/routes
  backend/database/seeders
  frontend/src
  docker-compose.yml
  backend/Dockerfile
  frontend/Dockerfile
)

CONFIG_ARGS=()
for rs in "${RULESETS[@]}"; do
  CONFIG_ARGS+=(-c "$rs")
done

JSON_OUT="/tmp/semgrep-audit.out"
if [[ "${1:-}" == "--json" ]]; then
  JSON_OUT="/tmp/semgrep-audit.json"
  CONFIG_ARGS+=(--json)
fi

echo "Running Semgrep CE: ${#RULESETS[@]} rulesets x ${#TARGETS[@]} targets (no login required)"

semgrep scan \
  "${CONFIG_ARGS[@]}" \
  --no-git-ignore \
  --quiet \
  "${TARGETS[@]}" \
  > "$JSON_OUT" 2>/tmp/semgrep-audit.err

STATUS=$?

if [[ "$JSON_OUT" == *.json && -s "$JSON_OUT" ]]; then
  python3 - "$JSON_OUT" <<'PY'
import sys, json
try:
    d = json.load(open(sys.argv[1]))
except Exception as e:
    print("Gagal membaca output JSON:", e)
    sys.exit(1)
results = d.get("results", [])
errors = d.get("errors", [])
print(f"Findings: {len(results)}  Errors: {len(errors)}")
for r in results:
    sev = (r.get("extra") or {}).get("severity", "?")
    print(f"  [{sev}] {r['check_id']}  {r['path']}:{r['start']['line']}")
if errors:
    print("--- errors ---")
    for e in errors[:10]:
        print(" ", e.get("message", "")[:160])
PY
else
  echo "- stdout -"
  tail -45 "$JSON_OUT"
  echo "- stderr -"
  tail -10 /tmp/semgrep-audit.err
fi

exit $STATUS
