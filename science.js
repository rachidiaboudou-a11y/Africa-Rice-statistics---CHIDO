// Data-quality indicators and the scientific report (IMRAD) generator.
// Every sentence is built from the data on the site; nothing is added from outside sources.
"use strict";
function quality(scope) {
  const memF = R.members(scope, "fao"), memU = new Set(R.members(scope, "usda"));
  const ys = R.years(), i0 = ys.indexOf(QW0);
  let n = 0, w = 0; const cnt = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, wt = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const iso of memF) { const s = R.D.fao[iso]; for (let i = i0; i < ys.length; i++) { if (!(s.Q[i] > 0)) continue; const f = s.fq ? s.fq[i] : null; if (!f) continue; n++; w += s.Q[i]; cnt[f]++; wt[f] += s.Q[i]; } }
  const pc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, n ? 100 * v / (o === cnt ? n : w) : null]));
  const common = memF.filter(i => memU.has(i)), g = "grp:" + common.join(",");
  let cmp = null;
  if (common.length) {
    const F = R.series(g, "fao"), U = R.series(g, "usda"), sum = (S, k) => S.year.reduce((a, y, i) => y >= QW0 && S[k][i] != null ? a + S[k][i] : a, 0);
    const d = k => { const a = sum(F, k), b = sum(U, k); return a > 0 ? 100 * (b / a - 1) : null; };
    const lf = R.latest(F), lu = R.latest(U);
    cmp = { n: common.length, nF: memF.length, dQ: d("Q"), dA: d("A"), dM: d("M"), ssrF: lf.SSR, ssrU: lu.SSR, dSSR: lf.SSR != null && lu.SSR != null ? lu.SSR - lf.SSR : null };
  }
  const off = pc(wt)[1], ab = v => v == null ? 0 : Math.abs(v);
  let grade = "n.a.";
  if (cmp && off != null) grade = ab(cmp.dQ) < 5 && ab(cmp.dSSR) < 5 && ab(cmp.dM) < 25 && off >= 80 ? "Good" : ab(cmp.dQ) < 15 && ab(cmp.dSSR) < 15 && off >= 50 ? "Moderate" : "Weak";
  else if (off != null) grade = off >= 80 ? "Single source" : "Weak";
  return { n, shareN: pc(cnt), shareW: pc(wt), cmp, grade };
}

function qualityText(q, name) {
  const s = [];
  if (q.n) s.push(Lg(`In FAOSTAT, ${f1(q.shareW[1])}% of paddy output in ${QW0}–${Y1} (${f1(q.shareN[1])}% of country-years) comes from official national figures; the rest is estimated (${f1(q.shareN[2])}% of country-years), imputed by FAO (${f1(q.shareN[3])}%) or taken from international organisations (${f1(q.shareN[4])}%).`,
    `Dans FAOSTAT, ${f1(q.shareW[1])} % de la production de paddy de ${QW0}–${Y1} (${f1(q.shareN[1])} % des années-pays) provient de chiffres nationaux officiels ; le reste est estimé (${f1(q.shareN[2])} % des années-pays), imputé par la FAO (${f1(q.shareN[3])} %) ou repris d'organisations internationales (${f1(q.shareN[4])} %).`));
  if (q.cmp) s.push(Lg(`${q.cmp.nF === 1 ? `For ${name}, USDA` : `For the ${q.cmp.n} countries covered by both sources, USDA`} production over ${QW0}–${Y1} differs from FAOSTAT by ${sg(q.cmp.dQ)}%, harvested area by ${sg(q.cmp.dA)}% and imports by ${sg(q.cmp.dM)}%. The ${LL} SSR is ${f1(q.cmp.ssrF)}% with FAOSTAT and ${f1(q.cmp.ssrU)}% with USDA, a gap of ${sg(q.cmp.dSSR)} points.`,
    `${q.cmp.nF === 1 ? `Pour ${name}, la production` : `Pour les ${q.cmp.n} pays couverts par les deux sources, la production`} USDA de ${QW0}–${Y1} diffère de celle de FAOSTAT de ${sg(q.cmp.dQ)} %, la superficie récoltée de ${sg(q.cmp.dA)} % et les importations de ${sg(q.cmp.dM)} %. Le TAS de ${LL} est de ${f1(q.cmp.ssrF)} % avec FAOSTAT et de ${f1(q.cmp.ssrU)} % avec l'USDA, soit un écart de ${sg(q.cmp.dSSR)} points.`));
  else s.push(Lg(`${name} is not covered by USDA PSD, so the FAOSTAT figures cannot be cross-checked.`, `${name} n'est pas couvert par USDA PSD : les chiffres FAOSTAT ne peuvent donc pas être recoupés.`));
  return s.join(" ");
}

