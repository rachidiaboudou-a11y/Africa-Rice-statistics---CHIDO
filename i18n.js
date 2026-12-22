// Language support: English (default) and French.
// Short interface strings are translated through the FR dictionary; text the scripts build from numbers uses Lg(english, french).
"use strict";
var LANG = (() => { try { const v = localStorage.getItem("ars-lang"); if (v === "en" || v === "fr") return v; } catch (e) { } return /^fr/i.test(navigator.language || "") ? "fr" : "en"; })();
const Lg = (en, fr) => LANG === "fr" ? fr : en;

const FR = {
  // navigation and hero
  "Africa rice statistics": "Statistiques du riz en Afrique", "Sections": "Sections", "Map": "Carte", "Profile": "Profil", "Diagnostic": "Diagnostic",
  "Scientific report": "Rapport scientifique", "Scenario lab": "Scénarios", "Rankings": "Classements", "Compare": "Comparer", "Chart studio": "Atelier graphique",
  "FAO vs USDA": "FAO et USDA", "Methods and data": "Méthodes et données", "Update data": "Mise à jour", "Data source": "Source des données", "Language": "Langue",
  "Loading the data…": "Chargement des données…", "Map indicator": "Indicateur de la carte", "Map of Africa coloured by the selected rice indicator": "Carte de l'Afrique colorée selon l'indicateur rizicole choisi",
  "Values on map": "Valeurs sur la carte", "Bubbles sized by apparent consumption": "Bulles proportionnelles à la consommation apparente", "Play the years": "Faire défiler les années",
  "Play": "Lecture", "Pause": "Pause", "Year": "Année", "Africa": "Afrique", "Classes: click to highlight": "Classes : cliquer pour mettre en évidence",
  "Highest": "Valeurs les plus élevées", "Lowest": "Valeurs les plus basses", "Lowest among producers": "Plus basses parmi les producteurs", "No data": "Pas de données",
  "No data or no production": "Pas de données ou pas de production",
  "Background photo: rice fields at Agnivorano Nord, Madagascar, by Ariarymadachoix,": "Photo de fond : rizières d'Agnivorano Nord, Madagascar, par Ariarymadachoix,",
  ", CC0 (public domain).": ", CC0 (domaine public).",
  // profile
  "Country or region": "Pays ou région", "Generate report": "Créer le rapport", "Download annual data (CSV)": "Télécharger les données annuelles (CSV)",
  "Copy link to this profile": "Copier le lien de ce profil", "Production and apparent consumption": "Production et consommation apparente",
  "Milled equivalent, thousand tonnes. The shaded gap is met by net imports.": "Équivalent riz usiné, milliers de tonnes. L'écart ombré est couvert par les importations nettes.",
  "Self-sufficiency and import dependency": "Autosuffisance et dépendance aux importations", "Percent of apparent consumption": "Pourcentage de la consommation apparente",
  "Area, yield and production": "Superficie, rendement et production", "Index, 1961–63 = 100 (yield in t/ha on hover)": "Indice, 1961–63 = 100 (rendement en t/ha au survol)",
  "Population and per capita consumption": "Population et consommation par habitant", "Million people; kg per capita per year": "Millions d'habitants ; kg par habitant et par an",
  "Trade": "Commerce", "Imports and exports, kt milled; import bill (FAOSTAT only)": "Importations et exportations, kt usiné ; facture des importations (FAOSTAT seulement)",
  "Rice in the diet": "Le riz dans l'alimentation", "Share of dietary energy and protein supply (FAOSTAT food balance sheets)": "Part dans l'apport énergétique et protéique (bilans alimentaires FAOSTAT)",
  "Sources of change": "Sources du changement", "Annual log growth, % per year: production = area + yield; consumption = population + per capita consumption": "Croissance logarithmique annuelle, % par an : production = superficie + rendement ; consommation = population + consommation par habitant",
  "Indicators by period": "Indicateurs par période", "Download table (CSV)": "Télécharger le tableau (CSV)", "Download growth decomposition (CSV)": "Télécharger la décomposition de la croissance (CSV)",
  "Growth decomposition between periods": "Décomposition de la croissance entre périodes",
  // diagnostic
  "Rule-based reading of the indicators for the country or region selected above. The rules describe where the numbers point; they do not estimate the effect of any policy.": "Lecture des indicateurs, fondée sur des règles, pour le pays ou la région choisi ci-dessus. Les règles décrivent ce que montrent les chiffres ; elles n'estiment l'effet d'aucune politique.",
  "What the data show": "Ce que montrent les données", "Policy options to examine": "Options de politique à examiner",
  // scientific report
  "A full paper in IMRAD format (introduction, methods, results, discussion, conclusion) for the country or region selected in the profile, with all figures, tables, a data-quality check and policy recommendations. Every number comes from the selected data source.": "Un article complet au format IMRAD (introduction, méthodes, résultats, discussion, conclusion) pour le pays ou la région choisi dans le profil, avec toutes les figures, les tableaux, un contrôle de la qualité des données et des recommandations de politique. Chaque chiffre provient de la source de données choisie.",
  "Write the scientific report": "Rédiger le rapport scientifique", "Download (HTML)": "Télécharger (HTML)", "Print or save as PDF": "Imprimer ou enregistrer en PDF",
  // scenario
  "Scenario lab: when could self-sufficiency be reached?": "Scénarios : quand l'autosuffisance pourrait-elle être atteinte ?",
  "Yield growth, % a year": "Croissance du rendement, % par an", "Harvested area growth, % a year": "Croissance de la superficie récoltée, % par an",
  "Population growth, % a year": "Croissance démographique, % par an", "Per capita consumption growth, % a year": "Croissance de la consommation par habitant, % par an",
  "Horizon": "Horizon", "Target SSR, %": "TAS visé, %", "Trends since 2000": "Tendances depuis 2000", "Yield push": "Effort sur le rendement", "Demand slowdown": "Ralentissement de la demande",
  "Not reached": "Non atteint", "Already": "Déjà atteint",
  // rankings
  "All countries in the selected source. Click a column to sort, a row to open the profile.": "Tous les pays de la source choisie. Cliquer sur une colonne pour trier, sur une ligne pour ouvrir le profil.",
  "Period": "Période", "Region": "Région", "All Africa": "Toute l'Afrique", "Search": "Rechercher", "Country": "Pays", "Download rankings (CSV)": "Télécharger le classement (CSV)",
  "Yield and self-sufficiency": "Rendement et autosuffisance", "Bubble size: apparent consumption. Producers with more than 10,000 ha.": "Taille des bulles : consommation apparente. Producteurs de plus de 10 000 ha.",
  "SSR (%)": "TAS (%)", "Change since 1999–01 (pts)": "Variation depuis 1999–01 (points)", "Import dependency (%)": "Dépendance aux importations (%)", "Apparent consumption (kt)": "Consommation apparente (kt)",
  "Imports (kt)": "Importations (kt)", "Yield (t/ha)": "Rendement (t/ha)", "Yield trend since 2000 (%/yr)": "Tendance du rendement depuis 2000 (%/an)", "Area trend (%/yr)": "Tendance de la superficie (%/an)",
  "Consumption trend (%/yr)": "Tendance de la consommation (%/an)", "Per capita consumption (kg)": "Consommation par habitant (kg)", "Import bill (US$ m)": "Facture des importations (M US$)", "Energy share (%)": "Part énergétique (%)",
  // compare
  "Compare countries and regions": "Comparer des pays et des régions", "Add up to eight countries or regions.": "Ajouter jusqu'à huit pays ou régions.", "Add": "Ajouter", "Indicator": "Indicateur",
  "Smoothing": "Lissage", "None": "Aucun", "3-year mean": "Moyenne sur 3 ans", "5-year mean": "Moyenne sur 5 ans",
  // studio
  "Pick a chart, any rice indicator or combination of indicators, a year and the countries or regions to show. Every chart downloads as PNG, SVG or CSV.": "Choisissez un graphique, un indicateur rizicole ou une combinaison d'indicateurs, une année et les pays ou régions à afficher. Chaque graphique se télécharge en PNG, SVG ou CSV.",
  "Chart type": "Type de graphique", "Second indicator": "Second indicateur", "Bubble size": "Taille des bulles", "From": "De", "To": "À", "Countries shown": "Pays affichés",
  "Countries and regions": "Pays et régions", "Logarithmic scale": "Échelle logarithmique", "All rice indicators and their definitions": "Tous les indicateurs rizicoles et leurs définitions",
  "Unit": "Unité", "Definition": "Définition", "Horizontal axis": "Axe horizontal", "Vertical axis": "Axe vertical", "Left axis": "Axe de gauche", "Right axis": "Axe de droite",
  "Trend over time": "Évolution dans le temps", "Ranking for a year": "Classement pour une année", "Animated bubbles": "Bulles animées", "Heatmap": "Carte de chaleur",
  "Shares (sunburst)": "Parts (diagramme solaire)", "Country profile radar": "Radar du profil", "Change between two years": "Variation entre deux années", "Two indicators": "Deux indicateurs",
  "Lines for each country or region you add.": "Une courbe par pays ou région ajouté.", "All countries for one year, coloured by region.": "Tous les pays pour une année, colorés par région.",
  "X and Y indicators with bubbles sized by a third. Press Play to watch the years go by.": "Deux indicateurs en abscisse et en ordonnée, la taille des bulles suivant un troisième. Appuyez sur Lecture pour faire défiler les années.",
  "Each row is a country, each column a year.": "Chaque ligne est un pays, chaque colonne une année.",
  "How a total (production, consumption, imports…) splits by region and country. Only additive indicators.": "Répartition d'un total (production, consommation, importations…) par région et par pays. Indicateurs additifs seulement.",
  "Each axis is the country's percentile among African countries (100 = highest).": "Chaque axe donne le percentile du pays parmi les pays africains (100 = valeur la plus élevée).",
  "Each line joins a country's value in the two years.": "Chaque segment relie la valeur d'un pays aux deux dates.", "Two indicators on two axes for the first country or region in the list.": "Deux indicateurs sur deux axes pour le premier pays ou la première région de la liste.",
  // FAO vs USDA
  "FAOSTAT and USDA side by side": "FAOSTAT et USDA côte à côte", "Same formulas, two data systems. Gaps between them are a measure of statistical uncertainty.": "Mêmes formules, deux systèmes de données. Les écarts entre eux mesurent l'incertitude statistique.",
  "Common countries only for aggregates": "Pays communs seulement pour les agrégats", "Self-sufficiency ratio": "Taux d'autosuffisance", "Production": "Production", "kt milled": "kt usiné",
  "Imports": "Importations", "Per capita consumption": "Consommation par habitant", "kg/yr": "kg/an",
  // methods
  "Every indicator follows the accounting identities of the paper on trends in African rice self-sufficiency. Production is paddy and is converted to milled equivalent with a single factor, κ = 0.67. Trade is in milled equivalent.": "Chaque indicateur suit les identités comptables de l'article sur l'évolution de l'autosuffisance en riz en Afrique. La production est exprimée en paddy et convertie en équivalent riz usiné avec un facteur unique, κ = 0,67. Le commerce est en équivalent usiné.",
  "Q = A × Y (paddy, t; A harvested area, ha; Y yield, t/ha)": "Q = A × Y (paddy, t ; A superficie récoltée, ha ; Y rendement, t/ha)", "Apparent consumption": "Consommation apparente",
  "C = κQ + M − X (milled, t)": "C = κQ + M − X (usiné, t)", "SSR = 100 × κQ / C": "TAS = 100 × κQ / C", "Import dependency ratio": "Taux de dépendance aux importations", "IDR = 100 × M / C": "TDI = 100 × M / C",
  "Per capita consumption": "Consommation par habitant", "c = 1000 × C / N (kg per capita per year)": "c = 1000 × C / N (kg par habitant et par an)", "Self-sufficiency yield": "Rendement d'autosuffisance",
  "Y* = C / (κA): the paddy yield that would close the gap on current area": "Y* = C / (κA) : le rendement en paddy qui comblerait l'écart sur la superficie actuelle",
  "Regional and continental values add up country totals before forming ratios. Country-years with negative apparent consumption (stock draw-downs or re-exports) are left out of the ratios. Period values average the components over three years, then form the ratios. Growth rates in the decomposition are annual log differences between period means; trends are least-squares slopes from 2000 to the latest year.": "Les valeurs régionales et continentales additionnent les totaux nationaux avant de calculer les ratios. Les années-pays dont la consommation apparente est négative (déstockage ou réexportations) sont exclues des ratios. Les valeurs par période font la moyenne des composantes sur trois ans, puis calculent les ratios. Les taux de croissance de la décomposition sont des différences logarithmiques annuelles entre moyennes de périodes ; les tendances sont des pentes des moindres carrés de 2000 à la dernière année.",
  "Changes in stocks are not observed, so apparent consumption moves with stock building and release. SSR above 100 means production exceeds apparent consumption.": "Les variations de stocks ne sont pas observées : la consommation apparente varie donc avec la constitution et le déstockage. Un TAS supérieur à 100 signifie que la production dépasse la consommation apparente.",
  "Sources": "Sources", "FAOSTAT data portal": "Portail de données FAOSTAT", "USDA PSD Online": "USDA PSD Online", "World Bank population": "Population, Banque mondiale", "Downloads": "Téléchargements",
  "Full country-year dataset, selected source (CSV)": "Base complète pays-année, source choisie (CSV)", "Raw data file (JSON)": "Fichier de données brut (JSON)", "Cite": "Citer", "African Rice Statistics Database (ARSD v1.0)": "Base de données statistiques du riz africain (ARSD v1.0)", "ARSD workbook (XLSX)": "Classeur ARSD (XLSX)", "Country-year file (Stata)": "Fichier pays-année (Stata)", "Data dictionary (CSV)": "Dictionnaire des données (CSV)", "Copy citation": "Copier la citation",
  // update panel
  "Update the data": "Mettre à jour les données", "Get the template.": "Télécharger le modèle.", "It holds all current data in one table, one row per source, country and year.": "Il contient toutes les données actuelles dans un seul tableau, une ligne par source, pays et année.",
  "Download template with current data (CSV)": "Télécharger le modèle avec les données actuelles (CSV)", "Download empty template (CSV)": "Télécharger le modèle vide (CSV)", "Edit it in Excel.": "Le modifier dans Excel.",
  "Change values or add rows for new years. Leave a cell empty to keep the current value. Units: hectares, tonnes (paddy for production, milled for trade), persons, thousand US$. Save as CSV.": "Modifiez les valeurs ou ajoutez des lignes pour les nouvelles années. Laissez une cellule vide pour garder la valeur actuelle. Unités : hectares, tonnes (paddy pour la production, usiné pour le commerce), personnes, milliers de US$. Enregistrez en CSV.",
  "Load it here.": "Le charger ici.", "The site checks every row and shows what will change before applying it.": "Le site vérifie chaque ligne et montre ce qui changera avant de l'appliquer.",
  "Choose CSV file": "Choisir le fichier CSV", "Back to the original data": "Revenir aux données d'origine", "Make it permanent.": "Rendre la mise à jour définitive.",
  "Updates are kept in this browser only. To publish them for everyone, download the two data files and replace": "Les mises à jour sont conservées dans ce navigateur seulement. Pour les publier, téléchargez les deux fichiers de données et remplacez",
  "and": "et", "in the website folder and on GitHub.": "dans le dossier du site et sur GitHub.", "Download data/rice.js": "Télécharger data/rice.js", "Download data/rice.json": "Télécharger data/rice.json",
  "This panel is visible only on your own copy of the site (opened from your PC). Visitors to the public site do not see it. Add a new year, correct a value or load a fresh FAOSTAT or USDA extraction. Every chart, table, ranking, diagnostic and report recalculates at once, and the periods and trends move to the latest year automatically.": "Ce panneau n'apparaît que sur votre propre copie du site (ouverte depuis votre ordinateur). Les visiteurs du site public ne le voient pas. Ajoutez une année, corrigez une valeur ou chargez une nouvelle extraction FAOSTAT ou USDA. Graphiques, tableaux, classements, diagnostics et rapports sont recalculés aussitôt, et les périodes et tendances passent automatiquement à la dernière année.",
  // footer, dialog, buttons, toasts
  "Africa rice statistics. Data: FAOSTAT (downloaded 19 December 2026) and USDA PSD. Indicators computed in the browser from country-year data, so every number can be traced and downloaded.": "Statistiques du riz en Afrique. Données : FAOSTAT (téléchargées le 19 décembre 2026) et USDA PSD. Les indicateurs sont calculés dans le navigateur à partir des données pays-année : chaque chiffre peut être retracé et téléchargé.",
  "Policy options are generated by transparent rules from the indicators and are a starting point for analysis, not advice.": "Les options de politique sont produites par des règles transparentes à partir des indicateurs. Elles sont un point de départ pour l'analyse, pas un conseil.",
  "Consumption": "Consommation", "Choose…": "Choisir…", "Add…": "Ajouter…", "Report": "Rapport", "Download report (HTML)": "Télécharger le rapport (HTML)", "Close": "Fermer", "Data (CSV)": "Données (CSV)",
  "Link copied": "Lien copié", "Citation copied": "Citation copiée", "Select the citation text to copy it": "Sélectionnez le texte de la citation pour le copier", "Original data restored": "Données d'origine rétablies",
  "This viewer blocks downloads. Open the site in a browser to save files.": "Cet affichage bloque les téléchargements. Ouvrez le site dans un navigateur pour enregistrer les fichiers.",
  // data notes
  "FAOSTAT QCL (rice, paddy), TCL item 30 (rice, milled equivalent), OA population, FBS/FBSH; downloaded 19 Dec 2026. 57 statistical units: Ethiopia PDR (1961-92) is spliced into Ethiopia and former Sudan (1961-2011) into Sudan. Ethiopia 1993-2006 and South Sudan 2012-14 have no FAOSTAT production record: production and ratios are left missing for the country, and count as zero in regional totals. Food balances from 2010: release of 21 Dec 2026; their rice food supply is published as paddy and is shown here in milled equivalent (x 0.667).": "FAOSTAT QCL (riz paddy), TCL article 30 (riz, équivalent usiné), OA population, FBS/FBSH ; téléchargé le 19 décembre 2026. 57 unités statistiques : la RDP d'Éthiopie (1961-92) est raccordée à l'Éthiopie et l'ancien Soudan (1961-2011) au Soudan. L'Éthiopie 1993-2006 et le Soudan du Sud 2012-14 n'ont pas d'enregistrement de production dans FAOSTAT : la production et les ratios restent manquants pour le pays et comptent pour zéro dans les totaux régionaux. Bilans alimentaires à partir de 2010 : version du 21 décembre 2026 ; la disponibilité en riz y est publiée en paddy et figure ici en équivalent usiné (x 0,667).",
  "USDA FAS PSD Online (Rice, Milled) with World Bank WDI population. 40 countries. Sudan, Malawi, Zambia, Rwanda and Eswatini end in 2013 and are shown as countries but left out of the totals (35 countries). Sudan is the former Sudan, with the population of South Sudan included. Reunion excluded. Paddy = milled/0.67 where PSD reports milled output only (Madagascar 1961, Eswatini 1980). Djibouti ends in 2013.": "USDA FAS PSD Online (riz usiné) avec la population des Indicateurs du développement dans le monde (Banque mondiale). 40 pays. Le Soudan, le Malawi, la Zambie, le Rwanda et l'Eswatini s'arrêtent en 2013 : ils sont affichés comme pays mais exclus des totaux (35 pays). Le Soudan correspond à l'ancien Soudan, population du Soudan du Sud comprise. La Réunion est exclue. Paddy = usiné/0,67 lorsque le PSD ne publie que la production usinée (Madagascar 1961, Eswatini 1980). La série de Djibouti s'arrête en 2013.",
  // aggregates and regions
  "Aggregates": "Agrégats", "Sub-Saharan Africa": "Afrique subsaharienne", "Northern Africa": "Afrique du Nord", "Western Africa": "Afrique de l'Ouest", "Middle Africa": "Afrique centrale",
  "Eastern Africa": "Afrique de l'Est", "Southern Africa": "Afrique australe",
  // countries
  "Angola": "Angola", "Burundi": "Burundi", "Benin": "Bénin", "Burkina Faso": "Burkina Faso", "Botswana": "Botswana", "Central African Republic": "République centrafricaine", "Côte d'Ivoire": "Côte d'Ivoire",
  "Cameroon": "Cameroun", "DR Congo": "RD Congo", "Congo": "Congo", "Comoros": "Comores", "Cabo Verde": "Cabo Verde", "Djibouti": "Djibouti", "Algeria": "Algérie", "Egypt": "Égypte", "Eritrea": "Érythrée",
  "Western Sahara": "Sahara occidental", "Ethiopia": "Éthiopie", "Gabon": "Gabon", "Ghana": "Ghana", "Guinea": "Guinée", "Gambia": "Gambie", "Guinea-Bissau": "Guinée-Bissau", "Equatorial Guinea": "Guinée équatoriale",
  "Kenya": "Kenya", "Liberia": "Libéria", "Libya": "Libye", "Lesotho": "Lesotho", "Morocco": "Maroc", "Madagascar": "Madagascar", "Mali": "Mali", "Mozambique": "Mozambique", "Mauritania": "Mauritanie",
  "Mauritius": "Maurice", "Malawi": "Malawi", "Namibia": "Namibie", "Niger": "Niger", "Nigeria": "Nigéria", "Rwanda": "Rwanda", "Sudan": "Soudan", "Senegal": "Sénégal", "Sierra Leone": "Sierra Leone",
  "Somalia": "Somalie", "South Sudan": "Soudan du Sud", "Sao Tome and Principe": "Sao Tomé-et-Principe", "Eswatini": "Eswatini", "Seychelles": "Seychelles", "Chad": "Tchad", "Togo": "Togo", "Tunisia": "Tunisie",
  "Tanzania": "Tanzanie", "Uganda": "Ouganda", "South Africa": "Afrique du Sud", "Zambia": "Zambie", "Zimbabwe": "Zimbabwe",
  // indicators (labels, units, definitions)
  "Import dependency ratio": "Taux de dépendance aux importations", "Paddy yield": "Rendement en paddy", "Paddy production": "Production de paddy", "Production, milled equivalent": "Production, équivalent usiné",
  "Harvested area": "Superficie récoltée", "Exports": "Exportations", "Net imports": "Importations nettes", "Supply gap": "Déficit d'approvisionnement", "Population": "Population", "Import bill": "Facture des importations",
  "Import unit value": "Valeur unitaire des importations", "Share of dietary energy": "Part de l'apport énergétique", "Share of protein supply": "Part de l'apport protéique", "Per capita rice calories": "Calories de riz par habitant",
  "Per capita rice protein": "Protéines de riz par habitant", "Per capita rice food supply": "Disponibilité alimentaire en riz par habitant", "Per capita production": "Production par habitant",
  "Per capita imports": "Importations par habitant", "Exports as share of production": "Part des exportations dans la production", "Yield needed for self-sufficiency": "Rendement nécessaire à l'autosuffisance",
  "Yield gap to self-sufficiency": "Écart de rendement à l'autosuffisance", "Rice area per 1,000 people": "Superficie rizicole pour 1 000 habitants", "Export earnings": "Recettes d'exportation",
  "Rice trade balance": "Balance commerciale du riz", "Export unit value": "Valeur unitaire des exportations", "Per capita import bill": "Facture des importations par habitant",
  "Domestic consumption (USDA)": "Consommation intérieure (USDA)", "Per capita domestic consumption (USDA)": "Consommation intérieure par habitant (USDA)",
  "million": "millions", "kha": "kha", "kt": "kt", "kcal/day": "kcal/jour", "g/day": "g/jour", "US$ m": "M US$", "US$/yr": "US$/an", "ha": "ha",
  "Production (milled) as a share of apparent consumption": "Production (usinée) en part de la consommation apparente", "Imports as a share of apparent consumption": "Importations en part de la consommation apparente",
  "Paddy production per hectare harvested": "Production de paddy par hectare récolté", "Apparent consumption divided by population": "Consommation apparente divisée par la population", "Rough rice harvested": "Riz paddy récolté",
  "Paddy × 0.67": "Paddy × 0,67", "Area harvested in the year": "Superficie récoltée dans l'année", "Milled equivalent": "Équivalent usiné", "Imports minus exports": "Importations moins exportations",
  "0.67 × paddy + imports − exports": "0,67 × paddy + importations − exportations", "Apparent consumption minus milled production": "Consommation apparente moins production usinée", "Total population": "Population totale",
  "Value of rice imports (FAOSTAT only)": "Valeur des importations de riz (FAOSTAT seulement)", "Import value per tonne (FAOSTAT only)": "Valeur des importations par tonne (FAOSTAT seulement)",
  "Rice in total calorie supply (FAOSTAT only)": "Part du riz dans l'apport calorique total (FAOSTAT seulement)", "Rice in total protein supply (FAOSTAT only)": "Part du riz dans l'apport protéique total (FAOSTAT seulement)",
  "Dietary energy from rice per capita per day (FAOSTAT food balance sheets)": "Énergie alimentaire tirée du riz par habitant et par jour (bilans alimentaires FAOSTAT)",
  "Protein from rice per capita per day (FAOSTAT food balance sheets)": "Protéines tirées du riz par habitant et par jour (bilans alimentaires FAOSTAT)",
  "Rice available as food per capita, food balance sheets (FAOSTAT only)": "Riz disponible pour l'alimentation par habitant, bilans alimentaires (FAOSTAT seulement)",
  "Milled production divided by population": "Production usinée divisée par la population", "Imports divided by population": "Importations divisées par la population", "Exports divided by milled production": "Exportations divisées par la production usinée",
  "Paddy yield at which current area would cover apparent consumption: C / (0.67 × area)": "Rendement en paddy pour lequel la superficie actuelle couvrirait la consommation apparente : C / (0,67 × superficie)",
  "Yield needed for self-sufficiency minus actual paddy yield (negative = surplus)": "Rendement nécessaire à l'autosuffisance moins rendement effectif (négatif = excédent)",
  "Harvested area per 1,000 inhabitants": "Superficie récoltée pour 1 000 habitants", "Value of rice exports (FAOSTAT only)": "Valeur des exportations de riz (FAOSTAT seulement)",
  "Export value minus import value (FAOSTAT only)": "Valeur des exportations moins valeur des importations (FAOSTAT seulement)", "Export value per tonne (FAOSTAT only)": "Valeur des exportations par tonne (FAOSTAT seulement)",
  "Import value divided by population (FAOSTAT only)": "Valeur des importations divisée par la population (FAOSTAT seulement)", "USDA PSD domestic consumption, milled (USDA only)": "Consommation intérieure USDA PSD, usiné (USDA seulement)",
  "USDA PSD domestic per capita consumption (USDA only)": "Consommation intérieure USDA PSD par habitant (USDA seulement)",
  // map indicators
  "Self-sufficiency": "Autosuffisance", "Import dependency": "Dépendance aux importations", "Per capita consumption": "Consommation par habitant", "Share of calories": "Part des calories", "Yield gap": "Écart de rendement", "Rice calories": "Calories de riz",
  "Share of apparent rice consumption covered by domestic production (milled equivalent). 100% means production equals consumption.": "Part de la consommation apparente de riz couverte par la production nationale (équivalent usiné). 100 % signifie que la production égale la consommation.",
  "Imports as a share of apparent consumption. High values mean exposure to world prices and to export restrictions.": "Importations en part de la consommation apparente. Des valeurs élevées signifient une exposition aux prix mondiaux et aux restrictions à l'exportation.",
  "Paddy production per hectare harvested. The single best summary of productivity on existing rice land.": "Production de paddy par hectare récolté. Le meilleur résumé de la productivité des terres rizicoles existantes.",
  "Per capita consumption per year (milled). Shows how central rice is in the diet.": "Consommation par habitant et par an (usiné). Montre la place du riz dans l'alimentation.",
  "Rice production in thousand tonnes, milled equivalent (paddy × 0.67).": "Production de riz en milliers de tonnes, équivalent usiné (paddy × 0,67).", "Rice imports in thousand tonnes, milled equivalent.": "Importations de riz en milliers de tonnes, équivalent usiné.",
  "Rice share of total dietary energy supply (FAOSTAT food balance sheets; the latest year may not be available yet).": "Part du riz dans l'apport énergétique alimentaire total (bilans alimentaires FAOSTAT ; la dernière année peut manquer).",
  "Extra paddy yield needed on today's rice area for production to cover apparent consumption. Below 0 means a surplus.": "Rendement supplémentaire en paddy nécessaire sur la superficie actuelle pour que la production couvre la consommation apparente. Une valeur négative signifie un excédent.",
  "Per capita rice imports per year, milled equivalent.": "Importations de riz par habitant et par an, équivalent usiné.",
  "Dietary energy from rice per capita per day (FAOSTAT food balance sheets; the latest year may not be available yet).": "Énergie alimentaire tirée du riz par habitant et par jour (bilans alimentaires FAOSTAT ; la dernière année peut manquer).",
  // table rows and columns
  "Harvested area (kha)": "Superficie récoltée (kha)", "Paddy production (kt)": "Production de paddy (kt)", "Production, milled (kt)": "Production, usiné (kt)", "Paddy yield (t/ha)": "Rendement en paddy (t/ha)",
  "Imports (kt milled)": "Importations (kt usiné)", "Exports (kt milled)": "Exportations (kt usiné)", "Apparent consumption (kt milled)": "Consommation apparente (kt usiné)", "Population (million)": "Population (millions)",
  "Per capita consumption (kg/yr)": "Consommation par habitant (kg/an)", "Self-sufficiency ratio (%)": "Taux d'autosuffisance (%)", "Import dependency ratio (%)": "Taux de dépendance aux importations (%)",
  "Import bill (US$ million)": "Facture des importations (millions US$)", "Import unit value (US$/t)": "Valeur unitaire des importations (US$/t)", "Share of dietary energy (%)": "Part de l'apport énergétique (%)",
  "Share of protein supply (%)": "Part de l'apport protéique (%)", "Rice calories (kcal/capita/day)": "Calories de riz (kcal/habitant/jour)", "Rice protein (g/capita/day)": "Protéines de riz (g/habitant/jour)",
  "Export earnings (US$ million)": "Recettes d'exportation (millions US$)", "Per capita production (kg/yr)": "Production par habitant (kg/an)", "Per capita imports (kg/yr)": "Importations par habitant (kg/an)",
  "Yield needed for self-sufficiency (t/ha)": "Rendement nécessaire à l'autosuffisance (t/ha)", "Production (kt milled)": "Production (kt usiné)", "Import dependency ratio (%) ": "Taux de dépendance aux importations (%)",
  "Area": "Superficie", "Yield": "Rendement", "SSR": "TAS", "Rice calories (kcal/day)": "Calories de riz (kcal/jour)",
  // chart traces and axes
  "Production (milled)": "Production (usinée)", "Population (m)": "Population (M)", "Per capita consumption (kg)": "Consommation par habitant (kg)", "thousand tonnes": "milliers de tonnes",
  "index, 1961–63 = 100": "indice, 1961–63 = 100", "SSR, observed": "TAS observé", "SSR, scenario": "TAS, scénario", "Import bill (US$ m), right axis": "Facture des importations (M US$), axe de droite",
  "Dietary energy": "Apport énergétique", "Protein": "Protéines", "Exports (kt, negative)": "Exportations (kt, en négatif)", "SSR, % (capped at 160)": "TAS, % (plafonné à 160)",
  "Apparent consumption, kt": "Consommation apparente, kt", "Production, kt": "Production, kt", "Imports (kt)": "Importations (kt)", "FAO": "FAO",
  "Energy share": "Part énergétique", "Protein share": "Part protéique", "Per capita consumption (kg/yr)": "Consommation par habitant (kg/an)",
  // quality grades and typology
  "Good": "Bonne", "Moderate": "Moyenne", "Weak": "Faible", "Single source": "Source unique",
  "No reliable balance": "Pas de bilan fiable", "Non-producer, fully import-reliant": "Non-producteur, entièrement dépendant des importations", "Self-sufficient or net exporter": "Autosuffisant ou exportateur net",
  "Near self-sufficient": "Proche de l'autosuffisance", "Moderately import-dependent": "Modérément dépendant des importations", "Highly import-dependent": "Fortement dépendant des importations",
  "Structural importer with marginal production": "Importateur structurel à production marginale"
};
const FRX = [
  [/^Africa, (\d{4})$/, "Afrique, $1"], [/^Paddy yield, t\/ha \((.+)\)$/, "Rendement en paddy, t/ha ($1)"], [/^SSR in (\d{4})$/, "TAS en $1"], [/^Year SSR reaches (\d+)%$/, "Année où le TAS atteint $1 %"],
  [/^Yield growth a year needed for (\d+)% by (\d{4})$/, "Croissance annuelle du rendement nécessaire pour $1 % en $2"], [/^Import need in (\d{4}), kt milled$/, "Besoin d'importation en $1, kt usiné"],
  [/^Surplus in (\d{4}), kt milled$/, "Excédent en $1, kt usiné"], [/^([+−-]?[\d.,\s]+) points in ten years$/, "$1 points en dix ans"], [/^([+−-]?[\d.,\s]+%) in ten years$/, "$1 en dix ans"],
];
const FRREV = Object.fromEntries(Object.entries(FR).map(([k, v]) => [v, k]));
function TX(s) {
  if (LANG !== "fr" || s == null) return s;
  const k = String(s); if (FR[k] != null) return FR[k];
  const t = k.trim(); if (!t) return s; if (FR[t] != null) return k.replace(t, FR[t]);
  for (const [re, r] of FRX) if (r && re.test(t)) return k.replace(t, t.replace(re, r));
  return s;
}
const untr = s => FRREV[s] || s;

