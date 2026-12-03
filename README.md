# climbingwall-data

I found myself having to come up with a list of climbing walls in my area(s), then had to do it again. Then I had two lists that weren't in sync. This is a means to have a single source of truth for what I wanted to do.

## Layout

| Path | What it is |
|------|------------|
| `walls.json` | The data: one array entry per climbing wall. Both tools below fetch it from this repo's `main` branch on GitHub, so keep it at the root. |
| `walls.schema.json` | JSON Schema (draft 7) for `walls.json`. |
| `portland.json` | Separate list of Portland sport/trad routes (name, grade, location). |
| `web/` | React + d3 table viewer (Create React App). `cd web && npm install && npm start`. |
| `cli/` | Rust tool `walldata`: downloads `walls.json` and prints name, contact and coordinates per wall. `cd cli && cargo run`. |

## Checks

```bash
cd web && CI=true npm test -- --watchAll=false
cd cli && cargo check
```