async function buildScience(scope, src) {
  const E = diagnose(scope, src), S = E.S, L = E.L, B = E.B, b0 = R.period(S, [1961, 1963]), name = E.name, isC = R.isCountry(scope);
  const srcName = src === "fao" ? "FAOSTAT" : "USDA PSD", q = quality(scope), u = R.unit(scope);
  const reg = isC ? u.region : null, RG = reg ? R.latest(R.series(reg, src)) : null, AF = R.latest(R.series("AFR", src));
  const T = R.table(LAST, src), rank = (k) => { const s = T.filter(r => r[k] != null).sort((a, b) => b[k] - a[k]); const i = s.findIndex(r => r.iso === scope); return i < 0 ? null : [i + 1, s.length]; };
  const rC = isC ? rank("C") : null, rQ = isC ? rank("Qm") : null, rY = isC ? rank("Y") : null;
  const D = [R.decomp(S, [1961, 1963], [1979, 1981]), R.decomp(S, [1979, 1981], [1999, 2001]), R.decomp(S, [1999, 2001], LAST)];
  const dl = D[2], ord = n => LANG === "fr" ? n + (n === 1 ? "er" : "e") : n + (n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th");
  const pop = src === "fao" ? L.Npos : L.N;
  // trend projection to ${PH}
  const tr = k => R.trend(S, k, 2000, Y1, true);
  const gY = tr("Y"), gA = tr("A"), gN = tr(src === "fao" ? "Npos" : "N"), gc = tr("c");
  let proj = null;
  if (L.Q > 0 && [gY, gA, gN, gc].every(v => v != null)) {
    const h = PH - (Y1 - 1), Q = K * L.Q * ((1 + gY / 100) * (1 + gA / 100)) ** h, C = L.C * ((1 + gN / 100) * (1 + gc / 100)) ** h;
    const need = (C / (K * L.Q * (1 + gA / 100) ** h)) ** (1 / h) - 1;
    proj = { ssr: 100 * Q / C, need: 100 * need, gap: C - Q };
  }
  const FIGS = LANG === "fr" ? [["c-ayp", "Superficie récoltée, rendement en paddy et production, indice 1961–63 = 100 (échelle logarithmique)"], ["c-pop", "Population (barres) et consommation apparente de riz par habitant (courbe)"], ["c-nut", "Part du riz dans l'apport énergétique et protéique, %"], ["c-trade", "Importations, exportations (en négatif) et facture des importations"], ["c-gap", "Production et consommation apparente, milliers de tonnes en équivalent usiné ; la zone ombrée est le déficit d'approvisionnement"], ["c-ssr", "Taux d'autosuffisance et de dépendance aux importations, %"], ["c-dec", "Croissance annuelle de la production (superficie, rendement) et de la consommation apparente (population, consommation par habitant), % par an"]]
    : [["c-ayp", "Harvested area, paddy yield and production, index 1961–63 = 100 (log scale)"], ["c-pop", "Population (bars) and apparent per capita rice consumption (line)"], ["c-nut", "Rice share of dietary energy and protein supply, %"], ["c-trade", "Imports, exports (negative) and import bill"], ["c-gap", "Production and apparent consumption, thousand tonnes milled equivalent; the shaded area is the supply gap"], ["c-ssr", "Self-sufficiency and import dependency ratios, %"], ["c-dec", "Annual growth of production (area, yield) and apparent consumption (population, per capita consumption), % per year"]];
  const imgs = {};
  for (const [id, cap] of FIGS) {
    if (id === "c-nut" && src !== "fao") continue;
    const f = figureFor(id, "light"); if (!f) continue;
    try { imgs[id] = [await Plotly.toImage(f, { format: "png", width: 1100, height: 480, scale: 2 }), cap]; } catch (e) { }
  }
  let fn = 0; const fig = id => imgs[id] ? `<figure><img src="${imgs[id][0]}" alt="${esc(imgs[id][1])}"><figcaption>Figure ${++fn}. ${esc(imgs[id][1])}, ${esc(name)}. ${Lg("Source", "Source :")} ${srcName}${Lg("; author's calculations.", " ; calculs de l'auteur.")}</figcaption></figure>` : "";
  const cmpTxt = (v, r, a, unit, d) => { const u = LANG === "fr" && unit === "%" ? " %" : unit, F = d === 2 ? f2 : f1; return Lg(`${F(v)}${u}${RG ? `, against ${F(r)}${u} for ${R.name(reg)}` : ""} and ${F(a)}${u} for Africa`, `${F(v)}${u}${RG ? `, contre ${F(r)}${u} pour ${R.name(reg)}` : ""} et ${F(a)}${u} pour l'Afrique`); };
  const share = (a, b) => a != null && b ? f1(100 * a / b) : "n.a.";
  const per = PERIODS.map(p => [plab(p), R.period(S, p)]);
  const rows = periodRows(src);
  const tab = `<table><thead><tr><th>${Lg("Indicator", "Indicateur")}</th>${per.map(p => `<th>${p[0]}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><td>${esc(TX(r[0]))}</td>${per.map(p => `<td>${r[1](p[1])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const today = new Date(), ds = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  const trendWord = E.ssrSlope == null ? "" : E.ssrSlope > 0.25 ? Lg("improved", "s'est amélioré") : E.ssrSlope < -0.25 ? Lg("deteriorated", "s'est dégradé") : Lg("changed little", "a peu varié");
  const growthSrc = E.yShare == null ? "" : E.yShare >= 60 ? Lg("mainly from higher yields", "surtout grâce à la hausse des rendements") : E.yShare <= 40 ? Lg("mainly from area expansion", "surtout par l'extension des superficies") : Lg("from both area expansion and higher yields", "à la fois par l'extension des superficies et la hausse des rendements");
  const demandSrc = E.cShare == null ? "" : E.cShare >= 60 ? Lg("mainly from rising per capita consumption", "surtout sous l'effet de la hausse de la consommation par habitant") : E.cShare <= 40 ? Lg("mainly from population growth", "surtout sous l'effet de la croissance démographique") : Lg("from both population growth and rising per capita consumption", "sous l'effet de la croissance démographique et de la hausse de la consommation par habitant");
  const prio = E.O.filter(o => o.key !== "stats");

  const htmlEN = `
<h1>Rice self-sufficiency in ${esc(name)}, ${Y0}–${Y1}: production, demand, trade and policy options</h1>
<p class="meta">Data: ${srcName}. Generated ${ds} with the Africa rice statistics website. All figures are computed from the published country-year data; period values are three-year averages.</p>
<div class="abs"><b>Abstract.</b> This report documents the rice supply position of ${esc(name)} between ${Y0} and ${Y1} using the accounting framework of apparent consumption. In ${LL} domestic production covered ${f1(L.SSR)}% of apparent rice consumption and imports supplied ${f1(L.IDR)}%, against ${f1(B.SSR)}% and ${f1(B.IDR)}% in 1999–2001. Since 1999–2001 production has grown by ${sg(dl.gQ)}% a year, ${growthSrc}, and apparent consumption by ${sg(dl.gC)}% a year, ${demandSrc}. Paddy yield averaged ${f2(L.Y)} t/ha. ${proj ? `If the ${TRL} trends continued, the self-sufficiency ratio would reach about ${f1(proj.ssr)}% by ${PH}.` : ""} The classification is <i>${esc(E.type.toLowerCase())}</i>. The report closes with policy options derived from these indicators.</div>
<p class="kw"><b>Keywords:</b> rice; self-sufficiency ratio; import dependency; yield; apparent consumption; ${esc(name)}</p>

<h2>1. Introduction</h2>
<p>${isC ? `${esc(name)} is in ${esc(reg)}. It had about ${f1(pop / 1e6)} million inhabitants in ${LL}` : `${esc(name)} comprises ${R.members(scope, src).length} countries with about ${f1(pop / 1e6)} million inhabitants in ${LL}`}. Per capita consumption was ${f1(L.c)} kg of milled rice a year${src === "fao" && L.esh != null ? `, and rice supplied ${f1(L.esh)}% of dietary energy and ${f1(L.psh)}% of protein` : ""}. ${isC && rC ? `By apparent consumption, ${esc(name)} ranks ${ord(rC[0])} of ${rC[1]} African countries; by production it ranks ${ord(rQ[0])}.` : ""} In 1961–63 it was ${f1(b0.c)} kg per capita.</p>
<p>Production has not kept pace with consumption everywhere in Africa: the continent as a whole covered ${f1(AF.SSR)}% of its apparent consumption in ${LL}. Whether a country can close its rice gap depends on how fast output grows relative to demand and on whether that growth comes from land or from productivity. This report asks three questions for ${esc(name)}. How has its self-sufficiency ratio evolved since 1961? What drove changes in supply and demand? Which policy options do the indicators point to?</p>

<h2>2. Data and methods</h2>
<p><b>Data.</b> ${esc(R.D.meta.notes[src])}</p>
<p><b>Indicators.</b> Paddy production Q is converted to milled equivalent with κ = 0.67. Apparent consumption is C = κQ + M − X, where M and X are imports and exports in milled equivalent. The self-sufficiency ratio is SSR = 100κQ/C and the import dependency ratio IDR = 100M/C. Per capita consumption is C divided by population. Changes in stocks are not observed, so C also absorbs stock building and release. For aggregates, country totals are summed before ratios are formed, and country-years with negative apparent consumption are excluded.</p>
<p><b>Decomposition and trends.</b> Growth between three-year periods is measured as the annual log difference of period means. The log change in production splits exactly into area and yield, and the log change in apparent consumption into population and per capita consumption. Linear and log-linear trends are fitted by least squares over ${TRL}. The "self-sufficiency yield" is the paddy yield that would make production equal to apparent consumption on the current harvested area, C/(κA).</p>
<p><b>Policy diagnostic.</b> Countries are classified by their ${LL} SSR (100% or more; 80–100%; 50–80%; 20–50%; below 20%). Policy options are triggered by transparent rules on yield relative to the African median and upper quartile of producers with more than 10,000 ha, the sources of output and demand growth, import dependency and the weight of rice in diets.</p>
<p><b>Data quality.</b> ${esc(qualityText(q, name))} Overall rating: <b>${esc(q.grade)}</b>.</p>

<h2>3. Results</h2>
<h3>3.1 Production, area and yield</h3>
<p>Paddy production averaged ${f1(L.Q / 1e3)} thousand tonnes in ${LL} (${f1(L.Qm / 1e3)} thousand tonnes milled), up from ${f1(B.Q / 1e3)} thousand tonnes in 1999–2001 and ${f1(b0.Q / 1e3)} thousand tonnes in 1961–63. Harvested area was ${f1(L.A / 1e3)} thousand ha. Paddy yield reached ${cmpTxt(L.Y, RG && RG.Y, AF.Y, " t/ha", 2)}${isC && rY ? `, ranking ${ord(rY[0])} of ${rY[1]} producers` : ""}. Between 1999–2001 and ${LL} production grew by ${sg(dl.gQ)}% a year: ${sg(dl.gA)}% from area and ${sg(dl.gY)}% from yield.</p>
${fig("c-ayp")}
<h3>3.2 Demand</h3>
<p>Apparent consumption reached ${f1(L.C / 1e3)} thousand tonnes in ${LL} and grew by ${sg(dl.gC)}% a year since 1999–2001, of which ${sg(dl.gN)}% reflects population growth and ${sg(dl.gc)}% higher per capita consumption. Per capita consumption was ${cmpTxt(L.c, RG && RG.c, AF.c, " kg", 1)}.</p>
${fig("c-pop")}${fig("c-nut")}
<h3>3.3 Trade and self-sufficiency</h3>
<p>Imports averaged ${f1(L.M / 1e3)} thousand tonnes in ${LL} and exports ${f1(L.X / 1e3)} thousand tonnes${src === "fao" && L.MV ? `; the import bill was about US$ ${f1(L.MV / 1e3)} million a year at ${f1(L.uv)} US$/t` : ""}. The SSR stood at ${cmpTxt(L.SSR, RG && RG.SSR, AF.SSR, "%", 1)}. Over ${TRL} it ${trendWord} (trend ${sg(E.ssrSlope)} points a year). ${E.Ystar ? `Closing the gap on the current area would require a paddy yield of ${f2(E.Ystar)} t/ha, ${f1(E.Ystar / L.Y)} times the ${LL} level.` : ""}</p>
${fig("c-trade")}${fig("c-gap")}${fig("c-ssr")}
<p>Table 1. Rice indicators by period, ${esc(name)} (${srcName}).</p>
<div class="tw">${tab}</div>
<h3>3.4 Sources of change</h3>
<table><thead><tr><th>Period</th><th>Production</th><th>Area</th><th>Yield</th><th>Apparent consumption</th><th>Population</th><th>Per capita consumption</th></tr></thead><tbody>${D.map(d => `<tr><td>${plab(d.p0)} to ${plab(d.p1)}</td>${[d.gQ, d.gA, d.gY, d.gC, d.gN, d.gc].map(v => `<td>${f2(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>
<p class="cap">Table 2. Annual log growth, % per year. Area and yield add up to production; population and per capita consumption add up to apparent consumption.</p>
${fig("c-dec")}
${proj ? `<h3>3.5 Trend projection to ${PH}</h3><p>Holding the ${TRL} trends constant (yield ${sg(gY)}%, area ${sg(gA)}%, population ${sg(gN)}% and per capita consumption ${sg(gc)}% a year), the SSR would be about ${f1(proj.ssr)}% in ${PH} and the gap between consumption and production ${proj.gap >= 0 ? f1(proj.gap / 1e3) + " thousand tonnes" : "negative (a surplus of " + f1(-proj.gap / 1e3) + " thousand tonnes)"}. Full self-sufficiency by ${PH} at the trend area growth would require yield growth of about ${f1(proj.need)}% a year. This is an arithmetic projection, not a forecast.</p>` : ""}

<h2>4. Discussion</h2>
<p>The figures place ${esc(name)} in the group <i>${esc(E.type.toLowerCase())}</i>. ${E.gC != null && E.gQ != null ? (E.gC > E.gQ ? `Demand has grown faster than production since 2000 (${sg(E.gC)}% against ${sg(E.gQ)}% a year), so the supply gap widened despite output growth.` : `Production has grown at least as fast as demand since 2000 (${sg(E.gQ)}% against ${sg(E.gC)}% a year), which is why the SSR did not fall.`) : ""} ${E.yShare != null ? (E.yShare <= 40 ? "Growth that relies on new land is limited by the availability of suitable lowlands and water, and it does not raise returns per hectare." : E.yShare >= 60 ? "Most of the output growth came from yield, which is the more durable path." : "Area and yield have contributed in similar proportions.") : ""} ${E.Ymed && L.Y < E.Ymed ? `Yield remains below the African median of ${f2(E.Ymed)} t/ha, which points to a gap between farm practice and attainable yields that technology adoption, input use and water control could narrow.` : E.Yq3 && L.Y >= E.Yq3 ? `Yield is already in the African upper quartile, so further gains will be costlier and competitiveness depends more on production and processing costs.` : ""}</p>
<p>These results are descriptive. The decomposition attributes changes in output and consumption to their arithmetic components; it does not identify why farmers expanded area or why per capita consumption rose. Causes such as urbanisation, relative prices, seed systems or the adoption of improved varieties need household or market data and an identification strategy. The data themselves carry uncertainty: ${q.cmp && Math.abs(q.cmp.dSSR || 0) >= 10 ? `FAOSTAT and USDA disagree by ${f1(Math.abs(q.cmp.dSSR))} points on the ${LL} SSR, so conclusions about the level of self-sufficiency should be stated with caution.` : q.cmp ? `FAOSTAT and USDA agree closely on the SSR, which supports the main conclusions, although agreement may partly reflect a shared reliance on national statistics.` : "no second source is available for a cross-check."} Apparent consumption also includes stock changes and unrecorded cross-border trade is not captured.</p>

<h2>5. Conclusion and policy recommendations</h2>
<p>${esc(name)} covered ${f1(L.SSR)}% of its rice consumption from domestic production in ${LL}. ${proj ? (proj.ssr >= 100 ? `On current trends it would reach self-sufficiency by ${PH}.` : `On current trends the SSR would be about ${f1(proj.ssr)}% in ${PH}; reaching 100% would need yield growth of about ${f1(proj.need)}% a year.`) : ""} The indicators point to the following priorities, listed in order of the evidence that triggers them:</p>
<ol class="rec">${prio.map(o => `<li><b>${esc(o.t)}.</b> ${esc(o.w)}<ul>${o.a.map(a => `<li>${esc(a)}</li>`).join("")}</ul></li>`).join("")}</ol>
<p><b>Monitoring.</b> Progress can be tracked each year with four indicators from this report: the SSR, paddy yield against the self-sufficiency yield (${E.Ystar ? f2(E.Ystar) + " t/ha" : "n.a."}), the share of output growth from yield, and the import bill. ${E.O.filter(o => o.key === "stats").map(o => esc(o.a.join(" "))).join("")}</p>
<p class="note">These recommendations follow mechanically from the indicators and should be read as a starting point for policy analysis, to be checked against national studies, farm-level evidence and stakeholder consultation.</p>

<h2>Data sources</h2>
<ul class="refs"><li>FAO. FAOSTAT: Crops and livestock products; Detailed trade matrix; Food balances; Annual population. Rome: FAO. https://www.fao.org/faostat/ (accessed 19 December 2026).</li><li>USDA Foreign Agricultural Service. Production, Supply and Distribution Online. https://apps.fas.usda.gov/psdonline/</li><li>World Bank. World Development Indicators: Population, total (SP.POP.TOTL). https://data.worldbank.org/</li></ul>`;
  const htmlFR = LANG !== "fr" ? "" : `
<h1>Autosuffisance en riz : ${esc(name)}, ${Y0}–${Y1}. Production, demande, commerce et options de politique</h1>
<p class="meta">Données : ${srcName}. Rapport produit le ${ds} avec le site Statistiques du riz en Afrique. Tous les chiffres sont calculés à partir des données publiées par pays et par année ; les valeurs par période sont des moyennes sur trois ans.</p>
<div class="abs"><b>Résumé.</b> Ce rapport décrit la situation de l'approvisionnement en riz ${esc(DU(name))} entre ${Y0} et ${Y1} à l'aide du cadre comptable de la consommation apparente. En ${LL}, la production nationale a couvert ${f1(L.SSR)} % de la consommation apparente de riz et les importations ${f1(L.IDR)} %, contre ${f1(B.SSR)} % et ${f1(B.IDR)} % en 1999–2001. Depuis 1999–2001, la production a crû de ${sg(dl.gQ)} % par an, ${growthSrc}, et la consommation apparente de ${sg(dl.gC)} % par an, ${demandSrc}. Le rendement moyen en paddy était de ${f2(L.Y)} t/ha. ${proj ? `Si les tendances ${TRL} se prolongeaient, le taux d'autosuffisance atteindrait environ ${f1(proj.ssr)} % en ${PH}.` : ""} Classement : <i>${esc(E.type.toLowerCase())}</i>. Le rapport se termine par des options de politique tirées de ces indicateurs.</div>
<p class="kw"><b>Mots-clés :</b> riz ; taux d'autosuffisance ; dépendance aux importations ; rendement ; consommation apparente ; ${esc(name)}</p>

<h2>1. Introduction</h2>
<p>${isC ? `${esc(LE_(name))} se situe en ${esc(R.name(reg))}. Le pays comptait environ ${f1(pop / 1e6)} millions d'habitants en ${LL}` : `${esc(LE_(name))} regroupe ${R.members(scope, src).length} pays et environ ${f1(pop / 1e6)} millions d'habitants en ${LL}`}. La consommation par habitant a été de ${f1(L.c)} kg de riz usiné par an${src === "fao" && L.esh != null ? `, et le riz a fourni ${f1(L.esh)} % de l'apport énergétique et ${f1(L.psh)} % des protéines` : ""}. ${isC && rC ? `Par la consommation apparente, ${esc(LE(name))} se classe ${ord(rC[0])} sur ${rC[1]} pays africains ; par la production, ${ord(rQ[0])}.` : ""} En 1961–63, elle était de ${f1(b0.c)} kg par habitant.</p>
<p>La production n'a pas partout suivi la consommation en Afrique : le continent dans son ensemble a couvert ${f1(AF.SSR)} % de sa consommation apparente en ${LL}. La capacité d'un pays à combler son déficit en riz dépend du rythme de la production par rapport à la demande, et de l'origine de cette croissance : la terre ou la productivité. Ce rapport pose trois questions pour ${esc(name)}. Comment le taux d'autosuffisance a-t-il évolué depuis 1961 ? Qu'est-ce qui a fait varier l'offre et la demande ? Vers quelles options de politique les indicateurs orientent-ils ?</p>

<h2>2. Données et méthodes</h2>
<p><b>Données.</b> ${esc(TX(R.D.meta.notes[src]))}</p>
<p><b>Indicateurs.</b> La production de paddy Q est convertie en équivalent usiné avec κ = 0,67. La consommation apparente est C = κQ + M − X, où M et X sont les importations et les exportations en équivalent usiné. Le taux d'autosuffisance est TAS = 100κQ/C et le taux de dépendance aux importations TDI = 100M/C. La consommation par habitant est C divisée par la population. Les variations de stocks ne sont pas observées : C intègre donc la constitution et le déstockage. Pour les agrégats, les totaux nationaux sont additionnés avant le calcul des ratios, et les années-pays à consommation apparente négative sont exclues.</p>
<p><b>Décomposition et tendances.</b> La croissance entre périodes de trois ans est mesurée par la différence logarithmique annuelle des moyennes de période. La variation logarithmique de la production se décompose exactement en superficie et rendement, celle de la consommation apparente en population et consommation par habitant. Les tendances linéaires et log-linéaires sont estimées par les moindres carrés sur ${TRL}. Le « rendement d'autosuffisance » est le rendement en paddy qui égaliserait production et consommation apparente sur la superficie récoltée actuelle, C/(κA).</p>
<p><b>Diagnostic de politique.</b> Les pays sont classés selon leur TAS de ${LL} (100 % ou plus ; 80–100 % ; 50–80 % ; 20–50 % ; moins de 20 %). Les options de politique sont déclenchées par des règles transparentes portant sur le rendement par rapport à la médiane et au quartile supérieur des producteurs africains de plus de 10 000 ha, sur les sources de la croissance de la production et de la demande, sur la dépendance aux importations et sur la place du riz dans l'alimentation.</p>
<p><b>Qualité des données.</b> ${esc(qualityText(q, name))} Appréciation d'ensemble : <b>${esc(TX(q.grade))}</b>.</p>

<h2>3. Résultats</h2>
<h3>3.1 Production, superficie et rendement</h3>
<p>La production de paddy a atteint en moyenne ${f1(L.Q / 1e3)} milliers de tonnes en ${LL} (${f1(L.Qm / 1e3)} milliers de tonnes en usiné), contre ${f1(B.Q / 1e3)} milliers de tonnes en 1999–2001 et ${f1(b0.Q / 1e3)} milliers de tonnes en 1961–63. La superficie récoltée était de ${f1(L.A / 1e3)} milliers d'ha. Le rendement en paddy a atteint ${cmpTxt(L.Y, RG && RG.Y, AF.Y, " t/ha", 2)}${isC && rY ? `, au ${ord(rY[0])} rang sur ${rY[1]} producteurs` : ""}. Entre 1999–2001 et ${LL}, la production a crû de ${sg(dl.gQ)} % par an : ${sg(dl.gA)} % dus à la superficie et ${sg(dl.gY)} % au rendement.</p>
${fig("c-ayp")}
<h3>3.2 Demande</h3>
<p>La consommation apparente a atteint ${f1(L.C / 1e3)} milliers de tonnes en ${LL} et a crû de ${sg(dl.gC)} % par an depuis 1999–2001, dont ${sg(dl.gN)} % au titre de la croissance démographique et ${sg(dl.gc)} % au titre de la hausse de la consommation par habitant. La consommation par habitant était de ${cmpTxt(L.c, RG && RG.c, AF.c, " kg", 1)}.</p>
${fig("c-pop")}${fig("c-nut")}
<h3>3.3 Commerce et autosuffisance</h3>
<p>Les importations ont atteint en moyenne ${f1(L.M / 1e3)} milliers de tonnes en ${LL} et les exportations ${f1(L.X / 1e3)} milliers de tonnes${src === "fao" && L.MV ? ` ; la facture des importations était d'environ ${f1(L.MV / 1e3)} millions de US$ par an, à ${f1(L.uv)} US$/t` : ""}. Le TAS s'établissait à ${cmpTxt(L.SSR, RG && RG.SSR, AF.SSR, "%", 1)}. Sur ${TRL}, il ${trendWord} (tendance de ${sg(E.ssrSlope)} point par an). ${E.Ystar ? `Combler l'écart sur la superficie actuelle exigerait un rendement en paddy de ${f2(E.Ystar)} t/ha, soit ${f1(E.Ystar / L.Y)} fois le niveau de ${LL}.` : ""}</p>
${fig("c-trade")}${fig("c-gap")}${fig("c-ssr")}
<p>Tableau 1. Indicateurs rizicoles par période, ${esc(name)} (${srcName}).</p>
<div class="tw">${tab}</div>
<h3>3.4 Sources du changement</h3>
<table><thead><tr><th>Période</th><th>Production</th><th>Superficie</th><th>Rendement</th><th>Consommation apparente</th><th>Population</th><th>Consommation par habitant</th></tr></thead><tbody>${D.map(d => `<tr><td>${plab(d.p0)} à ${plab(d.p1)}</td>${[d.gQ, d.gA, d.gY, d.gC, d.gN, d.gc].map(v => `<td>${f2(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>
<p class="cap">Tableau 2. Croissance logarithmique annuelle, % par an. Superficie et rendement s'additionnent pour donner la production ; population et consommation par habitant pour donner la consommation apparente.</p>
${fig("c-dec")}
${proj ? `<h3>3.5 Projection tendancielle à ${PH}</h3><p>En maintenant les tendances ${TRL} (rendement ${sg(gY)} %, superficie ${sg(gA)} %, population ${sg(gN)} % et consommation par habitant ${sg(gc)} % par an), le TAS serait d'environ ${f1(proj.ssr)} % en ${PH} et l'écart entre consommation et production ${proj.gap >= 0 ? "de " + f1(proj.gap / 1e3) + " milliers de tonnes" : "négatif (un excédent de " + f1(-proj.gap / 1e3) + " milliers de tonnes)"}. Atteindre l'autosuffisance complète en ${PH} avec la tendance de la superficie exigerait une croissance du rendement d'environ ${f1(proj.need)} % par an. Il s'agit d'une projection arithmétique, pas d'une prévision.</p>` : ""}

<h2>4. Discussion</h2>
<p>Les chiffres placent ${esc(LE(name))} dans le groupe <i>${esc(E.type.toLowerCase())}</i>. ${E.gC != null && E.gQ != null ? (E.gC > E.gQ ? `La demande a crû plus vite que la production depuis 2000 (${sg(E.gC)} % contre ${sg(E.gQ)} % par an) : le déficit s'est donc creusé malgré la hausse de la production.` : `La production a crû au moins aussi vite que la demande depuis 2000 (${sg(E.gQ)} % contre ${sg(E.gC)} % par an), ce qui explique que le TAS n'ait pas baissé.`) : ""} ${E.yShare != null ? (E.yShare <= 40 ? "Une croissance fondée sur de nouvelles terres est limitée par la disponibilité de bas-fonds et d'eau, et elle n'augmente pas le revenu à l'hectare." : E.yShare >= 60 ? "L'essentiel de la hausse de la production vient du rendement, la voie la plus durable." : "Superficie et rendement ont contribué dans des proportions voisines.") : ""} ${E.Ymed && L.Y < E.Ymed ? `Le rendement reste inférieur à la médiane africaine de ${f2(E.Ymed)} t/ha, ce qui indique un écart entre les pratiques paysannes et les rendements atteignables, que l'adoption de technologies, l'usage d'intrants et la maîtrise de l'eau pourraient réduire.` : E.Yq3 && L.Y >= E.Yq3 ? `Le rendement figure déjà dans le quartile supérieur africain : de nouveaux gains seront plus coûteux et la compétitivité dépend davantage des coûts de production et de transformation.` : ""}</p>
<p>Ces résultats sont descriptifs. La décomposition attribue les variations de la production et de la consommation à leurs composantes arithmétiques ; elle n'explique pas pourquoi les producteurs ont étendu les superficies ni pourquoi la consommation par habitant a augmenté. Des causes comme l'urbanisation, les prix relatifs, les systèmes semenciers ou l'adoption de variétés améliorées exigent des données de ménages ou de marchés et une stratégie d'identification. Les données elles-mêmes sont incertaines : ${q.cmp && Math.abs(q.cmp.dSSR || 0) >= 10 ? `FAOSTAT et l'USDA divergent de ${f1(Math.abs(q.cmp.dSSR))} points sur le TAS de ${LL} ; les conclusions sur le niveau d'autosuffisance doivent donc être formulées avec prudence.` : q.cmp ? `FAOSTAT et l'USDA concordent sur le TAS, ce qui conforte les conclusions principales, même si cette concordance peut en partie refléter une dépendance commune aux statistiques nationales.` : "aucune seconde source ne permet de recoupement."} La consommation apparente inclut aussi les variations de stocks, et le commerce transfrontalier non enregistré n'est pas pris en compte.</p>

<h2>5. Conclusion et recommandations</h2>
<p>${esc(LE_(name))} a couvert ${f1(L.SSR)} % de sa consommation de riz par la production nationale en ${LL}. ${proj ? (proj.ssr >= 100 ? `Selon les tendances actuelles, l'autosuffisance serait atteinte d'ici ${PH}.` : `Selon les tendances actuelles, le TAS serait d'environ ${f1(proj.ssr)} % en ${PH} ; atteindre 100 % exigerait une croissance du rendement d'environ ${f1(proj.need)} % par an.`) : ""} Les indicateurs désignent les priorités suivantes, classées selon les éléments qui les déclenchent :</p>
<ol class="rec">${prio.map(o => `<li><b>${esc(o.t)}.</b> ${esc(o.w)}<ul>${o.a.map(a => `<li>${esc(a)}</li>`).join("")}</ul></li>`).join("")}</ol>
<p><b>Suivi.</b> Les progrès peuvent être suivis chaque année avec quatre indicateurs de ce rapport : le TAS, le rendement en paddy comparé au rendement d'autosuffisance (${E.Ystar ? f2(E.Ystar) + " t/ha" : "n.d."}), la part de la hausse de la production due au rendement, et la facture des importations. ${E.O.filter(o => o.key === "stats").map(o => esc(o.a.join(" "))).join("")}</p>
<p class="note">Ces recommandations découlent mécaniquement des indicateurs. Elles constituent un point de départ pour l'analyse des politiques, à confronter aux études nationales, aux données de terrain et à la concertation avec les acteurs.</p>

<h2>Sources des données</h2>
<ul class="refs"><li>FAO. FAOSTAT : Cultures et produits animaux ; Matrice détaillée du commerce ; Bilans alimentaires ; Population annuelle. Rome : FAO. https://www.fao.org/faostat/ (consulté le 19 décembre 2026).</li><li>USDA Foreign Agricultural Service. Production, Supply and Distribution Online. https://apps.fas.usda.gov/psdonline/</li><li>Banque mondiale. Indicateurs du développement dans le monde : Population totale (SP.POP.TOTL). https://data.worldbank.org/</li></ul>`;
  const html = LANG === "fr" ? htmlFR : htmlEN;
  const css = `body{font:15px/1.6 Inter,Arial,sans-serif;color:#13221b;max-width:880px;margin:0 auto;padding:36px}h1{font:800 28px/1.15 Sora,Arial,sans-serif;margin:0 0 8px}h2{font:700 20px Sora,Arial,sans-serif;margin:30px 0 8px;padding-bottom:4px;border-bottom:2px solid #0f5132}h3{font:700 16px Sora,Arial,sans-serif;margin:20px 0 6px}.meta,.cap,.note,figcaption{font-size:13px;color:#566a60}.abs{background:#f3f6f1;padding:14px 18px;border-radius:10px}.kw{font-size:14px}table{border-collapse:collapse;width:100%;font-size:13px;margin:8px 0}th,td{padding:5px 8px;border-bottom:1px solid #dde5df;text-align:right}th:first-child,td:first-child{text-align:left}th{color:#566a60}.tw{overflow-x:auto}figure{margin:14px 0}img{width:100%}.rec>li{margin:10px 0}.refs li{font-size:13px;margin:4px 0}`;
  const doc = `<!DOCTYPE html><html lang="${LANG}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${Lg("Rice self-sufficiency in", "Autosuffisance en riz :")} ${esc(name)}</title><style>${css}</style></head><body>${html}</body></html>`;
  return { html, css, doc, name, ds, q };
}
