"""16_generate_ofa_pdf_factsheets_2_0.py — Generate all 65 OFA County & Zone Profile 2.0 PDF Fact Sheets.

Reads `public/data/ofa_county_profiles_2_0.json` and renders vector-crisp executive PDF Fact Sheets
for all 49 Ontario Census Divisions, 15 OFA Zones, and Ontario into
`public/downloads/county_profiles_2_0/pdf/`, plus a master ZIP archive
`public/downloads/county_profiles_2_0/OFA_County_and_Zone_Profiles_2_0_All_65_FactSheets_PDF.zip`.
"""
from __future__ import annotations

import html
import json
import zipfile
from pathlib import Path
from typing import Any
from playwright.sync_api import sync_playwright

PROJECT_DIR = Path(__file__).resolve().parent.parent
MASTER_JSON = PROJECT_DIR / "public" / "data" / "ofa_county_profiles_2_0.json"
OUT_BASE = PROJECT_DIR / "public" / "downloads" / "county_profiles_2_0"
PDF_DIR = OUT_BASE / "pdf"


LOGO_SVG_PATH = PROJECT_DIR / "public" / "ofa-logo-full.svg"
OFA_LOGO_SVG_INLINE = LOGO_SVG_PATH.read_text(encoding="utf-8").strip() if LOGO_SVG_PATH.exists() else ""


def strip_trailing_zeros(num_str: str) -> str:
    if "." not in num_str:
        return num_str
    return num_str.rstrip("0").rstrip(".")


def fmt_int(v: float | int | None, fallback: str = "—") -> str:
    if v is None:
        return fallback
    return f"{round(v):,}"


def fmt_curr(v: float | int | None) -> str:
    if v is None:
        return "—"
    a = abs(v)
    sign = "-" if v < 0 else ""
    if a >= 999_950_000:
        b = a / 1_000_000_000
        dec = 1 if b >= 10 else 2
        return f"{sign}${strip_trailing_zeros(f'{b:.{dec}f}')}B"
    if a >= 999_950:
        m = a / 1_000_000
        if round(m, 1) >= 1000.0:
            return f"{sign}$1B"
        return f"{sign}${strip_trailing_zeros(f'{m:.1f}')}M"
    return f"{sign}${round(a):,}"


def fmt_pct(v: float | int | None, dec: int = 1, signed: bool = False) -> str:
    if v is None:
        return "—"
    pfx = "+" if (signed and v > 0) else ""
    return f"{pfx}{strip_trailing_zeros(f'{v:.{dec}f}')}%"


def esc(s: Any) -> str:
    return html.escape(str(s or ""))


