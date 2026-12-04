# AgCensus IQ (OFA Edition) — User Guide

**Prepared for:** Ontario Federation of Agriculture (OFA) Policy Analysts, Member Service Representatives (MSRs), County & Regional Federations, Municipal Leaders & Agricultural Researchers  
**Data Sources:** Statistics Canada — Census of Agriculture (1976–2021, 245 variables across 2,113 geographies), 2021 Digital Boundary Files, OMAFA Commodity Receipts & Field Crop Series (2011–2025), MMAH Financial Information Returns (2021–2024), LIO CLI Soils & Greenbelt, and ISED National Broadband Data

---

## Welcome to AgCensus IQ

**AgCensus IQ** is an interactive agricultural data and rural policy platform built for the **Ontario Federation of Agriculture (OFA)** in alignment with the **2025–26 OFA Brand Guide** and publication-grade data visualization standards. It unifies Statistics Canada and Ontario provincial datasets into declarative headline takeaways, 45-year historical trend charts, 100%-reconciled net-score bridges, empirical multi-trait screening, head-to-head comparisons, county and township leaderboards, publication-ready slide graphics, and downloadable **OFA County & Zone Profile 2.0** Excel workbooks and PDF Fact Sheets.

Every figure is grounded in authoritative public data—never synthetic estimates—and every chart translates technical classification codes into concise sector labels while spotlighting the primary finding in **OFA Crimson (`#D7182A`)** against neutral context bars.

---

## Table of Contents

