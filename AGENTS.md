# AGENTS.md

A hand-maintained JSON dataset of indoor climbing walls (mostly London and the South East), its
JSON Schema, a separate list of Portland climbing routes, and two small readers: a React + d3
table (`web/`) and a Rust CLI (`cli/`, binary `walldata`).

## Layout

| Path | What |
| --- | --- |
| `walls.json` | The data: one object per wall. Keep it at the root: both tools fetch it from `main` on GitHub |
| `walls.schema.json` | JSON Schema (draft 7) for `walls.json` |
| `portland.json`, `portland.schema.json` | Portland (Dorset) sport/trad routes and their schema |
| `web/` | Create React App + d3 table viewer; entry point `web/src/App.js`, ESLint flat config `web/eslint.config.mjs` |
| `cli/` | Rust 2021 crate `walldata`; entry point `cli/src/main.rs` |
| `tests/` | `check-schemas.sh` and the valid/invalid schema fixtures |
| `.github/workflows/lint.yml` | CI: schema validation and schema tests, rustfmt/clippy and cargo test, ESLint and the web tests |

## Build, test, lint

The same checks CI runs, from the repository root:

```bash
# Data (uv)
uvx --from check-jsonschema==0.40.0 check-jsonschema --check-metaschema walls.schema.json portland.schema.json
uvx --from check-jsonschema==0.40.0 check-jsonschema --schemafile walls.schema.json walls.json
uvx --from check-jsonschema==0.40.0 check-jsonschema --schemafile portland.schema.json portland.json
tests/check-schemas.sh   # metaschema check; schemas accept walls.json/portland.json and tests/schema/valid/*, reject every tests/schema/invalid/* fixture (needs uvx; override with CHECK_JSONSCHEMA="check-jsonschema")

# web/ (CI uses Node 20)
cd web && npm ci && npm run lint && CI=true npm test -- --watchAll=false
cd web && CI=true npm test -- --watchAll=false --coverage   # the same tests with a coverage report (not in CI)

# cli/ (stable Rust with rustfmt and clippy)
cd cli && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

`npm run build` (in `web/`) makes a production build in `web/build/`; `npm start` is the dev
server on port 3000. Tests: Jest tests in `web/src/*.test.js`. The table logic is in
`web/src/wallTable.js`. d3 is not mocked: `jest.transformIgnorePatterns` in `package.json` lets
Jest transpile d3's ESM packages. The CLI has unit tests in `cli/src/main.rs`, including one that
renders every wall in the root `walls.json` via `include_str!`, so data edits can fail
`cargo test`. Schema tests are in `tests/check-schemas.sh`, with synthetic fixtures under
`tests/schema/{valid,invalid}/` named `<schema>[-case].json`.

## Conventions

- **Editing a wall:** copy an existing entry so every section is present (`name`, `address`,
  `location`, `facilities`, `opening_times`, `transport_links`, `contact_details`,
  `types_of_climbing`, `equipment_hire`, `entry_prices`, `social_media`). Unknown booleans are
  `null`, unknown strings `""`; prices are numbers. Validate against the schema afterwards.
  `walls.schema.json` validates each array item; `parking` and the `types_of_climbing` flags may
  be `null`.
- Both tools read `walls.json` from
  `https://raw.githubusercontent.com/m-d-johnson/climbingwall-data/main/walls.json` (hard-coded
  in `web/src/App.js` and `cli/src/main.rs`), so data changes only show in the tools after they
  merge to `main`. To try local edits, change that URL temporarily.
- **Run the CLI from `cli/` (`cargo run`), never with the root as the working directory** (for
  example `cargo run --manifest-path cli/Cargo.toml` or `cli/target/debug/walldata`): it downloads
  `walls.json` into the current directory, so from the root it overwrites the dataset with
  `main`'s copy. In `cli/` the downloaded copy is git-ignored. (Plain `cargo run` from the root
  just fails: there is no `Cargo.toml` there.)
- Rust is formatted with rustfmt and must be clippy-clean with `-D warnings`; JavaScript must pass
  ESLint with no warnings.
- Commit messages: short imperative sentences (`Add lint CI: …`, `Format cli with rustfmt`),
  sometimes with a `docs:` prefix.

## Working rules

- Change things on a branch and open a pull request; don't push to `main`.
- Never commit secrets, tokens, `.env` files or private keys.
- In Claude Code cloud sessions use `gh api` (REST) rather than `gh pr` / `gh issue`: the GitHub
  proxy blocks GraphQL.

## Environment

**Cloud-ready.** Node, Rust and Python are on the Claude Code cloud VM; in cloud sessions
`.claude/hooks/cloud-setup.sh` (a SessionStart hook) installs uv from astral.sh when it's
missing, for the schema checks. The environment's network access must allow `astral.sh`, GitHub
release downloads, PyPI, npm and crates.io (Limited mode may block some). `cargo run` and the web
app also fetch `walls.json` from `raw.githubusercontent.com`.
