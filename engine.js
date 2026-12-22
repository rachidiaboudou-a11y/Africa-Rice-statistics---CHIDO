// Africa rice statistics: computation engine.
// All indicators follow the SSR paper: C = kappa*Q + M - X; SSR = 100*kappa*Q/C; IDR = 100*M/C.
// Aggregates sum country totals first, then form ratios. Negative apparent consumption is set to missing.
"use strict";
const K = 0.67;
const REGIONS = ["Northern Africa", "Western Africa", "Middle Africa", "Eastern Africa", "Southern Africa"];
// period structure follows the latest year in the data, so new data update every page automatically
var Y0 = 1961, Y1 = 2024, LAST = [2022, 2024], LL = "2022–24", TRL = "2000–2024", QW0 = 2015, PH = 2035;
let PERIODS = [];
function initYears(D) {
  // latest year = last year in which at least 80% of countries have data, so a partly loaded new year does not distort totals
  const ys = D.meta.years, cov = ys.map((_, i) => Object.values(D.fao).filter(s => s.N[i] != null && (s.Q[i] != null || s.M[i] != null)).length), mx = Math.max(...cov);
  let last = ys[0]; ys.forEach((y, i) => { if (cov[i] >= 0.8 * mx) last = y; });
  D.partial = ys.map((y, i) => [y, cov[i]]).filter(([y, c]) => y > last && c > 0).map(([y, c]) => `${y} (${c} of ${mx} countries)`);
  Y0 = ys[0]; Y1 = last; LAST = [Y1 - 2, Y1]; QW0 = Y1 - 9; PH = Math.max(2035, Y1 + 6);
  PERIODS = [[1961, 1963], [1979, 1981], [1999, 2001], [2009, 2011], [2019, 2021]].filter(p => p[1] < LAST[0]).concat([LAST]);
  LL = plab(LAST); TRL = "2000–" + Y1;
}
const plab = p => p[0] === p[1] ? String(p[0]) : p[0] + "–" + String(p[1]).slice(-2);

