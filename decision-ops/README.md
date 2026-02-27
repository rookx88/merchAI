# DecisionOps (Retail Ops v1 CLI)

This repo now includes **`retail-intel`**: an AI-native, deterministic, CLI-first retail operations recommendation engine.

## Runtime contract (canonical)

This project is now on the single v1 path:

- Input + scoring: `retail-intel` CLI
- Dashboard: consumes `retail-intel` output contract
- Legacy DecisionOps pipeline (`ingest-*`, `decide`, `digest`, `notify`) is deprecated

## v1 CLI (Retail Intel)

```bash
cd decision-ops
npm install

# Validate a store payload
npm run retail-intel -- validate --input path/to/store.json

# Rank SKUs and produce feasible plan
npm run retail-intel -- prioritize-floor --input path/to/store.json --labor 480 --capacity 1200 --mode balanced

# Generate deterministic scenario data
npm run retail-intel -- simulate --scenario small-store --out ./data/store.json

# Start dashboard (loads ./data/store.json by default)
RETAIL_INTEL_INPUT=./data/store.json \
npm run dashboard
```

Optional dashboard overrides:

- `RETAIL_INTEL_MODE=balanced|margin|availability|labor`
- `RETAIL_INTEL_LABOR_LIMIT=<minutes>`
- `RETAIL_INTEL_CAPACITY_LIMIT=<units>`
- `DECISIONOPS_DASHBOARD_PORT=<port>` (default: `4000`)

Defaults open at: **http://localhost:4000**

## Output contract
All `retail-intel` commands write JSON envelopes:

```json
{
  "schema_version": "v1",
  "generated_at": "ISO-8601 timestamp",
  "data": { ... }
}
```

`--pretty` can be used on commands for readability.

### Dashboard
The dashboard is fully backed by retail-intel v1 output (`/api/prioritize-floor`).
