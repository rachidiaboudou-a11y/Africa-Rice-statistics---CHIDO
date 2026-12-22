# Africa rice statistics

Interactive website on rice production, trade, consumption and self-sufficiency in Africa, 1961–2024, built on the same country-year data as the African Rice Statistics Database (ARSD) v1.0.

## Publish on GitHub Pages
Copy every file and folder here to the root of the repository (keep `index.html` at the top level), commit, and enable Pages (Settings > Pages > Deploy from branch, `main`, `/root`). No build step is needed.

## Open on your computer
Double-click `index.html`. The data are also stored as `data/rice.js` and `data/africa.geo.js`, so the site works without a web server.

## Structure
- `index.html`, `css/style.css`: page and styles
- `js/engine.js`: indicator formulas and aggregation (C = 0.67Q + M − X; SSR = 100·0.67Q/C; IDR = 100M/C)
- `js/policy.js`: rule-based diagnostic and policy options
- `js/report.js`: country or region report generator (HTML, printable to PDF)
- `js/app.js`: map, charts, tables, scenario lab, downloads
- `data/rice.json`: country-year data for both sources (built from the ARSD source panels)
- `data/africa.geo.json`: country borders (Natural Earth 1:50m via world-atlas 2.0.2)
- `lib/`: Plotly 2.35.2 and d3 7.9.0, stored locally so the site works without external CDNs

## Updating the data (new year or corrections)
1. Open the site from your PC (double-click `index.html` in the website folder). The "Update data" panel appears only there, or on a local server (localhost); it is removed from the public GitHub Pages site. Download the template with current data (CSV).
2. Add rows for the new year (one row per source, country and year) or correct values in Excel; leave cells empty to keep current values. Save as CSV.
3. Load the CSV in "Update data". The site validates each row, shows the changes and recomputes everything. Periods, trends, rankings and reports move to the latest year automatically once at least 80% of countries have data for it.
4. Download `rice.js` and `rice.json` from the same panel and replace the files in `data/` (on your PC and on GitHub) so the update is permanent for every visitor.

Template columns: source (fao or usda), iso3, country, year, area_ha, paddy_t, imports_t, exports_t, population, import_value_kusd, export_value_kusd, rice_kcal, total_kcal, rice_prot, total_prot, milled_prod_t, domestic_cons_t, flag_production (A, E, I, X). For USDA rows with milled output only, paddy is computed as milled / 0.67.

Alternatively, update the ARSD source panels and run `python tools/prepare.py "<source_panels folder of ARSD>/" data/rice.json`; it writes `rice.js` too.
