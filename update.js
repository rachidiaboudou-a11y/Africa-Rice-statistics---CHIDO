// Data updates from a CSV file: template export, validation, merge, browser storage and export of the new data files.
"use strict";
const UCOLS = [["area_ha", "A"], ["paddy_t", "Q"], ["imports_t", "M"], ["exports_t", "X"], ["population", "N"], ["import_value_kusd", "MV"], ["export_value_kusd", "XV"],
  ["rice_kcal", "kc"], ["total_kcal", "tk"], ["rice_prot", "rp"], ["total_prot", "tp"], ["milled_prod_t", "Pm"], ["domestic_cons_t", "DC"]];
const UHEAD = ["source", "iso3", "country", "year"].concat(UCOLS.map(c => c[0]), ["flag_production"]);
const FLAGC = { A: 1, E: 2, I: 3, X: 4, M: 5 }, FLAGR = { 1: "A", 2: "E", 3: "I", 4: "X", 5: "M" };

function parseCSV(t) {
  const rows = []; let row = [], f = "", q = false;
  t = t.replace(/^\uFEFF/, "");
  const sep = (t.split("\n")[0].match(/;/g) || []).length > (t.split("\n")[0].match(/,/g) || []).length ? ";" : ",";
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === sep) { row.push(f); f = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += ch;
  }
  if (f !== "" || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ""));
}
function templateCSV(withData) {
  const rows = [UHEAD];
  if (withData) for (const src of ["fao", "usda"]) for (const u of R.D.meta.units.filter(u => u[src])) {
    const s = R.D[src][u.iso];
    R.D.meta.years.forEach((y, i) => {
      if (s.N[i] == null && s.Q[i] == null) return;
      rows.push([src, u.iso, u.name, y].concat(UCOLS.map(c => s[c[1]] ? (s[c[1]][i] ?? "") : ""), [s.fq && s.fq[i] ? FLAGR[s.fq[i]] : ""]));
    });
  }
  else rows.push(["fao", "BEN", "Benin", "2025", "", "", "", "", "", "", "", "", "", "", "", "", "", ""]);
  return rows.map(r => r.map(v => /[",;\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(",")).join("\n");
}
// returns {changes, errors, newYears, touched}
function applyCSV(D, text, dry) {
  const rows = parseCSV(text), out = { changes: 0, rows: 0, errors: [], newYears: new Set(), touched: new Set() };
  if (!rows.length) { out.errors.push("The file is empty."); return out; }
  const h = rows[0].map(x => x.trim().toLowerCase());
  const ix = k => h.indexOf(k);
  if (ix("source") < 0 || ix("iso3") < 0 || ix("year") < 0) { out.errors.push("The first row must contain the column names source, iso3 and year (use the template)."); return out; }
  const units = new Set(D.meta.units.map(u => u.iso));
  const ensureYear = y => {
    const ys = D.meta.years; if (ys.includes(y)) return;
    while (ys[ys.length - 1] < y) { ys.push(ys[ys.length - 1] + 1); out.newYears.add(ys[ys.length - 1]); for (const src of ["fao", "usda"]) for (const iso in D[src]) for (const k in D[src][iso]) D[src][iso][k].push(null); }
  };
  rows.slice(1).forEach((r, n) => {
    const line = n + 2, src = (r[ix("source")] || "").trim().toLowerCase(), iso = (r[ix("iso3")] || "").trim().toUpperCase(), y = parseInt(r[ix("year")], 10);
    if (!["fao", "usda"].includes(src)) { out.errors.push(`Row ${line}: source must be fao or usda.`); return; }
    if (!units.has(iso)) { out.errors.push(`Row ${line}: unknown country code ${iso}.`); return; }
    if (!(y >= D.meta.years[0] && y <= 2100)) { out.errors.push(`Row ${line}: year ${r[ix("year")]} is not valid.`); return; }
    ensureYear(y);
    const i = D.meta.years.indexOf(y);
    if (!D[src][iso]) { D[src][iso] = {}; const n2 = D.meta.years.length; (src === "fao" ? ["A", "Q", "M", "X", "MV", "XV", "N", "kc", "tk", "rp", "tp", "kg", "imp", "fq"] : ["A", "Q", "Pm", "M", "X", "N", "DC", "MR", "rec"]).forEach(k => D[src][iso][k] = new Array(n2).fill(null)); D.meta.units.find(u => u.iso === iso)[src] = true; }
    const s = D[src][iso]; let ok = true;
    for (const [col, k] of UCOLS) {
      const j = ix(col); if (j < 0 || !s[k]) continue;
      const raw = (r[j] || "").trim().replace(/\s/g, ""); if (raw === "") continue;
      const v = Number(raw.replace(",", "."));
      if (!isFinite(v) || v < 0) { out.errors.push(`Row ${line}: ${col} = "${r[j]}" is not a number of zero or more.`); ok = false; continue; }
      if (s[k][i] !== v) { s[k][i] = v; out.changes++; }
    }
    // USDA rows with milled output only: paddy from the 0.67 milling factor, as in the paper
    if (src === "usda" && s.Pm[i] > 0 && !(s.Q[i] > 0)) { s.Q[i] = s.Pm[i] / K; s.rec[i] = 1; }
    const fj = ix("flag_production"); if (fj >= 0 && s.fq && FLAGC[(r[fj] || "").trim().toUpperCase()]) s.fq[i] = FLAGC[(r[fj] || "").trim().toUpperCase()];
    if (ok) { out.rows++; out.touched.add(iso); }
  });
  return out;
}
function applyStoredUpdates() {
  let L = []; try { L = JSON.parse(localStorage.getItem("ars-updates") || "[]"); } catch (e) { }
  for (const u of L) applyCSV(R.D, u.text);
  R.updates = L;
}
