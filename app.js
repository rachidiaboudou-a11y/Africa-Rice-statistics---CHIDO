// Africa rice statistics: user interface.
{
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
window.esc = esc;
const kt = v => v == null ? null : v / 1e3;
const fx = (v, d = 1) => v == null || isNaN(v) ? "n.a." : Number(v).toLocaleString(NUMLOC(), { minimumFractionDigits: d, maximumFractionDigits: d });
const fk = v => v == null || isNaN(v) ? "n.a." : (Math.abs(v) >= 100 ? fx(v, 0) : fx(v, 1));
const SLUG = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const st = { scope: "AFR", year: 2024, ind: "SSR", cmp: ["AFR", "Western Africa", "NGA", "EGY", "MDG", "SEN"], sort: ["C", -1], playing: null, fig: {} };
try { const s = JSON.parse(localStorage.getItem("ars-state") || "{}"); if (s.src) R.src = s.src; if (s.cmp) st.cmp = s.cmp; } catch (e) { }
const remember = () => { try { localStorage.setItem("ars-state", JSON.stringify({ src: R.src, cmp: st.cmp })); } catch (e) { } };

// memoised series
const memo = {}, HELP_EN = {};
const _series = R.series.bind(R);
R.series = (scope, src) => { src = src || R.src; const k = src + "|" + scope; return memo[k] || (memo[k] = _series(scope, src)); };

// ---------- downloads ----------
let DL = null;
try { window.claude?.use?.("downloads").then(x => { DL = x; }).catch(() => { }); } catch (e) { }
function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 3200); }
async function save(filename, data) {
  if (DL) {
    try { await DL.save({ filename, data }); return; }
    catch (e) { if (e && e.code === "declined") return; if (e && e.code !== "unavailable") { toast("Download failed: " + (e.message || e.code)); return; } }
  }
  try {
    const blob = data instanceof Blob ? data : new Blob([data], { type: filename.endsWith(".csv") ? "text/csv" : filename.endsWith(".svg") ? "image/svg+xml" : filename.endsWith(".png") ? "image/png" : "text/html" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  } catch (e) { toast("This viewer blocks downloads. Open the site in a browser to save files."); }
}
const csv = rows => rows.map(r => r.map(v => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(",")).join("\n");
const dataURLtoBlob = u => { const [h, b] = u.split(","); const bin = atob(b); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: h.slice(5).split(";")[0] }); };
const fileTag = () => SLUG(R.name(st.scope)) + "_" + R.src;

// ---------- theme-aware Plotly ----------
const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();
function pal(theme) {
  const dark = theme ? theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches && document.documentElement.dataset.theme !== "light" || document.documentElement.dataset.theme === "dark";
  return dark ? { ink: "#e8efe9", mute: "#9fb2a8", line: "#24362c", green: "#5fb784", red: "#f0735a", gold: "#e2b33c", blue: "#86a6dc", purple: "#c49be0", teal: "#5cc7c0" }
    : { ink: "#13221b", mute: "#566a60", line: "#dbe4dd", green: "#2f7d4f", red: "#c8442d", gold: "#b8860b", blue: "#3d5f99", purple: "#7b4fa0", teal: "#1d8a83" };
}
const SERIES_COL = p => [p.green, p.red, p.gold, p.blue, p.purple, p.teal, p.mute, "#d17ab0"];
function baseLayout(p, extra) {
  const e = extra || {};
  const ax = o => Object.assign({ gridcolor: p.line, griddash: "dot", zeroline: false, linecolor: p.line, tickfont: { color: p.mute, size: 11 }, title: { font: { size: 12, color: p.mute } } }, o || {});
  const L = Object.assign({
    paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)", font: { family: "Inter, sans-serif", size: 12, color: p.ink },
    margin: { l: 52, r: 16, t: 14, b: 40 }, hovermode: "x unified", hoverlabel: { font: { size: 12, family: "Inter, sans-serif" }, bordercolor: p.line },
    legend: { orientation: "h", y: -0.17, x: 0, font: { size: 12 }, itemwidth: 40 }, bargap: 0.18
  }, e);
  L.xaxis = ax(Object.assign({ showgrid: false, showline: true, ticks: "outside", tickcolor: p.line, ticklen: 4 }, e.xaxis));
  L.yaxis = ax(Object.assign({ rangemode: "tozero" }, e.yaxis));
  if (e.yaxis2) L.yaxis2 = ax(Object.assign({ showgrid: false }, e.yaxis2));
  return L;
}
// label at the last observed point of a series
function endLab(x, y, text, color, o) {
  let i = y.length - 1; while (i >= 0 && y[i] == null) i--; if (i < 0) return null;
  return Object.assign({ x: x[i], y: y[i], text: `<b>${text}</b>`, showarrow: false, xanchor: "left", xshift: 6, font: { size: 11, color }, bgcolor: "rgba(0,0,0,0)" }, o || {});
}
const CFG = { displaylogo: false, responsive: true, modeBarButtonsToRemove: ["select2d", "lasso2d", "autoScale2d", "toImage"] };
// translate the words inside a figure (trace names, axis titles, end labels); numbers follow the language
function trFig(f) {
  if (!f || !f.layout) return f;
  f.layout.separators = LANG === "fr" ? ", " : ".,";
  if (LANG !== "fr") return f;
  const tt = o => { if (o && o.title) { if (typeof o.title === "string") o.title = TX(o.title); else if (o.title.text) o.title.text = TX(o.title.text); } };
  for (const k in f.layout) if (/^[xy]axis\d*$/.test(k)) tt(f.layout[k]);
  if (f.layout.coloraxis) tt(f.layout.coloraxis);
  (f.layout.annotations || []).forEach(a => { if (typeof a.text !== "string") return; const m = a.text.match(/^(<b>)?(.*?)(\s[+−\-]?[\d.,\u202f\s]+%?)?(<\/b>)?$/); if (m) a.text = (m[1] || "") + TX(m[2]) + (m[3] || "") + (m[4] || ""); });
  const trs = d => (d || []).forEach(t => { if (typeof t.name === "string") t.name = TX(t.name); if (t.colorbar) tt(t.colorbar); });
  trs(f.data); (f.frames || []).forEach(fr => trs(fr.data));
  return f;
}
// each chart is a function of a palette, so it can be redrawn in light colours for reports
function chart(id, make) { st.fig[id] = make; const el = $(id); if (!el) return; const f = trFig(make(pal())); if (f.frames) Plotly.newPlot(el, { data: f.data, layout: f.layout, frames: f.frames, config: CFG }); else Plotly.react(el, f.data, f.layout, CFG); try { showTitle(id); } catch (e) { } }
window.figureFor = (id, theme) => { const m = st.fig[id]; if (!m) return null; const f = trFig(m(pal(theme))); if (theme === "light") { f.layout = Object.assign({}, f.layout, { paper_bgcolor: "#ffffff" }); } return f; };
const redrawAll = () => { for (const id in st.fig) chart(id, st.fig[id]); drawMap(); };
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redrawAll);
new MutationObserver(redrawAll).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

const line = (x, y, name, color, o) => { const t = Object.assign({ x, y, name, type: "scatter", mode: "lines", line: { color, width: 2.6, shape: "spline", smoothing: 0.4 }, connectgaps: false, hovertemplate: "%{y:,.1f}" }, o || {}); t.line = Object.assign({ color, width: 2.6, shape: "spline", smoothing: 0.4 }, (o || {}).line); return t; };

// ---------- figure titles and downloads ----------
// Every figure carries a full title (what, where, source). Charts that build their own title register it in st.ttl.
st.ttl = {};
const SRCNAME = () => R.src === "fao" ? "FAOSTAT" : "USDA PSD";
function figBase(id) {
  const el = $(id), fig = el && el.closest("figure"), cap = fig && fig.querySelector("figcaption");
  const b = cap && cap.querySelector("b"), sp = cap && cap.querySelector("span");
  return { t: b ? TX(untr(b.dataset.base || b.textContent)) : "", s: sp ? sp.textContent : "" };
}
function figTitle(id) {
  if (st.ttl[id]) return st.ttl[id]();
  const b = figBase(id);
  if (/^c-v\d/.test(id)) return { t: `${b.t}: ${R.name(st.scope)}, FAOSTAT ${Lg("and", "et")} USDA PSD`, s: b.s };
  if (id === "c-scat") return { t: `${b.t}: ${Lg("African countries", "pays africains")}, ${$("r-per").selectedOptions[0] ? $("r-per").selectedOptions[0].text : LL} (${SRCNAME()})`, s: b.s };
  return { t: `${b.t}: ${R.name(st.scope)}, ${Y0}–${Y1} (${SRCNAME()})`, s: b.s };
}
// show the full title on the page: in the figcaption where there is one, otherwise in a title line above the plot
function showTitle(id) {
  const el = $(id); if (!el) return; const T = figTitle(id); if (!T || !T.t) return;
  const fig = el.closest("figure"), b = fig && fig.querySelector("figcaption b");
  if (b) { if (!b.dataset.base) b.dataset.base = untr(b.textContent); b.textContent = T.t; return; }
  let h = el.previousElementSibling; if (!h || !h.classList.contains("ftitle")) { h = document.createElement("p"); h.className = "ftitle"; el.before(h); }
  h.innerHTML = `<b>${esc(T.t)}</b>${T.s ? `<span>${esc(T.s)}</span>` : ""}`;
}
const NOTE = () => Lg(`Source: ${R.src === "fao" ? "FAOSTAT (downloaded 19 Dec 2026)" : "USDA FAS PSD Online and World Bank WDI"}; calculations: Africa rice statistics.`, `Source : ${R.src === "fao" ? "FAOSTAT (téléchargé le 19 déc. 2026)" : "USDA FAS PSD Online et Banque mondiale WDI"} ; calculs : Statistiques du riz en Afrique.`);
// export what is on screen: same data, same zoom or animation frame, same colours, same proportions, three times the pixels
async function exportFig(id, f) {
  const el = $(id); if (!el || !el.data) return;
  const T = figTitle(id), FL = el._fullLayout || {}, w = Math.max(900, FL.width || el.clientWidth), h0 = Math.max(380, FL.height || el.clientHeight);
  const card = el.closest(".card,.band") || document.body, bg = getComputedStyle(card).backgroundColor;
  const solid = !bg || bg === "rgba(0, 0, 0, 0)" ? getComputedStyle(document.body).backgroundColor : bg;
  const p = pal(), L = JSON.parse(JSON.stringify(el.layout)); delete L.updatemenus; delete L.sliders; delete L.width; delete L.height;
  const top = T.s ? 92 : 72, bottom = 18, hasLeg = L.showlegend !== false && (el.data || []).filter(t => t.showlegend !== false && t.name).length > 1;
  if (hasLeg) L.legend = Object.assign({}, L.legend, { orientation: "h", x: 0, xanchor: "left", y: 1, yanchor: "bottom", yref: "paper" });
  L.margin = Object.assign({}, L.margin, { t: (L.margin && L.margin.t || 14) + top + (hasLeg ? 26 : 0), b: (L.margin && L.margin.b || 40) + bottom });
  L.paper_bgcolor = solid; L.plot_bgcolor = solid;
  L.title = { text: `<b>${esc(T.t)}</b>` + (T.s ? `<br><span style="font-size:13px;color:${p.mute}">${esc(T.s)}</span>` : "") + `<br><span style="font-size:11px;color:${p.mute}">${esc(NOTE())}</span>`, x: 0.01, xanchor: "left", y: 1, yanchor: "top", yref: "container", pad: { t: 18, l: 8 }, font: { size: 18, color: p.ink, family: "Inter, sans-serif" } };
  const H = h0 + top + bottom + (hasLeg ? 26 : 0);
  const url = await Plotly.toImage({ data: el.data, layout: L }, { format: f, width: w, height: H, scale: f === "png" ? 3 : 1 });
  return f === "svg" ? decodeURIComponent(url.split(",")[1]) : dataURLtoBlob(url);
}
function figCSV(id) {
  const el = $(id), T = figTitle(id), tr = (el.data || []).filter(t => t.x && t.y);
  if (tr.length && tr[0].orientation === "h") return csv([[T.t], [], ["", tr[0].name || "value"]].concat([...tr[0].y].map((y, i) => [y, tr[0].x[i]])).concat([[], [NOTE()]]));
  if (el.data && el.data[0] && el.data[0].type === "heatmap") { const d = el.data[0]; return csv([[T.t], [], ["", ...d.x]].concat(d.y.map((y, i) => [y, ...d.z[i]])).concat([[], [NOTE()]])); }
  const xs = [...new Set(tr.flatMap(t => [...t.x]))];
  return csv([[T.t], [], ["x", ...tr.map(t => t.name || "")]].concat(xs.map(x => [x, ...tr.map(t => { const i = [...t.x].indexOf(x); return i >= 0 ? t.y[i] : ""; })])).concat([[], [NOTE()]]));
}
window.exportFig = exportFig; window.figCSV = figCSV;
document.querySelectorAll(".dl").forEach(d => {
  d.innerHTML = '<button data-f="png">PNG</button><button data-f="svg">SVG</button><button data-f="csv">Data (CSV)</button>';
  d.addEventListener("click", async e => {
    const f = e.target.dataset.f, id = d.dataset.plot; if (!f) return;
    const name = SLUG(figTitle(id).t).slice(0, 90) || id;
    if (id === "m-svg") return save(name + "." + f, f === "csv" ? mapCSV() : await exportMap(f));
    if (f === "csv") return save(name + ".csv", figCSV(id));
    save(name + "." + f, await exportFig(id, f));
  });
});
// the map is drawn with d3, so it is exported by copying the SVG with its styles written in
st.ttl["m-svg"] = () => ({ t: `${MAPIND[st.ind].lab.trim()}: ${Lg("African countries", "pays africains")}, ${st.year} (${SRCNAME()})`, s: MAPIND[st.ind].def });
function mapCSV() { const I = MAPIND[st.ind]; return csv([[figTitle("m-svg").t], [], ["iso3", "country", "region", I.lab.trim() + " (" + I.unit.trim() + ")"]].concat(R.units().map(u => [u.iso, u.name, u.region, mapValue(u.iso, st.ind, st.year)])).concat([[], [NOTE()]])); }
window.exportMap = (f) => exportMap(f);
async function exportMap(f) {
  const src = $("m-svg"), vb = src.viewBox.baseVal, W = vb.width, Hm = vb.height, top = 70, leg = 34, foot = 26, H = Hm + top + leg + foot, I = MAPIND[st.ind];
  const c = src.cloneNode(true); const all = src.querySelectorAll("*"), call = c.querySelectorAll("*");
  all.forEach((n, i) => { const cs = getComputedStyle(n); for (const k of ["fill", "stroke", "stroke-width", "opacity", "font-family", "font-size", "font-weight", "text-anchor", "paint-order"]) call[i].style.setProperty(k, cs.getPropertyValue(k)); });
  const T = figTitle("m-svg"), NS = "http://www.w3.org/2000/svg", out = document.createElementNS(NS, "svg");
  out.setAttribute("xmlns", NS); out.setAttribute("viewBox", `0 0 ${W} ${H}`); out.setAttribute("width", W); out.setAttribute("height", H);
  const items = I.cs.map((col, k) => `<rect x="${12 + k * 130}" y="${top + Hm + 10}" width="14" height="14" rx="3" fill="${col}"/><text x="${32 + k * 130}" y="${top + Hm + 21}" font-size="12" fill="#e8efe9" font-family="Inter,sans-serif">${esc(clsLab(I, k))}</text>`).join("") + `<rect x="${12 + I.cs.length * 130}" y="${top + Hm + 10}" width="14" height="14" rx="3" fill="${NA}"/><text x="${32 + I.cs.length * 130}" y="${top + Hm + 21}" font-size="12" fill="#e8efe9" font-family="Inter,sans-serif">No data</text>`;
  out.innerHTML = `<rect width="${W}" height="${H}" fill="#0f3d2b"/><text x="12" y="30" font-size="19" font-weight="700" fill="#f4f1e6" font-family="Inter,sans-serif">${esc(T.t)}</text><text x="12" y="52" font-size="12" fill="#cfe0d4" font-family="Inter,sans-serif">${esc(T.s.length > 140 ? T.s.slice(0, 137) + "…" : T.s)}</text><g transform="translate(0,${top})">${c.innerHTML}</g>${items}<text x="12" y="${H - 9}" font-size="11" fill="#a9bdb0" font-family="Inter,sans-serif">${esc(NOTE())}</text>`;
  const txt = new XMLSerializer().serializeToString(out); if (f === "svg") return txt;
  const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(txt); await img.decode();
  const k = 3, cv = document.createElement("canvas"); cv.width = W * k; cv.height = H * k; const g = cv.getContext("2d"); g.scale(k, k); g.drawImage(img, 0, 0, W, H);
  return await new Promise(r => cv.toBlob(r, "image/png"));
}

