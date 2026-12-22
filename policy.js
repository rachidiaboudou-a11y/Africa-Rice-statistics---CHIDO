// Rule-based diagnostic: turns the indicators of a country or region into a typology and policy options.
// The rules are descriptive. They show where the numbers point; they do not estimate causal effects.
"use strict";
const NA_ = () => Lg("n.a.", "n.d.");
const nloc = (v, d) => Number(v).toLocaleString(NUMLOC(), { minimumFractionDigits: d, maximumFractionDigits: d });
const f1 = v => v == null || isNaN(v) ? NA_() : (Math.abs(v) >= 100 ? nloc(Math.round(v), 0) : nloc(v, 1));
const f2 = v => v == null || isNaN(v) ? NA_() : nloc(v, 2);
const sg = v => v == null || isNaN(v) ? NA_() : (v > 0 ? "+" : "") + nloc(v, 1);
const P_ = () => LANG === "fr" ? " %" : "%";

function quant(a, q) { const s = a.filter(v => v != null && !isNaN(v)).sort((x, y) => x - y); if (!s.length) return null; const p = (s.length - 1) * q, b = Math.floor(p); return s[b] + (s[Math.min(b + 1, s.length - 1)] - s[b]) * (p - b); }

function diagnose(scope, src) {
  src = src || R.src;
  const S = R.series(scope, src), L = R.latest(S), B = R.period(S, [1999, 2001]);
  const T = R.table(LAST, src).filter(r => r.A >= 10000 && r.Y);
  const Ymed = quant(T.map(r => r.Y), 0.5), Yq3 = quant(T.map(r => r.Y), 0.75);
  const d = R.decomp(S, [1999, 2001], LAST);
  const ssrSlope = R.trend(S, "SSR", 2000, Y1, false);
  const gQ = R.trend(S, "Q", 2000, Y1, true), gC = R.trend(S, "C", 2000, Y1, true);
  const Ystar = L.A > 0 && L.C > 0 ? L.C / (K * L.A) : null;
  const Astar = L.Y > 0 && L.C > 0 ? L.C / (K * L.Y) : null;
  const yShare = d.gQ && d.gY != null && Math.abs(d.gQ) > 0.2 ? 100 * d.gY / d.gQ : null;
  const cShare = d.gC && d.gc != null && Math.abs(d.gC) > 0.2 ? 100 * d.gc / d.gC : null;
  const E = { S, L, B, Ymed, Yq3, d, ssrSlope, gQ, gC, Ystar, Astar, yShare, cShare, name: R.name(scope), scope, src };

  // typology
  const ssr = L.SSR;
  let type, tone;
  if (ssr == null) { type = "No reliable balance"; tone = "mute"; }
  else if (!L.Q || L.Q < 1000) { type = "Non-producer, fully import-reliant"; tone = "bad"; }
  else if (ssr >= 100) { type = "Self-sufficient or net exporter"; tone = "good"; }
  else if (ssr >= 80) { type = "Near self-sufficient"; tone = "good"; }
  else if (ssr >= 50) { type = "Moderately import-dependent"; tone = "warn"; }
  else if (ssr >= 20) { type = "Highly import-dependent"; tone = "bad"; }
  else { type = "Structural importer with marginal production"; tone = "bad"; }
  E.typeEn = type; E.type = TX(type); E.tone = tone;

  const F = []; // findings: [label, text]
  const O = []; // policy options: {t: title, w: why (evidence), a: actions}
  const producer = L.Q >= 1000 && L.A > 0;

  F.push([Lg("Supply position", "Situation de l'approvisionnement"), Lg(`Domestic production covered ${f1(ssr)}% of apparent rice consumption in ${LL} (SSR), against ${f1(B.SSR)}% in 1999–2001. Imports equalled ${f1(L.IDR)}% of consumption.`,
    `La production nationale a couvert ${f1(ssr)} % de la consommation apparente de riz en ${LL} (TAS), contre ${f1(B.SSR)} % en 1999–2001. Les importations ont représenté ${f1(L.IDR)} % de la consommation.`)]);
  if (ssrSlope != null) F.push([Lg("Direction", "Tendance"), Lg(`The SSR moved by ${sg(ssrSlope)} percentage points a year over ${TRL} (linear trend). Production grew ${sg(gQ)}% a year and apparent consumption ${sg(gC)}% a year.`,
    `Le TAS a varié de ${sg(ssrSlope)} point de pourcentage par an sur ${TRL} (tendance linéaire). La production a crû de ${sg(gQ)} % par an et la consommation apparente de ${sg(gC)} % par an.`)]);
  if (producer && Ymed) F.push([Lg("Yield position", "Niveau de rendement"), Lg(`Average paddy yield was ${f2(L.Y)} t/ha in ${LL}. The median among African producers (more than 10,000 ha) was ${f2(Ymed)} t/ha and the upper quartile ${f2(Yq3)} t/ha.`,
    `Le rendement moyen en paddy était de ${f2(L.Y)} t/ha en ${LL}. La médiane des producteurs africains (plus de 10 000 ha) était de ${f2(Ymed)} t/ha et le quartile supérieur de ${f2(Yq3)} t/ha.`)]);
  if (producer && yShare != null) F.push([Lg("Source of output growth", "Origine de la hausse de la production"), Lg(`Between 1999–2001 and ${LL}, yield accounts for ${f1(Math.max(-999, Math.min(999, yShare)))}% of the log change in production and harvested area for the rest.`,
    `Entre 1999–2001 et ${LL}, le rendement explique ${f1(Math.max(-999, Math.min(999, yShare)))} % de la variation logarithmique de la production, la superficie récoltée expliquant le reste.`)]);
  if (cShare != null) F.push([Lg("Source of demand growth", "Origine de la hausse de la demande"), Lg(`Per capita consumption accounts for ${f1(cShare)}% of the growth in apparent consumption and population growth for the rest. Per capita consumption reached ${f1(L.c)} kg a year.`,
    `La consommation par habitant explique ${f1(cShare)} % de la hausse de la consommation apparente, la croissance démographique expliquant le reste. La consommation par habitant a atteint ${f1(L.c)} kg par an.`)]);
  if (producer && Ystar) F.push([Lg("Self-sufficiency yield", "Rendement d'autosuffisance"), Lg(`At the ${LL} harvested area, closing the gap would need a paddy yield of ${f2(Ystar)} t/ha, ${f1(Ystar / L.Y)} times the current level. At the current yield, it would need ${f1(Astar / 1e3)} thousand ha (${f1(Astar / L.A)} times the current area).`,
    `Avec la superficie récoltée de ${LL}, combler l'écart exigerait un rendement en paddy de ${f2(Ystar)} t/ha, soit ${f1(Ystar / L.Y)} fois le niveau actuel. Au rendement actuel, il faudrait ${f1(Astar / 1e3)} milliers d'ha (${f1(Astar / L.A)} fois la superficie actuelle).`)]);
  if (src === "fao" && L.esh != null) F.push([Lg("Weight in diets", "Place dans l'alimentation"), Lg(`Rice supplied ${f1(L.esh)}% of dietary energy and ${f1(L.psh)}% of protein (FAOSTAT food balance sheets).`,
    `Le riz a fourni ${f1(L.esh)} % de l'apport énergétique et ${f1(L.psh)} % des protéines (bilans alimentaires FAOSTAT).`)]);
  if (src === "fao" && L.MV != null && L.MV > 0) F.push([Lg("Import bill", "Facture des importations"), Lg(`Rice imports cost about US$ ${f1(L.MV / 1e3)} million a year in ${LL}, at ${f1(L.uv)} US$ per tonne.`,
    `Les importations de riz ont coûté environ ${f1(L.MV / 1e3)} millions de US$ par an en ${LL}, à ${f1(L.uv)} US$ la tonne.`)]);

  // policy options (English and French texts side by side)
  const opt = (t, w, a, key) => ({ t: Lg(t[0], t[1]), w: Lg(w[0], w[1]), a: a.map(x => Lg(x[0], x[1])), key: key || "" });
  if (!producer) {
    O.push(opt(["Manage import dependence rather than target self-sufficiency", "Gérer la dépendance aux importations plutôt que viser l'autosuffisance"],
      [`Production is negligible and imports supply almost all of the ${f1(L.C / 1e3)} thousand t used each year.`, `La production est négligeable et les importations fournissent presque toutes les ${f1(L.C / 1e3)} milliers de tonnes utilisées chaque année.`],
      [["Diversify import origins and contract types to reduce exposure to export restrictions in a few supplying countries.", "Diversifier les origines des importations et les types de contrats pour réduire l'exposition aux restrictions à l'exportation de quelques pays fournisseurs."],
      ["Keep tariffs and import rules predictable; ad hoc changes raise price volatility for consumers.", "Garder des droits de douane et des règles d'importation prévisibles ; les changements ponctuels accroissent la volatilité des prix pour les consommateurs."],
      ["Assess agro-ecological suitability before investing in domestic production: where water or land is the binding constraint, trade is the cheaper source of rice.", "Évaluer l'aptitude agroécologique avant d'investir dans la production nationale : là où l'eau ou la terre sont la contrainte principale, le commerce est la source de riz la moins coûteuse."]]));
  } else {
    if (Ymed && L.Y < Ymed) O.push(opt(["Raise yields on existing rice land", "Augmenter les rendements sur les terres rizicoles existantes"],
      [`Yield (${f2(L.Y)} t/ha) is below the African median (${f2(Ymed)} t/ha)${yShare != null && yShare < 40 ? ", and output growth has come mostly from area expansion" : ""}.`, `Le rendement (${f2(L.Y)} t/ha) est inférieur à la médiane africaine (${f2(Ymed)} t/ha)${yShare != null && yShare < 40 ? ", et la hausse de la production vient surtout de l'extension des superficies" : ""}.`],
      [["Widen access to certified seed of improved varieties through public and private seed systems, and track adoption with representative surveys.", "Élargir l'accès aux semences certifiées de variétés améliorées par les systèmes semenciers publics et privés, et suivre l'adoption par des enquêtes représentatives."],
      ["Pair seed with fertilizer and good agronomic practice: the yield advantage of improved varieties depends on these complementary inputs.", "Associer les semences aux engrais et aux bonnes pratiques agronomiques : l'avantage de rendement des variétés améliorées dépend de ces intrants complémentaires."],
      ["Invest in water control (irrigation schemes and lowland development), which lets farmers capture the yield potential of improved varieties.", "Investir dans la maîtrise de l'eau (périmètres irrigués et aménagement des bas-fonds), qui permet aux producteurs de tirer parti du potentiel des variétés améliorées."],
      ["Fund extension and farmer field schools that target lowland and rainfed rice systems separately.", "Financer la vulgarisation et les champs-écoles paysans en ciblant séparément les systèmes rizicoles de bas-fonds et pluviaux."]]));
    else if (Yq3 && L.Y >= Yq3) O.push(opt(["Protect high yields and move to cost competitiveness", "Préserver des rendements élevés et viser la compétitivité-coût"],
      [`Yield (${f2(L.Y)} t/ha) is in the African upper quartile (above ${f2(Yq3)} t/ha).`, `Le rendement (${f2(L.Y)} t/ha) se situe dans le quartile supérieur africain (au-dessus de ${f2(Yq3)} t/ha).`],
      [["Maintain irrigation infrastructure and water allocation, on which high yields depend.", "Entretenir les infrastructures d'irrigation et la répartition de l'eau, dont dépendent les rendements élevés."],
      ["Lower production costs (mechanisation, input market efficiency) so local paddy competes with imports on price.", "Réduire les coûts de production (mécanisation, efficacité des marchés d'intrants) pour que le paddy local concurrence les importations sur le prix."],
      ["Renew varieties regularly to keep yield potential and pest and disease tolerance.", "Renouveler régulièrement les variétés pour maintenir le potentiel de rendement et la tolérance aux ravageurs et maladies."]]));
    else O.push(opt(["Close the remaining yield gap", "Combler l'écart de rendement restant"],
      [`Yield (${f2(L.Y)} t/ha) sits between the African median and upper quartile.`, `Le rendement (${f2(L.Y)} t/ha) se situe entre la médiane et le quartile supérieur africains.`],
      [["Target improved-variety adoption and input use in the production zones with the lowest yields.", "Cibler l'adoption de variétés améliorées et l'usage d'intrants dans les zones de production aux rendements les plus faibles."],
      ["Extend water control where rainfed production dominates.", "Étendre la maîtrise de l'eau là où domine la production pluviale."],
      ["Monitor varietal turnover: old improved varieties lose their advantage over time.", "Suivre le renouvellement variétal : les anciennes variétés améliorées perdent leur avantage avec le temps."]]));

    if (yShare != null && yShare < 40 && d.gQ > 0) O.push(opt(["Shift growth from area to productivity", "Passer d'une croissance par la superficie à une croissance par la productivité"],
      [`Area expansion explains about ${f1(100 - yShare)}% of production growth since 1999–2001.`, `L'extension des superficies explique environ ${f1(100 - yShare)} % de la hausse de la production depuis 1999–2001.`],
      [["Area-led growth is limited by land and water; budget support should favour yield-raising investment over land expansion subsidies.", "La croissance par la superficie est limitée par la terre et l'eau ; le soutien budgétaire devrait privilégier les investissements qui augmentent les rendements plutôt que les subventions à l'extension."],
      ["Use the self-sufficiency yield indicator as a target to judge whether programmes are on track.", "Utiliser l'indicateur de rendement d'autosuffisance comme cible pour juger si les programmes sont sur la bonne voie."]]));
  }
  if (ssr != null && ssr < 80 && gC != null && gQ != null && gC > gQ) O.push(opt(["Plan for continued demand growth", "Anticiper la poursuite de la hausse de la demande"],
    [`Apparent consumption grew faster than production (${sg(gC)}% against ${sg(gQ)}% a year), so the supply gap widened.`, `La consommation apparente a crû plus vite que la production (${sg(gC)} % contre ${sg(gQ)} % par an) : le déficit d'approvisionnement s'est creusé.`],
    [["Build demand projections into rice strategies: production targets set without them understate the effort needed.", "Intégrer des projections de la demande dans les stratégies rizicoles : des objectifs de production fixés sans elles sous-estiment l'effort nécessaire."],
    ["Raise the quality of local rice (parboiling, milling, grading, packaging) so it competes with imported rice in urban markets.", "Relever la qualité du riz local (étuvage, usinage, calibrage, conditionnement) pour qu'il concurrence le riz importé sur les marchés urbains."],
    ["Link millers to producers through contracts that guarantee paddy quality and volume.", "Relier les rizeries aux producteurs par des contrats qui garantissent la qualité et le volume du paddy."]]));
  if (L.IDR != null && L.IDR >= 40) O.push(opt(["Reduce exposure to world market shocks", "Réduire l'exposition aux chocs du marché mondial"],
    [`Imports supply ${f1(L.IDR)}% of consumption${src === "fao" && L.esh != null ? ` and rice provides ${f1(L.esh)}% of dietary energy` : ""}.`, `Les importations fournissent ${f1(L.IDR)} % de la consommation${src === "fao" && L.esh != null ? ` et le riz apporte ${f1(L.esh)} % de l'énergie alimentaire` : ""}.`],
    [["Keep strategic or buffer stocks sized to a few months of imports, with transparent release rules.", "Constituer des stocks stratégiques ou régulateurs correspondant à quelques mois d'importations, avec des règles de déstockage transparentes."],
    ["Use temporary, rule-based tariff adjustments rather than export or import bans during price spikes.", "Recourir à des ajustements tarifaires temporaires et encadrés par des règles plutôt qu'à des interdictions d'exporter ou d'importer lors des flambées de prix."],
    ["Protect poor households that buy rather than grow rice with targeted safety nets.", "Protéger par des filets sociaux ciblés les ménages pauvres qui achètent le riz plutôt qu'ils ne le produisent."]]));
  if (ssr != null && ssr >= 100) O.push(opt(["Open regional markets for surpluses", "Ouvrir les marchés régionaux aux excédents"],
    [`Production exceeds apparent consumption (SSR ${f1(ssr)}%).`, `La production dépasse la consommation apparente (TAS ${f1(ssr)} %).`],
    [["Reduce non-tariff barriers to intra-regional rice trade within the regional economic community.", "Réduire les barrières non tarifaires au commerce intrarégional du riz au sein de la communauté économique régionale."],
    ["Invest in storage and quality standards so surpluses reach regional importers.", "Investir dans le stockage et les normes de qualité pour que les excédents atteignent les importateurs de la région."],
    ["Avoid export bans, which discourage the investment that built the surplus.", "Éviter les interdictions d'exporter, qui découragent l'investissement à l'origine de l'excédent."]]));
  O.push(opt(["Strengthen rice statistics", "Renforcer les statistiques rizicoles"],
    ["FAOSTAT and USDA disagree for many countries, and several series contain gaps or imputed values.", "FAOSTAT et l'USDA divergent pour de nombreux pays, et plusieurs séries comportent des lacunes ou des valeurs imputées."],
    [["Collect area and yield with crop-cut or GPS-based surveys rather than eye estimates.", "Mesurer superficies et rendements par des carrés de rendement ou des relevés GPS plutôt que par estimation visuelle."],
    ["Publish milling rates and trade data in milled equivalent, consistent with production statistics.", "Publier les taux d'usinage et les données commerciales en équivalent usiné, de façon cohérente avec les statistiques de production."],
    ["Track varietal adoption with DNA fingerprinting in nationally representative surveys.", "Suivre l'adoption variétale par empreinte ADN dans des enquêtes représentatives à l'échelle nationale."]], "stats"));
  E.F = F; E.O = O;
  return E;
}
