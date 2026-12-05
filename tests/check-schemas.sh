#!/usr/bin/env bash
# Checks that the JSON Schemas accept the real data and the synthetic fixtures in
# tests/schema/valid/, and reject every fixture in tests/schema/invalid/.
#
# Fixtures are named <schema>[-<case>].json, where <schema> is "walls" or "portland".
# Run from anywhere: tests/check-schemas.sh
# Override the validator with CHECK_JSONSCHEMA="check-jsonschema" if it is installed.
set -uo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root" || exit 1

read -r -a validator <<<"${CHECK_JSONSCHEMA:-uvx --from check-jsonschema==0.40.0 check-jsonschema}"

failures=0
passes=0

pass() {
  passes=$((passes + 1))
  echo "ok   $1"
}

fail() {
  failures=$((failures + 1))
  echo "FAIL $1"
}

# Which schema a fixture is checked against, from its file name.
schema_for() {
  local name
  name="$(basename "$1" .json)"
  echo "${name%%-*}.schema.json"
}

validate() {
  "${validator[@]}" --schemafile "$1" "$2" >/dev/null 2>&1
}

# True only if the validator ran and reported schema errors (not, say, a parse error
# or a validator that failed to start).
rejects() {
  local output
  output="$("${validator[@]}" --schemafile "$1" "$2" 2>&1)"
  [[ "$output" == *"Schema validation errors were encountered"* ]]
}

if "${validator[@]}" --check-metaschema walls.schema.json portland.schema.json; then
  pass "schemas are valid JSON Schema"
else
  fail "schemas are valid JSON Schema (or the validator did not run)"
  exit 1
fi

for data in walls.json portland.json tests/schema/valid/*.json; do
  schema="$(schema_for "$data")"
  if validate "$schema" "$data"; then
    pass "$schema accepts $data"
  else
    fail "$schema accepts $data"
  fi
done

for data in tests/schema/invalid/*.json; do
  schema="$(schema_for "$data")"
  if rejects "$schema" "$data"; then
    pass "$schema rejects $data"
  else
    fail "$schema rejects $data"
  fi
done

echo "$passes passed, $failures failed"
[ "$failures" -eq 0 ]
