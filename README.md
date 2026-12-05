# climbingwall-data

I found myself having to come up with a list of climbing walls in my area(s), then had to do it again. Then I had two lists that weren't in sync. This is a means to have a single source of truth for what I wanted to do.

The repository holds a hand-maintained JSON dataset of indoor climbing walls (mostly London and the South East, plus a few elsewhere in England: Hereford and Lancashire/Cumbria), a JSON Schema that describes it, and two small tools that read it:

- **`web/`**, a React + d3 page that renders the walls as a table.
- **`cli/`**, a Rust command-line tool (`walldata`) that prints a short contact summary for each wall.

## Features

- **One dataset (`walls.json`)** with one record per wall: address, coordinates with OpenStreetMap / Google Maps links, facilities, opening times (including peak hours), nearby transport, contact details, the types of climbing offered (bouldering, top rope, lead), equipment hire and prices, entry prices, and social media links. Unknown values are `null` or `""`.
- **A JSON Schema (`walls.schema.json`, draft 7)** that documents the record shape.
- **A web table** that shows each wall's name, address, postcode, a Google Maps link, the types of climbing, its facilities, contact links (phone / email / website), opening times and gear hire.
- **A CLI summary.** For each wall it prints the name, the telephone number or email, and the latitude/longitude.
- **A separate list of Portland routes (`portland.json`)**: sport/trad routes on Portland, Dorset, each with a name, grade, location and short description. It has its own schema, `portland.schema.json`.

## Requirements

| Part | Needs |
|------|-------|
| `web/` | Node.js 20+ and npm |
| `cli/` | A Rust toolchain (stable, 2021 edition), with network access to `raw.githubusercontent.com` |
| Data validation (optional) | [`check-jsonschema`](https://github.com/python-jsonschema/check-jsonschema), e.g. via `uvx` or `pipx` |

## Configuration

Neither tool takes environment variables, config files or command-line flags.

Both tools fetch the dataset from this repository's `main` branch on GitHub:

```
https://raw.githubusercontent.com/m-d-johnson/climbingwall-data/main/walls.json
```

The URL is hard-coded in `web/src/App.js` and `cli/src/main.rs`. **Changes to `walls.json` only show up in the tools after they are merged to `main`.** To try local edits, change that URL.

## Usage

### Web table

```bash
cd web
npm install
npm start          # dev server on http://localhost:3000
npm run build      # production build in web/build/
```

### CLI

```bash
cd cli
cargo run
```

The tool downloads `walls.json` into the **current directory**, then prints one block per wall:

```
Name: The XC
Contact: 01442 952333 or enquiries@thexc.co.uk
51.7476491, -0.457079
```

Missing fields are replaced with placeholders such as `No telephone number available`.

> Run it from `cli/`, where the downloaded `walls.json` is git-ignored. If you run it from the repository root, it overwrites the root `walls.json` with the copy on GitHub `main`.

### Validating the data

```bash
uvx check-jsonschema --schemafile walls.schema.json walls.json
uvx check-jsonschema --schemafile portland.schema.json portland.json
```

## Adding or editing a wall

Add an object to the top-level array in `walls.json`. Copy an existing entry so that every section is present (`name`, `address`, `location`, `facilities`, `opening_times`, `transport_links`, `contact_details`, `types_of_climbing`, `equipment_hire`, `entry_prices`, `social_media`). Use `null` for unknown booleans and `""` for unknown strings. Prices are numbers.

## Project layout

| Path | What it is |
|------|------------|
| `walls.json` | The data: one array entry per climbing wall. Both tools fetch it from this repo's `main` branch on GitHub, so keep it at the root. |
| `walls.schema.json` | JSON Schema (draft 7) for `walls.json`. |
| `portland.json` | Separate list of Portland sport/trad routes (name, grade, location, description). |
| `portland.schema.json` | JSON Schema for `portland.json`. |
| `web/` | React + d3 table viewer (Create React App). Entry point: `web/src/App.js`. |
| `cli/` | Rust tool `walldata`. Entry point: `cli/src/main.rs`. |
| `tests/` | `check-schemas.sh` and the synthetic valid/invalid fixtures it checks the schemas against. |
| `.github/workflows/lint.yml` | CI: schema validation and schema tests, rustfmt/clippy and the CLI tests, ESLint and the web tests. |

## Development

```bash
# Data
uvx check-jsonschema --check-metaschema walls.schema.json portland.schema.json
uvx check-jsonschema --schemafile walls.schema.json walls.json
uvx check-jsonschema --schemafile portland.schema.json portland.json
tests/check-schemas.sh               # schemas accept the data and tests/schema/valid/, reject tests/schema/invalid/

# web/
cd web
npm ci
npm run lint                         # ESLint (flat config: web/eslint.config.mjs)
CI=true npm test -- --watchAll=false # Jest via react-scripts
CI=true npm test -- --watchAll=false --coverage # with a coverage report

# cli/
cd cli
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test                           # unit tests, plus a check that every wall in ../walls.json renders
```

The same checks run in GitHub Actions on every push to `main` and on every pull request.

## Licence

[MIT](LICENSE) © 2024-2026 Mike Johnson