const R = {
  D: null, src: "fao",
  years() { return this.D.meta.years; },
  units(src) { return this.D.meta.units.filter(u => u[src || this.src]); },
  unit(iso) { return this.D.meta.units.find(u => u.iso === iso); },
  name(scope) {
    if (scope === "AFR") return TX("Africa");
    if (scope === "SSA") return TX("Sub-Saharan Africa");
    if (REGIONS.includes(scope)) return TX(scope);
    if (scope && scope.startsWith("grp:")) return Lg("Custom group (", "Groupe personnalisé (") + scope.slice(4).split(",").length + Lg(" countries)", " pays)");
    const u = this.unit(scope); return u ? TX(u.name) : scope;
  },
  members(scope, src) {
    const all = this.units(src);
    // USDA stops reporting five countries after 2013: shown as countries, kept out of the USDA totals
    const us = (src || this.src) === "usda" ? all.filter(u => !u.usda_out) : all;
    if (scope === "AFR") return us.map(u => u.iso);
    if (scope === "SSA") return us.filter(u => u.region !== "Northern Africa").map(u => u.iso);
    if (REGIONS.includes(scope)) return us.filter(u => u.region === scope).map(u => u.iso);
    if (scope.startsWith("grp:")) { const s = new Set(scope.slice(4).split(",")); return all.filter(u => s.has(u.iso)).map(u => u.iso); }
    return all.some(u => u.iso === scope) ? [scope] : [];
  },
  isCountry(scope) { return !!this.unit(scope); },

  // annual series for a scope: returns {year:[...], A, Q, ...} with derived indicators
  series(scope, src) {
    src = src || this.src;
    const P = this.D[src], ys = this.years(), mem = this.members(scope, src), n = ys.length;
    const z = () => new Array(n).fill(null);
    const S = { year: ys, nrep: z(), A: z(), Q: z(), M: z(), X: z(), C: z(), N: z(), Npos: z(), MV: z(), XV: z(), Nk: z(), Nt: z(), Npk: z(), Npt: z(), Pm: z(), DC: z(), Nkc: z(), Nkcp: z(), Nrp: z(), Nrpp: z(), Nkg: z(), Nkgp: z() };
    const agg = !this.isCountry(scope);
    const add = (k, i, v) => { if (v == null || isNaN(v)) return; S[k][i] = (S[k][i] || 0) + v; };
    for (const iso of mem) {
      const s = P[iso];
      for (let i = 0; i < n; i++) {
        const N = s.N[i]; if (N == null || (agg && ys[i] > Y1)) continue;
        const Q = s.Q[i] ?? 0, M = s.M[i] ?? 0, X = s.X[i] ?? 0;
        add("N", i, N); add("A", i, s.A[i]); add("Q", i, s.Q[i]); add("M", i, M); add("X", i, X);
        if (s.Q[i] > 0) add("nrep", i, 1);
        let C = K * Q + M - X; if (C < 0) C = null;
        if (!agg && src === "fao" && s.Q[i] == null) C = null; // no production record: no ratio for the country
        if (C != null) { add("C", i, C); add("Npos", i, N); }
        if (src === "fao") {
          add("MV", i, s.MV[i]); add("XV", i, s.XV[i]);
          if (s.kc[i] != null && s.tk[i] != null) { add("Nk", i, N * s.kc[i]); add("Nt", i, N * s.tk[i]); }
          if (s.rp[i] != null && s.tp[i] != null) { add("Npk", i, N * s.rp[i]); add("Npt", i, N * s.tp[i]); }
          if (s.kc[i] != null) { add("Nkc", i, N * s.kc[i]); add("Nkcp", i, N); }
          if (s.rp[i] != null) { add("Nrp", i, N * s.rp[i]); add("Nrpp", i, N); }
          if (s.kg[i] != null) { add("Nkg", i, N * s.kg[i]); add("Nkgp", i, N); }
        } else { add("Pm", i, s.Pm[i]); add("DC", i, s.DC[i]); }
      }
    }
    return this.derive(S, src);
  },
  derive(S, src) {
    const n = S.year.length, d = (a, b, m = 1) => (a == null || !b) ? null : m * a / b;
    const o = Object.assign({}, S);
    const popc = src === "fao" ? S.Npos : S.N;
    o.Qm = S.Q.map(q => q == null ? null : K * q);
    o.Y = S.Q.map((q, i) => d(q, S.A[i]));
    o.SSR = S.Q.map((q, i) => S.C[i] > 0 ? 100 * K * (q || 0) / S.C[i] : null);
    o.IDR = S.M.map((m, i) => S.C[i] > 0 ? 100 * (m || 0) / S.C[i] : null);
    o.c = S.C.map((c, i) => d(c > 0 ? c : null, popc[i], 1000));
    o.gap = S.C.map((c, i) => c == null ? null : c - K * (S.Q[i] || 0));
    o.NM = S.M.map((m, i) => m == null ? null : m - (S.X[i] || 0));
    o.uv = S.MV.map((v, i) => S.M[i] > 0 && v != null ? 1000 * v / S.M[i] : null);
    o.esh = S.Nk.map((v, i) => S.Nt[i] > 0 ? 100 * v / S.Nt[i] : null);
    o.psh = S.Npk.map((v, i) => S.Npt[i] > 0 ? 100 * v / S.Npt[i] : null);
    // further indicators (per capita figures use the same population base as apparent consumption)
    const nz = S.Nkc || [];
    o.kcal = S.year.map((_, i) => S.Nkcp && S.Nkcp[i] > 0 ? S.Nkc[i] / S.Nkcp[i] : null);
    o.prot = S.year.map((_, i) => S.Nrpp && S.Nrpp[i] > 0 ? S.Nrp[i] / S.Nrpp[i] : null);
    o.fs = S.year.map((_, i) => S.Nkgp && S.Nkgp[i] > 0 ? S.Nkg[i] / S.Nkgp[i] : null);
    o.xuv = S.XV.map((v, i) => S.X[i] > 0 && v != null ? 1000 * v / S.X[i] : null);
    o.tb = S.XV.map((v, i) => v == null && S.MV[i] == null ? null : (v || 0) - (S.MV[i] || 0));
    o.qpc = S.Q.map((q, i) => q == null ? null : d(K * q, popc[i], 1000));
    o.mpc = S.M.map((m, i) => d(m, popc[i], 1000));
    o.mvpc = S.MV.map((v, i) => d(v, popc[i], 1000));
    o.xsh = S.X.map((x, i) => S.Q[i] > 0 && x != null ? 100 * x / (K * S.Q[i]) : null);
    o.ystar = S.C.map((c, i) => S.A[i] > 0 && c != null ? c / (K * S.A[i]) : null);
    o.ygap = o.ystar.map((v, i) => v == null || o.Y[i] == null ? null : v - o.Y[i]);
    o.apc = S.A.map((a, i) => d(a, S.N[i], 1000));
    o.dc = S.DC.slice(); o.pm = S.Pm.slice();
    o.dcpc = S.DC.map((v, i) => d(v, S.N[i], 1000));
    o.src = src;
    return o;
  },
  // mean of components over a period, then ratios (as in the paper's tri-annual tables)
  period(S, p) {
    const idx = S.year.map((y, i) => y >= p[0] && y <= p[1] ? i : -1).filter(i => i >= 0);
    const mean = k => { const v = idx.map(i => S[k][i]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const B = {}; for (const k of ["A", "Q", "M", "X", "C", "N", "Npos", "MV", "XV", "Nk", "Nt", "Npk", "Npt", "Pm", "DC", "nrep", "Nkc", "Nkcp", "Nrp", "Nrpp", "Nkg", "Nkgp"]) B[k] = mean(k);
    const r = this.derive(Object.fromEntries(Object.entries(B).map(([k, v]) => [k, [v]]).concat([["year", [p[1]]]])), S.src);
    const out = {}; for (const k in r) out[k] = Array.isArray(r[k]) ? r[k][0] : r[k];
    return out;
  },
  latest(S) { return this.period(S, LAST); },
  // OLS slope of y on year over [a,b]; log=true returns % per year
  trend(S, k, a, b, log) {
    const xs = [], ys = [];
    S.year.forEach((y, i) => { const v = S[k][i]; if (y >= a && y <= b && v != null && (!log || v > 0)) { xs.push(y); ys.push(log ? Math.log(v) : v); } });
    if (xs.length < 5) return null;
    const mx = xs.reduce((s, v) => s + v, 0) / xs.length, my = ys.reduce((s, v) => s + v, 0) / ys.length;
    let num = 0, den = 0; xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
    const b1 = num / den; return log ? 100 * (Math.exp(b1) - 1) : b1;
  },
  // log decomposition between two periods, % per year (annualised over mid-year distance)
  decomp(S, p0, p1) {
    const a = this.period(S, p0), b = this.period(S, p1), t = (p1[0] + p1[1]) / 2 - (p0[0] + p0[1]) / 2;
    const g = (x, y) => (x > 0 && y > 0) ? 100 * Math.log(y / x) / t : null;
    const popc0 = S.src === "fao" ? a.Npos : a.N, popc1 = S.src === "fao" ? b.Npos : b.N;
    return { p0, p1, a, b, gQ: g(a.Q, b.Q), gA: g(a.A, b.A), gY: g(a.Y, b.Y), gC: g(a.C, b.C), gN: g(popc0, popc1), gc: g(a.c, b.c),
      gSSR: g(a.SSR, b.SSR), gM: g(a.M, b.M) };
  },
  // per-country table for a period
  table(p, src) {
    src = src || this.src;
    return this.units(src).map(u => {
      const S = this.series(u.iso, src), L = this.period(S, p), B = this.period(S, [1999, 2001]);
      return { iso: u.iso, name: u.name, region: u.region, ...L,
        dSSR: L.SSR != null && B.SSR != null ? L.SSR - B.SSR : null,
        gY: this.trend(S, "Y", 2000, Y1, true), gA: this.trend(S, "A", 2000, Y1, true), gC: this.trend(S, "C", 2000, Y1, true) };
    });
  }
};
