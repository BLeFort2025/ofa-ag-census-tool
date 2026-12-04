import React, { useMemo, useState } from 'react';
import { AgCensusDataset, AgScoreSlot, GeoLevel, GeographyNode } from '../../types/census';
import {
  MTM_PALETTES,
  cleanCategoryLabel,
  computeAgScoreExclusionSummary,
  computeAgScoreRanking,
  downloadCsvFile,
  escapeHtml,
  formatCleanDecimal,
  formatCleanPct,
  formatDelta,
  formatMetricValue,
  formatVisualLabel,
  getCharMap,
  getGeoById,
  resolveAppAssetUrl
} from '../../utils/analytics';
import { MultiGeographyScopeSlicer } from '../GeographySlicer';
import { InteractiveAgMap, MapItemPoint } from '../InteractiveAgMap';
import { ArrowUpDown, Download, Printer, RotateCcw, Sparkles } from 'lucide-react';

function parseNumInput(raw: string, fallback: number): number {
  if (raw.trim() === '' || raw === '-') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

interface AgScoreModuleProps {
  dataset: AgCensusDataset;
  onOpenGeoLocator: () => void;
  onSelectGeoForSnapshot: (geo: GeographyNode) => void;
}

interface OfaPreset {
  id: string;
  name: string;
  description: string;
  slots: AgScoreSlot[];
}

const OFA_POLICY_PRESETS: OfaPreset[] = [
  {
    id: 'agtech_commercial',
    name: 'Commercial Scale & Precision Ag Readiness',
    description:
      'Ranks counties/regions by high-revenue commercial operations ($500k+), Auto-Steer guidance adoption, GIS mapping, and Soil Sample testing.',
    slots: [
      { slotIndex: 1, characteristicId: 'tech_autosteer', weight: 1.0, minPct: 0, maxPct: 100 },
      { slotIndex: 2, characteristicId: 'rev_500k_plus', weight: 0.8, minPct: 0, maxPct: 100 },
      { slotIndex: 3, characteristicId: 'tech_soil_test', weight: 0.8, minPct: 0, maxPct: 100 },
      { slotIndex: 4, characteristicId: 'tech_gis', weight: 0.6, minPct: 0, maxPct: 100 }
    ]
  },
  {
    id: 'bmp_stewardship',
    name: 'Soil Stewardship & Climate BMP Leadership',
    description:
      'Combines No-Till seeding share, Winter Cover Crops adoption, Shelterbelts/Windbreaks, and On-Farm Solar/Renewable Energy.',
    slots: [
      { slotIndex: 1, characteristicId: 'till_notill_acres', weight: 1.0, minPct: 0, maxPct: 100 },
      { slotIndex: 2, characteristicId: 'bmp_cover_crops_farms', weight: 1.0, minPct: 0, maxPct: 100 },
      { slotIndex: 3, characteristicId: 'bmp_windbreaks_farms', weight: 0.7, minPct: 0, maxPct: 100 },
      { slotIndex: 4, characteristicId: 'energy_total_farms', weight: 0.7, minPct: 0, maxPct: 100 }
    ]
  },
  {
    id: 'succession_renewal',
    name: 'Generational Renewal & Young Farmer Vitality',
    description:
      'Highlights regions with strong Young Operator (<35 yrs) representation, Written Succession Plans, Family Corporations, and Direct Sales.',
    slots: [
      { slotIndex: 1, characteristicId: 'op_age_under_35', weight: 1.0, minPct: 0, maxPct: 100 },
      { slotIndex: 2, characteristicId: 'succ_written', weight: 1.0, minPct: 0, maxPct: 100 },
      { slotIndex: 3, characteristicId: 'op_family_corp', weight: 0.7, minPct: 0, maxPct: 100 },
      { slotIndex: 4, characteristicId: 'ds_total_farms', weight: 0.6, minPct: 0, maxPct: 100 }
    ]
  },
  {
    id: 'farmland_pressure',
    name: 'Farmland Capital Intensity & Tenure Pressure',
    description:
      'Identifies counties facing high Land & Building values ($/Acre), high Rented Farmland dependency, and high $3.5M+ Capital thresholds.',
    slots: [
      { slotIndex: 1, characteristicId: 'land_bldg_value_per_acre', weight: 1.0, minPct: 0, maxPct: 100 },
      { slotIndex: 2, characteristicId: 'tenure_rented_acres', weight: 0.9, minPct: 0, maxPct: 100 },
      { slotIndex: 3, characteristicId: 'cap_3_5m_plus', weight: 0.8, minPct: 0, maxPct: 100 },
      { slotIndex: 4, characteristicId: 'land_crops_acres', weight: 0.6, minPct: 0, maxPct: 100 }
    ]
  }
];

function getScoreBandColor(score: number): string {
  if (score >= 90) return MTM_PALETTES.agscore.band90_100;
  if (score >= 70) return MTM_PALETTES.agscore.band70_90;
  if (score >= 50) return MTM_PALETTES.agscore.band50_70;
  return MTM_PALETTES.agscore.band0_50;
}

export const AgScoreModule: React.FC<AgScoreModuleProps> = ({
  dataset,
  onOpenGeoLocator,
  onSelectGeoForSnapshot
}) => {
  const [selectedLevel, setSelectedLevel] = useState<GeoLevel>('Counties / Census Divisions (CD)');
  const [selectedProvince, setSelectedProvince] = useState<string>('35'); // Default Ontario
  const [selectedCarId, setSelectedCarId] = useState<string>('ALL');

  // Global pre-filters (matching MTM CanadaScore Filters card)
  const [minFarms, setMinFarms] = useState<number>(20);
  const [maxFarms, setMaxFarms] = useState<number>(250000);
  const [minGrowthPct, setMinGrowthPct] = useState<number>(-100);
  const [minAvgRev, setMinAvgRev] = useState<number>(0);
  const [maxAvgRev, setMaxAvgRev] = useState<number>(10000000);

  // 4 Characteristic Slots matching MTM CanadaScore
  const [slots, setSlots] = useState<AgScoreSlot[]>(OFA_POLICY_PRESETS[0].slots);
  const [activePresetId, setActivePresetId] = useState<string>(OFA_POLICY_PRESETS[0].id);
  const [focusedGeoId, setFocusedGeoId] = useState<string | null>(null);
  const [showAdvancedControls, setShowAdvancedControls] = useState<boolean>(false);

  const categories = useMemo(() => {
    const s = new Set<string>();
    dataset.characteristics.forEach((c) => s.add(c.category));
    return Array.from(s);
  }, [dataset.characteristics]);

  const charMap = useMemo(() => getCharMap(dataset), [dataset]);

  const scopedGeos = useMemo(() => {
    return dataset.geographies.filter((g) => {
      if (g.level !== selectedLevel) return false;
      if (selectedProvince !== 'ALL' && g.provinceCode !== selectedProvince) return false;
      if (selectedCarId !== 'ALL') {
        if (selectedLevel === 'Counties / Census Divisions (CD)') {
          return g.parentId === selectedCarId;
        }
        if (selectedLevel === 'Townships / Subdivisions (CCS)') {
          const parentCd = getGeoById(dataset, g.parentId);
          return parentCd?.parentId === selectedCarId;
        }
      }
      return true;
    });
  }, [dataset, selectedLevel, selectedProvince, selectedCarId]);

  const scoredRows = useMemo(() => {
    return computeAgScoreRanking(
      dataset,
      scopedGeos,
      slots,
      minFarms,
      maxFarms,
      minGrowthPct,
      minAvgRev,
      maxAvgRev
    );
  }, [dataset, scopedGeos, slots, minFarms, maxFarms, minGrowthPct, minAvgRev, maxAvgRev]);

  const exclusionSummary = useMemo(() => {
    return computeAgScoreExclusionSummary(
      dataset,
      scopedGeos,
      slots,
      minFarms,
      maxFarms,
      minGrowthPct,
      minAvgRev,
      maxAvgRev
    );
  }, [dataset, scopedGeos, slots, minFarms, maxFarms, minGrowthPct, minAvgRev, maxAvgRev]);

  const mapItems: MapItemPoint[] = useMemo(() => {
    return scoredRows.map((row, idx) => {
      const slotBreakdownHtml = row.slotMetrics
        .map((sm) => {
          const slotObj = slots[sm.slotIndex - 1];
          const cMeta = charMap.get(slotObj?.characteristicId || '');
          if (!cMeta) return '';
          const invBadge = slotObj?.invert ? ' ↓' : '';
          const fmtMetric =
            sm.pctOrVal !== null
              ? cMeta.baseId
                ? formatCleanPct(sm.pctOrVal)
                : formatMetricValue(sm.pctOrVal, cMeta.unit, true)
              : '—';
          return `<div style="display:flex;justify-content:space-between;gap:8px;font-size:10px;color:#334155">
            <span>Char ${sm.slotIndex} (${escapeHtml(formatVisualLabel(cMeta.shortName))}${invBadge}):</span>
            <b>Score: ${sm.percentile.toFixed(0)}/100 (${escapeHtml(fmtMetric)})</b>
          </div>`;
        })
        .join('');

      const tooltipHtml = `<div style="font-family:Roboto,Arial,sans-serif;padding:5px 7px;min-width:210px">
        <div style="font-weight:800;color:#334B58;font-size:12px">#${idx + 1} ${escapeHtml(row.geo.cleanName)}</div>
        <div style="font-weight:800;color:${getScoreBandColor(row.compositeScore)};font-size:14px;margin:3px 0">
          AgScore: ${formatCleanDecimal(row.compositeScore, 1)} / 100
        </div>
        <div style="border-top:1px solid #E2E8F0;padding-top:4px;margin-top:3px">
          ${slotBreakdownHtml}
        </div>
      </div>`;

      return {
        geo: row.geo,
        value: row.compositeScore,
        color: getScoreBandColor(row.compositeScore),
        radius: 7.5,
        isSelected: row.geo.id === focusedGeoId,
        tooltipHtml
      };
    });
  }, [scoredRows, charMap, slots, focusedGeoId]);

  const updateSlot = (slotIndex: number, patch: Partial<AgScoreSlot>) => {
    setActivePresetId('custom');
    setSlots((prev) =>
      prev.map((s) => (s.slotIndex === slotIndex ? { ...s, ...patch } : s))
    );
  };

  const applyPreset = (preset: OfaPreset) => {
    setActivePresetId(preset.id);
    setSlots(preset.slots.map((s) => ({ ...s })));
  };

  const focusedGeo = useMemo(
    () => getGeoById(dataset, focusedGeoId) || null,
    [dataset, focusedGeoId]
  );

  const handleExportCsv = () => {
    const slotHeaders = slots.flatMap((s) => {
      const m = charMap.get(s.characteristicId);
      const label = m ? `${m.shortName}${s.invert ? ' (Inverted)' : ''}` : `Char ${s.slotIndex}`;
      return [`${label} — Value`, `${label} — Score (0-100)`];
    });
    const headers = [
      'Rank',
      'Geography',
      'Province',
      'OFA Federation',
      'Level',
      'DGUID',
      'Composite AgScore (0-100)',
      'Total Farms (2021)',
      'Farm Growth 2016-2021 (%)',
      'Avg Gross Revenue / Farm ($)',
      ...slotHeaders
    ];
    const rows = scoredRows.map((row, idx) => [
      idx + 1,
      row.geo.cleanName,
      row.geo.provinceName || '',
      row.geo.ofaFederation || '',
      row.geo.level,
      row.geo.dguid,
      row.compositeScore,
      row.totalFarms,
      row.farmGrowthPct ?? '',
      row.avgRevPerFarm !== null ? Math.round(row.avgRevPerFarm) : '',
      ...row.slotMetrics.flatMap((sm) => [
        sm.pctOrVal !== null ? Number(sm.pctOrVal.toFixed(2)) : '',
        sm.percentile
      ])
    ]);
    downloadCsvFile(`OFA_AgScore_${activePresetId}_${selectedProvince}.csv`, headers, rows);
  };

  const handlePrintScorecard = () => {
    const w = window.open('', '_blank', 'width=1150,height=850');
    if (!w) return;
    const logoUrl = escapeHtml(resolveAppAssetUrl('/ofa-logo-full.svg'));
    const slotCols = slots
      .map((s) => {
        const m = charMap.get(s.characteristicId);
        return `<th style="padding:6px 8px;text-align:right;border:1px solid #243640;">${escapeHtml(
          formatVisualLabel(m?.shortName || `Trait ${s.slotIndex}`)
        )}${s.invert ? ' ↓' : ''} (w=${s.weight})</th>`;
      })
      .join('');
    const bodyRows = scoredRows
      .slice(0, 100)
      .map((row, idx) => {
        const d = formatDelta(row.farmGrowthPct);
        const cells = row.slotMetrics
          .map((sm) => {
            const cMeta = charMap.get(slots[sm.slotIndex - 1]?.characteristicId || '');
            const valStr =
              sm.pctOrVal !== null
                ? cMeta?.baseId
                  ? formatCleanPct(sm.pctOrVal)
                  : formatMetricValue(sm.pctOrVal, cMeta?.unit || 'FARMS', true)
                : '—';
            return `<td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:right;"><b>${escapeHtml(
              valStr
            )}</b><div style="font-size:9px;color:#64748B;">${sm.percentile.toFixed(0)}/100</div></td>`;
          })
          .join('');
        return `<tr>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;font-family:monospace;">#${idx + 1}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;font-weight:700;color:#334B58;">${escapeHtml(
            row.geo.cleanName
          )}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:right;">${row.totalFarms.toLocaleString()}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:right;">${escapeHtml(d.text)}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:right;">${escapeHtml(
            formatMetricValue(row.avgRevPerFarm, 'DOLLARS', true)
          )}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:center;font-weight:800;color:#FFFFFF;background:${getScoreBandColor(
            row.compositeScore
          )};">${escapeHtml(formatCleanDecimal(row.compositeScore, 1))}</td>
          ${cells}
        </tr>`;
      })
      .join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>OFA Custom County Scorecard</title>
      <style>@page{size:landscape;margin:10mm;}body{font-family:Arial,Roboto,sans-serif;color:#0F172A;margin:0;padding:16px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}table{width:100%;border-collapse:collapse;font-size:11px;}thead{display:table-header-group;}tr,td,th{page-break-inside:avoid!important;}@media print{.no-print-bar{display:none!important;}body{padding:0;}}</style>
      </head><body>
      <div class="no-print-bar" style="background:#334B58;border-bottom:3px solid #D7182A;color:#FFF;padding:10px 16px;border-radius:6px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
        <strong>OFA Custom County Scorecard — Printable Report Ready</strong>
        <button onclick="window.print()" style="background:#D7182A;color:#FFF;border:none;padding:7px 14px;border-radius:4px;font-weight:700;cursor:pointer;">Print / Save as PDF</button>
      </div>
      <div style="border-bottom:3px solid #D7182A;padding-bottom:8px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <h1 style="margin:0 0 3px 0;font-size:18px;color:#334B58;">OFA MULTI-TRAIT SCORECARD (${scoredRows.length} of ${exclusionSummary.totalCandidates} Geographies Scored)</h1>
          <div style="font-size:11px;color:#475569;">Level: ${escapeHtml(selectedLevel)} • Source: Statistics Canada 2021 &amp; 2016 Census of Agriculture</div>
        </div>
        <img src="${logoUrl}" alt="Ontario Federation of Agriculture" style="height:28px;width:auto;" />
      </div>
      <table><thead><tr style="background:#334B58;color:#FFF;">
        <th style="padding:6px 8px;text-align:left;">Rank</th>
        <th style="padding:6px 8px;text-align:left;">Geography</th>
        <th style="padding:6px 8px;text-align:right;">Farms</th>
        <th style="padding:6px 8px;text-align:right;">Growth</th>
        <th style="padding:6px 8px;text-align:right;">Avg Rev</th>
        <th style="padding:6px 8px;text-align:center;">Score</th>
        ${slotCols}
      </tr></thead><tbody>${bodyRows}</tbody></table>
      <div style="margin-top:10px;padding-top:6px;border-top:1px solid #D7182A;font-size:9.5px;font-weight:700;color:#000000;display:flex;justify-content:space-between;align-items:center;">
        <span><strong>ofa.on.ca</strong> &nbsp;//&nbsp; Tel: 519-821-8883 / 1-800-668-3276</span>
        <span style="color:#D7182A;font-weight:800;">Farms and Food Forever.</span>
      </div>
      <script>setTimeout(()=>window.print(),350);</script></body></html>`;
    w.document.open();
    w.document.write(html);
    w.document.close();
  };

  const activePresetObj = OFA_POLICY_PRESETS.find((p) => p.id === activePresetId);
  const topScored = scoredRows[0];
  const agscoreHeadline = topScored
    ? `${topScored.geo.cleanName} leads ${
        activePresetObj ? activePresetObj.name.toLowerCase() : 'custom composite index'
      } at ${formatCleanDecimal(topScored.compositeScore, 1)} of 100`
    : 'Multi-factor standardized composite index across 2021 Census benchmarks';

  return (
    <div className="flex flex-col gap-2.5 min-h-full">
      {/* Top Bar: Declarative Claim Headline + 1-Click OFA Policy Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3.5 py-2 rounded-md border border-slate-200/90 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[15px] font-extrabold tracking-tight text-[#1E293B]">
              {agscoreHeadline}
            </h1>
            <span className="rounded bg-[#FEF2F2] px-2 py-0.5 text-[10.5px] font-bold text-[#D7182A]">
              0–100 Overall Scorecard
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            Combines up to 4 farm traits into a single 0–100 peer score across {scoredRows.length}{' '}
            qualifying areas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-[#D7182A]" />
            Ready-Made Scorecards:
          </span>
          {OFA_POLICY_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              title={p.description}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition cursor-pointer ${
                activePresetId === p.id
                  ? 'bg-[#334B58] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {p.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowAdvancedControls((prev) => !prev)}
            className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition cursor-pointer ${
              showAdvancedControls
                ? 'bg-[#EDE6DE] text-[#334B58] border-[#334B58]/40 font-bold'
                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
            }`}
            title="Show or hide exact decimal weights and minimum/maximum farm cutoff filters"
          >
            {showAdvancedControls ? 'Hide Advanced Cutoffs' : '⚙️ Advanced Cutoffs'}
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-2.5 flex-1">
        {/* LEFT COLUMN (3 cols): Geography Slicer + How Scores Work / Optional Advanced Filters */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-2.5">
          <MultiGeographyScopeSlicer
            title="Geography"
            geographies={dataset.geographies}
            selectedLevel={selectedLevel}
            onChangeLevel={setSelectedLevel}
            selectedProvince={selectedProvince}
            onChangeProvince={setSelectedProvince}
            selectedParentCarId={selectedCarId}
            onChangeParentCarId={setSelectedCarId}
            onOpenGeoLocator={onOpenGeoLocator}
            matchingCount={scoredRows.length}
          />

          <div className="rounded-md bg-white p-3 shadow-xs border border-slate-200/90 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#334B58]">
                  {showAdvancedControls ? 'Area Eligibility Cutoffs' : 'How This Scorecard Works'}
                </h3>
                {showAdvancedControls && (
                  <button
                    type="button"
                    onClick={() => {
                      setMinFarms(20);
                      setMaxFarms(250000);
                      setMinGrowthPct(-100);
                      setMinAvgRev(0);
                      setMaxAvgRev(10000000);
                    }}
                    title="Reset Eligibility Cutoffs"
                    className="text-slate-400 hover:text-[#334B58] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {showAdvancedControls ? (
                <div className="space-y-2.5 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Total Census Farms (Min / Max)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="number"
                        value={minFarms}
                        onChange={(e) => setMinFarms(Math.max(0, parseNumInput(e.target.value, 0)))}
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                      <input
                        type="number"
                        value={maxFarms}
                        onChange={(e) =>
                          setMaxFarms(Math.max(0, parseNumInput(e.target.value, 250000)))
                        }
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Farm Count Change 2016–2021: At least (%)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        value={minGrowthPct}
                        onChange={(e) => setMinGrowthPct(parseNumInput(e.target.value, -100))}
                        className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                      <span className="text-slate-500 font-bold">%</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Avg Gross Revenue / Farm ($)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="number"
                        value={minAvgRev}
                        onChange={(e) => setMinAvgRev(Math.max(0, parseNumInput(e.target.value, 0)))}
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                      <input
                        type="number"
                        value={maxAvgRev}
                        onChange={(e) =>
                          setMaxAvgRev(Math.max(0, parseNumInput(e.target.value, 10000000)))
                        }
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-[11px] text-slate-600 leading-relaxed">
                  <p>
                    <strong>1. Pick up to 4 farm traits</strong> across the top cards (or click a
                    ready-made OFA Scorecard above).
                  </p>
                  <p>
                    <strong>2. Set priority</strong> (<em>Off, Low, Med, High</em>) for each trait.
                  </p>
                  <p>
                    <strong>3. Read the 0–100 Score:</strong> A score of <strong>90+</strong> means
                    an area ranks near the top of its peer group across your chosen traits;{' '}
                    <strong>50</strong> is right at the peer average.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAdvancedControls(true)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#334B58] underline hover:text-[#D7182A] cursor-pointer"
                  >
                    <span>Need min/max farm cutoffs or exact decimal weights?</span>
                  </button>
                </div>
              )}
            </div>

            <div className="mt-2 rounded bg-[#F8FAFC] p-2 border border-slate-100 text-[10.5px] text-slate-500">
              <strong>Methodology:</strong> Excludes micro-areas under {minFarms.toLocaleString()}{' '}
              farms, standardizes each trait across the {scoredRows.length} peer areas (Z-score
              normal percentile 0–100), and weights them by your priority settings.
            </div>
          </div>
        </div>

        {/* RIGHT 9 COLUMNS: Top (4 Trait Cards) + Bottom (Map + Scorecard Table) */}
        <div className="col-span-12 lg:col-span-9 flex flex-col gap-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
            {slots.map((slot) => {
              const totalWeight = slots.reduce((acc, s) => acc + s.weight, 0) || 1;
              const normWeightPct = formatCleanDecimal((slot.weight / totalWeight) * 100, 0);
              const priorityLevels: Array<{ label: string; w: number }> = [
                { label: 'Off', w: 0 },
                { label: 'Low', w: 0.4 },
                { label: 'Med', w: 0.7 },
                { label: 'High', w: 1.0 }
              ];

              return (
                <div
                  key={slot.slotIndex}
                  className="rounded-md bg-white p-2.5 shadow-xs border border-slate-200/90 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#334B58]">
                        Trait {slot.slotIndex}{' '}
                        <span className="font-semibold text-[#D7182A]">({normWeightPct}%)</span>
                      </h3>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateSlot(slot.slotIndex, { invert: !slot.invert })
                          }
                          title={
                            slot.invert
                              ? 'Lower values score higher (click to switch so Higher = Higher score)'
                              : 'Higher values score higher (click to flip so Lower = Higher score)'
                          }
                          className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold border transition cursor-pointer ${
                            slot.invert
                              ? 'bg-[#FEF2F2] text-[#D7182A] border-[#D7182A]/35'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <ArrowUpDown className="w-2.5 h-2.5" />
                          <span>{slot.invert ? '↓ Lower=Best' : '↑ Higher=Best'}</span>
                        </button>
                      </div>
                    </div>

                    <select
                      value={slot.characteristicId}
                      onChange={(e) =>
                        updateSlot(slot.slotIndex, { characteristicId: e.target.value })
                      }
                      className="w-full rounded border border-slate-300 bg-[#F8FAFC] px-2 py-1.5 text-xs font-semibold text-[#334B58] mb-2"
                    >
                      {categories.map((cat) => (
                        <optgroup key={cat} label={cleanCategoryLabel(cat)}>
                          {dataset.characteristics
                            .filter((c) => c.category === cat)
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {formatVisualLabel(c.shortName)}
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div className="pt-1.5 border-t border-slate-100">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                      <span className="font-semibold">Priority Weight:</span>
                      <span>{normWeightPct}% of score</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {priorityLevels.map((pl) => {
                        const isClosest =
                          pl.w === 0
                            ? slot.weight === 0
                            : slot.weight > 0 && Math.abs(slot.weight - pl.w) < 0.16;
                        return (
                          <button
                            key={pl.label}
                            type="button"
                            onClick={() => updateSlot(slot.slotIndex, { weight: pl.w })}
                            className={`py-1 rounded text-[10.5px] font-bold transition cursor-pointer border ${
                              isClosest
                                ? 'bg-[#334B58] text-white border-[#334B58]'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {pl.label}
                          </button>
                        );
                      })}
                    </div>

                    {showAdvancedControls && (
                      <div className="grid grid-cols-3 gap-1.5 mt-2 pt-1.5 border-t border-slate-100 text-[10px]">
                        <div>
                          <label className="block font-semibold text-slate-500 mb-0.5">Exact W</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="1"
                            value={slot.weight}
                            onChange={(e) =>
                              updateSlot(slot.slotIndex, {
                                weight: Math.max(0, Math.min(1, parseNumInput(e.target.value, 0)))
                              })
                            }
                            className="w-full rounded border border-slate-300 px-1.5 py-0.5 text-xs font-bold text-[#334B58]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-500 mb-0.5">Min (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={slot.minPct}
                            onChange={(e) =>
                              updateSlot(slot.slotIndex, {
                                minPct: Math.max(0, Math.min(100, parseNumInput(e.target.value, 0)))
                              })
                            }
                            className="w-full rounded border border-slate-300 px-1.5 py-0.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-500 mb-0.5">Max (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={slot.maxPct}
                            onChange={(e) =>
                              updateSlot(slot.slotIndex, {
                                maxPct: Math.max(0, Math.min(100, parseNumInput(e.target.value, 100)))
                              })
                            }
                            className="w-full rounded border border-slate-300 px-1.5 py-0.5 text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Row: Scorecard Map (Left) + Ranked Table with Real Column Headers (Right) */}
          <div className="grid grid-cols-12 gap-2.5 flex-1">
            <div className="col-span-12 lg:col-span-5 rounded-md bg-white p-2.5 shadow-xs border border-slate-200/90 flex flex-col min-h-[340px]">
              <div className="flex items-center justify-between mb-1.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#334B58]">
                  Scorecard Map
                </h3>
                <span className="text-[10.5px] text-slate-500">Hover any area for trait details</span>
              </div>

              <div className="flex-1 min-h-0">
                <InteractiveAgMap
                  items={mapItems}
                  selectedGeoId={focusedGeoId}
                  focusGeo={focusedGeo}
                  onSelectGeo={(gid) => setFocusedGeoId(gid)}
                  legendElement={
                    <div className="flex items-center justify-between w-full text-[10px] font-semibold">
                      <span className="text-slate-600">Score (0–100):</span>
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1" title="Score under 50 (Below Average)">
                          <span className="w-3 h-2.5 rounded-xs bg-[#94A3B8]" /> Low (&lt;50)
                        </span>
                        <span className="flex items-center gap-1" title="Score 50 to 70 (Moderate)">
                          <span className="w-3 h-2.5 rounded-xs bg-[#ECA842]" /> Moderate (50–70)
                        </span>
                        <span className="flex items-center gap-1" title="Score 70 to 90 (Strong)">
                          <span className="w-3 h-2.5 rounded-xs bg-[#334B58]" /> Strong (70–90)
                        </span>
                        <span className="flex items-center gap-1" title="Score 90 to 100 (Top Leading Regions)">
                          <span className="w-3 h-2.5 rounded-xs bg-[#D7182A]" /> Leading (90–100)
                        </span>
                      </div>
                    </div>
                  }
                />
              </div>
            </div>

            {/* Multi-Trait Scorecard Table with Real Selected Trait Column Headers */}
            <div className="col-span-12 lg:col-span-7 rounded-md bg-white p-3 shadow-xs border border-slate-200/90 flex flex-col min-h-[340px] max-h-[540px]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#334B58]">
                    Ranked Areas ({scoredRows.length} of {exclusionSummary.totalCandidates} Scored)
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10.5px] text-slate-500">
                    <span>Published Census figure + peer score (0–100)</span>
                    {exclusionSummary.excludedWithheldSlots > 0 && (
                      <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800">
                        {exclusionSummary.excludedWithheldSlots} excluded due to StatCan withholding (&apos;x&apos;/&apos;F&apos;)
                      </span>
                    )}
                    {minFarms > 0 && (
                      <button
                        type="button"
                        onClick={() => setMinFarms(0)}
                        className="rounded bg-[#EDE6DE] hover:bg-[#E2D9CE] px-1.5 py-0.2 text-[10px] font-semibold text-[#334B58] cursor-pointer transition"
                        title="Click to include micro-areas with fewer than 20 farms"
                      >
                        Min {minFarms} farms ({exclusionSummary.excludedMinMaxFarms} omitted) ✕
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrintScorecard}
                    disabled={scoredRows.length === 0}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 px-2 py-1 text-[11px] font-bold text-[#334B58] cursor-pointer"
                    title="Print or Save Scorecard as PDF"
                  >
                    <Printer className="w-3 h-3 text-[#D7182A]" />
                    <span>Print / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={scoredRows.length === 0}
                    className="inline-flex items-center gap-1 rounded bg-[#334B58] hover:bg-[#243640] disabled:opacity-50 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                    title="Export Ranked Geographies & Trait Scores to Excel CSV"
                  >
                    <Download className="w-3 h-3 text-[#ECA842]" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto border border-slate-200 rounded">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-100 sticky top-0 text-[10px] text-slate-700 z-10">
                    <tr>
                      <th className="py-2 px-2">Geography</th>
                      <th className="py-2 px-1 text-right">Farms</th>
                      {showAdvancedControls && (
                        <>
                          <th className="py-2 px-1 text-right">Growth</th>
                          <th className="py-2 px-1 text-right">Avg Rev</th>
                        </>
                      )}
                      <th className="py-2 px-1.5 text-center bg-[#FEF2F2] font-bold text-[#D7182A]">
                        Score ▼
                      </th>
                      {slots.map((s) => {
                        const m = charMap.get(s.characteristicId);
                        const fullLabel = formatVisualLabel(m?.shortName || `Trait ${s.slotIndex}`);
                        const compactHeader = fullLabel
                          .replace('$500,000 and over', '$500K+ Sales')
                          .replace('Soil Sample Testing', 'Soil Testing')
                          .replace('GIS Field Mapping', 'GIS Mapping')
                          .replace('Written Succession Plan', 'Succession Plan');
                        return (
                          <th
                            key={s.slotIndex}
                            className="py-2 px-1.5 text-right"
                            title={`${fullLabel} (Weight: ${s.weight})`}
                          >
                            {compactHeader}
                          </th>
                        );
                      })}
                      <th className="py-2 px-1.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11px]">
                    {scoredRows.map((row, idx) => {
                      const d = formatDelta(row.farmGrowthPct);
                      const badgeColor = getScoreBandColor(row.compositeScore);
                      return (
                        <tr
                          key={row.geo.id}
                          onClick={() => setFocusedGeoId(row.geo.id)}
                          onDoubleClick={() => onSelectGeoForSnapshot(row.geo)}
                          className={`cursor-pointer transition ${
                            row.geo.id === focusedGeoId ? 'bg-[#FEF2F2]' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-1.5 px-2 font-semibold text-[#1E293B] max-w-[135px] truncate">
                            <span className="text-slate-400 font-mono mr-1">#{idx + 1}</span>
                            {row.geo.cleanName}
                          </td>
                          <td className="py-1.5 px-1 text-right font-medium text-slate-600">
                            {row.totalFarms.toLocaleString()}
                          </td>
                          {showAdvancedControls && (
                            <>
                              <td
                                className={`py-1.5 px-1 text-right font-semibold ${
                                  row.farmGrowthPct === null
                                    ? 'text-slate-300'
                                    : d.isPositive
                                    ? 'text-[#0F766E]'
                                    : 'text-[#B45309]'
                                }`}
                              >
                                {d.text}
                              </td>
                              <td className="py-1.5 px-1 text-right text-slate-600">
                                {formatMetricValue(row.avgRevPerFarm, 'DOLLARS', true)}
                              </td>
                            </>
                          )}
                          <td className="py-1.5 px-1.5 text-center bg-[#FEF2F2]/60">
                            <span
                              className="inline-block rounded px-1.5 py-0.5 text-white font-extrabold text-[11px]"
                              style={{ backgroundColor: badgeColor }}
                            >
                              {formatCleanDecimal(row.compositeScore, 1)}
                            </span>
                          </td>
                          {row.slotMetrics.map((sm) => {
                            const cMeta = charMap.get(
                              slots[sm.slotIndex - 1]?.characteristicId || ''
                            );
                            const displayMetric =
                              sm.pctOrVal !== null
                                ? cMeta?.baseId
                                  ? formatCleanPct(sm.pctOrVal)
                                  : formatMetricValue(sm.pctOrVal, cMeta?.unit || 'FARMS', true)
                                : '—';
                            return (
                              <td
                                key={sm.slotIndex}
                                className="py-1.5 px-1.5 text-right text-slate-700"
                              >
                                <div className="font-semibold">{displayMetric}</div>
                                <div className="text-[9px] text-slate-400">
                                  Score: {sm.percentile.toFixed(0)}/100
                                </div>
                              </td>
                            );
                          })}
                          <td className="py-1.5 px-1.5 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectGeoForSnapshot(row.geo);
                              }}
                              className="rounded bg-[#EDE6DE]/80 hover:bg-[#334B58] text-[#334B58] hover:text-white px-1.5 py-0.5 text-[9.5px] font-bold transition cursor-pointer whitespace-nowrap"
                              title={`Open ${row.geo.cleanName} in Overview`}
                            >
                              Overview →
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