def render_profile_html(p: dict[str, Any]) -> str:
    es = p["executiveSummary"]
    feds = ", ".join(p.get("federations", []))
    fn_block = ""
    if p.get("footnote"):
        fn_title = "Profile Scope Note:" if p.get("code") == "3520" else "OFA Zone Boundary Note:"
        fn_block = f"""
        <div class="footnote">
          <strong>{fn_title}</strong> {esc(p['footnote'])}
        </div>
        """

    comm_rows_html = ""
    for c in es.get("topCommoditiesFcr2024", [])[:7]:
        lbl = c["label"].replace("Farm cash receipts: ", "")
        comm_rows_html += f"""
        <tr>
          <td>{esc(lbl)}</td>
          <td class="r"><strong>{fmt_curr(c['val2024'])}</strong></td>
          <td class="r">{fmt_pct(c['shareOfGeo2024Pct'])}</td>
          <td class="r">{fmt_pct(c['ontShare2024Pct'], 2)}</td>
        </tr>
        """
    if not comm_rows_html:
        comm_rows_html = '<tr><td colspan="4" style="color:#64748b;">Included in Census Gross Farm Receipts above.</td></tr>'

    crop_rows_html = ""
    for cr in p.get("fieldCrops", [])[:7]:
        yld_val = strip_trailing_zeros(f"{cr['yield']:.1f}") if cr.get("yield") is not None else None
        yld_str = f"{yld_val} {cr['yieldUom']}" if yld_val is not None else "—"
        yr_tag = f" ({cr['latestYear']})" if cr.get("latestYear") else ""
        crop_rows_html += f"""
        <tr>
          <td>{esc(cr['cropName'])}{esc(yr_tag)}</td>
          <td class="r">{fmt_int(cr['harvestedAcres'])}</td>
          <td class="r">{esc(yld_str)}</td>
          <td class="r"><strong>{fmt_int(cr['productionTonnes'])}</strong></td>
        </tr>
        """
    if not crop_rows_html:
        crop_rows_html = '<tr><td colspan="4" style="color:#64748b;">Field crop county series not published separately for this urban area.</td></tr>'

    twp_section_html = ""
    townships = p.get("townships", [])
    if townships:
        twp_rows = ""
        for t in townships:
            gr = fmt_curr(t["grossReceipts2020"]) if t["grossReceipts2020"] is not None else "x"
            twp_rows += f"""
            <tr>
              <td><strong>{esc(t['name'])}</strong></td>
              <td class="r">{fmt_int(t['farms2021'], 'x')}</td>
              <td class="r">{fmt_int(t['farmlandAcres2021'], 'x')}</td>
              <td class="r">{gr}</td>
              <td class="r">{fmt_curr(t['farmlandTax2024'])}</td>
              <td class="r">{fmt_pct(t['broadband50_10Pct'])}</td>
              <td class="r">{fmt_int(t['agrifoodBiz2023'])}</td>
            </tr>
            """
        twp_section_html = f"""
        <div class="section">
          <h2>Constituent Townships / Municipalities Side-by-Side ({len(townships)})</h2>
          <table>
            <thead>
              <tr>
                <th>Township / Subdivision</th>
                <th class="r">Farms (2021)</th>
                <th class="r">Farmland (ac)</th>
                <th class="r">Gross Receipts (2020)</th>
                <th class="r">Farmland Tax (2024)</th>
                <th class="r">50/10 Broadband</th>
                <th class="r">Agri-Food Biz (2023)</th>
              </tr>
            </thead>
            <tbody>{twp_rows}</tbody>
          </table>
        </div>
        """

    rank_str = f"Rank #{es['farmsRank']} of {es['farmsRankOutOf']} • " if es.get("farmsRank") else ""
    unmapped_lbl = "Urban / Unmapped" if p.get("code") == "3520" else "Unmapped Shield"
    prime_str = f"{fmt_int(es['primeSoilClass1To3Acres'])} ac ({fmt_pct(es['primeSoilSharePct'])})" if es.get("primeSoilClass1To3Acres") is not None else unmapped_lbl

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{ font-family: Roboto, Arial, 'Helvetica Neue', sans-serif; color: #1E293B; font-size: 9.8px; line-height: 1.35; }}
  .banner {{ border-bottom: 2.5px solid #D7182A; padding-bottom: 8px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; gap: 14px; }}
  .eyebrow {{ font-family: Montserrat, Arial, sans-serif; font-size: 8.8px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; color: #D7182A; }}
  h1 {{ font-family: Montserrat, Arial, sans-serif; font-size: 18px; font-weight: 800; color: #334B58; margin: 2px 0; }}
  .sub {{ font-size: 10px; color: #475569; }}
  .brand-right {{ display: flex; flex-direction: column; align-items: flex-end; gap: 3px; flex-shrink: 0; }}
  .brand-logo svg {{ height: 30px; width: auto; display: block; }}
  .meta {{ text-align: right; font-size: 8.5px; color: #475569; font-weight: 600; }}
  .footnote {{ background: #FDF3E1; border: 1px solid #ECA842; border-radius: 4px; padding: 6px 8px; margin-bottom: 10px; font-size: 9px; color: #78350F; }}
  .kpi-grid {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-bottom: 10px; }}
  .kpi {{ border: 1px solid #D6CFC7; border-top: 2.5px solid #334B58; border-radius: 4px; padding: 6px 8px; background: #FAF8F5; }}
  .kpi-accent {{ border-top-color: #D7182A; }}
  .kpi-lbl {{ font-family: Montserrat, Arial, sans-serif; font-size: 8.2px; font-weight: 800; text-transform: uppercase; color: #475569; letter-spacing: 0.02em; }}
  .kpi-val {{ font-family: Montserrat, Arial, sans-serif; font-size: 13.8px; font-weight: 800; color: #334B58; margin: 1.5px 0; }}
  .kpi-sub {{ font-size: 8.6px; color: #334155; }}
  .two-col {{ display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 10px; }}
  h2 {{ font-family: Montserrat, Arial, sans-serif; font-size: 9.2px; font-weight: 800; text-transform: uppercase; color: #334B58; margin-bottom: 4px; letter-spacing: 0.03em; border-left: 3px solid #D7182A; padding-left: 5px; }}
  table {{ width: 100%; border-collapse: collapse; font-size: 9px; }}
  th {{ text-align: left; border-bottom: 1.5px solid #334B58; padding: 3.5px 4px; font-weight: 700; color: #1E293B; background: #EDE6DE; }}
  td {{ border-bottom: 1px solid #E5E0D8; padding: 2.8px 4px; }}
  .r {{ text-align: right; }}
  .muted {{ color: #64748B; font-weight: 400; font-size: 8.2px; }}
  .section {{ margin-bottom: 10px; }}
  .sources {{ margin-top: 8px; padding-top: 5px; border-top: 1px solid #D6CFC7; font-size: 8px; color: #475569; line-height: 1.35; }}
  .ofa-contact-bar {{ margin-top: 8px; padding-top: 6px; border-top: 1px solid #D7182A; display: flex; justify-content: space-between; align-items: center; font-size: 8.8px; font-weight: 700; color: #000000; page-break-inside: avoid; }}
  .ofa-contact-tagline {{ font-family: Montserrat, Arial, sans-serif; color: #D7182A; font-weight: 800; }}
  thead {{ display: table-header-group; }}
  tr {{ page-break-inside: avoid; }}
</style>
</head>
<body>
  <div class="banner">
    <div>
      <div class="eyebrow">Ontario Federation of Agriculture • County &amp; Zone Profiles 2.0 Fact Sheet</div>
      <h1>{esc(p['name'])}</h1>
      <div class="sub">Federation(s): <strong>{esc(feds)}</strong> • {esc(p['zoneName'])}</div>
    </div>
    <div class="brand-right">
      <div class="brand-logo">{OFA_LOGO_SVG_INLINE}</div>
      <div class="meta">Reference Vintages: 2006–2025</div>
    </div>
  </div>

  {fn_block}

  <div class="kpi-grid">
    <div class="kpi kpi-accent">
      <div class="kpi-lbl">Census Farms (2021)</div>
      <div class="kpi-val">{fmt_int(es['farms2021'])}</div>
      <div class="kpi-sub">{fmt_pct(es['farmsChangePct'], 1, True)} vs 2016 • {rank_str}{fmt_pct(es['farmsOntSharePct'], 2)} ON</div>
    </div>
    <div class="kpi">
      <div class="kpi-lbl">Farmland &amp; Cropland</div>
      <div class="kpi-val">{fmt_int(es['farmlandAcres2021'])} ac</div>
      <div class="kpi-sub">Cropland: {fmt_int(es['croplandAcres2021'])} ac ({fmt_pct(es['croplandShareOfFarmlandPct'])})</div>
    </div>
    <div class="kpi kpi-accent">
      <div class="kpi-lbl">Census Gross Receipts (2020)</div>
      <div class="kpi-val">{fmt_curr(es['censusGrossReceipts2020'])}</div>
      <div class="kpi-sub">Net Margin: {fmt_pct(es['censusNetMarginPct2020'])} • Avg {fmt_curr(es['avgReceiptsPerFarm2020'])}/farm</div>
    </div>
    <div class="kpi">
      <div class="kpi-lbl">OMAFA Farm Cash Receipts (24)</div>
      <div class="kpi-val">{fmt_curr(es['omafaFcr2024'])}</div>
      <div class="kpi-sub">2025 Prelim: {fmt_curr(es['omafaFcr2025'])} ({fmt_pct(es['omafaFcrOntSharePct2024'], 2)} ON)</div>
    </div>
    <div class="kpi">
      <div class="kpi-lbl">Farmland Tax (FIR {es['firYear']})</div>
      <div class="kpi-val">{fmt_curr(es['farmlandTotalTaxDollars'])}</div>
      <div class="kpi-sub">CVA: {fmt_curr(es['farmlandCvaDollars'])} ({fmt_pct(es['farmlandShareOfTotalTaxPct'], 2)} of levy)</div>
    </div>
    <div class="kpi">
      <div class="kpi-lbl">CLI Prime Soil &amp; Greenbelt</div>
      <div class="kpi-val">{prime_str}</div>
      <div class="kpi-sub">Greenbelt: {fmt_int(es['greenbeltAcres'])} ac ({fmt_pct(es['greenbeltShareLandPct'])})</div>
    </div>
    <div class="kpi">
      <div class="kpi-lbl">Rural Broadband (50/10 Mbps)</div>
      <div class="kpi-val">{fmt_pct(es['broadband50_10Pct'])}</div>
      <div class="kpi-sub">Wired: {fmt_pct(es['broadbandWired50_10Pct'])} • Underserved: {fmt_int(es['broadbandUnderservedHouseholds'])} HHs</div>
    </div>
    <div class="kpi">
      <div class="kpi-lbl">Agri-Food Biz &amp; Day Jobs</div>
      <div class="kpi-val">{fmt_int(es['agrifoodBizLocations2023'])} biz</div>
      <div class="kpi-sub">Day Jobs: {fmt_int(es['agrifoodJobsDay2021'])} ({fmt_pct(es['agrifoodShareOfDayJobsPct2021'])}) • Ops: {fmt_int(es['totalOperators2021'])}</div>
    </div>
  </div>

  <div class="two-col">
    <div>
      <h2>Top Commodities by 2024 OMAFA Farm Cash Receipts</h2>
      <table>
        <thead>
          <tr><th>Commodity</th><th class="r">2024 ($)</th><th class="r">% Local</th><th class="r">% ON</th></tr>
        </thead>
        <tbody>{comm_rows_html}</tbody>
      </table>
    </div>
    <div>
      <h2>Major Field Crops (OMAFA Area, Yield &amp; Tonnes)</h2>
      <table>
        <thead>
          <tr><th>Field Crop</th><th class="r">Harvested (ac)</th><th class="r">Yield</th><th class="r">Tonnes</th></tr>
        </thead>
        <tbody>{crop_rows_html}</tbody>
      </table>
    </div>
  </div>

  {twp_section_html}

  <div class="sources">
    <strong>Sources:</strong> Statistics Canada Census of Agriculture (2006–2021, incl. Table 32-10-0380-01), Census of Population Place-of-Work &amp; Residence (2011–2021), Canadian Business Counts (Dec 2016–2023); OMAFA County Farm Cash Receipts &amp; Field Crop Series (2011–2025); MMAH Municipal Financial Information Return Schedule 26A (2021–2024); Land Information Ontario (LIO) Soil Survey Complex CLI Class 1–3 (share of rated soil) &amp; Greenbelt Outer Boundary; ISED National Broadband Data (2021 PHH).
  </div>
  <div class="ofa-contact-bar">
    <div><strong>ofa.on.ca</strong> &nbsp;//&nbsp; Tel: 519-821-8883 / 1-800-668-3276</div>
    <div class="ofa-contact-tagline">Farms and Food Forever.</div>
  </div>
</body>
</html>"""


def main() -> None:
    # Clean any stray test PDFs in OUT_BASE
    for stray in OUT_BASE.glob("OFA_FactSheet_*.pdf"):
        stray.unlink(missing_ok=True)

    PDF_DIR.mkdir(parents=True, exist_ok=True)
    master = json.loads(MASTER_JSON.read_text(encoding="utf-8"))
    profiles = list(master["profiles"].values())
    print(f"Rendering {len(profiles)} OFA Profile 2.0 PDF Fact Sheets in {PDF_DIR}...")

    generated_files: list[Path] = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        page = browser.new_page()
        for p in profiles:
            pdf_name = p["excelFilename"].replace(".xlsx", ".pdf")
            pdf_path = PDF_DIR / pdf_name
            page.set_content(render_profile_html(p), wait_until="load")
            page.pdf(
                path=str(pdf_path),
                format="Letter",
                print_background=True,
                margin={"top": "0.35in", "bottom": "0.35in", "left": "0.35in", "right": "0.35in"},
            )
            generated_files.append(pdf_path)
        browser.close()

    zip_path = OUT_BASE / "OFA_County_and_Zone_Profiles_2_0_All_65_FactSheets_PDF.zip"
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for fp in sorted(generated_files):
            zf.write(fp, arcname=fp.name)

    avg_kb = sum(fp.stat().st_size for fp in generated_files) / len(generated_files) / 1024
    print(f"Generated {len(generated_files)} PDF Fact Sheets (avg {avg_kb:.1f} KB) and {zip_path.name} ({zip_path.stat().st_size/1024/1024:.2f} MB)")


if __name__ == "__main__":
    main()