// ---------- scope selector ----------
function scopeOptions(sel, withGroups) {
  const us = R.units();
  sel.innerHTML = `<optgroup label="Aggregates"><option value="AFR">Africa</option><option value="SSA">Sub-Saharan Africa</option>${REGIONS.map(r => `<option value="${esc(r)}">${esc(r)}</option>`).join("")}</optgroup>` +
    REGIONS.map(r => `<optgroup label="${esc(r)}">${us.filter(u => u.region === r).map(u => `<option value="${u.iso}">${esc(u.name)}</option>`).join("")}</optgroup>`).join("");
}
const scopeCode = s => R.isCountry(s) ? s : s === "AFR" || s === "SSA" ? s : SLUG(s);
const codeScope = c => { if (R.unit(c.toUpperCase())) return c.toUpperCase(); if (c === "AFR" || c === "SSA") return c; return REGIONS.find(r => SLUG(r) === c) || null; };

// ---------- hero and map ----------
const MAPIND = {
  SSR: { lab: "Self-sufficiency", unit: "%", br: [20, 50, 80, 100], cs: ["#a3260f", "#e0702f", "#f2cf63", "#9fcf7f", "#1d7a44"], d: 0, prod: true,
    def: "Share of apparent rice consumption covered by domestic production (milled equivalent). 100% means production equals consumption." },
  IDR: { lab: "Import dependency", unit: "%", br: [10, 25, 50, 75], cs: ["#f6efd9", "#f2c260", "#e0702f", "#b2361f", "#6d1b0e"], d: 0,
    def: "Imports as a share of apparent consumption. High values mean exposure to world prices and to export restrictions." },
  Y: { lab: "Paddy yield", unit: " t/ha", br: [1, 2, 3, 4], cs: ["#f3eccf", "#d9e8a0", "#8cc084", "#2f8a55", "#0b4a2a"], d: 2, prod: true,
    def: "Paddy production per hectare harvested. The single best summary of productivity on existing rice land." },
  c: { lab: "Per capita consumption", unit: " kg", br: [10, 25, 50, 100], cs: ["#f6efd9", "#f2d16b", "#e29a3a", "#b75a24", "#6d2a0e"], d: 1,
    def: "Per capita consumption per year (milled). Shows how central rice is in the diet." },
  Qm: { lab: "Production", unit: " kt", br: [50, 250, 1000, 3000], cs: ["#f3eccf", "#d9e8a0", "#8cc084", "#2f8a55", "#0b4a2a"], d: 0, k: true,
    def: "Rice production in thousand tonnes, milled equivalent (paddy × 0.67)." },
  M: { lab: "Imports", unit: " kt", br: [50, 200, 500, 1000], cs: ["#f6efd9", "#f2c260", "#e0702f", "#b2361f", "#6d1b0e"], d: 0, k: true,
    def: "Rice imports in thousand tonnes, milled equivalent." },
  esh: { lab: "Share of calories", unit: "%", br: [2, 5, 10, 20], cs: ["#f6efd9", "#f2d16b", "#e29a3a", "#b75a24", "#6d2a0e"], d: 1, fao: true,
    def: "Rice share of total dietary energy supply (FAOSTAT food balance sheets; the latest year may not be available yet)." },
  ygap: { lab: "Yield gap", unit: " t/ha", br: [0, 1, 2, 4], cs: ["#1d7a44", "#9fcf7f", "#f2cf63", "#e0702f", "#a3260f"], d: 2, prod: true,
    def: "Extra paddy yield needed on today's rice area for production to cover apparent consumption. Below 0 means a surplus." },
  mpc: { lab: "Per capita imports", unit: " kg", br: [2, 10, 25, 50], cs: ["#f6efd9", "#f2c260", "#e0702f", "#b2361f", "#6d1b0e"], d: 1,
    def: "Per capita rice imports per year, milled equivalent." },
  kcal: { lab: "Rice calories", unit: " kcal", br: [50, 150, 300, 600], cs: ["#f6efd9", "#f2d16b", "#e29a3a", "#b75a24", "#6d2a0e"], d: 0, fao: true,
    def: "Dietary energy from rice per capita per day (FAOSTAT food balance sheets; the latest year may not be available yet)." }
};
const NA = "#4b5c53";
const vfmt = (I, v) => v == null || isNaN(v) ? "n.a." : (I.k ? fk(v) : fx(v, I.d)) + I.unit;
const vshort = (I, v) => v == null ? "" : I.k ? (v >= 1000 ? fx(v / 1000, 1) + "M" : fx(v, 0)) : I.unit === "%" ? fx(v, 0) + "%" : fx(v, I.d === 2 ? 1 : 0);
const clsOf = (I, v) => v == null ? -1 : I.br.findIndex(b => v < b) < 0 ? I.br.length : I.br.findIndex(b => v < b);
const clsLab = (I, i) => { const b = I.br, u = I.unit; return (i === 0 ? `Below ${b[0]}` : i === b.length ? `${b[i - 1]}` : `${b[i - 1]}–${b[i]}`) + u + (i === b.length ? " or more" : ""); };
let GEO = null, pathGen = null, BYM = null;
st.cls = new Set();
function mapValue(iso, ind, year) {
  const S = R.series(iso), i = S.year.indexOf(year); if (i < 0) return null;
  let v = S[ind][i]; if (ind === "Qm" || ind === "M") v = kt(v);
  if (MAPIND[ind].prod && !(S.Q[i] > 0)) return null;
  return v;
}
function spark(iso, ind) {
  const S = R.series(iso), v = S[ind].map((x, i) => (ind === "Qm" || ind === "M") && x != null ? x / 1e3 : x);
  const ok = v.filter(x => x != null); if (ok.length < 3) return "";
  const mx = Math.max(...ok), mn = Math.min(0, ...ok), W = 200, H = 44, X = i => 2 + i * (W - 4) / (v.length - 1), Y = x => H - 3 - (x - mn) / (mx - mn || 1) * (H - 8);
  let d = "", pen = false; v.forEach((x, i) => { if (x == null) { pen = false; return; } d += (pen ? "L" : "M") + X(i).toFixed(1) + " " + Y(x).toFixed(1); pen = true; });
  const yi = S.year.indexOf(st.year), yv = v[yi];
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path d="${d}" fill="none" stroke="#2f7d4f" stroke-width="1.8"/>${yv != null ? `<circle cx="${X(yi)}" cy="${Y(yv)}" r="3.5" fill="#c8442d"/>` : ""}<text x="2" y="10" font-size="9" fill="#566a60">${Y0}</text><text x="${W - 2}" y="10" font-size="9" fill="#566a60" text-anchor="end">${Y1}</text></svg>`;
}
function tipShow(ev, iso, nm) {
  const tip = $("m-tip"), pb = $("m-svg").parentElement.getBoundingClientRect(), I = MAPIND[st.ind];
  let txt = `<b>${esc(iso ? R.name(iso) : nm)}</b>`;
  const u = iso && R.unit(iso);
  if (!u || !u[R.src]) txt += Lg("<br>Not covered by ", "<br>Non couvert par ") + (R.src === "fao" ? "FAOSTAT" : "USDA PSD");
  else {
    const S = R.series(iso), i = S.year.indexOf(st.year);
    txt += `<br><span class="tv">${esc(vfmt(I, mapValue(iso, st.ind, st.year)))}</span> ${esc(I.lab.toLowerCase())}, ${st.year}${spark(iso, st.ind)}<br>${Lg(`SSR ${fx(S.SSR[i], 0)}% · imports ${fx(S.IDR[i], 0)}% of consumption · yield ${fx(S.Y[i], 2)} t/ha`, `TAS ${fx(S.SSR[i], 0)} % · importations ${fx(S.IDR[i], 0)} % de la consommation · rendement ${fx(S.Y[i], 2)} t/ha`)}<br><span class="small">${Lg("Click for the full profile", "Cliquer pour le profil complet")}</span>`;
  }
  tip.innerHTML = txt; tip.hidden = false;
  const x = ev.clientX - pb.left + 16, y = ev.clientY - pb.top + 12;
  tip.style.left = Math.max(4, Math.min(x, pb.width - 236)) + "px"; tip.style.top = Math.min(y, pb.height - 150) + "px";
}
function openProfile(iso) { setScope(iso); history.replaceState(null, "", "#p-" + iso); $("profile").scrollIntoView(); }
function hl(iso, on) { d3.select("#m-svg").selectAll("path").filter(d => BYM[d.id] && BYM[d.id].iso === iso).classed("hl", on).raise(); d3.selectAll("#m-svg .lbl,#m-svg .bub").raise(); }
function drawMap(anim) {
  if (!GEO) return;
  const I = MAPIND[st.ind], svgEl = $("m-svg"), svg = d3.select(svgEl), w = svgEl.clientWidth || 600;
  const proj = d3.geoMercator().fitWidth(w - 16, GEO); pathGen = d3.geoPath(proj);
  const bb = pathGen.bounds(GEO), h = Math.ceil(bb[1][1] - bb[0][1]) + 16;
  proj.translate([proj.translate()[0] + 8 - bb[0][0], proj.translate()[1] + 8 - bb[0][1]]);
  svg.attr("viewBox", `0 0 ${w} ${h}`).attr("height", h);
  BYM = BYM || Object.fromEntries(R.D.meta.units.map(u => [u.m49, u]));
  const val = d => { const u = BYM[d.id]; return u && u[R.src] ? mapValue(u.iso, st.ind, st.year) : null; };
  const col = d => { const v = val(d); return v == null ? NA : I.cs[clsOf(I, v)]; };
  const dim = d => st.cls.size && !st.cls.has(clsOf(I, val(d)));
  let g = svg.select("g.land"); if (g.empty()) { g = svg.append("g").attr("class", "land"); svg.append("g").attr("class", "bubs"); svg.append("g").attr("class", "labs"); }
  const ps = g.selectAll("path").data(GEO.features, d => d.id).join("path").attr("d", pathGen)
    .classed("on", d => BYM[d.id] && BYM[d.id].iso === st.scope).classed("dim", dim)
    .on("mousemove", (ev, d) => tipShow(ev, BYM[d.id] && BYM[d.id].iso, BYM[d.id] ? BYM[d.id].name : d.properties.n))
    .on("mouseleave", () => $("m-tip").hidden = true)
    .on("click", (ev, d) => { const u = BYM[d.id]; if (u && u[R.src]) openProfile(u.iso); });
  (anim && !matchMedia("(prefers-reduced-motion: reduce)").matches ? ps.transition().duration(st.playing ? 250 : 500) : ps).attr("fill", col);
  // small islands as dots
  const small = GEO.features.filter(d => pathGen.area(d) < 40);
  svg.select("g.bubs").selectAll("circle.isl").data(small, d => d.id).join("circle").attr("class", "isl").attr("r", 5)
    .attr("cx", d => pathGen.centroid(d)[0]).attr("cy", d => pathGen.centroid(d)[1]).attr("fill", col).classed("dim", dim)
    .on("mousemove", (ev, d) => tipShow(ev, BYM[d.id] && BYM[d.id].iso, BYM[d.id] ? BYM[d.id].name : d.properties.n))
    .on("mouseleave", () => $("m-tip").hidden = true).on("click", (ev, d) => { const u = BYM[d.id]; if (u && u[R.src]) openProfile(u.iso); });
  // bubbles sized by apparent consumption
  const bub = $("m-bub").checked ? GEO.features.filter(d => BYM[d.id] && BYM[d.id][R.src]).map(d => { const S = R.series(BYM[d.id].iso), i = S.year.indexOf(st.year); return { d, c: S.C[i] }; }).filter(b => b.c > 0) : [];
  const rs = d3.scaleSqrt().domain([0, 8e6]).range([0, w / 14]);
  svg.select("g.bubs").selectAll("circle.bub").data(bub, b => b.d.id).join("circle").attr("class", "bub")
    .attr("cx", b => pathGen.centroid(b.d)[0]).attr("cy", b => pathGen.centroid(b.d)[1]).attr("r", b => rs(b.c)).style("pointer-events", "none");
  // value labels on countries large enough to hold them
  const labs = $("m-lab").checked ? GEO.features.filter(d => pathGen.area(d) > (w < 500 ? 1400 : 900) && val(d) != null) : [];
  svg.select("g.labs").selectAll("text").data(labs, d => d.id).join("text").attr("class", "lbl")
    .attr("x", d => pathGen.centroid(d)[0]).attr("y", d => pathGen.centroid(d)[1] + 4).text(d => vshort(I, val(d))).classed("dim", dim);
  $("m-yl").textContent = st.year;
  showTitle("m-svg");
  drawMapPanel();
}
function drawMapPanel() {
  const I = MAPIND[st.ind], S = R.series("AFR"), i = S.year.indexOf(st.year), j = S.year.indexOf(st.year - 10);
  const av = st.ind === "Qm" || st.ind === "M" ? kt(S[st.ind][i]) : S[st.ind][i], pv = j >= 0 ? (st.ind === "Qm" || st.ind === "M" ? kt(S[st.ind][j]) : S[st.ind][j]) : null;
  $("m-afl").textContent = `Africa, ${st.year}`;
  $("m-afv").textContent = vfmt(I, av);
  $("m-afd").textContent = pv == null || av == null ? "" : (I.unit === "%" ? `${av - pv >= 0 ? "+" : ""}${fx(av - pv, 1)} ${Lg("points in ten years", "points en dix ans")}` : `${av >= pv ? "+" : ""}${fx(100 * (av / pv - 1), 0)}% ${Lg("in ten years", "en dix ans")}`);
  $("m-def").textContent = I.def;
  const rows = R.units().map(u => ({ iso: u.iso, name: R.name(u.iso), v: mapValue(u.iso, st.ind, st.year) })).filter(r => r.v != null);
  const cnt = I.cs.map((_, k) => rows.filter(r => clsOf(I, r.v) === k).length);
  $("m-cls").innerHTML = I.cs.map((c, k) => `<button data-k="${k}" aria-pressed="${st.cls.has(k)}" class="${st.cls.size && !st.cls.has(k) ? "off" : ""}"><i style="background:${c}"></i>${esc(clsLab(I, k))}<b>${cnt[k]}</b></button>`).join("") + `<button data-k="-1" class="na"><i style="background:${NA}"></i>No data${I.prod ? " or no production" : ""}</button>`;
  const srt = rows.slice().sort((a, b) => b.v - a.v), mx = srt.length ? srt[0].v : 1;
  const li = r => `<li data-iso="${r.iso}"><span>${esc(r.name)}</span><i style="width:${Math.max(2, 100 * r.v / (mx || 1))}%;background:${I.cs[clsOf(I, r.v)]}"></i><b>${esc(vfmt(I, r.v))}</b></li>`;
  $("m-top").innerHTML = srt.slice(0, 6).map(li).join("");
  $("m-bot").innerHTML = srt.slice(-6).reverse().map(li).join("");
  $("m-toph").textContent = "Highest"; $("m-both").textContent = I.prod ? "Lowest among producers" : "Lowest";
  $("m-src").textContent = R.src === "fao" ? Lg("FAOSTAT, 55 countries and Western Sahara. Hover a country for its trend since 1961.", "FAOSTAT, 55 pays et le Sahara occidental. Survolez un pays pour voir son évolution depuis 1961.") : Lg("USDA PSD, 40 countries, 35 of them in the totals; grey countries are not covered. Hover a country for its trend since 1961.", "USDA PSD, 40 pays, dont 35 dans les totaux ; les pays en gris ne sont pas couverts. Survolez un pays pour voir son évolution depuis 1961.");
}
function drawChips() {
  $("m-chips").innerHTML = Object.entries(MAPIND).filter(([k, I]) => !I.fao || R.src === "fao").map(([k, I]) => `<button role="tab" data-ind="${k}" aria-selected="${k === st.ind}">${esc(I.lab)}</button>`).join("");
}
function drawHero() {
  const S = R.series("AFR"), L = R.latest(S), B = R.period(S, [1999, 2001]), s = R.src === "fao" ? "FAOSTAT" : "USDA PSD";
  const frac = L.SSR / 100;
  const W = frac > 0.9 ? ["almost all", "presque tout"] : frac > 0.72 ? ["about three quarters", "environ les trois quarts"] : frac > 0.66 ? ["about two thirds", "environ les deux tiers"] : frac > 0.55 ? ["about three fifths", "environ les trois cinquièmes"] : frac > 0.45 ? ["about half", "environ la moitié"] : ["less than half", "moins de la moitié"];
  const dir = L.SSR < B.SSR ? ["down from", "contre"] : ["up from", "contre"];
  $("h-kick").textContent = Lg(`Rice in Africa, ${Y0}–${Y1} · ${s}`, `Le riz en Afrique, ${Y0}–${Y1} · ${s}`);
  $("h-title").textContent = Lg(`Africa grows ${W[0]} of the rice it eats`, `L'Afrique produit ${W[1]} du riz qu'elle consomme`);
  $("h-lead").textContent = Lg(`In ${LL} domestic production covered ${fx(L.SSR, 1)}% of apparent rice consumption, ${dir[0]} ${fx(B.SSR, 1)}% in 1999–2001. Per capita consumption rose from ${fx(B.c, 1)} to ${fx(L.c, 1)} kg a year while paddy yield moved from ${fx(B.Y, 2)} to ${fx(L.Y, 2)} t/ha.`,
    `En ${LL}, la production nationale a couvert ${fx(L.SSR, 1)} % de la consommation apparente de riz, ${dir[1]} ${fx(B.SSR, 1)} % en 1999–2001. La consommation par habitant est passée de ${fx(B.c, 1)} à ${fx(L.c, 1)} kg par an, et le rendement en paddy de ${fx(B.Y, 2)} à ${fx(L.Y, 2)} t/ha.`);
  const F = [[fx(L.SSR, 1) + "%", Lg("self-sufficiency, ", "autosuffisance, ") + LL, `${fx(L.SSR - B.SSR, 1)} ${Lg("points since 1999–2001", "points depuis 1999–2001")}`],
  [fx(L.M / 1e6, 1) + " Mt", Lg("imports a year", "importations par an"), `${fx(L.IDR, 0)}% ${Lg("of apparent consumption", "de la consommation apparente")}`],
  [fx(L.Qm / 1e6, 1) + " Mt", Lg("production a year", "production par an"), `${fx(L.Q / 1e6, 1)} ${Lg("Mt paddy", "Mt de paddy")}`],
  [fx(L.C / 1e6, 1) + " Mt", Lg("apparent consumption a year", "consommation apparente par an"), `${fx(L.c, 1)} ${Lg("kg per capita", "kg par habitant")}`]];
  $("h-figs").innerHTML = F.map(f => `<div class="fig"><b>${esc(f[0])}</b><span>${esc(f[1])}</span><i>${esc(f[2])}</i></div>`).join("");
}

// ---------- profile ----------
function periodRows(src) {
  const r = [["Harvested area (kha)", p => fk(kt(p.A))], ["Paddy production (kt)", p => fk(kt(p.Q))], ["Production, milled (kt)", p => fk(kt(p.Qm))], ["Paddy yield (t/ha)", p => fx(p.Y, 2)],
  ["Imports (kt milled)", p => fk(kt(p.M))], ["Exports (kt milled)", p => fk(kt(p.X))], ["Apparent consumption (kt milled)", p => fk(kt(p.C))], ["Population (million)", p => fx((src === "fao" ? p.Npos : p.N) / 1e6, 1)],
  ["Per capita consumption (kg/yr)", p => fx(p.c, 1)], ["Self-sufficiency ratio (%)", p => fx(p.SSR, 1)], ["Import dependency ratio (%)", p => fx(p.IDR, 1)]];
  if (src === "fao") r.push(["Import bill (US$ million)", p => fx(p.MV / 1e3, 1)], ["Import unit value (US$/t)", p => fx(p.uv, 0)], ["Share of dietary energy (%)", p => fx(p.esh, 1)], ["Share of protein supply (%)", p => fx(p.psh, 1)], ["Rice calories (kcal/capita/day)", p => fx(p.kcal, 0)], ["Rice protein (g/capita/day)", p => fx(p.prot, 1)], ["Export earnings (US$ million)", p => fx(p.XV / 1e3, 1)]);
  r.push(["Per capita production (kg/yr)", p => fx(p.qpc, 1)], ["Per capita imports (kg/yr)", p => fx(p.mpc, 1)], ["Yield needed for self-sufficiency (t/ha)", p => fx(p.ystar, 2)]);
  return r;
}
window.periodRows = periodRows;
function decTable(decs) {
  const h = ["Period", "Production", "Area", "Yield", "Apparent consumption", "Population", "Per capita consumption", "SSR"].map(TX);
  return `<table><thead><tr>${h.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${decs.map(d => `<tr><td>${plab(d.p0)} ${Lg("to", "à")} ${plab(d.p1)}</td>${[d.gQ, d.gA, d.gY, d.gC, d.gN, d.gc, d.gSSR].map(v => `<td>${fx(v, 2)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
window.decTable = decTable;
const decList = S => PERIODS.slice(1).map((p, i) => R.decomp(S, PERIODS[i], p)).concat([R.decomp(S, PERIODS[2], PERIODS[5])]);

function setScope(s) {
  if (!R.members(s).length) s = "AFR";
  st.scope = s; $("scope").value = s; $("sc-scope").value = s; $("sc-title").textContent = "Scientific report: " + R.name(s); drawProfile(); drawPolicy(); initScenario(); drawSources(); drawMap();
}
function drawProfile() {
  if ($("sc-body")) { $("sc-body").hidden = true; $("sc-html").disabled = $("sc-print").disabled = true; }
  const S = R.series(st.scope), L = R.latest(S), B = R.period(S, [1999, 2001]), src = R.src, nm = R.name(st.scope);
  const u = R.unit(st.scope);
  $("p-title").textContent = nm;
  $("p-sub").textContent = (u ? TX(u.region) + " · " : R.members(st.scope).length + Lg(" countries · ", " pays · ")) + (src === "fao" ? "FAOSTAT" : "USDA PSD") + Lg(" · values for " + LL + " (three-year average), change against 1999–2001", " · valeurs pour " + LL + " (moyenne sur trois ans), variation par rapport à 1999–2001");
  const ch = (a, b, d = 1, pts) => a == null || b == null ? "" : pts ? `${a - b >= 0 ? "+" : ""}${fx(a - b, d)} pts` : (b ? `${a >= b ? "+" : ""}${fx(100 * (a / b - 1), 0)}%` : "");
  const cls = (a, b, good) => a == null || b == null ? "" : ((a > b) === good ? "up" : "down");
  const T = [["Self-sufficiency ratio", fx(L.SSR, 1) + "%", ch(L.SSR, B.SSR, 1, true), cls(L.SSR, B.SSR, true)],
  ["Import dependency", fx(L.IDR, 1) + "%", ch(L.IDR, B.IDR, 1, true), cls(L.IDR, B.IDR, false)],
  ["Production (kt milled)", fk(kt(L.Qm)), ch(L.Qm, B.Qm), cls(L.Qm, B.Qm, true)],
  ["Apparent consumption (kt)", fk(kt(L.C)), ch(L.C, B.C), ""],
  ["Paddy yield (t/ha)", fx(L.Y, 2), ch(L.Y, B.Y), cls(L.Y, B.Y, true)],
  ["Harvested area (kha)", fk(kt(L.A)), ch(L.A, B.A), ""],
  ["Per capita consumption (kg/yr)", fx(L.c, 1), ch(L.c, B.c), ""],
  ["Imports (kt milled)", fk(kt(L.M)), ch(L.M, B.M), cls(L.M, B.M, false)]];
  if (src === "fao") T.push(["Import bill (US$ m)", fx(L.MV / 1e3, 0), ch(L.MV, B.MV), cls(L.MV, B.MV, false)], ["Share of dietary energy", fx(L.esh, 1) + "%", ch(L.esh, B.esh, 1, true), ""], ["Rice calories (kcal/day)", fx(L.kcal, 0), ch(L.kcal, B.kcal), ""]);
  T.push(["Yield needed for self-sufficiency (t/ha)", fx(L.ystar, 2), ch(L.ystar, B.ystar), ""], ["Per capita production (kg/yr)", fx(L.qpc, 1), ch(L.qpc, B.qpc), cls(L.qpc, B.qpc, true)]);
  $("p-tiles").innerHTML = T.map(t => `<div class="tile"><span>${esc(t[0])}</span><b>${esc(t[1])}</b><i class="${t[3]}">${esc(t[2])}</i></div>`).join("");
  const imp = src === "fao" ? R.members(st.scope).filter(iso => R.D.fao[iso].imp.some(v => v === 1)) : [];
  const rec = src === "usda" ? R.members(st.scope).filter(iso => R.D.usda[iso].rec.some(v => v === 1)) : [];
  $("p-note").textContent = (imp.length ? Lg("Includes country-years with production set to zero for lack of a FAOSTAT record (", "Comprend des années-pays dont la production est fixée à zéro faute d'enregistrement FAOSTAT (") + imp.map(i => R.name(i)).join(", ") + "). " : "") +
    (rec.length ? Lg("Paddy reconstructed from milled output for ", "Paddy reconstitué à partir de la production usinée pour ") + rec.map(i => R.name(i)).join(", ") + ". " : "") +
    (st.scope === "ETH" && src === "fao" ? Lg("Ethiopia before 1993 is Ethiopia PDR, which included Eritrea. ", "Avant 1993, l'Éthiopie correspond à la RDP d'Éthiopie, qui comprenait l'Érythrée. ") : "") + (st.scope === "SDN" && src === "fao" ? Lg("Sudan before 2012 is the former Sudan, which included South Sudan.", "Avant 2012, le Soudan correspond à l'ancien Soudan, qui comprenait le Soudan du Sud.") : "");

  const Qq = quality(st.scope);
  $("p-qual").innerHTML = `<span class="badge ${Qq.grade === "Good" ? "good" : Qq.grade === "Moderate" || Qq.grade === "Single source" ? "warn" : "bad"}">${Lg("Data quality", "Qualité des données")}${LANG === "fr" ? " : " : ": "}${esc(TX(Qq.grade))}</span><span>${esc(qualityText(Qq, nm))}</span>`;
  const y = S.year;
  chart("c-gap", p => ({ data: [line(y, S.Qm.map(kt), "Production (milled)", p.green, { fill: "tozeroy", fillcolor: p.green + "33" }), line(y, S.C.map(kt), "Apparent consumption", p.red, { fill: "tonexty", fillcolor: p.red + "26" }), line(y, S.M.map(kt), "Imports", p.gold, { line: { color: p.gold, width: 1.6, dash: "dot" } })], layout: baseLayout(p, { margin: { l: 52, r: 90, t: 14, b: 40 }, yaxis: { title: { text: "thousand tonnes" } }, annotations: [endLab(y, S.C.map(kt), "Consumption " + fk(kt(L.C)), p.red), endLab(y, S.Qm.map(kt), "Production " + fk(kt(L.Qm)), p.green, { yshift: -14 })].filter(Boolean) }) }));
  chart("c-ssr", p => ({ data: [line(y, S.SSR, "SSR", p.green, { fill: "tozeroy", fillcolor: p.green + "1f", hovertemplate: "%{y:.1f}%" }), line(y, S.IDR, "Import dependency", p.red, { hovertemplate: "%{y:.1f}%" })], layout: baseLayout(p, { margin: { l: 52, r: 56, t: 14, b: 40 }, shapes: [{ type: "line", xref: "paper", x0: 0, x1: 1, y0: 100, y1: 100, line: { color: p.gold, dash: "dash", width: 1.4 } }], annotations: [{ xref: "paper", x: 0.01, y: 100, text: "self-sufficiency", showarrow: false, yshift: 9, xanchor: "left", font: { size: 11, color: p.gold } }, endLab(y, S.SSR, fx(S.SSR.filter(v => v != null).slice(-1)[0], 0) + "%", p.green), endLab(y, S.IDR, fx(S.IDR.filter(v => v != null).slice(-1)[0], 0) + "%", p.red)].filter(Boolean), yaxis: { ticksuffix: "%" } }) }));
  const b0 = R.period(S, [1961, 1963]), ix = (k, base) => S[k].map(v => v != null && base ? 100 * v / base : null);
  chart("c-ayp", p => ({ data: [line(y, ix("A", b0.A), "Area", p.gold), line(y, ix("Y", b0.Y), "Yield", p.blue, { customdata: S.Y, hovertemplate: "%{y:.0f} (%{customdata:.2f} t/ha)" }), line(y, ix("Q", b0.Q), "Production", p.green)], layout: baseLayout(p, { margin: { l: 52, r: 76, t: 14, b: 40 }, yaxis: { type: "log", rangemode: "normal", tickvals: [10, 25, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000], title: { text: "index, 1961–63 = 100" } }, annotations: [endLab(y, ix("Q", b0.Q), "Production", p.green), endLab(y, ix("A", b0.A), "Area", p.gold), endLab(y, ix("Y", b0.Y), "Yield", p.blue)].filter(Boolean).map(a => Object.assign(a, { y: Math.log10(a.y) })), showlegend: false }) }));
  const pop = (src === "fao" ? S.Npos : S.N).map(v => v == null ? null : v / 1e6);
  chart("c-pop", p => ({ data: [{ x: y, y: pop, name: "Population (m)", type: "bar", marker: { color: p.blue + "55" }, hovertemplate: "%{y:,.1f} m" }, line(y, S.c, "Per capita consumption (kg)", p.red, { yaxis: "y2", line: { width: 3 }, hovertemplate: "%{y:.1f} kg" })], layout: baseLayout(p, { yaxis: { gridcolor: p.line, title: { text: "million", font: { size: 12 } } }, yaxis2: { overlaying: "y", side: "right", showgrid: false, title: { text: "kg/yr", font: { size: 12 } }, rangemode: "tozero" }, margin: { l: 52, r: 48, t: 10, b: 40 } }) }));
  chart("c-trade", p => {
    const d = [{ x: y, y: S.M.map(kt), name: "Imports (kt)", type: "bar", marker: { color: p.red } }, { x: y, y: S.X.map(v => v == null ? null : -v / 1e3), name: "Exports (kt, negative)", type: "bar", marker: { color: p.green } }];
    if (src === "fao") d.push(line(y, S.MV.map(v => v == null ? null : v / 1e3), "Import bill (US$ m)", p.gold, { yaxis: "y2" }));
    return { data: d, layout: baseLayout(p, { barmode: "relative", yaxis: { gridcolor: p.line, title: { text: "kt", font: { size: 12 } } }, yaxis2: { overlaying: "y", side: "right", showgrid: false, rangemode: "tozero", title: { text: "US$ m", font: { size: 12 } } }, margin: { l: 52, r: 52, t: 10, b: 40 } }) };
  });
  $("f-nut").hidden = src !== "fao";
  if (src === "fao") chart("c-nut", p => ({ data: [line(y, S.esh, "Dietary energy", p.gold), line(y, S.psh, "Protein", p.blue)], layout: baseLayout(p, { yaxis: { gridcolor: p.line, ticksuffix: "%", rangemode: "tozero" } }) }));
  else delete st.fig["c-nut"];
  const D = decList(S), lab = D.map(d => plab(d.p0) + Lg(" to ", " à ") + plab(d.p1));
  chart("c-dec", p => ({ data: [
    { y: lab, x: D.map(d => d.gA), name: "Area", type: "bar", orientation: "h", marker: { color: p.gold }, offsetgroup: "s" },
    { y: lab, x: D.map(d => d.gY), name: "Yield", type: "bar", orientation: "h", marker: { color: p.green }, offsetgroup: "s", base: D.map(d => d.gA) },
    { y: lab, x: D.map(d => d.gN), name: "Population", type: "bar", orientation: "h", marker: { color: p.blue }, offsetgroup: "d" },
    { y: lab, x: D.map(d => d.gc), name: "Per capita consumption", type: "bar", orientation: "h", marker: { color: p.red }, offsetgroup: "d", base: D.map(d => d.gN) }],
    layout: baseLayout(p, { barmode: "group", hovermode: "y unified", yaxis: { autorange: "reversed", gridcolor: p.line, automargin: true }, xaxis: { gridcolor: p.line, ticksuffix: "%", zeroline: true, zerolinecolor: p.mute }, margin: { l: 10, r: 16, t: 10, b: 40 } }) }));

  const per = PERIODS.map(p => [plab(p), R.period(S, p)]);
  $("t-per").innerHTML = `<thead><tr><th>Indicator</th>${per.map(p => `<th>${p[0]}</th>`).join("")}</tr></thead><tbody>${periodRows(src).map(r => `<tr><td>${esc(r[0])}</td>${per.map(p => `<td>${r[1](p[1])}</td>`).join("")}</tr>`).join("")}</tbody>`;
  $("t-dec").innerHTML = decTable(D).replace(/^<table>|<\/table>$/g, "");
}

// ---------- diagnostic ----------
function drawPolicy() {
  const E = diagnose(st.scope);
  $("d-title").textContent = "Diagnostic: " + E.name;
  const b = $("d-type"); b.textContent = E.type; b.className = "badge " + E.tone;
  $("d-find").innerHTML = E.F.map(f => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join("");
  $("d-opts").innerHTML = E.O.map(o => `<div class="opt"><b>${esc(o.t)}</b><p>${esc(o.w)}</p><ul>${o.a.map(a => `<li>${esc(a)}</li>`).join("")}</ul></div>`).join("");
}

// ---------- scenario ----------
const SC = ["y", "a", "n", "c"];
let scBase = null;
function initScenario() {
  const S = R.series(st.scope), L = R.latest(S);
  const clampv = (v, el) => Math.max(+el.min, Math.min(+el.max, Math.round((v ?? 0) * 10) / 10));
  scBase = { L, S, trend: { y: R.trend(S, "Y", 2000, Y1, true), a: R.trend(S, "A", 2000, Y1, true), n: R.trend(S, R.src === "fao" ? "Npos" : "N", 2000, Y1, true), c: R.trend(S, "c", 2000, Y1, true) } };
  SC.forEach(k => { const el = $("s-" + k); el.value = clampv(scBase.trend[k], el); });
  $("s-sub").textContent = Lg(`${R.name(st.scope)}: projects production and apparent consumption from the ${LL} average under constant growth rates. Defaults are the ${TRL} trends. This is arithmetic, not a forecast.`, `${R.name(st.scope)} : projection de la production et de la consommation apparente à partir de la moyenne ${LL}, à taux de croissance constants. Les valeurs par défaut sont les tendances ${TRL}. C'est un calcul arithmétique, pas une prévision.`);
  drawScenario();
}
function drawScenario() {
  if (!scBase) return;
  const g = Object.fromEntries(SC.map(k => [k, +$("s-" + k).value / 100]));
  SC.forEach(k => $("s-" + k + "v").textContent = (+$("s-" + k).value).toFixed(1));
  const H = +$("s-h").value, T = +$("s-t").value || 100, L = scBase.L, S = scBase.S, y0 = Y1 - 1;
  const yrs = [], ssr = [], q = [], c = [];
  for (let t = 0; t <= H - y0; t++) {
    const Q = K * L.Q * ((1 + g.y) * (1 + g.a)) ** t, C = L.C * ((1 + g.n) * (1 + g.c)) ** t;
    yrs.push(y0 + t); q.push(Q / 1e3); c.push(C / 1e3); ssr.push(100 * Q / C);
  }
  const h = H - y0, CH = c[c.length - 1] * 1e3, need = L.Q > 0 ? ((T / 100) * CH / (K * L.Q * (1 + g.a) ** h)) ** (1 / h) - 1 : null;
  let hit = null; for (let t = 0; t < 200; t++) { const r = 100 * K * L.Q * ((1 + g.y) * (1 + g.a)) ** t / (L.C * ((1 + g.n) * (1 + g.c)) ** t); if (r >= T) { hit = y0 + t; break; } }
  const O = [[fx(ssr[ssr.length - 1], 0) + "%", `SSR in ${H}`], [hit == null ? "Not reached" : hit <= y0 ? "Already" : String(hit), `Year SSR reaches ${T}%`],
  [need == null ? "n.a." : fx(100 * need, 1) + "%", `Yield growth a year needed for ${T}% by ${H}`], (() => { const g2 = c[c.length - 1] - q[q.length - 1]; return g2 >= 0 ? [fk(g2), `Import need in ${H}, kt milled`] : [fk(-g2), `Surplus in ${H}, kt milled`]; })()];
  $("s-out").innerHTML = O.map(o => `<div><b>${esc(o[0])}</b><span>${esc(o[1])}</span></div>`).join("");
  st.ttl["c-scen"] = () => ({ t: Lg(`Self-sufficiency scenario to ${H}: ${R.name(st.scope)} (${SRCNAME()})`, `Scénario d'autosuffisance à l'horizon ${H} : ${R.name(st.scope)} (${SRCNAME()})`), s: Lg(`Observed SSR to ${Y1}, then yield ${fx(100 * g.y, 1)}%, area ${fx(100 * g.a, 1)}%, population ${fx(100 * g.n, 1)}% and per capita consumption ${fx(100 * g.c, 1)}% a year; target ${T}%`, `TAS observé jusqu'en ${Y1}, puis rendement ${fx(100 * g.y, 1)} %, superficie ${fx(100 * g.a, 1)} %, population ${fx(100 * g.n, 1)} % et consommation par habitant ${fx(100 * g.c, 1)} % par an ; cible ${T} %`) });
  chart("c-scen", p => ({ data: [line(S.year, S.SSR, "SSR, observed", p.green), line(yrs, ssr, "SSR, scenario", p.green, { line: { color: p.green, dash: "dash", width: 2.4 } }),
  line(yrs, q, "Production, kt", p.gold, { yaxis: "y2", line: { color: p.gold, width: 1.6 } }), line(yrs, c, "Apparent consumption, kt", p.red, { yaxis: "y2", line: { color: p.red, width: 1.6 } })],
  layout: baseLayout(p, { shapes: [{ type: "line", xref: "paper", x0: 0, x1: 1, y0: T, y1: T, line: { color: p.mute, dash: "dot", width: 1 } }], xaxis: { gridcolor: p.line, range: [1990, H + 0.5] }, yaxis: { gridcolor: p.line, ticksuffix: "%", rangemode: "tozero" }, yaxis2: { overlaying: "y", side: "right", showgrid: false, rangemode: "tozero", title: { text: "kt", font: { size: 12 } } }, margin: { l: 52, r: 56, t: 10, b: 40 } }) }));
}

// ---------- rankings ----------
const RCOL = () => {
  const c = [["name", "Country"], ["SSR", "SSR (%)"], ["dSSR", "Change since 1999–01 (pts)"], ["IDR", "Import dependency (%)"], ["Qm", "Production (kt milled)"], ["C", "Apparent consumption (kt)"], ["M", "Imports (kt)"], ["Y", "Yield (t/ha)"], ["gY", "Yield trend since 2000 (%/yr)"], ["gA", "Area trend (%/yr)"], ["gC", "Consumption trend (%/yr)"], ["c", "Per capita consumption (kg)"]];
  if (R.src === "fao") c.push(["MV", "Import bill (US$ m)"], ["esh", "Energy share (%)"]);
  return c;
};
const rfmt = (k, v) => v == null || isNaN(v) ? "n.a." : ["Qm", "C", "M"].includes(k) ? fk(v / 1e3) : k === "MV" ? fx(v / 1e3, 0) : k === "Y" ? fx(v, 2) : ["gY", "gA", "gC"].includes(k) ? fx(v, 1) : k === "dSSR" ? (v > 0 ? "+" : "") + fx(v, 1) : fx(v, 1);
let rankRows = [];
function drawRank() {
  const p = PERIODS[+$("r-per").value], reg = $("r-reg").value, q = $("r-q").value.trim().toLowerCase();
  const all = R.table(p);
  rankRows = all.filter(r => (!reg || r.region === reg) && (!q || r.name.toLowerCase().includes(q)));
  const [k, dir] = st.sort;
  rankRows.sort((a, b) => k === "name" ? dir * a.name.localeCompare(b.name) : ((b[k] ?? -1e18) - (a[k] ?? -1e18)) * -dir);
  const C = RCOL();
  $("t-rank").innerHTML = `<thead><tr><th>#</th>${C.map(c => `<th data-k="${c[0]}" class="${c[0] === k ? "s" + (dir > 0 ? " asc" : "") : ""}">${esc(c[1])}</th>`).join("")}</tr></thead><tbody>${rankRows.map((r, i) => `<tr data-iso="${r.iso}"><td>${i + 1}</td>${C.map(c => c[0] === "name" ? `<td style="text-align:left">${esc(r.name)}</td>` : c[0] === "SSR" ? `<td class="ssr">${rfmt("SSR", r.SSR)}<span class="pill"><i style="width:${Math.max(0, Math.min(100, r.SSR || 0))}%"></i></span></td>` : `<td>${rfmt(c[0], r[c[0]])}</td>`).join("")}</tr>`).join("")}</tbody>`;
  const pr = all.filter(r => r.A >= 10000 && r.Y && r.SSR != null);
  const rc = p2 => Object.fromEntries(REGIONS.map((r, i) => [r, SERIES_COL(p2)[i]]));
  chart("c-scat", p2 => ({ data: REGIONS.map(rg => { const d = pr.filter(r => r.region === rg); return { x: d.map(r => r.Y), y: d.map(r => Math.min(r.SSR, 160)), text: d.map(r => r.name), customdata: d.map(r => [r.SSR, r.C / 1e3]), name: rg, mode: "markers+text", type: "scatter", textposition: "top center", textfont: { size: 10, color: p2.mute }, marker: { color: rc(p2)[rg], size: d.map(r => Math.max(7, Math.sqrt(r.C / 1e3) * 0.9)), opacity: 0.8, line: { width: 1, color: "#fff" } }, hovertemplate: "<b>%{text}</b><br>Yield %{x:.2f} t/ha<br>SSR %{customdata[0]:.0f}%<br>Consumption %{customdata[1]:,.0f} kt<extra></extra>" }; }),
  layout: baseLayout(p2, { hovermode: "closest", xaxis: { gridcolor: p2.line, title: { text: "Paddy yield, t/ha (" + plab(p) + ")" } }, yaxis: { gridcolor: p2.line, title: { text: "SSR, % (capped at 160)" }, rangemode: "tozero" }, shapes: [{ type: "line", xref: "paper", x0: 0, x1: 1, y0: 100, y1: 100, line: { color: p2.mute, dash: "dash", width: 1 } }] }) }));
}

// ---------- compare ----------
function drawCompare() {
  st.cmp = st.cmp.filter(s => R.members(s).length);
  const ind = $("k-ind").value, w = +$("k-sm").value, P = pal();
  $("k-chips").innerHTML = st.cmp.map((s, i) => `<span class="chip"><i style="background:${SERIES_COL(P)[i % 8]}"></i>${esc(R.name(s))}<button data-i="${i}" aria-label="Remove ${esc(R.name(s))}">×</button></span>`).join("");
  const sm = a => w === 1 ? a : a.map((_, i) => { const s = a.slice(Math.max(0, i - (w - 1) / 2), i + (w - 1) / 2 + 1).filter(v => v != null); return s.length === w ? s.reduce((x, y) => x + y, 0) / w : null; });
  const scale = INDM[ind] ? INDM[ind].sc : 1;
  const SER = st.cmp.map(s => { const S = R.series(s); return [S.year, sm(S[ind].map(v => v == null ? null : v / scale)), R.name(s)]; });
  const sml = w === 1 ? "" : Lg(`, ${w}-year moving average`, `, moyenne mobile sur ${w} ans`);
  st.ttl["c-cmp"] = () => ({ t: `${INDM[ind].lab}: ${st.cmp.map(R.name.bind(R)).join(", ")}, ${Y0}–${Y1} (${SRCNAME()})`, s: `${Lg("Unit", "Unité")}: ${INDM[ind].unit}${sml}. ${INDM[ind].def}.` });
  chart("c-cmp", p => ({ data: SER.map((t, i) => line(t[0], t[1], t[2], SERIES_COL(p)[i % 8])), layout: baseLayout(p, { margin: { l: 52, r: 120, t: 14, b: 40 }, showlegend: false, yaxis: { title: { text: $("k-ind").selectedOptions[0].text } }, annotations: SER.map((t, i) => endLab(t[0], t[1], t[2], SERIES_COL(p)[i % 8])).filter(Boolean) }) }));
}

// ---------- chart studio ----------
const IND = [
  ["SSR", "Self-sufficiency ratio", "%", 1, "Production (milled) as a share of apparent consumption", "ratio"],
  ["IDR", "Import dependency ratio", "%", 1, "Imports as a share of apparent consumption", "ratio"],
  ["Y", "Paddy yield", "t/ha", 1, "Paddy production per hectare harvested", "ratio"],
  ["c", "Per capita consumption", "kg/yr", 1, "Apparent consumption divided by population", "ratio"],
  ["Q", "Paddy production", "kt", 1e3, "Rough rice harvested", "sum"],
  ["Qm", "Production, milled equivalent", "kt", 1e3, "Paddy × 0.67", "sum"],
  ["A", "Harvested area", "kha", 1e3, "Area harvested in the year", "sum"],
  ["M", "Imports", "kt", 1e3, "Milled equivalent", "sum"],
  ["X", "Exports", "kt", 1e3, "Milled equivalent", "sum"],
  ["NM", "Net imports", "kt", 1e3, "Imports minus exports", "sum"],
  ["C", "Apparent consumption", "kt", 1e3, "0.67 × paddy + imports − exports", "sum"],
  ["gap", "Supply gap", "kt", 1e3, "Apparent consumption minus milled production", "sum"],
  ["N", "Population", "million", 1e6, "Total population", "sum"],
  ["MV", "Import bill", "US$ m", 1e3, "Value of rice imports (FAOSTAT only)", "sum", "fao"],
  ["uv", "Import unit value", "US$/t", 1, "Import value per tonne (FAOSTAT only)", "ratio", "fao"],
  ["esh", "Share of dietary energy", "%", 1, "Rice in total calorie supply (FAOSTAT only)", "ratio", "fao"],
  ["psh", "Share of protein supply", "%", 1, "Rice in total protein supply (FAOSTAT only)", "ratio", "fao"],
  ["kcal", "Per capita rice calories", "kcal/day", 1, "Dietary energy from rice per capita per day (FAOSTAT food balance sheets)", "ratio", "fao"],
  ["prot", "Per capita rice protein", "g/day", 1, "Protein from rice per capita per day (FAOSTAT food balance sheets)", "ratio", "fao"],
  ["fs", "Per capita rice food supply", "kg/yr", 1, "Rice available as food per capita, food balance sheets (FAOSTAT only)", "ratio", "fao"],
  ["qpc", "Per capita production", "kg/yr", 1, "Milled production divided by population", "ratio"],
  ["mpc", "Per capita imports", "kg/yr", 1, "Imports divided by population", "ratio"],
  ["xsh", "Exports as share of production", "%", 1, "Exports divided by milled production", "ratio"],
  ["ystar", "Yield needed for self-sufficiency", "t/ha", 1, "Paddy yield at which current area would cover apparent consumption: C / (0.67 × area)", "ratio"],
  ["ygap", "Yield gap to self-sufficiency", "t/ha", 1, "Yield needed for self-sufficiency minus actual paddy yield (negative = surplus)", "ratio"],
  ["apc", "Rice area per 1,000 people", "ha", 1, "Harvested area per 1,000 inhabitants", "ratio"],
  ["XV", "Export earnings", "US$ m", 1e3, "Value of rice exports (FAOSTAT only)", "sum", "fao"],
  ["tb", "Rice trade balance", "US$ m", 1e3, "Export value minus import value (FAOSTAT only)", "sum", "fao"],
  ["xuv", "Export unit value", "US$/t", 1, "Export value per tonne (FAOSTAT only)", "ratio", "fao"],
  ["mvpc", "Per capita import bill", "US$/yr", 1, "Import value divided by population (FAOSTAT only)", "ratio", "fao"],
  ["dc", "Domestic consumption (USDA)", "kt", 1e3, "USDA PSD domestic consumption, milled (USDA only)", "sum", "usda"],
  ["dcpc", "Per capita domestic consumption (USDA)", "kg/yr", 1, "USDA PSD domestic per capita consumption (USDA only)", "ratio", "usda"]
];
const INDM = Object.fromEntries(IND.map(r => [r[0], { k: r[0], lab: r[1], unit: r[2], sc: r[3], def: r[4], kind: r[5], fao: r[6] }]));
// labels used inside charts, titles and selectors follow the language
function applyLangData() {
  IND.forEach(r => { r.en = r.en || [r[1], r[2], r[4]]; r[1] = TX(r.en[0]); r[2] = TX(r.en[1]); r[4] = TX(r.en[2]); Object.assign(INDM[r[0]], { lab: r[1], unit: r[2], def: r[4] }); });
  Object.values(MAPIND).forEach(I => { I.en = I.en || [I.lab, I.def]; I.lab = TX(I.en[0]); I.def = TX(I.en[1]); });
  TYPES.forEach(t => { t.en = t.en || t[1]; t[1] = TX(t.en); });
  for (const k in HELP) { HELP_EN[k] = HELP_EN[k] || HELP[k]; HELP[k] = TX(HELP_EN[k]); }
}
function setLang(l) {
  if (l === LANG && document.documentElement.lang === l) return;
  LANG = l; try { localStorage.setItem("ars-lang", l); } catch (e) { }
  document.documentElement.lang = l;
  document.querySelectorAll(".seg button[data-lang]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.lang === l)));
  applyLangData(); translateTree(document.body);
  if ($("sc-body")) { $("sc-body").hidden = true; $("sc-html").disabled = $("sc-print").disabled = true; }
  if (R.D) setSrc(R.src);
}
const TYPES = [["trend", "Trend over time"], ["rank", "Ranking for a year"], ["bubble", "Animated bubbles"], ["heat", "Heatmap"], ["sun", "Shares (sunburst)"], ["radar", "Country profile radar"], ["slope", "Change between two years"], ["combo", "Two indicators"]];
const SHOW = { trend: ["i1", "yy", "sc", "log"], rank: ["i1", "y", "reg"], bubble: ["i1", "i2", "i3", "reg", "log"], heat: ["i1", "yy", "reg"], sun: ["i1", "y"], radar: ["y", "sc"], slope: ["i1", "yy", "reg"], combo: ["i1", "i2", "yy", "sc"] };
const HELP = { trend: "Lines for each country or region you add.", rank: "All countries for one year, coloured by region.", bubble: "X and Y indicators with bubbles sized by a third. Press Play to watch the years go by.", heat: "Each row is a country, each column a year.", sun: "How a total (production, consumption, imports…) splits by region and country. Only additive indicators.", radar: "Each axis is the country's percentile among African countries (100 = highest).", slope: "Each line joins a country's value in the two years.", combo: "Two indicators on two axes for the first country or region in the list." };
st.studio = { type: "trend", sc: ["AFR", "Western Africa", "Eastern Africa", "NGA"] };
const iv = (S, k, i) => { const v = S[k] ? S[k][i] : null; return v == null ? null : v / INDM[k].sc; };
const ifmt = (k, v) => v == null || isNaN(v) ? "n.a." : (Math.abs(v) >= 100 ? fx(v, 0) : fx(v, ["Y", "ystar", "ygap"].includes(k) ? 2 : 1)) + " " + INDM[k].unit;
const REGCOL = p => Object.fromEntries(REGIONS.map((r, i) => [r, SERIES_COL(p)[i]]));
function studioControls() {
  const avail = IND.filter(r => !r[6] || R.src === r[6]);
  const opts = avail.map(r => `<option value="${r[0]}">${esc(r[1])} (${esc(r[2])})</option>`).join("");
  { const el = $("k-ind"), v = el.value || "SSR"; el.innerHTML = opts; el.value = avail.some(r => r[0] === v) ? v : "SSR"; }
  for (const [id, def] of [["st-i1", "SSR"], ["st-i2", "Y"], ["st-i3", "C"]]) { const el = $(id), v = el.value || def; el.innerHTML = opts; el.value = avail.some(r => r[0] === v) ? v : def; }
  const yo = R.years().filter(y => y <= Y1).map(y => `<option>${y}</option>`).join("");
  const a = $("st-y0").value || "2000", b = $("st-y1").value || String(Y1);
  $("st-y0").innerHTML = yo; $("st-y1").innerHTML = yo; $("st-y0").value = a; $("st-y1").value = Math.min(+b, Y1);
  if (!$("st-y0").value) $("st-y0").value = Y0;
  $("st-y").min = Y0; $("st-y").max = Y1; if (!$("st-y").dataset.set) { $("st-y").value = Y1; }
  $("st-cat").innerHTML = `<thead><tr><th>Indicator</th><th>Unit</th><th>Definition</th></tr></thead><tbody>${avail.map(r => `<tr><td><b>${esc(r[1])}</b></td><td>${esc(r[2])}</td><td>${esc(r[4])}</td></tr>`).join("")}</tbody>`;
  $("st-types").innerHTML = TYPES.map(t => `<button role="tab" data-t="${t[0]}" aria-selected="${t[0] === st.studio.type}">${t[1]}</button>`).join("");
}
function drawStudio() {
  const T = st.studio.type, show = SHOW[T];
  document.querySelectorAll("#st-form [data-show]").forEach(d => d.hidden = !show.includes(d.dataset.show));
  $("st-help").textContent = HELP[T];
  $("st-l1").textContent = T === "bubble" ? "Horizontal axis" : T === "combo" ? "Left axis" : "Indicator";
  $("st-l2").textContent = T === "bubble" ? "Vertical axis" : "Right axis";
  const P = pal(); st.studio.sc = st.studio.sc.filter(s => R.members(s).length);
  $("st-chips").innerHTML = st.studio.sc.map((s, i) => `<span class="chip"><i style="background:${SERIES_COL(P)[i % 8]}"></i>${esc(R.name(s))}<button type="button" data-i="${i}" aria-label="Remove ${esc(R.name(s))}">×</button></span>`).join("");
  const k1 = $("st-i1").value, k2 = $("st-i2").value, k3 = $("st-i3").value, I1 = INDM[k1], I2 = INDM[k2];
  const yr = +$("st-y").value; $("st-yv").textContent = yr;
  let a = +$("st-y0").value, b = +$("st-y1").value; if (a > b) [a, b] = [b, a];
  const reg = $("st-reg").value, logy = $("st-log").checked;
  const units = R.units().filter(u => !reg || u.region === reg);
  const yi = y => R.years().indexOf(y);
  let ins = "";
  const mk = {
    trend: p => {
      const tr = st.studio.sc.map((s, i) => { const S = R.series(s), ix = S.year.map((y, j) => y >= a && y <= b ? j : -1).filter(j => j >= 0); return line(ix.map(j => S.year[j]), ix.map(j => iv(S, k1, j)), R.name(s), SERIES_COL(p)[i % 8]); });
      return { data: tr, layout: baseLayout(p, { margin: { l: 60, r: 130, t: 14, b: 40 }, showlegend: false, yaxis: { type: logy ? "log" : "linear", title: { text: `${I1.lab} (${I1.unit})` } }, annotations: tr.map((t, i) => endLab(t.x, t.y, t.name, SERIES_COL(p)[i % 8])).filter(Boolean) }) };
    },
    rank: p => {
      const r = units.map(u => ({ u, v: iv(R.series(u.iso), k1, yi(yr)) })).filter(x => x.v != null && (I1.kind === "sum" || k1 === "IDR" || k1 === "c" || x.v !== 0)).sort((x, y) => x.v - y.v);
      const af = iv(R.series(reg || "AFR"), k1, yi(yr));
      const shapes = af != null && I1.kind === "ratio" ? [{ type: "line", x0: af, x1: af, yref: "paper", y0: 0, y1: 1, line: { color: p.ink, dash: "dot", width: 1.4 } }] : [];
      return { data: [{ type: "bar", orientation: "h", y: r.map(x => R.name(x.u.iso)), x: r.map(x => x.v), marker: { color: r.map(x => REGCOL(p)[x.u.region]), line: { width: 0 } }, text: r.map(x => ifmt(k1, x.v)), textposition: "outside", cliponaxis: false, textfont: { size: 11, color: p.mute }, hovertemplate: "%{y}: %{text}<extra></extra>" }],
        layout: baseLayout(p, { hovermode: "closest", margin: { l: 150, r: 70, t: 14, b: 40 }, height: Math.max(420, r.length * 19 + 80), bargap: 0.25, xaxis: { type: logy ? "log" : "linear", title: { text: `${I1.lab} (${I1.unit}), ${yr}` }, showgrid: true }, yaxis: { automargin: true, tickfont: { size: 11 }, dtick: 1, type: "category" }, shapes, annotations: shapes.length ? [{ x: af, yref: "paper", y: 1, text: `${R.name(reg || "AFR")} ${ifmt(k1, af)}`, showarrow: false, yshift: 10, font: { size: 11, color: p.ink } }] : [] }) };
    },
    bubble: p => {
      const k3s = INDM[k3], yrs = R.years().filter(y => y <= Y1), rs = Math.max(1, ...units.map(u => { const S = R.series(u.iso); return Math.max(0, ...S[k3].map(v => v || 0)) / k3s.sc; }));
      const tr = y => REGIONS.filter(g => !reg || g === reg).map(g => { const us = units.filter(u => u.region === g).map(u => { const S = R.series(u.iso), j = S.year.indexOf(y); return { u, x: iv(S, k1, j), y: iv(S, k2, j), s: iv(S, k3, j) }; }).filter(d => d.x != null && d.y != null && d.s > 0);
        return { type: "scatter", mode: "markers+text", name: g, x: us.map(d => d.x), y: us.map(d => d.y), text: us.map(d => d.s / rs > 0.08 ? R.name(d.u.iso) : ""), textposition: "top center", textfont: { size: 10, color: p.mute }, customdata: us.map(d => [R.name(d.u.iso), ifmt(k3, d.s)]),
          hovertemplate: `<b>%{customdata[0]}</b><br>${I1.lab}: %{x:,.2f}<br>${I2.lab}: %{y:,.2f}<br>${k3s.lab}: %{customdata[1]}<extra></extra>`, marker: { size: us.map(d => d.s), sizemode: "area", sizeref: 2 * rs / (46 ** 2), sizemin: 3, color: REGCOL(p)[g], opacity: 0.78, line: { width: 1, color: "#ffffff" } } }; });
      const xs = [], ys2 = []; units.forEach(u => { const S = R.series(u.iso); S.year.forEach((y, j) => { if (y <= Y1) { const x = iv(S, k1, j), v = iv(S, k2, j); if (x != null) xs.push(x); if (v != null) ys2.push(v); } }); });
      const q = (arr, f) => { const s = arr.slice().sort((m, n) => m - n); return s[Math.floor((s.length - 1) * f)]; };
      const rx = [Math.min(0, q(xs, 0.01)), q(xs, 0.99) * 1.08], ry = [Math.min(0, q(ys2, 0.01)), q(ys2, 0.99) * 1.08];
      const frames = yrs.map(y => ({ name: String(y), data: tr(y) }));
      return { data: tr(yr), frames, layout: baseLayout(p, { hovermode: "closest", margin: { l: 60, r: 20, t: 20, b: 120 },
        xaxis: { title: { text: `${I1.lab} (${I1.unit})` }, range: logy ? undefined : rx, type: logy ? "log" : "linear", showgrid: true }, yaxis: { title: { text: `${I2.lab} (${I2.unit})` }, range: logy ? undefined : ry, type: logy ? "log" : "linear", rangemode: "normal" },
        legend: { orientation: "h", y: 1.06, x: 0 },
        annotations: [{ xref: "paper", yref: "paper", x: 0.98, y: 0.04, text: `<b>${yr}</b>`, showarrow: false, font: { size: 64, color: p.line } }],
        updatemenus: [{ type: "buttons", showactive: false, x: 0, y: -0.16, xanchor: "left", yanchor: "top", pad: { t: 0, r: 10 }, buttons: [{ label: "▶ Play", method: "animate", args: [null, { frame: { duration: 260, redraw: false }, transition: { duration: 220 }, fromcurrent: true }] }, { label: "❚❚", method: "animate", args: [[null], { mode: "immediate", frame: { duration: 0 } }] }] }],
        sliders: [{ active: yrs.indexOf(yr), x: 0.12, len: 0.88, y: -0.12, yanchor: "top", currentvalue: { visible: false }, pad: { t: 0 }, font: { color: p.mute, size: 10 }, steps: yrs.map(y => ({ label: y % 10 === 0 ? String(y) : "", method: "animate", args: [[String(y)], { mode: "immediate", frame: { duration: 0, redraw: false }, transition: { duration: 0 } }] })) }] }) };
    },
    heat: p => {
      const yrs = R.years().filter(y => y >= a && y <= b), rows = units.map(u => { const S = R.series(u.iso); return { u, z: yrs.map(y => iv(S, k1, S.year.indexOf(y))) }; }).filter(r => r.z.some(v => v != null));
      rows.sort((m, n) => REGIONS.indexOf(n.u.region) - REGIONS.indexOf(m.u.region) || (n.u.name < m.u.name ? 1 : -1));
      const cs = k1 === "SSR" ? [[0, "#9e2a16"], [0.25, "#e0702f"], [0.5, "#f2cf63"], [0.67, "#9fcf7f"], [1, "#0b4a2a"]] : k1 === "IDR" || k1 === "M" || k1 === "gap" || k1 === "NM" ? [[0, "#f6efd9"], [0.35, "#f2c260"], [0.65, "#e0702f"], [1, "#6d1b0e"]] : [[0, "#f3eccf"], [0.3, "#d9e8a0"], [0.6, "#5aa86f"], [1, "#0b4a2a"]];
      const all = rows.flatMap(r => r.z).filter(v => v != null).sort((m, n) => m - n), zmax = k1 === "SSR" ? 150 : all[Math.floor(all.length * 0.97)];
      return { data: [{ type: "heatmap", x: yrs, y: rows.map(r => R.name(r.u.iso)), z: rows.map(r => r.z), colorscale: cs, zmin: k1 === "SSR" ? 0 : Math.min(0, all[0]), zmax, xgap: 1, ygap: 1, colorbar: { title: { text: I1.unit, side: "right" }, thickness: 12, outlinewidth: 0, tickfont: { color: p.mute } }, hovertemplate: "%{y}, %{x}: %{z:,.1f} " + I1.unit + "<extra></extra>" }],
        layout: baseLayout(p, { hovermode: "closest", height: Math.max(460, rows.length * 15 + 90), margin: { l: 150, r: 20, t: 14, b: 40 }, yaxis: { tickfont: { size: 10 }, rangemode: "normal" }, xaxis: { showline: false } }) };
    },
    sun: p => {
      const k = I1.kind === "sum" && k1 !== "gap" && k1 !== "NM" ? k1 : "Qm", I = INDM[k], j = yi(yr);
      const ids = ["Africa"], lab = ["Africa"], par = [""], val = [0];
      REGIONS.forEach(g => { let tot = 0; R.units().filter(u => u.region === g && R.members(g).includes(u.iso)).forEach(u => { const v = iv(R.series(u.iso), k, j); if (v > 0) { ids.push(u.iso); lab.push(u.name); par.push(g); val.push(v); tot += v; } }); if (tot > 0) { ids.push(g); lab.push(g.replace(" Africa", "")); par.push("Africa"); val.push(tot); } });
      val[0] = val.filter((v, i) => par[i] === "Africa").reduce((m, n) => m + n, 0);
      const col = ids.map((id, i) => id === "Africa" ? p.line : REGIONS.includes(id) ? REGCOL(p)[id] : REGCOL(p)[par[i]] + "bb");
      if (k !== k1) ins = Lg(`${I1.lab} cannot be added up, so the chart shows ${INDM.Qm.lab.toLowerCase()}. `, `${I1.lab} ne peut pas s'additionner : le graphique montre donc ${INDM.Qm.lab.toLowerCase()}. `);
      return { data: [{ type: "sunburst", ids, labels: lab, parents: par, values: val, branchvalues: "total", marker: { colors: col, line: { color: "#fff", width: 1 } }, insidetextorientation: "radial", hovertemplate: `<b>%{label}</b><br>%{value:,.0f} ${I.unit}<br>%{percentParent:.1%} of %{parent}<extra></extra>`, textinfo: "label+percent parent" }],
        layout: baseLayout(p, { margin: { l: 10, r: 10, t: 10, b: 10 }, hovermode: "closest" }) };
    },
    radar: p => {
      const ks = ["SSR", "Y", "c", "Qm", "A", "M"].concat(R.src === "fao" ? ["esh"] : []), j = yi(yr);
      const pct = (s, k) => { const v = iv(R.series(s), k, j); const all = R.units().map(u => iv(R.series(u.iso), k, j)).filter(x => x != null); if (v == null || !all.length) return null; return 100 * all.filter(x => x <= v).length / all.length; };
      const th = ks.map(k => INDM[k].lab);
      return { data: st.studio.sc.map((s, i) => { const r = ks.map(k => pct(s, k)); return { type: "scatterpolar", r: r.concat([r[0]]), theta: th.concat([th[0]]), name: R.name(s), fill: "toself", fillcolor: SERIES_COL(p)[i % 8] + "26", line: { color: SERIES_COL(p)[i % 8], width: 2.4 }, customdata: ks.concat([ks[0]]).map(k => ifmt(k, iv(R.series(s), k, j))), hovertemplate: "%{theta}: %{customdata} (percentile %{r:.0f})<extra>" + esc(R.name(s)) + "</extra>" }; }),
        layout: baseLayout(p, { hovermode: "closest", polar: { bgcolor: "rgba(0,0,0,0)", radialaxis: { range: [0, 100], gridcolor: p.line, tickfont: { size: 10, color: p.mute }, angle: 90 }, angularaxis: { gridcolor: p.line, tickfont: { size: 12 } } }, legend: { orientation: "h", y: -0.08 }, margin: { l: 70, r: 70, t: 30, b: 40 } }) };
    },
    slope: p => {
      const ja = yi(a), jb = yi(b), r = units.map(u => { const S = R.series(u.iso); return { u, va: iv(S, k1, ja), vb: iv(S, k1, jb) }; }).filter(x => x.va != null && x.vb != null);
      r.sort((m, n) => (n.vb) - (m.vb)); const top = r.slice(0, 16);
      return { data: top.map(x => ({ type: "scatter", mode: "lines+markers+text", x: [String(a), String(b)], y: [x.va, x.vb], name: R.name(x.u.iso), line: { color: x.vb >= x.va ? p.green : p.red, width: 2 }, marker: { size: 8 }, text: ["", R.name(x.u.iso) + " " + ifmt(k1, x.vb)], textposition: "middle right", textfont: { size: 11, color: p.mute }, hovertemplate: `${esc(R.name(x.u.iso))}: %{y:,.2f} ${I1.unit}<extra></extra>` })),
        layout: baseLayout(p, { hovermode: "closest", showlegend: false, margin: { l: 60, r: 220, t: 14, b: 40 }, xaxis: { type: "category", showgrid: false }, yaxis: { type: logy ? "log" : "linear", title: { text: `${I1.lab} (${I1.unit})` } } }) };
    },
    combo: p => {
      const s = st.studio.sc[0] || "AFR", S = R.series(s), ix = S.year.map((y, j) => y >= a && y <= b ? j : -1).filter(j => j >= 0), x = ix.map(j => S.year[j]);
      const bar = I1.kind === "sum";
      return { data: [bar ? { type: "bar", x, y: ix.map(j => iv(S, k1, j)), name: `${I1.lab} (${I1.unit})`, marker: { color: p.green + "aa" } } : line(x, ix.map(j => iv(S, k1, j)), `${I1.lab} (${I1.unit})`, p.green, { fill: "tozeroy", fillcolor: p.green + "1f" }), line(x, ix.map(j => iv(S, k2, j)), `${I2.lab} (${I2.unit})`, p.red, { yaxis: "y2", line: { width: 3 } })],
        layout: baseLayout(p, { margin: { l: 60, r: 64, t: 14, b: 40 }, yaxis: { title: { text: `${I1.lab} (${I1.unit})` } }, yaxis2: { overlaying: "y", side: "right", title: { text: `${I2.lab} (${I2.unit})` }, rangemode: "tozero" } }) };
    }
  };
  st.ttl["c-studio"] = () => {
    const who = st.studio.sc.map(R.name.bind(R)).join(", ") || R.name("AFR"), where = reg ? R.name(reg) : Lg("African countries", "pays africains"), sr = SRCNAME(), et = Lg(" and ", " et ");
    const t = { trend: `${I1.lab}: ${who}, ${a}–${b}`, rank: Lg(`${I1.lab}: ${where} ranked, ${yr}`, `${I1.lab} : classement, ${where}, ${yr}`), bubble: `${I1.lab}${et}${I2.lab.toLowerCase()}: ${where}, ${a}–${b}`, heat: `${I1.lab}: ${where}, ${a}–${b}`,
      sun: `${(I1.kind === "sum" && k1 !== "gap" && k1 !== "NM" ? I1 : INDM.Qm).lab}: ${Lg("shares by region and country", "parts par région et par pays")}, ${yr}`, radar: Lg(`Rice profile in percentiles: ${who}, ${yr}`, `Profil rizicole en centiles : ${who}, ${yr}`), slope: Lg(`${I1.lab}: change between ${a} and ${b}, ${where}`, `${I1.lab} : variation entre ${a} et ${b}, ${where}`),
      combo: `${I1.lab}${et}${I2.lab.toLowerCase()}: ${R.name(st.studio.sc[0] || "AFR")}, ${a}–${b}` }[T];
    const sub = T === "bubble" ? Lg(`Horizontal: ${I1.unit}; vertical: ${I2.unit}; bubble size: ${INDM[k3].lab.toLowerCase()}`, `Horizontal : ${I1.unit} ; vertical : ${I2.unit} ; taille des bulles : ${INDM[k3].lab.toLowerCase()}`) : T === "combo" ? Lg(`Left axis: ${I1.unit}; right axis: ${I2.unit}`, `Axe de gauche : ${I1.unit} ; axe de droite : ${I2.unit}`) : T === "radar" ? Lg("100 = highest value among African countries", "100 = valeur la plus élevée parmi les pays africains") : `${Lg("Unit", "Unité")}: ${I1.unit}. ${I1.def}.`;
    return { t: `${t} (${sr})`, s: sub };
  };
  chart("c-studio", p => { const f = mk[T](p); f.layout.height = f.layout.height || 600; f.layout.autosize = true; return f; });
  // one-line reading of the chart
  if (T === "rank") { const r = units.map(u => ({ n: R.name(u.iso), v: iv(R.series(u.iso), k1, yi(yr)) })).filter(x => x.v != null).sort((m, n) => n.v - m.v); if (r.length) ins += Lg(`${yr}: ${r[0].n} has the highest ${I1.lab.toLowerCase()} (${ifmt(k1, r[0].v)}); the ${R.name(reg || "AFR")} figure is ${ifmt(k1, iv(R.series(reg || "AFR"), k1, yi(yr)))}.`, `${yr} : ${r[0].n} a la valeur la plus élevée (${ifmt(k1, r[0].v)}) ; la valeur pour ${R.name(reg || "AFR")} est de ${ifmt(k1, iv(R.series(reg || "AFR"), k1, yi(yr)))}.`); }
  else if (T === "trend" || T === "combo") { const s = st.studio.sc[0]; if (s) { const S = R.series(s), va = iv(S, k1, yi(a)), vb = iv(S, k1, yi(b)); ins = Lg(`${R.name(s)}: ${I1.lab.toLowerCase()} went from ${ifmt(k1, va)} in ${a} to ${ifmt(k1, vb)} in ${b}.`, `${R.name(s)} : ${I1.lab.toLowerCase()}, de ${ifmt(k1, va)} en ${a} à ${ifmt(k1, vb)} en ${b}.`); } }
  else if (T === "bubble") ins = Lg(`${I1.lab} against ${I2.lab.toLowerCase()}, bubbles sized by ${INDM[k3].lab.toLowerCase()}. Press Play below the chart.`, `${I1.lab} et ${I2.lab.toLowerCase()}, bulles proportionnelles à : ${INDM[k3].lab.toLowerCase()}. Appuyez sur Lecture sous le graphique.`);
  else if (T === "radar") ins = Lg(`Percentile rank among African countries in ${yr}: the further out, the higher the value.`, `Rang centile parmi les pays africains en ${yr} : plus le point est éloigné du centre, plus la valeur est élevée.`);
  else if (T === "slope") ins = Lg(`The 16 countries with the highest ${I1.lab.toLowerCase()} in ${b}; green lines rose since ${a}, red lines fell.`, `Les 16 pays aux valeurs les plus élevées en ${b} (${I1.lab.toLowerCase()}) ; en vert, hausse depuis ${a} ; en rouge, baisse.`);
  else if (T === "heat") ins = Lg(`${I1.lab}, ${a}–${b}, countries grouped by region.`, `${I1.lab}, ${a}–${b}, pays regroupés par région.`);
  else if (T === "sun") ins += Lg(`Click a region to zoom in; click the centre to go back.`, `Cliquez sur une région pour zoomer ; cliquez au centre pour revenir.`);
  $("st-ins").textContent = ins;
}
function bindStudio() {
  $("st-types").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if (!b) return; st.studio.type = b.dataset.t; document.querySelectorAll("#st-types button").forEach(x => x.setAttribute("aria-selected", String(x === b))); drawStudio(); });
  $("st-form").addEventListener("change", drawStudio);
  $("st-y").addEventListener("input", () => { $("st-y").dataset.set = 1; drawStudio(); });
  $("st-form").addEventListener("submit", e => e.preventDefault());
  $("st-add").addEventListener("change", e => { const v = e.target.value; if (v && !st.studio.sc.includes(v) && st.studio.sc.length < 8) st.studio.sc.push(v); e.target.value = ""; drawStudio(); });
  $("st-chips").addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (b) { st.studio.sc.splice(+b.dataset.i, 1); drawStudio(); } });
}

// ---------- FAO vs USDA ----------
function drawSources() {
  const s = st.scope, common = $("v-common").checked;
  let sf = s, su = s;
  if (!R.isCountry(s) && common) { const mu = new Set(R.members(s, "usda")); const m = R.members(s, "fao").filter(i => mu.has(i)); sf = su = "grp:" + m.join(","); }
  const inU = R.members(su, "usda").length > 0;
  const F = R.series(sf, "fao"), U = inU ? R.series(su, "usda") : null;
  $("v-title").textContent = "FAOSTAT and USDA side by side: " + R.name(s) + (!R.isCountry(s) && common ? " (common countries)" : "");
  const two = (id, k, sc) => chart(id, p => ({ data: [line(F.year, F[k].map(v => v == null ? null : v / sc), "FAOSTAT", p.green)].concat(U ? [line(U.year, U[k].map(v => v == null ? null : v / sc), "USDA", p.gold)] : []), layout: baseLayout(p, { yaxis: { gridcolor: p.line, rangemode: "tozero" } }) }));
  two("c-v1", "SSR", 1); two("c-v2", "Qm", 1e3); two("c-v3", "M", 1e3); two("c-v4", "c", 1);
  const per = PERIODS.map(p => [plab(p), R.period(F, p), U ? R.period(U, p) : {}]);
  const rows = [["SSR (%)", "SSR", 1, 1], ["Production (kt milled)", "Qm", 1e3, 0], ["Imports (kt)", "M", 1e3, 0], ["Apparent consumption (kt)", "C", 1e3, 0], ["Yield (t/ha)", "Y", 1, 2], ["Per capita consumption (kg)", "c", 1, 1]];
  $("t-v").innerHTML = `<thead><tr><th>Indicator</th>${per.map(p => `<th>${p[0]} FAO</th><th>${p[0]} USDA</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td>${per.map(p => `<td>${fx(p[1][r[1]] == null ? null : p[1][r[1]] / r[2], r[3])}</td><td>${U ? fx(p[2][r[1]] == null ? null : p[2][r[1]] / r[2], r[3]) : "n.a."}</td>`).join("")}</tr>`).join("")}</tbody>`;
  if (!U) $("v-title").textContent += " (not covered by USDA PSD)";
}

// ---------- CSV exports ----------
const ANN = [["year", "Year"], ["A", "Harvested area (ha)"], ["Q", "Paddy production (t)"], ["Qm", "Production milled (t)"], ["Y", "Paddy yield (t/ha)"], ["M", "Imports (t milled)"], ["X", "Exports (t milled)"], ["C", "Apparent consumption (t milled)"], ["N", "Population"], ["c", "Per capita consumption (kg)"], ["SSR", "SSR (%)"], ["IDR", "IDR (%)"], ["MV", "Import value (1000 US$)"], ["uv", "Import unit value (US$/t)"], ["esh", "Energy share (%)"], ["psh", "Protein share (%)"], ["nrep", "Countries reporting production"]];
const r4 = v => v == null ? "" : Math.round(v * 1e4) / 1e4;
function annualCSV(scope) {
  const S = R.series(scope), cols = ANN.filter(c => R.src === "fao" || !["MV", "uv", "esh", "psh"].includes(c[0]));
  return csv([cols.map(c => c[1])].concat(S.year.map((y, i) => cols.map(c => r4(S[c[0]][i])))));
}

// ---------- events ----------
function bind() {
  document.querySelectorAll(".seg button[data-src]").forEach(b => b.addEventListener("click", () => setSrc(b.dataset.src)));
  document.querySelectorAll(".seg button[data-lang]").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
  $("scope").addEventListener("change", e => { setScope(e.target.value); history.replaceState(null, "", "#p-" + scopeCode(st.scope)); });
  $("m-chips").addEventListener("click", e => { const b = e.target.closest("button[data-ind]"); if (!b) return; st.ind = b.dataset.ind; st.cls.clear(); drawChips(); drawMap(true); });
  $("m-year").addEventListener("input", e => { st.year = +e.target.value; drawMap(true); });
  ["m-lab", "m-bub"].forEach(i => $(i).addEventListener("change", () => drawMap()));
  $("m-cls").addEventListener("click", e => { const b = e.target.closest("button[data-k]"); if (!b || b.dataset.k === "-1") return; const k = +b.dataset.k; st.cls.has(k) ? st.cls.delete(k) : st.cls.add(k); drawMap(); });
  ["m-top", "m-bot"].forEach(id => { const el = $(id);
    el.addEventListener("mouseover", e => { const li = e.target.closest("li[data-iso]"); if (li) hl(li.dataset.iso, true); });
    el.addEventListener("mouseout", e => { const li = e.target.closest("li[data-iso]"); if (li) hl(li.dataset.iso, false); });
    el.addEventListener("click", e => { const li = e.target.closest("li[data-iso]"); if (li) openProfile(li.dataset.iso); }); });
  $("m-play").addEventListener("click", () => {
    if (st.playing) { clearInterval(st.playing); st.playing = null; $("m-play").textContent = "Play"; return; }
    if (st.year >= Y1) st.year = Y0 - 1;
    $("m-play").textContent = "Pause";
    st.playing = setInterval(() => { st.year++; $("m-year").value = st.year; drawMap(true); if (st.year >= Y1) { clearInterval(st.playing); st.playing = null; $("m-play").textContent = "Play"; } }, 380);
  });
  new ResizeObserver(() => drawMap()).observe($("m-svg"));
  $("b-csv").addEventListener("click", () => save("annual_" + fileTag() + ".csv", annualCSV(st.scope)));
  $("b-copylink").addEventListener("click", async () => { const u = location.href.split("#")[0] + "#p-" + scopeCode(st.scope); try { await navigator.clipboard.writeText(u); toast("Link copied"); } catch (e) { toast(u); } });
  $("b-tper").addEventListener("click", () => { const S = R.series(st.scope); const per = PERIODS.map(p => R.period(S, p)); save("periods_" + fileTag() + ".csv", csv([["Indicator", ...PERIODS.map(plab)]].concat(periodRows(R.src).map(r => [r[0], ...per.map(p => r[1](p).replace(/,/g, ""))])))); });
  $("b-tdec").addEventListener("click", () => { const D = decList(R.series(st.scope)); save("decomposition_" + fileTag() + ".csv", csv([["From", "To", "Production", "Area", "Yield", "Apparent consumption", "Population", "Per capita consumption", "SSR"]].concat(D.map(d => [plab(d.p0), plab(d.p1), ...[d.gQ, d.gA, d.gY, d.gC, d.gN, d.gc, d.gSSR].map(r4)])))); });
  $("b-rank").addEventListener("click", () => { const C = RCOL(); save("rankings_" + plab(PERIODS[+$("r-per").value]) + "_" + R.src + ".csv", csv([["Rank", "ISO3", "Region", ...C.map(c => c[1])]].concat(rankRows.map((r, i) => [i + 1, r.iso, r.region, ...C.map(c => c[0] === "name" ? r.name : r4(["Qm", "C", "M", "MV"].includes(c[0]) && r[c[0]] != null ? r[c[0]] / 1e3 : r[c[0]]))])))); });
  $("b-all").addEventListener("click", () => {
    const cols = ANN.filter(c => R.src === "fao" || !["MV", "uv", "esh", "psh", "nrep"].includes(c[0])).filter(c => c[0] !== "nrep");
    const rows = [["ISO3", "Country", "Region", ...cols.map(c => c[1])]];
    R.units().forEach(u => { const S = R.series(u.iso); S.year.forEach((y, i) => { if (S.N[i] != null) rows.push([u.iso, u.name, u.region, ...cols.map(c => r4(S[c[0]][i]))]); }); });
    save("africa_rice_panel_" + R.src + ".csv", csv(rows));
  });
  $("b-json").addEventListener("click", () => save("africa_rice_data.json", JSON.stringify(R.D)));
  $("b-cite").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("cite").textContent); toast("Citation copied"); } catch (e) { toast("Select the citation text to copy it"); } });
  ["r-per", "r-reg"].forEach(i => $(i).addEventListener("change", drawRank)); $("r-q").addEventListener("input", drawRank);
  $("t-rank").addEventListener("click", e => {
    const th = e.target.closest("th[data-k]"); if (th) { const k = th.dataset.k; st.sort = st.sort[0] === k ? [k, -st.sort[1]] : [k, k === "name" ? 1 : -1]; drawRank(); return; }
    const tr = e.target.closest("tr[data-iso]"); if (tr) { setScope(tr.dataset.iso); history.replaceState(null, "", "#p-" + tr.dataset.iso); $("profile").scrollIntoView(); }
  });
  $("k-add").addEventListener("change", e => { const v = e.target.value; if (v && !st.cmp.includes(v) && st.cmp.length < 8) { st.cmp.push(v); remember(); drawCompare(); } e.target.value = ""; });
  $("k-chips").addEventListener("click", e => { const b = e.target.closest("button[data-i]"); if (b) { st.cmp.splice(+b.dataset.i, 1); remember(); drawCompare(); } });
  ["k-ind", "k-sm"].forEach(i => $(i).addEventListener("change", drawCompare));
  $("v-common").addEventListener("change", drawSources);
  $("s-form").addEventListener("input", drawScenario);
  $("s-form").addEventListener("submit", e => e.preventDefault());
  $("s-trend").addEventListener("click", initScenario);
  $("s-push").addEventListener("click", () => { $("s-y").value = 3; drawScenario(); });
  $("s-cap").addEventListener("click", () => { $("s-c").value = 0; drawScenario(); });
  // data updates: only on the owner's own copy (opened from disk or localhost)
  if (ADMIN) {
  const uState = () => { $("u-state").textContent = uStateTxt(); };
  const refresh = () => {
    for (const k in memo) delete memo[k];
    initYears(R.D); st.year = Y1; $("m-year").max = Y1; $("m-year").value = Y1;
    $("r-per").innerHTML = PERIODS.map((p, i) => `<option value="${i}" ${i === PERIODS.length - 1 ? "selected" : ""}>${plab(p)}</option>`).join("");
    setSrc(R.src); uState();
  };
  $("u-tpl").addEventListener("click", () => save("rice_data_template_current.csv", templateCSV(true)));
  $("u-blank").addEventListener("click", () => save("rice_data_template_empty.csv", templateCSV(false)));
  $("u-js").addEventListener("click", () => save("rice.js", "window.RICE_DATA=" + JSON.stringify(R.D) + ";\n"));
  $("u-json").addEventListener("click", () => save("rice.json", JSON.stringify(R.D)));
  $("u-reset").addEventListener("click", () => { try { localStorage.removeItem("ars-updates"); } catch (e) { } R.updates = []; R.D = JSON.parse(R.D0); $("u-out").hidden = true; refresh(); toast("Original data restored"); });
  $("u-file").addEventListener("change", async e => {
    const file = e.target.files[0]; if (!file) return; const text = await file.text(); e.target.value = "";
    const D2 = JSON.parse(JSON.stringify(R.D)), res = applyCSV(D2, text), o = $("u-out"); o.hidden = false;
    const ny = [...res.newYears];
    o.innerHTML = `<b>${esc(file.name)}</b>: ${res.rows} rows read, ${res.changes} values changed, ${res.touched.size} countries${ny.length ? `, new years ${ny.join(", ")}` : ""}.` +
      (res.errors.length ? `<ul class="err">${res.errors.slice(0, 12).map(x => `<li>${esc(x)}</li>`).join("")}${res.errors.length > 12 ? `<li>and ${res.errors.length - 12} more</li>` : ""}</ul>` : "") +
      (res.changes ? `<div class="actions"><button class="btn" id="u-apply">Apply these changes</button><button class="btn ghost" id="u-cancel">Cancel</button></div>` : "<p>Nothing to apply.</p>");
    if (!res.changes) return;
    $("u-apply").addEventListener("click", () => {
      R.D = D2; R.updates = (R.updates || []).concat([{ name: file.name, text }]);
      try { localStorage.setItem("ars-updates", JSON.stringify(R.updates)); } catch (err) { toast("Applied, but this browser could not store the update; download the data files to keep it."); }
      o.innerHTML = `Applied ${res.changes} changes from ${esc(file.name)}. Download data/rice.js and data/rice.json to make them permanent.`; refresh();
    });
    $("u-cancel").addEventListener("click", () => { o.hidden = true; });
  });
  }
  // scientific report
  let sci = null;
  $("sc-scope").addEventListener("change", e => { setScope(e.target.value); });
  $("sc-go").addEventListener("click", async () => {
    $("sc-msg").textContent = "Writing the report and drawing the figures…"; $("sc-go").disabled = true;
    try {
      sci = await buildScience(st.scope, R.src);
      const b = $("sc-body"); b.hidden = false;
      b.innerHTML = `<style>${sci.css.replace(/(^|\})([^{}]+)\{/g, (m, a, sel) => a + sel.split(",").map(x => x.trim() === "body" ? "#sc-body" : "#sc-body " + x.trim()).join(",") + "{")}</style>` + sci.html;
      $("sc-html").disabled = $("sc-print").disabled = false; $("sc-msg").textContent = "";
    } catch (e) { $("sc-msg").textContent = "The report could not be built: " + e.message; }
    $("sc-go").disabled = false;
  });
  $("sc-html").addEventListener("click", () => sci && save("scientific_report_" + SLUG(sci.name) + "_" + R.src + "_" + sci.ds + ".html", sci.doc));
  $("sc-print").addEventListener("click", () => { document.body.classList.add("printsci"); try { window.print(); } catch (e) { } setTimeout(() => { document.body.classList.remove("printsci"); $("sc-msg").textContent = "If no print window opened, download the HTML and print it from your browser to save a PDF."; }, 800); });
  // report
  let rep = null;
  $("b-report").addEventListener("click", async () => {
    $("dlg").hidden = false; $("r-body").innerHTML = "<p>Building the report…</p>"; $("dlg-msg").textContent = "";
    rep = await buildReport(st.scope, R.src, [["c-gap", Lg("Production and apparent consumption, kt milled", "Production et consommation apparente, kt usiné")], ["c-ssr", Lg("Self-sufficiency and import dependency ratios, %", "Taux d'autosuffisance et de dépendance aux importations, %")], ["c-ayp", Lg("Area, yield and production, index 1961–63 = 100", "Superficie, rendement et production, indice 1961–63 = 100")], ["c-pop", TX("Population and per capita consumption")], ["c-trade", TX("Trade")], ["c-nut", Lg("Rice share of dietary energy and protein", "Part du riz dans l'apport énergétique et protéique")], ["c-dec", Lg("Sources of change, % per year", "Sources du changement, % par an")]]);
    $("r-body").innerHTML = `<style>${rep.css.replace(/(^|\})([^{}]+)\{/g, (m, a, sel) => a + sel.split(",").map(x => x.trim() === "body" ? ".report" : ".report " + x.trim()).join(",") + "{")}</style>` + rep.body;
    $("r-close").focus();
  });
  $("r-html").addEventListener("click", () => rep && save("rice_profile_" + SLUG(rep.name) + "_" + R.src + "_" + rep.ds + ".html", rep.doc));
  $("r-print").addEventListener("click", () => { try { window.print(); } catch (e) { } setTimeout(() => $("dlg-msg").textContent = "If no print window opened, download the HTML report and print it from your browser to save a PDF.", 600); });
  $("r-close").addEventListener("click", () => { $("dlg").hidden = true; $("b-report").focus(); });
  $("dlg").addEventListener("keydown", e => { if (e.key === "Escape") $("r-close").click(); });
  addEventListener("hashchange", route);
  addEventListener("claude:export", e => e.detail.setRows("#t-rank", rankRows.map(r => Object.fromEntries(RCOL().map(c => [c[1], c[0] === "name" ? r.name : rfmt(c[0], r[c[0]])])))));
}
function route() {
  const h = location.hash.slice(1);
  if (h.startsWith("p-")) { const s = codeScope(h.slice(2)); if (s) { setScope(s); requestAnimationFrame(() => $("profile").scrollIntoView()); } }
}
function setSrc(src) {
  R.src = src; remember();
  document.querySelectorAll(".seg button[data-src]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.src === src)));
  scopeOptions($("scope")); scopeOptions($("k-add")); scopeOptions($("sc-scope"));
  $("k-add").insertAdjacentHTML("afterbegin", '<option value="" selected>Choose…</option>');
  if (src !== "fao" && MAPIND[st.ind].fao) st.ind = "SSR";
  drawChips();
  scopeOptions($("st-add")); $("st-add").insertAdjacentHTML("afterbegin", '<option value="" selected>Add…</option>');
  drawHero(); setScope(R.members(st.scope).length ? st.scope : "AFR"); drawRank(); drawCompare(); studioControls(); drawStudio();
}

const uStateTxt = () => Lg((R.updates && R.updates.length ? `${R.updates.length} update file(s) applied in this browser. ` : "Original data in use. ") + `Data run from ${Y0} to ${Y1}; the latest period is ${LL}.` + (R.D.partial && R.D.partial.length ? ` Incomplete year(s) not yet used for totals: ${R.D.partial.join(", ")}. They switch on once at least 80% of countries have data.` : ""),
  (R.updates && R.updates.length ? `${R.updates.length} fichier(s) de mise à jour appliqué(s) dans ce navigateur. ` : "Données d'origine. ") + `Les données vont de ${Y0} à ${Y1} ; la dernière période est ${LL}.` + (R.D.partial && R.D.partial.length ? ` Année(s) incomplète(s) pas encore utilisée(s) pour les totaux : ${R.D.partial.join(", ")}. Elles seront prises en compte dès que 80 % des pays auront des données.` : ""));
// ---------- boot ----------
// The data-update tool appears only when the site is opened from the owner's PC (file://) or a local server.
// On the public site it is removed, and nothing stored in a visitor's browser can change the published data.
const ADMIN = location.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
async function boot() {
  // data/*.js let the site open straight from disk (file://), where fetch is blocked
  applyLangData(); startI18n(); document.querySelectorAll(".seg button[data-lang]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.lang === LANG)));
  R.D = window.RICE_DATA || await (await fetch("data/rice.json")).json();
  R.D0 = JSON.stringify(R.D);
  if (ADMIN) applyStoredUpdates(); else document.querySelectorAll(".adminonly").forEach(e => e.remove());
  initYears(R.D); st.year = Y1; $("m-year").max = Y1; $("m-year").min = Y0; $("m-year").value = Y1; $("m-yl").textContent = Y1;
  try { GEO = window.AFRICA_GEO || await (await fetch("data/africa.geo.json")).json(); } catch (e) { GEO = null; }
  $("r-per").innerHTML = PERIODS.map((p, i) => `<option value="${i}" ${i === PERIODS.length - 1 ? "selected" : ""}>${plab(p)}</option>`).join("");
  $("r-reg").insertAdjacentHTML("beforeend", REGIONS.map(r => `<option>${esc(r)}</option>`).join(""));
  $("n-fao").textContent = R.D.meta.notes.fao; $("n-usda").textContent = R.D.meta.notes.usda;
  $("st-reg").insertAdjacentHTML("beforeend", REGIONS.map(r => `<option>${esc(r)}</option>`).join(""));
  bind(); bindStudio(); setSrc(R.src); route();
  if (ADMIN) $("u-state").textContent = uStateTxt();
}
boot().catch(e => { $("h-kick").textContent = "The data could not be loaded: " + e.message; });
}
