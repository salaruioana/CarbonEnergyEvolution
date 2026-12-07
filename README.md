# Who decarbonised their electricity? 2015-2024

Interactive dashboard for the Visual Data Science course (OWID Energy dataset).

## Run

    pip install -r requirements.txt
    python scripts/preprocess.py     # data/raw/owid-energy-data.csv -> web/data/data.json
    python app.py --browser          # development: opens your browser
    python app.py                    # native window, same as the .exe
    build.bat                        # Windows only: builds dist/ElectricityDashboard.exe

## Structure

    data/raw/owid-energy-data.csv    original data file
    scripts/preprocess.py            filters countries, derives columns, writes data.json
    check_energy_shares.py           diagnostic: checks how missing source shares behave (see below)
    web/index.html, style.css        layout: title, control bar + 2x2 grid, no scrolling
    web/js/state.js                  shared state (year, group, selected, brushed)
    web/js/colors.js                 shared colour scale
    web/js/main.js                   loads data, builds ctx, wires controls and charts
    web/js/map.js                    chart 1, D3        choropleth map
    web/js/scatter.js                chart 2, Plotly    scatter plot
    web/js/parcoords.js              chart 3, D3        parallel coordinates
    web/js/line.js                   chart 4, Plotly    line chart
    web/lib/                         d3 7.9.0, plotly.js 2.35.2 (bundled, runs offline)
    web/data/countries.geo.json      country polygons, feature.id = ISO3

## Chart contract

Every chart is an object with `init(el, ctx)` (once) and `update(ctx)` (on every state
change). Read what you need from `ctx` (state, data, helpers); change the dashboard only via
`State.set(...)` / `State.toggleCountry(iso)`. The header of each stub says which fields and
colours to use. Data fields are documented at the top of `scripts/preprocess.py`.

## Data preparation

- Only countries: OWID aggregates (no ISO code or `OWID_*` codes) are dropped.
- **Missing source shares are treated as 0.** The OWID authors note that some missing
  values mean zero; `check_energy_shares.py` checks this assumption (sums of the seven
  source shares with and without filling).
## Known data limits

- 157 countries with >= 1M people and complete data in 2015 and 2024.
- Bahrain, Hong Kong, Mauritius and Singapore have no polygon on the map (shown in other charts).
- `ciChange` exists only for years >= 2015 (change versus 2015).