// translate the static page and anything the scripts insert later
const ORIG = new WeakMap(), ATTRS = ["aria-label", "placeholder", "title", "label", "alt"];
const skipEl = el => !el || el.closest("script,style,.plot,#sc-body,#r-body,[data-noi18n]");
function trText(n) {
  if (skipEl(n.parentElement)) return;
  if (!ORIG.has(n) || (n.nodeValue !== ORIG.get(n).out)) ORIG.set(n, { en: n.nodeValue, out: null });
  const o = ORIG.get(n), v = LANG === "fr" ? TX(o.en) : o.en;
  o.out = v; if (n.nodeValue !== v) n.nodeValue = v;
}
function trEl(el) {
  if (skipEl(el)) return;
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const key = "i18n" + a.replace(/-/g, ""), cur = el.getAttribute(a);
    if (el.dataset[key + "out"] !== cur) el.dataset[key] = cur;
    const v = LANG === "fr" ? TX(el.dataset[key]) : el.dataset[key];
    el.dataset[key + "out"] = v; if (cur !== v) el.setAttribute(a, v);
  }
}
function translateTree(root) {
  if (root.nodeType === 3) return trText(root);
  if (root.nodeType !== 1) return;
  trEl(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n; while ((n = w.nextNode())) n.nodeType === 3 ? trText(n) : trEl(n);
}
let I18N_OBS = null;
function startI18n() {
  document.documentElement.lang = LANG;
  translateTree(document.body);
  if (I18N_OBS) return;
  I18N_OBS = new MutationObserver(ms => { for (const m of ms) { if (m.type === "childList") m.addedNodes.forEach(translateTree); else if (m.type === "attributes") trEl(m.target); } });
  I18N_OBS.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ATTRS });
}
// number formatting follows the language (CSV files keep plain numbers)
const NUMLOC = () => LANG === "fr" ? "fr-FR" : "en-US";
// French articles for country and region names: LE("Bénin") = "le Bénin", DU("Bénin") = "du Bénin"
const ART_FR = (() => {
  const a = {};
  "Bénin,Burkina Faso,Burundi,Botswana,Cameroun,Congo,Gabon,Ghana,Kenya,Lesotho,Libéria,Maroc,Malawi,Mali,Mozambique,Niger,Nigéria,Rwanda,Soudan,Sénégal,Soudan du Sud,Tchad,Togo,Zimbabwe,Sahara occidental,Cabo Verde".split(",").forEach(n => a[n] = "le ");
  "République centrafricaine,Côte d'Ivoire,RD Congo,Guinée,Gambie,Guinée-Bissau,Guinée équatoriale,Libye,Mauritanie,Namibie,Somalie,Tanzanie,Tunisie,Zambie,Sierra Leone".split(",").forEach(n => a[n] = "la ");
  "Angola,Algérie,Égypte,Érythrée,Éthiopie,Eswatini,Ouganda,Afrique du Sud,Afrique,Afrique subsaharienne,Afrique du Nord,Afrique de l'Ouest,Afrique centrale,Afrique de l'Est,Afrique australe".split(",").forEach(n => a[n] = "l'");
  "Comores,Seychelles".split(",").forEach(n => a[n] = "les ");
  return a;
})();
const LE = n => (ART_FR[n] || "") + n;
const LE_ = n => { const s = LE(n); return s.charAt(0).toUpperCase() + s.slice(1); };
const DU = n => { const a = ART_FR[n]; return a === "le " ? "du " + n : a === "les " ? "des " + n : a ? "de " + a + n : "de " + n; };
