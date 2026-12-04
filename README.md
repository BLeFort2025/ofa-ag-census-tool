# AgCensus IQ — Canadian Census of Agriculture Intelligence Platform (OFA Edition)

An empirical agricultural data and rural policy intelligence platform built for the **Ontario Federation of Agriculture (OFA)** in alignment with the **2025–26 OFA Brand Guide**, designed for exploring, benchmarking, ranking, mapping, and exporting the **Statistics Canada Census of Agriculture** alongside **OMAFA, MMAH Municipal FIR, CLI Prime Soil, Greenbelt, and ISED Broadband** datasets across **2,113 Canadian geographies** (`1` Country, `10` Provinces, `69` Agricultural Regions, `283` Counties & Districts, and `1,750` Townships & Subdivisions—including all `49` Ontario Counties & Districts and `273` Ontario Townships) and **15 OFA Regional Zones**.

> **User Manuals Included in This Repository:**
> - **Microsoft Word Manual (with OFA-Branded Screenshots):** [`AgCensus_IQ_OFA_User_Guide.docx`](./AgCensus_IQ_OFA_User_Guide.docx)
> - **Markdown Reference Manual (with Screenshots):** [`USER_GUIDE.md`](./USER_GUIDE.md)

---

## 9 Core Modules & Global Tools

1. **01 Overview (`src/components/modules/AgSnapshotModule.tsx`):**
   - At-a-glance portrait for any of the 2,113 Census of Agriculture geographies across Canada, defaulting to **Ontario-first** county & township dropdowns.
   - Features a dismissible **Quick-Start Task Launcher**, a 1-sentence **Key Takeaway** summary, automatic **`#Rank of 49 in ON`** badges and **Ontario average (`ON avg`)** anchors, a 1-click **`Full County Profile & Excel (.xlsx)`** bridge into `OFA Profiles`, reconciled **Owned (Operated) vs. Rented In** land tenure (`Gross Owned − Leased Out`), a 100%-reconciled **Receipts, Expenses & Net Bridge** (accurately reflecting 2020 vs. 2015 operating reference years alongside 2021 vs. 2016 Census stocks), transparent **`Withheld (x)` / `Withheld (F)`** handling with a **1-Click Parent-County Recovery Banner** on small townships, an interactive **Peer Distance Map Modal (km)**, and executive 1-page Factsheet printing.
2. **02 OFA Profiles (`src/components/modules/AgCountyProfilesModule.tsx`):**
   - Complete 8-tab agri-food & rural intelligence suite covering all **49 Ontario Counties & Districts**, **15 OFA Regional Zones**, and **Ontario** (65 profiles total), including **2020 Census Operating** and **2021 Agri-Food Workforce Commuter Net-Score Bridges**, 36-commodity OMAFA Farm Cash Receipts (2018–2025), Field Crop Yields (2011–2025), reconciled Canadian Business Counts (Dec 2016–2023), MMAH FIR Farmland Tax, CLI Prime Soil (share of rated soil), Greenbelt, ISED 50/10 Mbps Broadband, 609-row Ag Census History (2006–2021), downloadable 9-tab `.xlsx` workbooks, and executive `.pdf` Fact Sheets.
3. **03 Area Finder (`src/components/modules/AgGeoLocatorAndOverlays.tsx`):**
   - Community, township, county, OFA Federation, and **OFA Regional Zone (Zone 1–Zone 15)** lookup across all 2,113 geographies, paired with instant 245-metric topic search and suppression-safe multi-district rollup banners.
4. **04 Topic Charts (`src/components/modules/AgExplorerModule.tsx`):**
   - Deep-dive exploration across **245 empirical Census of Agriculture characteristics** organized into 10 agricultural topic categories.
   - Switch between **Spotlight Horizontal Bars** (with automatic `<3%` `"Other"` tail consolidation, preserved `Withheld (x)/(F)` rows, a **`Net Operated Area Reconciliation`** callout on Land Tenure, and separated **`Published Rollup Subtotals`** so bracket shares reconcile cleanly to 100%), **Proportional Share / Individual 0–100% Adoption Gauges**, a **Single-Scale 1976–2021 SVG Trajectory Chart + 10-Census Table**, and **Structured CSV Data Export**.