1. [Getting Around the Screen (Quick-Start Launcher, Left Rail & Global Omnibox)](#1-getting-around-the-screen-quick-start-launcher-left-rail--global-omnibox)
2. [Module 1: Overview — Community Farm Summary, Provincial Ranks & Operating Net Bridge](#2-module-1-overview--community-farm-summary-provincial-ranks--operating-net-bridge)
3. [Module 2: OFA Profiles — 8-Tab County & OFA Zone Intelligence + Excel/PDF Downloads](#3-module-2-ofa-profiles--8-tab-county--ofa-zone-intelligence--excelpdf-downloads)
4. [Module 3: Area Finder — Town, Township, OFA Zone & Commodity Lookup](#4-module-3-area-finder--town-township-ofa-zone--commodity-lookup)
5. [Module 4: Topic Charts — Spotlight Bars, Tail Consolidation & 1976–2021 Line Charts](#5-module-4-topic-charts--spotlight-bars-tail-consolidation--19762021-line-charts)
6. [Module 5: Compare 2 — Side-by-Side Benchmarking & Peer Matcher](#6-module-5-compare-2--side-by-side-benchmarking--peer-matcher)
7. [Module 6: Rankings — Custom Leaderboards (Acres, Livestock Head, Dollars & Farms)](#7-module-6-rankings--custom-leaderboards-acres-livestock-head-dollars--farms)
8. [Module 7: Crop Maps — Publication & Social Poster Generator](#8-module-7-crop-maps--publication--social-poster-generator)
9. [Module 8: Multi-Filter — Multi-Trait Farm Screening & Income/Education Tables](#9-module-8-multi-filter--multi-trait-farm-screening--incomeeducation-tables)
10. [Module 9: Scorecard — Custom 0–100 Multi-Trait Peer Scorecard](#10-module-9-scorecard--custom-0100-multi-trait-peer-scorecard)
11. [Global Tool A: Multi-Area PDF Report Builder](#11-global-tool-a-multi-area-pdf-report-builder)
12. [Global Tool B: AI Executive Policy Brief & Speaking Notes Generator](#12-global-tool-b-ai-executive-policy-brief--speaking-notes-generator)
13. [Interactive Maps & Geographic Coverage](#13-interactive-maps--geographic-coverage)
14. [Reference Glossary of Census Terms & Data Symbols](#14-reference-glossary-of-census-terms--data-symbols)

---

## 1. Getting Around the Screen (Quick-Start Launcher, Left Rail & Global Omnibox)

No matter which module is open, the **Champagne Left Navigation Rail** (or **Sticky Bottom Bar** on mobile phones) and the **Pickled Bluewood Top Header Bar** remain permanently anchored at the top and side of the viewport, and your active geography synchronizes automatically across modules and shareable URL links (`?module=...&geo=...`).

### The Left Navigation Rail (9 Core Modules)
Beneath the official OFA emblem at the top-left, click any of the **9 modules** to switch tools immediately:
1. **Overview** — At-a-glance summary of a single province, region, county, or township across 9 cards, complete with a **Quick-Start Task Bar**, a 1-sentence **Key Takeaway**, **`#Rank of 49 in ON`** badges, **Ontario average (`ON avg`)** comparisons, and a 1-click button to open **OFA Profiles & Excel (`.xlsx`)**.
2. **OFA Profiles** — Complete 8-tab agri-food & rural profiles, operating & commuter net-score bridges, 9-tab Excel workbooks (`.xlsx`), and executive PDF Fact Sheets (`.pdf`) for all **49 Ontario Counties & Districts**, **15 OFA Regional Zones**, and **Ontario**.
3. **Area Finder** — Instant lookup for any town, village, township, county, OFA Federation, **OFA Regional Zone (Zone 1–Zone 15)**, or agricultural commodity.
4. **Topic Charts** — Detailed breakdown across 10 agricultural topic categories, featuring `#1` OFA Crimson spotlight bars, automatic minor-tail consolidation, separated rollup subtotals, and 45-year SVG trend line charts (1976–2021).
5. **Compare 2** — Head-to-head comparison of Area A (**Pickled Bluewood `#334B58`**) vs. Area B (**OFA Crimson `#D7182A`**) with an elevated **Compare Topic** bar, equal-category-weighted `Find Closest Match` peer discovery, and `1800 × 1125` PNG, PDF, and CSV exports.
6. **Rankings** — Sortable leaderboard and choropleth map ranking every county, region, or township across all 245 Census metrics by **Acres**, **Livestock Head**, **Dollars (\$)**, or **Farms**.
7. **Crop Maps** — Publication-ready `1800 × 1125` poster studio for Dominant Crop/Livestock Belts, All-CD Heat Maps, and Cluster Focus maps in Light OFA Report or Dark Editorial themes.
8. **Multi-Filter** — Multi-trait screening showing the **Confirmed Matching Range (`At Least → Up To`)** of farms matching 2–3 traits simultaneously, plus official Statistics Canada **Farm Specialization × Household Income** and **Education** tables.
9. **Scorecard** — Custom 0–100 peer scorecard combining up to 4 farm traits with **`Off | Low | Med | High`** priority buttons, explicit withholding/cutoff counters, real trait column headers, and 4 ready-made OFA scorecards.

At the bottom of the left rail (and on the mobile bottom bar) are helper buttons for **`?` Guided Walkthrough**, **`A` AI Policy Brief**, and **Empirical Data Sources & Methodology**.

### Accessing the Platform (Hosted Cloud App or Local Desktop)
- **Hosted Web App (Streamlit Cloud):** Open the shared OFA Streamlit Cloud link in any modern browser. Expand the **`OFA County & Zone Profiles 2.0 — Direct Excel (.xlsx), PDF Fact Sheet & Master ZIP Downloads`** bar directly above the app header to download any County/Zone `.xlsx` workbook, `.pdf` Fact Sheet, the 65-file `.zip` bundles, or the **`Huron 91–26 (.xlsx)`** historical special-request workbook in one click.
- **Local Desktop:** Run `npm run dev` in the project directory and open `http://localhost:5173`.

### The Top Header Bar & Global Omnibox (Always Anchored)
Across the top Pickled Bluewood header bar (accented by an OFA Crimson bottom rule):
- **Quick-Benchmark Shortcut Pills:** One-click buttons for *Canada*, *Ontario*, *Huron*, *Wellington*, *Perth*, *Chatham-Kent*, and *Oxford* (synchronized across `Overview`, `OFA Profiles`, `Topic Charts`, `Compare 2`, and `AI Policy Brief`).
- **Global Search Omnibox (`Ctrl+K` or `/`):** Type any community (*Goderich*, *Listowel*, *Powassan*), county (*Huron*, *Chatham-Kent*), **OFA Zone** (*OFA Zone 7*, *Zone 15*), or farm metric (*dairy*, *cash rent*, *farmland price*, *tile drainage*, *broadband*, *property tax*, *crop yields*). Use `ArrowUp` / `ArrowDown` and `Enter` to jump directly, or `Esc` to dismiss.
- **`Multi-Area PDF Report` Button (OFA Crimson):** Combines multiple counties or townships into a printable briefing package with double-count-safe regional rollups.
- **`AI Policy Brief` Button:** Generates copy-ready executive speaking notes grounded 100% in official Statistics Canada tables.
- **`? Guide` Button:** Opens a contextual 3-step tour for the active module.

---

## 2. Module 1: Overview — Community Farm Summary, Provincial Ranks & Operating Net Bridge

**When to use it:** You are preparing for a County Federation meeting, municipal council deputation, or MPP/MP briefing and need an authoritative one-screen summary of any province, county, or township.

![Module 1: Overview — Farm Summary, Ranks & Ontario Benchmarks](docs/screenshots/01_snapshot_ontario.png)

### Key Capabilities in Overview

1. **Quick-Start Task Bar & Ontario-First `Geography` Picker:**
   - Launch common workflows directly from the 4 **Quick Start** cards, or select from Ontario's **49 Counties & Districts** and **273 Townships & Subdivisions** (with all 10 provinces and `2,113` national geographies one click away).
2. **`Key Takeaway`, `#Rank` Badges & `ON avg` Benchmarks:**
   - Beneath the declarative headline, a 1-sentence **Key Takeaway** summarizes farm count, provincial rank, gross farm receipts, average farm size, and per-acre farmland value relative to the provincial benchmark.
   - Click **`Full [County] Profile & Excel (.xlsx)`** to jump directly into **OFA Profiles**.
3. **100%-Reconciled Land Tenure & Financial Bridges:**
   - **Land Tenure & Legal Structure:** Displays **Owned (Operated)** (`Gross Owned − Leased Out`) alongside **Rented In** farmland so operated shares reconcile cleanly to 100% while noting leased-out acreage underneath.
   - **Receipts, Expenses & Net Bridge:** Visualizes Average Gross Receipts minus Average Operating Expenses = Net Cash Operating Income & Margin (%) for the **2020 operating reference year** (benchmarked against **2015**, whereas farm counts, farmland area, livestock, and capital compare **2021 vs. 2016**).
4. **Small-Township Withholding Recovery & 1-Page Factsheet Printing:**
   - Where Statistics Canada withholds small-area cells (`Withheld (x)` or `Withheld (F)`), Overview displays a **1-click Parent-County Banner** (*`View Complete Data for [Parent County] →`*). Click **`Show Map`** to inspect nearby peers by distance (km) or **`Print 1-Page Factsheet`** for an OFA-branded handout.

![Overview — Interactive Regional Map View](docs/screenshots/01b_snapshot_map_modal.png)

---

## 3. Module 2: OFA Profiles — 8-Tab County & OFA Zone Intelligence + Excel/PDF Downloads

**When to use it:** You need a comprehensive multi-source agri-food and rural profile, a downloadable 9-tab Excel workbook (`.xlsx`), or an executive PDF Fact Sheet (`.pdf`) for any of Ontario's **49 Counties & Districts**, **15 OFA Regional Zones**, or **Ontario** (65 profiles total).

![OFA County & Zone Profiles 2.0 — Huron County](docs/screenshots/11_profiles_huron_summary.png)

![OFA County & Zone Profiles 2.0 — Zone 15 Northern Ontario](docs/screenshots/11d_profiles_zone15_sudbury_footnote.png)

### Navigating the 8 Profile Tabs

1. **`1. Executive Summary`** — 12 headline KPI cards plus leading commodities by 2024 OMAFA Farm Cash Receipts (with `#1` spotlighted in **OFA Crimson**).
2. **`2. Townships`** — Side-by-side comparison of every constituent municipality and township across farms, cropland, gross receipts, net margin, succession plans, 2024 farmland property taxes, 50/10 Mbps broadband, and agri-food businesses.
3. **`3. Farm Cash Receipts (2018–25)`** — Opens with a **100%-reconciled 2020 Census Farm Operating Net-Score Bridge**, followed by OMAFA's 36-commodity annual series (2018–2025 Prelim).
4. **`4. Field Crop Yields`** — Seeded area, harvested area, latest yield, 5-year rolling average yield, and metric-tonne production across Ontario field crops through **2025**.
5. **`5. Businesses & Day/Night Jobs`** — Reconciled Canadian Business Counts (Dec 2016–Dec 2023) paired with a **100%-reconciled 2021 Agri-Food Workforce Commuter Net-Score Bridge** (*Place-of-Work Daytime Jobs − Resident Workers = Net Commuter Balance*).
6. **`6. Tax, Prime Soil & Broadband`** — MMAH FIR Schedule 26A farmland assessment (CVA) and property taxes (2021–2024), CLI Class 1–3 prime soil acres (as a share of rated soil), Greenbelt acres, and ISED 50/10 Mbps broadband coverage.
7. **`7. Ag Census (2006–2021)`** — Searchable **609-row** 4-census historical table (2006, 2011, 2016, 2021) with one-click **`Show All 609 Rows`** expansion.
8. **`8. Local Food Est.`** — Clearly badged **Illustrative Estimates** of household food spending and local food demand vs. 2021 production base.

Click **`Download Excel (.xlsx)`**, **`Download PDF Fact Sheet`**, **`All 65 Excel Workbooks (.zip)`**, or **`All 65 PDF Fact Sheets (.zip)`** at any time.

---

## 4. Module 3: Area Finder — Town, Township, OFA Zone & Commodity Lookup

**When to use it:** You want to resolve a rural community, township, county, OFA Federation, or **OFA Regional Zone (Zone 1–Zone 15)** and inspect live Census metrics on the spot.

![Module 3: Area Finder — Area & Commodity Lookup](docs/screenshots/08_geosearch.png)

1. **Community, Federation & OFA Zone Search (Left Panel):** Search towns (*Goderich*, *Listowel*, *Powassan*, *Leamington*), townships (*Mapleton*, *South Huron*), multi-district OFA Federations (*East Nipissing-Parry Sound*), or **OFA Regional Zones** (*OFA Zone 7*, *Zone 15*) to view hierarchy paths, OFA badges, and suppression-safe **Combined Regional Rollups**.
2. **Instant 245-Metric Topic Search (Right Panel):** Filter any commodity or structural keyword (*dairy*, *maple*, *solar*, *no-till*, *land value*, *under 35*) for the selected area and click any row to open **Topic Charts**.

---

## 5. Module 4: Topic Charts — Spotlight Bars, Tail Consolidation & 1976–2021 Line Charts

**When to use it:** You want to examine all sub-categories within one of the 10 Census topic groups or trace long-term structural trends across **10 Census waves (1976–2021)**.

![Module 4: Topic Charts — Spotlight Breakdown & Consolidated Tail View](docs/screenshots/02_explorer_bars.png)

1. **Horizontal Spotlight Bars (Default):** Highlights the `#1` category in **OFA Crimson** while muting peer categories in neutral slate. Minor categories under 3% are consolidated into a **100%-reconciled `"Other (...)"` bucket** while preserving any `Withheld (x)` / `Withheld (F)` rows visibly. Overlapping rollup subtotals (such as `$500K+ Gross Receipts`, `Total Wheat`, `Land & Buildings Total`, or `Farms Reporting Paid Labour` alongside worker counts in `Paid Agricultural Labour`) appear in a dedicated **`Published Rollup Subtotals`** strip so bracket shares sum cleanly to 100%, and `Land Tenure (Acres)` includes a **`Net Operated Area Reconciliation`** callout deducting `Area Leased Out to Others` to reconcile gross tenure to 100% operated farm area.
2. **Proportional Share / Individual Adoption Gauges:** Displays a proportional bar for mutually exclusive categories, or automatic **0–100% adoption gauges** for multi-response categories (such as *Precision Technologies* or *BMPs*).
3. **Multi-Census Structural Trajectory (1976–2021):** Plots a single-scale SVG line chart across 6 core metrics (*Census Farms*, *Farmland Acres*, *Cropland Acres*, *Avg Farm Size*, *Gross Receipts (\$)*, *Total Capital (\$)*) above the 10-census table.
4. **Data Table & Excel CSV:** Exports complete figures, status flags, and table citations via **`Export Table (CSV)`**.

![Module 4: Topic Charts — 1976–2021 Trajectory & Historical Table](docs/screenshots/02b_explorer_historical.png)

---

## 6. Module 5: Compare 2 — Side-by-Side Benchmarking & Peer Matcher

**When to use it:** You want a head-to-head comparison of any two counties, townships, regions, or provinces—or want to identify the closest structural peer counties in Ontario or Canada.

![Module 5: Compare 2 — Side-by-Side Comparison & Similarity Matcher](docs/screenshots/04_compare.png)

1. **Select Area A & Area B — or Auto-Find Peers:** Compare Geography A (**Pickled Bluewood `#334B58`**) against Geography B (**OFA Crimson `#D7182A`**), or click **`Find Closest Match`** / **`Most Alike Pair`** to evaluate standardized Z-score similarity with equal category weighting across all 10 Census categories.
2. **Switch Topics, Subtotals & Export Deliverables:** Flip topics and `% Share` vs. `Counts` directly above the diverging butterfly chart—with overlapping **`Published Rollup Subtotals`** (such as `$500K+ Gross Receipts` or `Total Wheat`) surfaced cleanly in a companion strip above the bars—and export via **`Download Visual (PNG)`** (`1800 × 1125` OFA slide), **`Print / PDF`**, or **`CSV`**.

---

## 7. Module 6: Rankings — Custom Leaderboards (Acres, Livestock Head, Dollars & Farms)

**When to use it:** You want to rank every county, region, province, or township across any of the 245 Census metrics—with synchronized choropleth maps (including all **273 Ontario Townships**).

![Module 6: Rankings — Unit Filter, OFA Crimson #1 Spotlight & Quintile Map](docs/screenshots/05_ranker_acres.png)

1. **Unit Measure Filter & Quick Measure Switcher:** Narrow variables immediately by **`All`**, **`Acres`**, **`Head / Herd`**, **`Dollars ($)`**, **`Farms`**, or **`Totals / Avgs`**, and flip any commodity between Acres/Head, Farms Reporting, and Per-Farm Average in one click.
2. **Leaderboard Actions & Exports:** Click any row to focus the map, click **`Overview →`** to open that geography's full summary, or export `1800 × 1125` **`PNG`**, **`PDF`**, or **`Excel CSV`** deliverables.

---

## 8. Module 7: Crop Maps — Publication & Social Poster Generator

**When to use it:** You want to generate **`1800 × 1125` map posters** for OFA reports, presentations, or social media across Ontario's 49 Counties, 273 Ontario Townships, or all 283 Canadian Counties & Districts.

![Module 7: Crop Maps — Dominant Belts Mode](docs/screenshots/06_belts_dominant.png)

1. **`Dominant Belts`:** Colors each county or township by its #1 crop, primary farm specialization, livestock group, or tillage practice—reporting true shares of published cropland or total farms.
2. **`All-CD Heat Map` & `Cluster Focus`:** Shades every reporting geography across 6 continuous tiers or 5 quintile hotspots using the default **Light OFA Report** theme and **OFA Brand** ramp (*Slate → Pickled Bluewood → Tulip Tree → OFA Crimson*), with one-click **`Download Social Poster (PNG)`**.

![Module 7: Crop Maps — All-CD Production Heat Map Mode](docs/screenshots/06b_belts_heatmap.png)

---

## 9. Module 8: Multi-Filter — Multi-Trait Farm Screening & Income/Education Tables

**When to use it:** You want to identify counties or townships matching **2 or 3 farm traits simultaneously**—or inspect Statistics Canada's linked **Farm Specialization × Household Income** and **Operator Education** tables.

![Module 8: Multi-Filter — Multi-Trait Screening & Confirmed Matching Range](docs/screenshots/03_drilldown.png)

1. **Mode 1 — Multi-Trait Geography Screening:** Combine Farm Specialization, Revenue Scale, and Structure/Practice to compute the exact **Confirmed Matching Range (`At Least → Up To`)** via Fréchet–Hoeffding mathematical bounds, shading withheld areas in neutral grey and providing one-click **`Overview →`**, **`Download Map (PNG)`**, and **`Download Ranks (Excel CSV)`** actions.
2. **Mode 2 — Agriculture–Population Linkage Cross-Tabulations (`32-10-0401-01` & `32-10-0399-01`):** Explore provincial and national matrices for **Specialization × Household Income** and **Specialization × Operator Education** across `Row %`, `Exact Counts`, and `Col %` (with sample-withheld cells marked `'F'`).

![Module 8: Multi-Filter — StatCan Agriculture–Population Linkage Cross-Tabs](docs/screenshots/03b_drilldown_crosstabs.png)

---

## 10. Module 9: Scorecard — Custom 0–100 Multi-Trait Peer Scorecard

**When to use it:** You want to combine up to **4 farm traits** into a standardized **0–100 Peer Score** across counties, regions, or townships.

![Module 9: Scorecard — Custom Multi-Trait Peer Scorecard Builder](docs/screenshots/07_agscore.png)

1. **Ready-Made OFA Scorecards & Priority Weights:** Choose from 4 built-in OFA presets or customize 4 traits using **`Off | Low | Med | High`** priority buttons and **`↑ Higher=Best` / `↓ Lower=Best`** polarity toggles.
2. **Transparent Eligibility & Withholding Badges:** The header above the ranked table explicitly reports how many candidate geographies are scored vs. omitted due to the minimum-farm threshold (with a 1-click chip to include `<20`-farm areas) or Statistics Canada withholding (`'x'` / `'F'`).

---

## 11. Global Tool A: Multi-Area PDF Report Builder

![Global Tool A: Multi-Area PDF Report Builder Modal](docs/screenshots/09_multi_area_report.png)

Click **`Multi-Area PDF Report`** in the top header to combine any set of counties, districts, or townships into an OFA-branded landscape report with automatic nested hierarchy deduplication, denominator-weighted averages, compact billions (`$1B+`) formatting, automatic **horizontal table slicing (at most 6 areas per print table)** so wide multi-township packages never clip, and `Esc` key dismissal.

---

## 12. Global Tool B: AI Executive Policy Brief & Speaking Notes Generator

![Global Tool B: AI Policy Brief & Speaking Notes Drawer](docs/screenshots/10_ai_policy_brief.png)

Click **`AI Policy Brief`** in the top header (or **`A`** on the left rail) to generate 5 citation-backed executive paragraphs covering Farm Structure (2021 vs. 2016), Operating Revenues & Margins (2020 vs. 2015), Farmland Capital & Tenure, Operator Demographics & Succession, and Precision Tech & Soil Stewardship—complete with provincial peer ranks and one-click clipboard copy.

---

## 13. Interactive Maps & Geographic Coverage

Every interactive map across AgCensus IQ includes:
- **Vector Choropleth Boundaries Across All Ontario Levels:** Renders crisp polygon boundaries for Provinces (`PR`), Agricultural Regions (`CAR`), Counties & Districts (`CD`), and all **273 Ontario Townships & Subdivisions (`CCS`)** (with county boundary overlays and Northern Ontario inset support).
- **Regional Focus Pills & Accessible Palettes:** Switch between `All Canada`, `West / Prairies`, `ON / QC`, `Atlantic`, `South ON + Inset`, and `Full Ontario`, with `#1` OFA Crimson / `#2–#3` Pickled Bluewood rank badges and a colorblind-safe `Accessible` palette.

---

## 14. Reference Glossary of Census Terms & Data Symbols

| Term or Symbol | Definition |
| :--- | :--- |
| **Census Farm** | Any agricultural operation producing crops, livestock, poultry, greenhouse/nursery products, maple syrup, or honey intended for sale. |
| **Counties & Districts (CD)** | County, Regional Municipality, Single-Tier City, or Northern District (`49` in Ontario; `283` across Canada). |
| **Townships & Municipalities (CCS)** | Consolidated municipal subdivision or township (`273` in Ontario; `1,750` across Canada). |
| **Agricultural Regions (CAR)** | Sub-provincial farming region grouping neighbouring counties (`5` in Ontario: *Southern, Western, Central, Eastern,* and *Northern Ontario*; `69` across Canada). |
| **OFA Regional Zones (Zone 1–Zone 15)** | The 15 official Ontario Federation of Agriculture governance zones grouping Ontario's county and regional federations. |
| **Primary Farm Specialization** | Classifies each farm by the commodity group generating more than 50% of its estimated gross agricultural receipts (StatCan Table `32-10-0231-01`). |
| **Net-Score Bridge** | Reconciled bar summary comparing offsetting inflows and outflows (*Gross Receipts − Operating Expenses = Net Cash Income*; *Place-of-Work Daytime Jobs − Resident Workers = Net Commuter Balance*). |
| **Confirmed Matching Range (`At Least → Up To`)** | Mathematically guaranteed minimum and maximum number (and %) of farms meeting 2 or 3 traits simultaneously based on published Statistics Canada counts (Fréchet–Hoeffding bounds). |
| **`Withheld (x)`** | **Confidentiality Withholding:** Withheld by Statistics Canada under the federal *Statistics Act* to protect individual farm privacy. Never treated as zero. |
| **`Withheld (F)`** | **Sample Quality Withholding:** Marked `'F'` by Statistics Canada when sample variability is too high for reliable publication. |
| **`—` / `N/A` (Not Applicable)** | **Zero Reporting Denominator:** Shown on per-farm averages or ratios when 0 farms in a local area report that specific commodity. |
| **`16–21 Δ` / `15–20 Δ` (Change)** | Percentage growth (`+`) or decline (`-`)—or percentage-point shift (`pts`) for rate metrics—between Censuses. Census stock metrics (farms, land, livestock, capital, operators) compare **2021 vs. 2016 (`16–21 Δ`)**, while operating financial flows (gross receipts, operating expenses, net cash income, margin) compare the **2020 vs. 2015 operating reference years (`15–20 Δ`)**. |