5. **05 Compare 2 (`src/components/modules/AgCompareModule.tsx`):**
   - Head-to-head benchmarking of Geography A (**Pickled Bluewood `#334B58`**) vs. Geography B (**OFA Crimson `#D7182A`**) with an always-visible **Compare Topic & `% Share | Counts`** bar, **Equal-Category-Weighted Similarity Discovery** (`Find Closest Match` & `Most Alike Pair`), shared-trait & largest-gap callouts, diverging butterfly bars with a separated **`Published Rollup Subtotals`** strip and suppression-safe winner dots (`●`), and OFA-branded `1800 × 1125` PNG, PDF, and CSV exports.
6. **06 Rankings (`src/components/modules/AgRankerModule.tsx`):**
   - Regional leaderboard across all 245 metrics with a **6-Button Unit Filter** (`All`, `Acres`, `Head / Herd`, `Dollars ($)`, `Farms`, `Totals / Avgs`), contextual **Switch Measure for This Topic** pills, customizable `Extra Col:` reference column, `#1` OFA Crimson inline spotlight bars, county & Ontario township choropleth maps, 1-click `Overview →` row jumps, and `1800 × 1125` PNG, PDF, and CSV exports.
7. **07 Crop Maps (`src/components/modules/AgBeltsModule.tsx`):**
   - Publication-grade National (283 Counties & Districts) and Provincial poster generator (`1800 × 1125` high-DPI canvas, including all 273 Ontario Townships) with **Dominant Belts**, **All-CD Heat Map**, and **Cluster Focus** modes, defaulting to the **Light OFA Report** theme and OFA Brand color ramp (`Slate → Pickled Bluewood → OFA Crimson`).
8. **08 Multi-Filter (`src/components/modules/AgDrilldownModule.tsx`):**
   - **Mode 1:** Multi-trait county and township screening combining Geography Scope, Farm Specialization, Gross Revenue Scale, and Structure/Practice, computing the exact **Confirmed Matching Range (`At Least → Up To`)** via exact Fréchet–Hoeffding mathematical bounds (with neutral grey shading on withheld areas and zero synthetic guesswork).
   - **Mode 2:** Official Statistics Canada Agriculture–Population Linkage cross-tabulations (**Farm Specialization × Household Income** `32-10-0401-01` and **Farm Specialization × Operator Education** `32-10-0399-01`, with exact `'F'` sample-withholding labels), plus `1800 × 1125` OFA slide PNG and Excel CSV exports.
9. **09 Scorecard (`src/components/modules/AgScoreModule.tsx`):**
   - Custom 0–100 multi-trait peer scorecard across up to 4 farm traits with **`Off | Low | Med | High`** priority pills, explicit eligibility & withholding counters, `↑ Higher=Best / ↓ Lower=Best` polarity control, real trait column headers, 4 ready-made OFA scorecards, and OFA score bands (`Leading 90–100` Crimson, `Strong 70–90` Bluewood, `Moderate 50–70` Tulip Tree, `Low <50` Slate).

**Global Tools & Responsive Ergonomics:** Includes a permanently anchored **Top Header Bar** with keyboard-accessible **Global Omnibox (`Ctrl+K` / `/`)**, shareable **`?module=...&geo=...`** URL deep-links, the double-count-safe **Multi-Area PDF Report Builder** (with automatic `<=6`-area horizontal print table slicing, compact `$1B+` billions formatting, and `Esc` dismissal), citation-backed **AI Executive Policy Brief Drawer** (accurately distinguishing 2021 Census stock vs. 2020 operating receipt vintages), **`? Guide` Walkthroughs**, the hosted **Streamlit Cloud Direct Download Bar** (including County/Zone `.xlsx` & `.pdf`, 65-file `.zip` archives, and the `Huron 91–26 (.xlsx)` workbook), sticky split-pane maps on tall desktop screens (`>=1024×820`) paired with smooth full-page scroll on `1280×720` laptops, and a full-width mobile layout with `>=46px` bottom navigation targets (`<768px`).

---

## Running & Building the Platform

```bash
# Start local development server at http://localhost:5173
npm run dev

# Type-check and build production bundle (also served by streamlit_app.py)
npx tsc --noEmit && npm run build
```
