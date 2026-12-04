import React, { useEffect, useMemo, useState } from 'react';
import { AgCensusDataset, CharacteristicMeta, GeographyNode } from '../../types/census';
import {
  cleanCategoryLabel,
  cleanSubTopicLabel,
  downloadCsvFile,
  escapeHtml,
  formatCleanDecimal,
  formatCleanPct,
  formatDelta,
  formatMetricValue,
  formatVisualLabel,
  getObservation,
  getRawNumber,
  resolveAppAssetUrl
} from '../../utils/analytics';
import { SingleGeographySlicer } from '../GeographySlicer';
import { InteractiveAgMap } from '../InteractiveAgMap';
import {
  ArrowLeftRight,
  Compass,
  FileSpreadsheet,
  HelpCircle,
  Image as ImageIcon,
  MapPin,
  Printer,
  Sparkles,
  Trophy
} from 'lucide-react';

interface AgCompareModuleProps {
  dataset: AgCensusDataset;
  geoA: GeographyNode;
  geoB: GeographyNode;
  onSelectGeoA: (geo: GeographyNode) => void;
  onSelectGeoB: (geo: GeographyNode) => void;
  onOpenGeoLocator: () => void;
}

interface TraitAlignmentItem {
  meta: CharacteristicMeta;
  cleanName: string;
  val1: number;
  val2: number;
  formatted1: string;
  formatted2: string;
  zDiff: number;
  rawDiff: number;
}

function cleanTraitLabel(raw: string): string {
  return formatVisualLabel(raw);
}

function compactGeoName(raw: string): string {
  return raw.replace(/\s+and\s+/gi, ' & ').trim();
}

function fitCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const words = text.split(' ');
  let result = '';
  for (const w of words) {
    const candidate = result ? `${result} ${w}` : w;
    if (ctx.measureText(`${candidate}…`).width > maxWidth) {
      break;
    }
    result = candidate;
  }
  return result ? `${result}…` : text;
}

interface SimilarityPeerMatch {
  geo: GeographyNode;
  similarityPct: number;
  rmsZDistance: number;
  topSharedSummary: string;
  biggestDiffSummary: string;
}

interface SimilarityPairMatch {
  geoA: GeographyNode;
  geoB: GeographyNode;
  similarityPct: number;
  rmsZDistance: number;
  topSharedSummary: string;
  biggestDiffSummary: string;
}

export const AgCompareModule: React.FC<AgCompareModuleProps> = ({
  dataset,
  geoA,
  geoB,
  onSelectGeoA,
  onSelectGeoB,
  onOpenGeoLocator
}) => {
  const categories = useMemo(() => {
    const s = new Set<string>();
    dataset.characteristics.forEach((c) => s.add(c.category));
    return Array.from(s);
  }, [dataset.characteristics]);

  const [selectedCategory, setSelectedCategory] = useState<string>(
    categories[0] || '1. Farm Types & Industry (NAICS)'
  );
  const [selectedLayer2, setSelectedLayer2] = useState<string>('');
  const [metricMode, setMetricMode] = useState<'pct' | 'count'>('pct');
  const [sortBy, setSortBy] = useState<'id' | 'alpha' | 'geoA' | 'geoB'>('geoB');
  const [showMapModal, setShowMapModal] = useState<'A' | 'B' | null>(null);
  const [showBaseTooltip, setShowBaseTooltip] = useState<boolean>(false);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);

  // Similarity & Twin Finder state
  const [simScope, setSimScope] = useState<'province' | 'canada'>('province');
  const [simBasis, setSimBasis] = useState<'segment' | 'overall'>('segment');
  const [simMode, setSimMode] = useState<'matchA' | 'topPairs'>('matchA');

  const layer2Options = useMemo(() => {
    const s = new Set<string>();
    dataset.characteristics
      .filter(
        (c) => c.category === selectedCategory && c.layer1 === 'Characteristic Distribution'
      )
      .forEach((c) => s.add(c.layer2));
    return Array.from(s);
  }, [dataset.characteristics, selectedCategory]);

  useEffect(() => {
    if (layer2Options.length > 0 && !layer2Options.includes(selectedLayer2)) {
      setSelectedLayer2(layer2Options[0]);
    }
  }, [layer2Options, selectedLayer2]);

  // All empirical distribution rows (including rollup subtotals for CSV export)
  const allCompareRows = useMemo(() => {
    const chars = dataset.characteristics.filter(
      (c) =>
        c.category === selectedCategory &&
        c.layer1 === 'Characteristic Distribution' &&
        (!selectedLayer2 || c.layer2 === selectedLayer2)
    );

    const rows = chars.map((meta) => {
      const obsA = getObservation(dataset, geoA.id, meta);
      const obsB = getObservation(dataset, geoB.id, meta);
      const valA = metricMode === 'pct' ? obsA.pctOfBase : obsA.val2021;
      const valB = metricMode === 'pct' ? obsB.pctOfBase : obsB.val2021;

      // Only award leader dot when BOTH geographies are unsuppressed and strictly unequal
      const isMaxA = valA !== null && valB !== null && valA > valB;
      const isMaxB = valA !== null && valB !== null && valB > valA;

      return {
        meta,
        obsA,
        obsB,
        valA,
        valB,
        isMaxA,
        isMaxB
      };
    });

    rows.sort((a, b) => {
      if (sortBy === 'geoA') return (b.valA ?? -1) - (a.valA ?? -1);
      if (sortBy === 'geoB') return (b.valB ?? -1) - (a.valB ?? -1);
      if (sortBy === 'alpha') return a.meta.shortName.localeCompare(b.meta.shortName);
      return a.meta.codeId - b.meta.codeId;
    });

    return rows;
  }, [dataset, geoA.id, geoB.id, selectedCategory, selectedLayer2, metricMode, sortBy]);

  // Mutually exclusive / homogeneous visual butterfly rows (excluding rollup subtotals)
  const compareRows = useMemo(
    () => allCompareRows.filter((r) => !r.meta.isSubtotal),
    [allCompareRows]
  );

  const subtotalCompareRows = useMemo(
    () =>
      allCompareRows.filter(
        (r) => r.meta.isSubtotal && (r.obsA.val2021 !== null || r.obsB.val2021 !== null)
      ),
    [allCompareRows]
  );

  // Build standardized feature vectors across the active candidate pool for Similarity Matching
  const similarityEngine = useMemo(() => {
    // Candidate pool: same geographic level as Geography A, within province or across Canada
    // Require at least 15 census farms so tiny urban/unorganized 1-farm areas don't distort pairs
    const candidates = dataset.geographies.filter((g) => {
      if (g.level !== geoA.level) return false;
      if (simScope === 'province' && geoA.provinceCode && g.provinceCode !== geoA.provinceCode) {
        return false;
      }
      const farms = getRawNumber(dataset, g.id, 'total_farms', 0) || 0;
      return farms >= 15 || g.id === geoA.id || g.id === geoB.id;
    });

    // Characteristics used to evaluate similarity:
    // - 'segment': uses the active Compare By filter (excluding overlapping isSubtotal rollups)
    // - 'overall': uses mutually comparable Characteristic Distribution items across all 10 categories
    //   (excluding 6-digit NAICS duplicates of 4-digit NAICS and overlapping isSubtotal rollups) with equal category weighting
    const featureChars =
      simBasis === 'segment'
        ? dataset.characteristics.filter(
            (c) =>
              !c.isSubtotal &&
              c.category === selectedCategory &&
              c.layer1 === 'Characteristic Distribution' &&
              (!selectedLayer2 || c.layer2 === selectedLayer2)
          )
        : dataset.characteristics.filter(
            (c) =>
              !c.isSubtotal &&
              c.layer1 === 'Characteristic Distribution' &&
              c.layer2 !== 'Detailed Farm Types (6-Digit NAICS)'
          );

    if (candidates.length < 2 || featureChars.length === 0) {
      return {
        candidates,
        topMatchesForA: [] as SimilarityPeerMatch[],
        topPairsInScope: [] as SimilarityPairMatch[],
        currentPairSimilarityPct: null as number | null,
        currentPairSharedTraits: [] as TraitAlignmentItem[],
        currentPairDifferences: [] as TraitAlignmentItem[]
      };
    }

    // Extract raw feature matrix [candidateIdx][featureIdx], preserving null for 'x' / 'F' cells
    const numC = candidates.length;
    const numF = featureChars.length;
    const rawMatrix: Array<Array<number | null>> = Array.from({ length: numC }, () =>
      new Array<number | null>(numF).fill(null)
    );

    for (let ci = 0; ci < numC; ci++) {
      const g = candidates[ci];
      for (let fi = 0; fi < numF; fi++) {
        const meta = featureChars[fi];
        const obs = getObservation(dataset, g.id, meta);
        const val = metricMode === 'pct' ? obs.pctOfBase : obs.val2021;
        if (val !== null && !Number.isNaN(val)) {
          rawMatrix[ci][fi] = val;
        } else if (obs.status === 'NA') {
          rawMatrix[ci][fi] = 0;
        } else {
          rawMatrix[ci][fi] = null;
        }
      }
    }

    // Compute mean and standard deviation per feature strictly across unsuppressed candidates
    const means = new Array(numF).fill(0);
    const stdDevs = new Array(numF).fill(1);
    for (let fi = 0; fi < numF; fi++) {
      let sum = 0;
      let count = 0;
      for (let ci = 0; ci < numC; ci++) {
        const v = rawMatrix[ci][fi];
        if (v !== null) {
          sum += v;
          count++;
        }
      }
      const mean = count > 0 ? sum / count : 0;
      means[fi] = mean;
      let sq = 0;
      for (let ci = 0; ci < numC; ci++) {
        const v = rawMatrix[ci][fi];
        if (v !== null) {
          const diff = v - mean;
          sq += diff * diff;
        }
      }
      const sd = Math.sqrt(sq / Math.max(1, count - 1));
      // Floor SD so near-zero niche variables don't dominate percentage profiles
      stdDevs[fi] = metricMode === 'pct' ? Math.max(1.25, sd) : Math.max(1, sd);
    }

    // Pre-standardize centered Z-scores per observed feature
    const zMatrix: Array<Array<number | null>> = Array.from({ length: numC }, (_, ci) =>
      rawMatrix[ci].map((val, fi) => (val !== null ? (val - means[fi]) / stdDevs[fi] : null))
    );

    const fmtFeatureVal = (val: number, meta: CharacteristicMeta): string =>
      metricMode === 'pct' ? formatCleanPct(val) : formatMetricValue(val, meta.unit, true);

    const explainPairTraits = (
      idx1: number,
      idx2: number
    ): {
      shared: TraitAlignmentItem[];
      diffs: TraitAlignmentItem[];
      topSharedSummary: string;
      biggestDiffSummary: string;
    } => {
      const items: Array<TraitAlignmentItem & { fi: number; z1: number; z2: number }> = [];
      for (let fi = 0; fi < numF; fi++) {
        const val1 = rawMatrix[idx1][fi];
        const val2 = rawMatrix[idx2][fi];
        const z1 = zMatrix[idx1][fi];
        const z2 = zMatrix[idx2][fi];
        // Never compare or score suppressed ('x'/'F') cells as fake zeros
        if (val1 === null || val2 === null || z1 === null || z2 === null) continue;
        const meta = featureChars[fi];
        const zDiff = Math.abs(z1 - z2);
        const rawDiff = Math.abs(val1 - val2);
        items.push({
          fi,
          z1,
          z2,
          meta,
          cleanName: cleanTraitLabel(meta.shortName),
          val1,
          val2,
          formatted1: fmtFeatureVal(val1, meta),
          formatted2: fmtFeatureVal(val2, meta),
          zDiff,
          rawDiff
        });
      }

      // Meaningful shared traits: both areas have real unsuppressed activity and close standardized alignment
      const activeTraits = items.filter((it) => {
        const minThreshold = metricMode === 'pct' ? 2.0 : Math.max(1, means[it.fi] * 0.25);
        return Math.max(it.val1, it.val2) >= minThreshold && it.val1 > 0 && it.val2 > 0;
      });

      // Prefer distinctive shared specializations where both areas exceed peer average (z > -0.15)
      const distinctiveShared = activeTraits.filter((it) => it.z1 > -0.15 && it.z2 > -0.15);
      const sharedPool =
        distinctiveShared.length >= 2
          ? distinctiveShared
          : activeTraits.length >= 2
            ? activeTraits
            : items.filter((it) => it.val1 > 0 || it.val2 > 0);

      // Scale-free standardized prominence score (prevents billion-dollar counts & generic high-base means from monopolizing)
      const shared = [...sharedPool]
        .sort((a, b) => {
          const promA = Math.max(0, a.z1) + Math.max(0, a.z2) + 0.5;
          const promB = Math.max(0, b.z1) + Math.max(0, b.z2) + 0.5;
          const scoreA = promA / (1 + a.zDiff * 0.95);
          const scoreB = promB / (1 + b.zDiff * 0.95);
          return scoreB - scoreA;
        })
        .slice(0, 4);

      // Rank Biggest Distinguishing Differences across mutually unsuppressed features
      const diffs = [...items]
        .filter((it) => it.val1 > 0 || it.val2 > 0)
        .sort((a, b) => {
          if (metricMode === 'pct') {
            return b.rawDiff - a.rawDiff;
          }
          return b.zDiff - a.zDiff;
        })
        .slice(0, 3);

      const topSharedSummary = shared
        .slice(0, 2)
        .map((s) => `${s.cleanName} (${s.formatted1} / ${s.formatted2})`)
        .join('  •  ');

      const biggestDiffSummary = diffs[0]
        ? `${diffs[0].cleanName} (${diffs[0].formatted1} vs. ${diffs[0].formatted2})`
        : 'Closely aligned across all active metrics';

      return { shared, diffs, topSharedSummary, biggestDiffSummary };
    };

    const minSharedObs = Math.max(1, Math.min(3, Math.ceil(numF * 0.35)));
    const calcSimilarity = (idx1: number, idx2: number): { rms: number; pct: number } => {
      const v1 = zMatrix[idx1];
      const v2 = zMatrix[idx2];
      let sharedCount = 0;
      if (simBasis === 'overall') {
        const catCounts = new Map<string, number>();
        for (let fi = 0; fi < numF; fi++) {
          if (v1[fi] === null || v2[fi] === null) continue;
          sharedCount++;
          const cat = featureChars[fi].category;
          catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
        }
        if (sharedCount < minSharedObs || catCounts.size === 0) {
          return { rms: 99, pct: 0 };
        }
        let weightedSq = 0;
        let totalWeight = 0;
        for (let fi = 0; fi < numF; fi++) {
          const z1 = v1[fi];
          const z2 = v2[fi];
          if (z1 === null || z2 === null) continue;
          const w = 1 / (catCounts.get(featureChars[fi].category) || 1);
          const d = z1 - z2;
          weightedSq += w * d * d;
          totalWeight += w;
        }
        const rms = Math.sqrt(weightedSq / Math.max(1e-9, totalWeight));
        const pct = Number((100 * Math.exp(-0.45 * rms)).toFixed(1));
        return { rms, pct };
      }

      let sumSq = 0;
      for (let fi = 0; fi < numF; fi++) {
        const z1 = v1[fi];
        const z2 = v2[fi];
        if (z1 === null || z2 === null) continue;
        const d = z1 - z2;
        sumSq += d * d;
        sharedCount++;
      }
      if (sharedCount < minSharedObs) {
        return { rms: 99, pct: 0 };
      }
      const rms = Math.sqrt(sumSq / sharedCount);
      const pct = Number((100 * Math.exp(-0.45 * rms)).toFixed(1));
      return { rms, pct };
    };

    const idxA = candidates.findIndex((c) => c.id === geoA.id);
    const idxB = candidates.findIndex((c) => c.id === geoB.id);

    // 1. Top Matches for currently selected Geography A
    const rawMatchesForA: Array<{ ci: number; rms: number; pct: number }> = [];
    if (idxA !== -1) {
      for (let ci = 0; ci < numC; ci++) {
        if (ci === idxA) continue;
        const { rms, pct } = calcSimilarity(idxA, ci);
        rawMatchesForA.push({ ci, rms, pct });
      }
      rawMatchesForA.sort((a, b) => a.rms - b.rms);
    }

    const topMatchesForA: SimilarityPeerMatch[] = rawMatchesForA.slice(0, 8).map((m) => {
      const explained = explainPairTraits(idxA, m.ci);
      return {
        geo: candidates[m.ci],
        similarityPct: m.pct,
        rmsZDistance: m.rms,
        topSharedSummary: explained.topSharedSummary,
        biggestDiffSummary: explained.biggestDiffSummary
      };
    });

    // 2. Top Most Alike Pairs across the entire Scope (e.g., which 2 Ontario Counties are most alike)
    const rawPairs: Array<{ i: number; j: number; rms: number; pct: number }> = [];
    const maxPairCandidates = Math.min(numC, 320);
    for (let i = 0; i < maxPairCandidates; i++) {
      for (let j = i + 1; j < maxPairCandidates; j++) {
        const { rms, pct } = calcSimilarity(i, j);
        rawPairs.push({ i, j, rms, pct });
      }
    }
    rawPairs.sort((a, b) => a.rms - b.rms);

    const topPairsInScope: SimilarityPairMatch[] = rawPairs.slice(0, 8).map((p) => {
      const explained = explainPairTraits(p.i, p.j);
      return {
        geoA: candidates[p.i],
        geoB: candidates[p.j],
        similarityPct: p.pct,
        rmsZDistance: p.rms,
        topSharedSummary: explained.topSharedSummary,
        biggestDiffSummary: explained.biggestDiffSummary
      };
    });

    const currentPairSimilarityPct =
      idxA !== -1 && idxB !== -1 && idxA !== idxB ? calcSimilarity(idxA, idxB).pct : null;

    const currentExplained =
      idxA !== -1 && idxB !== -1 && idxA !== idxB
        ? explainPairTraits(idxA, idxB)
        : { shared: [], diffs: [], topSharedSummary: '', biggestDiffSummary: '' };

    return {
      candidates,
      topMatchesForA,
      topPairsInScope,
      currentPairSimilarityPct,
      currentPairSharedTraits: currentExplained.shared,
      currentPairDifferences: currentExplained.diffs
    };
  }, [
    dataset,
    geoA.id,
    geoA.level,
    geoA.provinceCode,
    geoB.id,
    simScope,
    simBasis,
    selectedCategory,
    selectedLayer2,
    metricMode
  ]);

  const maxAxisVal = useMemo(() => {
    const allVals: number[] = [];
    for (const r of compareRows) {
      if (r.valA !== null) allVals.push(r.valA);
      if (r.valB !== null) allVals.push(r.valB);
    }
    return Math.max(1, ...allVals);
  }, [compareRows]);

  // Side-by-side Aggregate Statistics rows
  const aggCompareRows = useMemo(() => {
    const catAggs = dataset.characteristics.filter(
      (c) => c.category === selectedCategory && c.layer1 === 'Aggregate Statistics'
    );
    const coreIds = [
      'total_farms',
      'land_total_acres',
      'avg_farm_size_acres',
      'cap_total_dollars',
      'land_bldg_value_per_acre',
      'rev_total_dollars',
      'avg_rev_per_farm',
      'net_operating_margin_pct',
      'op_avg_age'
    ];
    const seen = new Set(catAggs.map((c) => c.id));
    const extras = coreIds
      .filter((id) => !seen.has(id))
      .map((id) => dataset.characteristics.find((c) => c.id === id)!)
      .filter(Boolean);

    return [...catAggs, ...extras].map((meta) => {
      const obsA = getObservation(dataset, geoA.id, meta);
      const obsB = getObservation(dataset, geoB.id, meta);
      const va = obsA.val2021;
      const vb = obsB.val2021;
      return {
        meta,
        obsA,
        obsB,
        isMaxA: va !== null && vb !== null ? va > vb : false,
        isMaxB: va !== null && vb !== null ? vb > va : false
      };
    });
  }, [dataset, geoA.id, geoB.id, selectedCategory]);

  const swapGeographies = () => {
    const temp = geoA;
    onSelectGeoA(geoB);
    onSelectGeoB(temp);
  };

  const provinceNameForA = useMemo(() => {
    if (!geoA.provinceCode) return 'Same Province';
    const p = dataset.geographies.find(
      (g) => g.level === 'Provinces & Territories' && g.provinceCode === geoA.provinceCode
    );
    return p?.cleanName || 'Same Province';
  }, [dataset.geographies, geoA.provinceCode]);

  // 1. Export Side-by-Side Comparison + Similarity Leaderboard as an Excel-ready CSV
  const handleExportCompareCsv = () => {
    const headers = [
      'Section',
      'Item / Rank',
      'Category / Scope',
      'StatCan Table / DGUID',
      'Unit',
      `${geoA.cleanName} (2021)`,
      `${geoA.cleanName} (% of Base)`,
      `${geoA.cleanName} (2016-2021 Change)`,
      `${geoB.cleanName} (2021)`,
      `${geoB.cleanName} (% of Base)`,
      `${geoB.cleanName} (2016-2021 Change)`,
      'Higher / Leader Geography',
      'Similarity / Shared Traits Notes'
    ];

    const csvRows: Array<Array<string | number>> = [];

    // Summary row for current pair similarity
    if (similarityEngine.currentPairSimilarityPct !== null) {
      const sharedText = similarityEngine.currentPairSharedTraits
        .slice(0, 3)
        .map((s) => `${s.meta.shortName} (${s.formatted1} vs ${s.formatted2})`)
        .join(' | ');
      const diffText = similarityEngine.currentPairDifferences[0]
        ? `${similarityEngine.currentPairDifferences[0].meta.shortName} (${similarityEngine.currentPairDifferences[0].formatted1} vs ${similarityEngine.currentPairDifferences[0].formatted2})`
        : '';
      csvRows.push([
        'Pair Similarity Summary',
        `${geoA.cleanName} vs. ${geoB.cleanName}`,
        simBasis === 'segment' ? `${selectedCategory} (${selectedLayer2})` : 'Full Ag Profile (All Topics)',
        `${geoA.dguid} vs ${geoB.dguid}`,
        'PERCENT',
        similarityEngine.currentPairSimilarityPct,
        `${similarityEngine.currentPairSimilarityPct}% Profile Match`,
        '',
        similarityEngine.currentPairSimilarityPct,
        `${similarityEngine.currentPairSimilarityPct}% Profile Match`,
        '',
        'Pair Match Score',
        `Top Shared Traits: ${sharedText || 'N/A'} | Biggest Difference: ${diffText || 'N/A'}`
      ]);
    }

    // Section A: Characteristic Distribution rows
    for (const r of allCompareRows) {
      const dA = formatDelta(r.obsA.pctChange, r.meta.unit);
      const dB = formatDelta(r.obsB.pctChange, r.meta.unit);
      const leader = r.isMaxA ? geoA.cleanName : r.isMaxB ? geoB.cleanName : 'Tie / N/A';
      const isShared = similarityEngine.currentPairSharedTraits.some((s) => s.meta.id === r.meta.id);
      const isDiff =
        similarityEngine.currentPairDifferences[0]?.meta.id === r.meta.id;

      csvRows.push([
        'Characteristic Distribution',
        r.meta.name,
        `${r.meta.category} - ${r.meta.layer2}`,
        r.meta.statcanTable,
        r.meta.unit,
        r.obsA.val2021 ?? '',
        r.obsA.pctOfBase !== null ? Number(r.obsA.pctOfBase.toFixed(1)) : '',
        r.obsA.pctChange !== null ? dA.text : '',
        r.obsB.val2021 ?? '',
        r.obsB.pctOfBase !== null ? Number(r.obsB.pctOfBase.toFixed(1)) : '',
        r.obsB.pctChange !== null ? dB.text : '',
        leader,
        isShared
          ? 'Top Shared Defining Trait'
          : isDiff
          ? 'Largest Distinguishing Difference'
          : ''
      ]);
    }

    // Section B: Aggregate Statistics rows
    for (const item of aggCompareRows) {
      const dA = formatDelta(item.obsA.pctChange, item.meta.unit);
      const dB = formatDelta(item.obsB.pctChange, item.meta.unit);
      const leader = item.isMaxA ? geoA.cleanName : item.isMaxB ? geoB.cleanName : 'Tie / N/A';
      csvRows.push([
        'Aggregate Statistics',
        item.meta.name,
        item.meta.category,
        item.meta.statcanTable,
        item.meta.unit,
        item.obsA.val2021 ?? '',
        '',
        item.obsA.pctChange !== null ? dA.text : '',
        item.obsB.val2021 ?? '',
        '',
        item.obsB.pctChange !== null ? dB.text : '',
        leader,
        ''
      ]);
    }

    // Section C: Closest Peer Matches to Geography A
    similarityEngine.topMatchesForA.forEach((m, idx) => {
      csvRows.push([
        `Closest Matches to ${geoA.cleanName}`,
        `#${idx + 1} ${m.geo.cleanName}`,
        simScope === 'province' ? `Within ${provinceNameForA}` : 'All of Canada',
        m.geo.dguid,
        'PERCENT',
        m.similarityPct,
        `${m.similarityPct}% Match`,
        '',
        '',
        '',
        '',
        m.geo.cleanName,
        `Shared Traits: ${m.topSharedSummary} | Biggest Diff: ${m.biggestDiffSummary}`
      ]);
    });

    // Section D: Most Alike Pairs in Scope
    similarityEngine.topPairsInScope.forEach((pair, idx) => {
      csvRows.push([
        `Most Alike Pairs (${simScope === 'province' ? provinceNameForA : 'All Canada'})`,
        `#${idx + 1} ${pair.geoA.cleanName} <-> ${pair.geoB.cleanName}`,
        simBasis === 'segment' ? `${selectedCategory} (${selectedLayer2})` : 'Full Ag Profile',
        `${pair.geoA.dguid} / ${pair.geoB.dguid}`,
        'PERCENT',
        pair.similarityPct,
        `${pair.similarityPct}% Match`,
        '',
        '',
        '',
        '',
        `${pair.geoA.cleanName} & ${pair.geoB.cleanName}`,
        `Shared Traits: ${pair.topSharedSummary} | Biggest Diff: ${pair.biggestDiffSummary}`
      ]);
    });

    const slugA = geoA.cleanName.replace(/[^a-z0-9]+/gi, '_');
    const slugB = geoB.cleanName.replace(/[^a-z0-9]+/gi, '_');
    downloadCsvFile(`OFA_Compare_${slugA}_vs_${slugB}.csv`, headers, csvRows);
  };

  // 2. Download High-Res Social Media / Report Visual Card (PNG — 1800x1125)
  const handleDownloadComparePng = () => {
    if (isExportingPng) return;
    setIsExportingPng(true);
    try {
      const width = 1800;
      const height = 1125;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const nameA = compactGeoName(geoA.cleanName);
      const nameB = compactGeoName(geoB.cleanName);

      // Background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      // Top OFA Pickled Bluewood Banner + Crimson Accent Rule
      ctx.fillStyle = '#334B58';
      ctx.fillRect(0, 0, width, 128);
      ctx.fillStyle = '#D7182A';
      ctx.fillRect(0, 123, width, 5);

      ctx.fillStyle = '#EDE6DE';
      ctx.font = 'bold 13.5px Arial, sans-serif';
      ctx.fillText(
        'ONTARIO FEDERATION OF AGRICULTURE (OFA) • REGIONAL PEER BENCHMARK & SIMILARITY BRIEF',
        34,
        32
      );

      // Far-Right Hero Similarity Badge
      const rightBadgeSpace = similarityEngine.currentPairSimilarityPct !== null ? 310 : 0;
      if (similarityEngine.currentPairSimilarityPct !== null) {
        const bx = width - 294;
        const by = 22;
        const bw = 260;
        const bh = 80;
        ctx.fillStyle = '#243640';
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.strokeStyle = '#D7182A';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#ECA842';
        ctx.font = '800 11px Arial, sans-serif';
        ctx.fillText('STRUCTURAL PROFILE MATCH', bx + bw / 2, by + 24);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 30px Arial, sans-serif';
        ctx.fillText(
          formatCleanPct(similarityEngine.currentPairSimilarityPct),
          bx + bw / 2,
          by + 56
        );

        ctx.fillStyle = '#E2E8F0';
        ctx.font = '600 11px Arial, sans-serif';
        ctx.fillText(
          simScope === 'province' ? `Peer Match (${provinceNameForA})` : 'Peer Match (Canada)',
          bx + bw / 2,
          by + 72
        );
        ctx.textAlign = 'left';
      }

      // Declarative 8-12 Word Claim Headline (data-visualization.md §5)
      const rawTitle =
        similarityEngine.currentPairSimilarityPct !== null
          ? `${nameA} and ${nameB} align at ${formatCleanPct(similarityEngine.currentPairSimilarityPct)} across farm benchmarks`
          : `${nameA} vs. ${nameB} agricultural benchmark across 2021 Census metrics`;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 26px Arial, sans-serif';
      const maxTitleWidth = width - 68 - rightBadgeSpace;
      if (ctx.measureText(rawTitle).width > maxTitleWidth) {
        ctx.font = '800 22px Arial, sans-serif';
      }
      ctx.fillText(fitCanvasText(ctx, rawTitle, maxTitleWidth), 34, 72);

      const subScope = `${cleanCategoryLabel(selectedCategory)} — ${cleanSubTopicLabel(selectedLayer2)} • ${
        metricMode === 'pct' ? 'Share of Reporting Base (%)' : 'Exact Counts'
      } • Peer Pool: ${simScope === 'province' ? provinceNameForA : 'All Canada'}`;
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '500 14.5px Arial, sans-serif';
      ctx.fillText(fitCanvasText(ctx, subScope, maxTitleWidth), 34, 104);

      // LEFT/CENTER CARD: 4 Visual "Why They Match & Biggest Gap" Cards + Butterfly Chart
      const leftBox = { x: 32, y: 146, w: 1064, h: 900 };
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(leftBox.x, leftBox.y, leftBox.w, leftBox.h, 10);
      ctx.fill();
      ctx.stroke();

      // Section 1: 4 Mini Insight Cards across the top of Left Card
      ctx.fillStyle = '#334B58';
      ctx.font = '800 13px Arial, sans-serif';
      ctx.fillText(
        `SHARED STRUCTURAL PILLARS & LARGEST DISTINCTION (${nameA.toUpperCase()} VS. ${nameB.toUpperCase()}):`,
        leftBox.x + 22,
        leftBox.y + 26
      );

      const sharedTop3 = similarityEngine.currentPairSharedTraits.slice(0, 3);
      const biggestDiff =
        similarityEngine.currentPairDifferences.find(
          (d) => !sharedTop3.slice(0, 1).some((s) => s.meta.id === d.meta.id)
        ) || similarityEngine.currentPairDifferences[0];

      const cardW = 246;
      const cardH = 84;
      const cardY = leftBox.y + 38;
      const cardGap = 13;

      for (let cIdx = 0; cIdx < 3; cIdx++) {
        const cx = leftBox.x + 20 + cIdx * (cardW + cardGap);
        const trait = sharedTop3[cIdx];

        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx, cardY, cardW, cardH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#334B58';
        ctx.font = '800 10.5px Arial, sans-serif';
        ctx.fillText(`SHARED PILLAR #${cIdx + 1}`, cx + 12, cardY + 20);

        if (trait) {
          ctx.fillStyle = '#0F172A';
          ctx.font = '800 13.5px Arial, sans-serif';
          ctx.fillText(fitCanvasText(ctx, trait.cleanName, cardW - 24), cx + 12, cardY + 43);

          ctx.fillStyle = '#334155';
          ctx.font = '700 12.5px Arial, sans-serif';
          const valPairText = `${trait.formatted1}  vs.  ${trait.formatted2}`;
          ctx.fillText(fitCanvasText(ctx, valPairText, cardW - 24), cx + 12, cardY + 67);
        } else {
          ctx.fillStyle = '#64748B';
          ctx.font = '600 12px Arial, sans-serif';
          ctx.fillText('Closely aligned', cx + 12, cardY + 48);
        }
      }

      // 4th Mini Card: Biggest Gap (OFA Crimson tint)
      const gapCardX = leftBox.x + 20 + 3 * (cardW + cardGap);
      ctx.fillStyle = '#FEF2F2';
      ctx.strokeStyle = '#FCA5A5';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gapCardX, cardY, cardW, cardH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#D7182A';
      ctx.font = '800 10.5px Arial, sans-serif';
      const gapBadgeLabel =
        biggestDiff && metricMode === 'pct'
          ? `LARGEST GAP (${formatCleanDecimal(biggestDiff.rawDiff, 1)} PTS)`
          : 'LARGEST DISTINCTION';
      ctx.fillText(gapBadgeLabel, gapCardX + 12, cardY + 20);

      if (biggestDiff) {
        ctx.fillStyle = '#0F172A';
        ctx.font = '800 13.5px Arial, sans-serif';
        ctx.fillText(
          fitCanvasText(ctx, biggestDiff.cleanName, cardW - 24),
          gapCardX + 12,
          cardY + 43
        );

        ctx.fillStyle = '#991B1B';
        ctx.font = '700 12.5px Arial, sans-serif';
        ctx.fillText(
          fitCanvasText(
            ctx,
            `${biggestDiff.formatted1}  vs.  ${biggestDiff.formatted2}`,
            cardW - 24
          ),
          gapCardX + 12,
          cardY + 67
        );
      }

      // Section 2: Butterfly Chart with Bold County Banner Headers (Pickled Bluewood vs OFA Crimson)
      const bannerY = cardY + cardH + 18;
      const bannerH = 34;
      const innerLeftX = leftBox.x + 20;
      const innerW = leftBox.w - 40;
      const centerAxisX = leftBox.x + leftBox.w / 2;

      // Left County Header Banner (OFA Pickled Bluewood #334B58)
      ctx.fillStyle = '#334B58';
      ctx.beginPath();
      ctx.roundRect(innerLeftX, bannerY, 370, bannerH, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 14px Arial, sans-serif';
      ctx.fillText(
        fitCanvasText(ctx, `◄  ${nameA.toUpperCase()}`, 342),
        innerLeftX + 14,
        bannerY + 22
      );

      // Center Header + Leader Dot Key
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1E293B';
      ctx.font = '800 13px Arial, sans-serif';
      ctx.fillText('CHARACTERISTIC', centerAxisX, bannerY + 15);
      ctx.fillStyle = '#64748B';
      ctx.font = '700 11px Arial, sans-serif';
      ctx.fillText('● Marks Higher Value', centerAxisX, bannerY + 30);

      // Right County Header Banner (OFA Crimson #D7182A)
      const rightBannerX = innerLeftX + innerW - 370;
      ctx.fillStyle = '#D7182A';
      ctx.beginPath();
      ctx.roundRect(rightBannerX, bannerY, 370, bannerH, 6);
      ctx.fill();
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 14px Arial, sans-serif';
      ctx.fillText(
        fitCanvasText(ctx, `${nameB.toUpperCase()}  ►`, 342),
        rightBannerX + 356,
        bannerY + 22
      );
      ctx.textAlign = 'left';

      const sortedVisualRows = [...compareRows].sort(
        (a, b) => (b.valA || 0) + (b.valB || 0) - ((a.valA || 0) + (a.valB || 0))
      );

      const maxButterflyRows = Math.min(11, sortedVisualRows.length);
      const rowStartY = bannerY + bannerH + 12;
      const rowHeight = 60;
      const maxBarTrackW = 395;

      for (let i = 0; i < maxButterflyRows; i++) {
        const r = sortedVisualRows[i];
        const ry = rowStartY + i * rowHeight;

        ctx.fillStyle = i % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(innerLeftX, ry, innerW, rowHeight - 7, 6);
        ctx.fill();
        ctx.stroke();

        const fmtA =
          metricMode === 'pct'
            ? formatCleanPct(r.valA)
            : formatMetricValue(r.obsA.val2021, r.meta.unit, true, r.obsA.status);
        const fmtB =
          metricMode === 'pct'
            ? formatCleanPct(r.valB)
            : formatMetricValue(r.obsB.val2021, r.meta.unit, true, r.obsB.status);

        // Center Characteristic Title (plain-English, zero codes)
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0F172A';
        ctx.font = '800 13.5px Arial, sans-serif';
        ctx.fillText(
          fitCanvasText(ctx, cleanTraitLabel(r.meta.shortName), 360),
          centerAxisX,
          ry + 20
        );

        const barY = ry + 29;
        const barH = 15;

        // Left track & bar (Geo A in Pickled Bluewood #334B58)
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.roundRect(centerAxisX - 6 - maxBarTrackW, barY, maxBarTrackW, barH, 3);
        ctx.fill();

        const wA =
          r.valA !== null && r.valA > 0
            ? Math.min(maxBarTrackW, Math.max(8, (r.valA / maxAxisVal) * maxBarTrackW))
            : 0;
        if (wA > 0) {
          ctx.fillStyle = '#334B58';
          ctx.beginPath();
          ctx.roundRect(centerAxisX - 6 - wA, barY, wA, barH, 3);
          ctx.fill();
        }

        ctx.textAlign = 'left';
        ctx.fillStyle = '#334B58';
        ctx.font = r.isMaxA ? '900 14px Arial, sans-serif' : '700 13.5px Arial, sans-serif';
        ctx.fillText(fmtA, innerLeftX + 14, ry + 21);
        if (r.isMaxA) {
          const aw = ctx.measureText(fmtA).width;
          ctx.fillStyle = '#334B58';
          ctx.fillText('●', innerLeftX + 20 + aw, ry + 21);
        }

        // Right track & bar (Geo B in OFA Crimson #D7182A)
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.roundRect(centerAxisX + 6, barY, maxBarTrackW, barH, 3);
        ctx.fill();

        const wB =
          r.valB !== null && r.valB > 0
            ? Math.min(maxBarTrackW, Math.max(8, (r.valB / maxAxisVal) * maxBarTrackW))
            : 0;
        if (wB > 0) {
          ctx.fillStyle = '#D7182A';
          ctx.beginPath();
          ctx.roundRect(centerAxisX + 6, barY, wB, barH, 3);
          ctx.fill();
        }

        ctx.textAlign = 'right';
        ctx.fillStyle = '#D7182A';
        ctx.font = r.isMaxB ? '900 14px Arial, sans-serif' : '700 13.5px Arial, sans-serif';
        ctx.fillText(fmtB, innerLeftX + innerW - 14, ry + 21);
        if (r.isMaxB) {
          const bw = ctx.measureText(fmtB).width;
          ctx.fillStyle = '#D7182A';
          ctx.fillText('●', innerLeftX + innerW - 20 - bw, ry + 21);
        }
      }
      ctx.textAlign = 'left';

      // TOP-RIGHT CARD: Closest Agricultural Peers Visual Bar Chart
      const simBox = { x: 1114, y: 146, w: 654, h: 448 };
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(simBox.x, simBox.y, simBox.w, simBox.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#334B58';
      ctx.font = '800 15.5px Arial, sans-serif';
      const simTitle =
        simMode === 'matchA'
          ? `CLOSEST STRUCTURAL PEERS TO ${nameA.toUpperCase()} (${
              simScope === 'province' ? provinceNameForA.toUpperCase() : 'CANADA'
            })`
          : `CLOSEST STRUCTURAL PAIRS IN ${
              simScope === 'province' ? provinceNameForA.toUpperCase() : 'ALL CANADA'
            }`;
      ctx.fillText(fitCanvasText(ctx, simTitle, simBox.w - 40), simBox.x + 20, simBox.y + 30);

      ctx.fillStyle = '#64748B';
      ctx.font = '600 12px Arial, sans-serif';
      ctx.fillText(
        fitCanvasText(
          ctx,
          simBasis === 'segment'
            ? `Standardized Z-score alignment across ${cleanCategoryLabel(selectedCategory)}`
            : 'Standardized Z-score alignment across full Census of Agriculture profile',
          simBox.w - 40
        ),
        simBox.x + 20,
        simBox.y + 50
      );

      const simItems =
        simMode === 'matchA'
          ? similarityEngine.topMatchesForA.slice(0, 5).map((m, idx) => ({
              rank: idx + 1,
              label: compactGeoName(m.geo.cleanName),
              pct: m.similarityPct,
              shared: m.topSharedSummary,
              isHighlighted: m.geo.id === geoB.id
            }))
          : similarityEngine.topPairsInScope.slice(0, 5).map((p, idx) => ({
              rank: idx + 1,
              label: `${compactGeoName(p.geoA.cleanName)} ↔ ${compactGeoName(p.geoB.cleanName)}`,
              pct: p.similarityPct,
              shared: p.topSharedSummary,
              isHighlighted:
                (p.geoA.id === geoA.id && p.geoB.id === geoB.id) ||
                (p.geoA.id === geoB.id && p.geoB.id === geoA.id)
            }));

      simItems.forEach((item) => {
        const iy = simBox.y + 66 + (item.rank - 1) * 73;
        ctx.fillStyle = item.isHighlighted ? '#FEF2F2' : '#F8FAFC';
        ctx.strokeStyle = item.isHighlighted ? '#D7182A' : '#E2E8F0';
        ctx.lineWidth = item.isHighlighted ? 2 : 1;
        ctx.beginPath();
        ctx.roundRect(simBox.x + 18, iy, simBox.w - 36, 64, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1E293B';
        ctx.font = '800 14px Arial, sans-serif';
        ctx.fillText(
          fitCanvasText(ctx, `#${item.rank}  ${item.label}`, simBox.w - 190),
          simBox.x + 30,
          iy + 21
        );

        ctx.textAlign = 'right';
        ctx.fillStyle = item.isHighlighted ? '#D7182A' : '#334B58';
        ctx.font = '800 14px Arial, sans-serif';
        ctx.fillText(`${formatCleanPct(item.pct)} Match`, simBox.x + simBox.w - 30, iy + 21);
        ctx.textAlign = 'left';

        const barX = simBox.x + 30;
        const barW = simBox.w - 60;
        ctx.fillStyle = '#E2E8F0';
        ctx.beginPath();
        ctx.roundRect(barX, iy + 28, barW, 8, 4);
        ctx.fill();
        ctx.fillStyle = item.isHighlighted ? '#D7182A' : '#CBD5E1';
        ctx.beginPath();
        ctx.roundRect(barX, iy + 28, Math.max(12, (item.pct / 100) * barW), 8, 4);
        ctx.fill();

        ctx.fillStyle = '#475569';
        ctx.font = '500 11.5px Arial, sans-serif';
        const sharedLine = item.shared ? `Shared: ${item.shared}` : '';
        ctx.fillText(fitCanvasText(ctx, sharedLine, barW), barX, iy + 53);
      });

      // BOTTOM-RIGHT CARD: Key Aggregate Benchmarks
      const aggBox = { x: 1114, y: 610, w: 654, h: 436 };
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(aggBox.x, aggBox.y, aggBox.w, aggBox.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#334B58';
      ctx.font = '800 15.5px Arial, sans-serif';
      ctx.fillText('COMPANION BENCHMARKS (2021)', aggBox.x + 20, aggBox.y + 30);

      ctx.fillStyle = '#64748B';
      ctx.font = '700 12px Arial, sans-serif';
      ctx.fillText('METRIC', aggBox.x + 22, aggBox.y + 54);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#334B58';
      ctx.fillText(fitCanvasText(ctx, nameA, 155), aggBox.x + 455, aggBox.y + 54);
      ctx.fillStyle = '#D7182A';
      ctx.fillText(fitCanvasText(ctx, nameB, 165), aggBox.x + aggBox.w - 22, aggBox.y + 54);
      ctx.textAlign = 'left';

      const topAggs = aggCompareRows.slice(0, 8);
      topAggs.forEach((ag, idx) => {
        const ay = aggBox.y + 64 + idx * 45;
        ctx.fillStyle = idx % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(aggBox.x + 16, ay, aggBox.w - 32, 40, 4);
        ctx.fill();

        ctx.fillStyle = '#1E293B';
        ctx.font = '700 12.5px Arial, sans-serif';
        ctx.fillText(
          fitCanvasText(ctx, cleanTraitLabel(ag.meta.shortName), 265),
          aggBox.x + 24,
          ay + 19
        );

        const numA = Math.max(0, ag.obsA.val2021 || 0);
        const numB = Math.max(0, ag.obsB.val2021 || 0);
        const sumAB = numA + numB;
        if (sumAB > 0) {
          const miniX = aggBox.x + 24;
          const miniY = ay + 26;
          const miniW = 220;
          const shareA = (numA / sumAB) * miniW;
          ctx.fillStyle = '#334B58';
          ctx.fillRect(miniX, miniY, shareA, 5);
          ctx.fillStyle = '#D7182A';
          ctx.fillRect(miniX + shareA + 2, miniY, Math.max(0, miniW - shareA - 2), 5);
        }

        const vA = formatMetricValue(ag.obsA.val2021, ag.meta.unit, true, ag.obsA.status);
        const vB = formatMetricValue(ag.obsB.val2021, ag.meta.unit, true, ag.obsB.status);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#334B58';
        ctx.font = ag.isMaxA ? '800 13.5px Arial, sans-serif' : '600 13px Arial, sans-serif';
        ctx.fillText(ag.isMaxA ? `● ${vA}` : vA, aggBox.x + 455, ay + 25);

        ctx.fillStyle = '#D7182A';
        ctx.font = ag.isMaxB ? '800 13.5px Arial, sans-serif' : '600 13px Arial, sans-serif';
        ctx.fillText(ag.isMaxB ? `● ${vB}` : vB, aggBox.x + aggBox.w - 22, ay + 25);
        ctx.textAlign = 'left';
      });

      // Institutional "Bottom Line" Strip + Source Line (data-visualization.md §5)
      ctx.fillStyle = '#EDE6DE';
      ctx.beginPath();
      ctx.roundRect(32, 1058, width - 64, 52, 8);
      ctx.fill();
      ctx.fillStyle = '#D7182A';
      ctx.beginPath();
      ctx.roundRect(32, 1058, 6, 52, 3);
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 13px Arial, sans-serif';
      const bottomLineCompare = biggestDiff
        ? `Bottom Line: ${nameA} and ${nameB} share close structural alignment (${formatCleanPct(similarityEngine.currentPairSimilarityPct ?? 0)}), while diverging most on ${biggestDiff.cleanName} (${biggestDiff.formatted1} vs. ${biggestDiff.formatted2}).`
        : `Bottom Line: Side-by-side 2021 Census of Agriculture benchmark comparing ${nameA} and ${nameB}.`;
      ctx.fillText(fitCanvasText(ctx, bottomLineCompare, width - 104), 50, 1079);

      ctx.fillStyle = '#475569';
      ctx.font = '500 11.5px Arial, sans-serif';
      ctx.fillText(
        'Source: Statistics Canada — Census of Agriculture (2021 & 2016) • Ontario Federation of Agriculture (OFA)',
        50,
        1099
      );

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      const slugA = geoA.cleanName.replace(/[^a-z0-9]+/gi, '_');
      const slugB = geoB.cleanName.replace(/[^a-z0-9]+/gi, '_');
      a.href = url;
      a.download = `OFA_Compare_${slugA}_vs_${slugB}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setIsExportingPng(false);
    }
  };

  // 3. Print / Save as PDF Executive Comparison & Similarity Report (2025–26 OFA Brand Identity)
  const handlePrintComparePdf = () => {
    const w = window.open('', '_blank', 'width=1100,height=850');
    if (!w) return;

    const logoUrl = escapeHtml(resolveAppAssetUrl('/ofa-logo-full.svg'));

    const sharedBadgesHtml = similarityEngine.currentPairSharedTraits
      .slice(0, 4)
      .map(
        (s) =>
          `<span style="display:inline-block;background:#EDE6DE;border:1px solid #D6CFC7;color:#334B58;padding:3px 8px;border-radius:999px;font-size:10.5px;font-weight:700;margin-right:6px;margin-bottom:4px;">${escapeHtml(s.cleanName)}: ${escapeHtml(s.formatted1)} vs. ${escapeHtml(s.formatted2)}</span>`
      )
      .join('');

    const diffBadgesHtml = similarityEngine.currentPairDifferences
      .slice(0, 2)
      .map(
        (d) =>
          `<span style="display:inline-block;background:#FDF3E1;border:1px solid #ECA842;color:#78350F;padding:3px 8px;border-radius:999px;font-size:10.5px;font-weight:700;margin-right:6px;margin-bottom:4px;">${escapeHtml(d.cleanName)}: ${escapeHtml(d.formatted1)} vs. ${escapeHtml(d.formatted2)}</span>`
      )
      .join('');

    const peerRowsHtml = (
      simMode === 'matchA'
        ? similarityEngine.topMatchesForA.slice(0, 5).map((m, idx) => ({
            rank: idx + 1,
            name: `${m.geo.cleanName} (${m.geo.provinceName || ''})`,
            pct: m.similarityPct,
            shared: m.topSharedSummary,
            diff: m.biggestDiffSummary
          }))
        : similarityEngine.topPairsInScope.slice(0, 5).map((p, idx) => ({
            rank: idx + 1,
            name: `${p.geoA.cleanName} ↔ ${p.geoB.cleanName}`,
            pct: p.similarityPct,
            shared: p.topSharedSummary,
            diff: p.biggestDiffSummary
          }))
    )
      .map(
        (item) => `
        <tr>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;font-weight:700;color:#475569;">#${item.rank}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;font-weight:800;color:#334B58;">${escapeHtml(item.name)}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;font-weight:800;color:#D7182A;text-align:right;">${escapeHtml(formatCleanPct(item.pct))}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;color:#1E293B;font-size:10px;">${escapeHtml(item.shared)}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;color:#64748B;font-size:10px;">${escapeHtml(item.diff)}</td>
        </tr>
      `
      )
      .join('');

    const butterflyHtml = compareRows
      .map((r) => {
        const wA =
          r.valA !== null && r.valA > 0
            ? Math.min(100, Math.max(3, (r.valA / maxAxisVal) * 100))
            : 0;
        const wB =
          r.valB !== null && r.valB > 0
            ? Math.min(100, Math.max(3, (r.valB / maxAxisVal) * 100))
            : 0;
        const fmtA = escapeHtml(
          metricMode === 'pct'
            ? r.valA !== null
              ? formatCleanPct(r.valA)
              : '—'
            : formatMetricValue(r.obsA.val2021, r.meta.unit, true, r.obsA.status)
        );
        const fmtB = escapeHtml(
          metricMode === 'pct'
            ? r.valB !== null
              ? formatCleanPct(r.valB)
              : '—'
            : formatMetricValue(r.obsB.val2021, r.meta.unit, true, r.obsB.status)
        );
        const rowLabel = formatVisualLabel(r.meta.shortName) + (r.meta.isSubtotal ? ' (Subtotal)' : '');

        return `
        <tr>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:right;font-weight:700;color:#334B58;width:110px;">
            ${r.isMaxA ? '<span style="color:#334B58;">●</span> ' : ''}${fmtA}
          </td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;width:140px;">
            <div style="width:100%;height:9px;background:#E2E8F0;display:flex;justify-content:flex-end;border-radius:2px;overflow:hidden;">
              <div style="width:${wA.toFixed(1)}%;height:100%;background:#334B58;"></div>
            </div>
          </td>
          <td style="padding:5px 10px;border:1px solid #CBD5E1;text-align:center;font-weight:700;color:#0F172A;">
            ${escapeHtml(rowLabel)}
          </td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;width:140px;">
            <div style="width:100%;height:9px;background:#E2E8F0;display:flex;justify-content:flex-start;border-radius:2px;overflow:hidden;">
              <div style="width:${wB.toFixed(1)}%;height:100%;background:#D7182A;"></div>
            </div>
          </td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:left;font-weight:800;color:#D7182A;width:110px;">
            ${fmtB}${r.isMaxB ? ' <span style="color:#D7182A;">●</span>' : ''}
          </td>
        </tr>
      `;
      })
      .join('');

    const aggHtml = aggCompareRows
      .map((ag) => {
        const vA = escapeHtml(formatMetricValue(ag.obsA.val2021, ag.meta.unit, false, ag.obsA.status));
        const vB = escapeHtml(formatMetricValue(ag.obsB.val2021, ag.meta.unit, false, ag.obsB.status));
        const dA = formatDelta(ag.obsA.pctChange, ag.meta.unit);
        const dB = formatDelta(ag.obsB.pctChange, ag.meta.unit);
        return `
        <tr>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;font-weight:700;color:#1E293B;">${escapeHtml(cleanTraitLabel(ag.meta.name))}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:right;font-weight:700;color:#334B58;">
            ${ag.isMaxA ? '<span style="color:#334B58;">●</span> ' : ''}${vA}
          </td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:right;color:#64748B;">${escapeHtml(dA.text)}</td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:right;font-weight:800;color:#D7182A;">
            ${ag.isMaxB ? '<span style="color:#D7182A;">●</span> ' : ''}${vB}
          </td>
          <td style="padding:5px 8px;border:1px solid #CBD5E1;text-align:right;color:#64748B;">${escapeHtml(dB.text)}</td>
        </tr>
      `;
      })
      .join('');

    const safeGeoAClean = escapeHtml(geoA.cleanName);
    const safeGeoBClean = escapeHtml(geoB.cleanName);
    const safeCat = escapeHtml(cleanCategoryLabel(selectedCategory));
    const safeLayer2 = escapeHtml(cleanSubTopicLabel(selectedLayer2));
    const safeProvA = escapeHtml(provinceNameForA);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>OFA Compare Report — ${safeGeoAClean} vs. ${safeGeoBClean}</title>
          <style>
            @page { size: portrait; margin: 10mm; }
            body {
              font-family: Arial, Roboto, Helvetica, sans-serif;
              color: #0F172A;
              margin: 0;
              padding: 16px;
              background: #FFFFFF;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px; }
            thead { display: table-header-group; }
            tr, td, th { page-break-inside: avoid !important; break-inside: avoid !important; }
            h2 { font-size: 12.5px; color: #334B58; text-transform: uppercase; margin: 12px 0 6px 0; border-left: 3.5px solid #D7182A; padding-left: 6px; }
            @media print {
              .no-print-bar { display: none !important; }
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="no-print-bar" style="background:#334B58;border-bottom:2px solid #D7182A;color:#FFFFFF;padding:10px 16px;border-radius:6px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;">
            <div>
              <strong>OFA Printable Regional Comparison &amp; Similarity Brief Ready</strong> — Choose <em>"Save as PDF"</em> or your printer.
            </div>
            <button onclick="window.print()" style="background:#D7182A;color:#FFFFFF;border:none;padding:8px 16px;border-radius:4px;font-weight:700;cursor:pointer;">
              Print / Save as PDF Now
            </button>
          </div>

          <div style="border-bottom:3px solid #D7182A;padding-bottom:8px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:16px;">
            <div>
              <div style="font-size:10px;font-weight:800;color:#D7182A;letter-spacing:0.06em;text-transform:uppercase;">
                ONTARIO FEDERATION OF AGRICULTURE (OFA) • REGIONAL COMPARISON &amp; SIMILARITY BRIEF
              </div>
              <h1 style="margin:3px 0;font-size:18px;font-weight:900;color:#334B58;">
                ${safeGeoAClean} vs. ${safeGeoBClean}
                ${
                  similarityEngine.currentPairSimilarityPct !== null
                    ? `<span style="background:#FEF2F2;border:1px solid #D7182A;color:#D7182A;font-size:12px;padding:2px 10px;border-radius:999px;margin-left:8px;vertical-align:middle;">${escapeHtml(formatCleanPct(similarityEngine.currentPairSimilarityPct))} Profile Match</span>`
                    : ''
                }
              </h1>
              <div style="font-size:10.5px;color:#475569;">
                <strong>Active Topic:</strong> ${safeCat} (${safeLayer2}) • <strong>Similarity Scope:</strong> ${
      simScope === 'province' ? `Within ${safeProvA}` : 'All of Canada'
    }
              </div>
            </div>
            <div style="text-align:right;font-size:9.5px;color:#64748B;flex-shrink:0;">
              <img src="${logoUrl}" alt="Ontario Federation of Agriculture" style="height:28px;width:auto;display:inline-block;margin-bottom:3px;" />
              <div><strong>Source:</strong> Statistics Canada Census of Agriculture (2021 &amp; 2016)</div>
              <div>${escapeHtml(geoA.provinceName)} &amp; ${escapeHtml(geoB.provinceName)}</div>
            </div>
          </div>

          <div style="background:#FAF8F5;border:1px solid #D6CFC7;border-radius:6px;padding:10px 12px;margin-bottom:12px;">
            <div style="font-size:11px;font-weight:800;color:#334B58;margin-bottom:5px;">
              HOW ${safeGeoAClean.toUpperCase()} &amp; ${safeGeoBClean.toUpperCase()} ALIGN &amp; DIFFER:
            </div>
            <div style="margin-bottom:4px;">
              <strong style="font-size:10.5px;color:#334B58;margin-right:6px;">Top Shared Strengths:</strong>
              ${sharedBadgesHtml || '<span style="font-size:10.5px;color:#64748B;">N/A</span>'}
            </div>
            <div>
              <strong style="font-size:10.5px;color:#78350F;margin-right:6px;">Key Distinguishing Differences:</strong>
              ${diffBadgesHtml || '<span style="font-size:10.5px;color:#64748B;">N/A</span>'}
            </div>
          </div>

          <h2>1. ${
            simMode === 'matchA'
              ? `Top 5 Closest Agricultural Peers to ${safeGeoAClean} (${
                  simScope === 'province' ? safeProvA : 'Canada'
                })`
              : `Top 5 Most Alike Pairs in ${simScope === 'province' ? safeProvA : 'All Canada'}`
          }</h2>
          <table>
            <thead>
              <tr style="background:#334B58;color:#FFFFFF;">
                <th style="padding:6px 8px;text-align:left;width:44px;">Rank</th>
                <th style="padding:6px 8px;text-align:left;width:190px;">Geography / Pair</th>
                <th style="padding:6px 8px;text-align:right;width:75px;">Match %</th>
                <th style="padding:6px 8px;text-align:left;">Top Shared Defining Traits (Why They Match)</th>
                <th style="padding:6px 8px;text-align:left;width:210px;">Biggest Difference</th>
              </tr>
            </thead>
            <tbody>
              ${peerRowsHtml}
            </tbody>
          </table>

          <h2>2. Side-by-Side Characteristic Distribution (${safeCat} — ${safeLayer2})</h2>
          <table>
            <thead>
              <tr style="background:#334B58;color:#FFFFFF;">
                <th style="padding:6px 8px;text-align:right;">A: ${safeGeoAClean}</th>
                <th style="padding:6px 8px;text-align:right;">A Bar</th>
                <th style="padding:6px 10px;text-align:center;">Characteristic</th>
                <th style="padding:6px 8px;text-align:left;">B Bar</th>
                <th style="padding:6px 8px;text-align:left;background:#D7182A;">B: ${safeGeoBClean}</th>
              </tr>
            </thead>
            <tbody>
              ${butterflyHtml}
            </tbody>
          </table>

          <h2>3. Aggregate Economic &amp; Structural Benchmarks (2021 vs. 2016)</h2>
          <table>
            <thead>
              <tr style="background:#334B58;color:#FFFFFF;">
                <th style="padding:6px 8px;text-align:left;">Benchmark Metric</th>
                <th style="padding:6px 8px;text-align:right;">A: ${safeGeoAClean} (2021)</th>
                <th style="padding:6px 8px;text-align:right;">A (16–21 Δ)</th>
                <th style="padding:6px 8px;text-align:right;background:#D7182A;">B: ${safeGeoBClean} (2021)</th>
                <th style="padding:6px 8px;text-align:right;">B (16–21 Δ)</th>
              </tr>
            </thead>
            <tbody>
              ${aggHtml}
            </tbody>
          </table>

          <div style="margin-top:10px;padding-top:6px;border-top:1px solid #D7182A;font-size:9.5px;font-weight:700;color:#000000;display:flex;justify-content:space-between;align-items:center;">
            <span><strong>ofa.on.ca</strong> &nbsp;//&nbsp; Tel: 519-821-8883 / 1-800-668-3276</span>
            <span style="color:#D7182A;font-weight:800;">Farms and Food Forever.</span>
          </div>

          <script>
            setTimeout(() => { window.print(); }, 350);
          </script>
        </body>
      </html>
    `;

    w.document.open();
    w.document.write(html);
    w.document.close();
  };

  return (
    <div className="flex flex-col gap-2 h-full">
      {/* Top Header Bar + Agricultural Peer Similarity Engine */}
      <div className="bg-white px-3.5 py-2.5 rounded-md border border-slate-200/90 shadow-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[15px] font-extrabold tracking-tight text-[#1E293B]">
                  {similarityEngine.currentPairSimilarityPct !== null
                    ? `${geoA.cleanName} and ${geoB.cleanName} align at ${formatCleanPct(similarityEngine.currentPairSimilarityPct)} across farm benchmarks`
                    : `${geoA.cleanName} vs. ${geoB.cleanName} across 2021 Census benchmarks`}
                </h1>
                {similarityEngine.currentPairSimilarityPct !== null && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] border border-[#D7182A]/25 px-2.5 py-0.5 text-[11px] font-extrabold text-[#D7182A]"
                    title="Standardized Z-score similarity between Geography A and Geography B"
                  >
                    <Sparkles className="w-3 h-3 text-[#D7182A]" />
                    <span>{formatCleanPct(similarityEngine.currentPairSimilarityPct)} Profile Match</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                Head-to-head comparison across {cleanSubTopicLabel(selectedLayer2)} (
                <span className="text-[#D7182A] font-bold">●</span> marks the higher value on unsuppressed rows)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={similarityEngine.topMatchesForA.length === 0}
              onClick={() => {
                setSimMode('matchA');
                if (similarityEngine.topMatchesForA[0]) {
                  onSelectGeoB(similarityEngine.topMatchesForA[0].geo);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[#D7182A] hover:bg-[#B51222] disabled:opacity-40 px-2.5 py-1.5 text-xs font-bold text-white shadow-2xs transition cursor-pointer"
              title={`Automatically set Geography B to the #1 most similar geography to ${geoA.cleanName}`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>
                Find Closest Match to {geoA.cleanName} (
                {simScope === 'province' ? provinceNameForA : 'Canada'})
              </span>
            </button>

            <button
              type="button"
              disabled={similarityEngine.topPairsInScope.length === 0}
              onClick={() => {
                setSimMode('topPairs');
                if (similarityEngine.topPairsInScope[0]) {
                  onSelectGeoA(similarityEngine.topPairsInScope[0].geoA);
                  onSelectGeoB(similarityEngine.topPairsInScope[0].geoB);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[#334B58] hover:bg-[#243640] disabled:opacity-40 px-2.5 py-1.5 text-xs font-bold text-white shadow-2xs transition cursor-pointer"
              title="Automatically find and load the two most similar geographies in the active scope"
            >
              <Trophy className="w-3.5 h-3.5 text-[#ECA842]" />
              <span>
                Most Alike Pair in {simScope === 'province' ? provinceNameForA : 'All Canada'}
              </span>
            </button>

            <button
              type="button"
              onClick={swapGeographies}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334B58] hover:bg-slate-50 transition cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#D7182A]" />
              <span>Swap A ↔ B</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadComparePng}
              disabled={isExportingPng}
              className="inline-flex items-center gap-1.5 rounded border border-[#D7182A]/35 bg-[#FEF2F2] hover:bg-red-100/70 px-2.5 py-1.5 text-xs font-bold text-[#D7182A] transition cursor-pointer"
              title="Download high-resolution Comparison & Similarity Chart (PNG) for social media, emails, or slides"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#D7182A]" />
              <span>{isExportingPng ? 'Rendering...' : 'Download Visual (PNG)'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintComparePdf}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#334B58] transition cursor-pointer"
              title="Print or Save 1-page Executive Comparison & Similarity Report as PDF"
            >
              <Printer className="w-3.5 h-3.5 text-[#334B58]" />
              <span>Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportCompareCsv}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#334B58] transition cursor-pointer"
              title="Download Comparison & Similarity Leaderboard data as an Excel-ready CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#D7182A]" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Interactive Similarity Controls & Top Matches Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded bg-slate-100 p-0.5 font-semibold">
              <button
                type="button"
                onClick={() => setSimMode('matchA')}
                className={`px-2 py-0.5 rounded cursor-pointer transition ${
                  simMode === 'matchA' ? 'bg-[#334B58] text-white' : 'text-slate-600'
                }`}
              >
                Closest to {geoA.cleanName}
              </button>
              <button
                type="button"
                onClick={() => setSimMode('topPairs')}
                className={`px-2 py-0.5 rounded cursor-pointer transition ${
                  simMode === 'topPairs' ? 'bg-[#334B58] text-white' : 'text-slate-600'
                }`}
              >
                Closest Pairs (A ↔ B)
              </button>
            </div>

            <div className="inline-flex rounded bg-slate-100 p-0.5 font-semibold">
              <button
                type="button"
                onClick={() => setSimScope('province')}
                className={`px-2 py-0.5 rounded cursor-pointer transition ${
                  simScope === 'province' ? 'bg-[#D7182A] text-white' : 'text-slate-600'
                }`}
              >
                Within {provinceNameForA}
              </button>
              <button
                type="button"
                onClick={() => setSimScope('canada')}
                className={`px-2 py-0.5 rounded cursor-pointer transition ${
                  simScope === 'canada' ? 'bg-[#D7182A] text-white' : 'text-slate-600'
                }`}
              >
                All of Canada
              </button>
            </div>

            <div className="inline-flex rounded bg-slate-100 p-0.5 font-semibold">
              <button
                type="button"
                onClick={() => setSimBasis('segment')}
                className={`px-2 py-0.5 rounded cursor-pointer transition ${
                  simBasis === 'segment' ? 'bg-[#334B58] text-white' : 'text-slate-600'
                }`}
                title="Rank similarity using the active Compare By category, sub-topic, and %/Counts mode on the left"
              >
                Match by: Active Segment Filter
              </button>
              <button
                type="button"
                onClick={() => setSimBasis('overall')}
                className={`px-2 py-0.5 rounded cursor-pointer transition ${
                  simBasis === 'overall' ? 'bg-[#334B58] text-white' : 'text-slate-600'
                }`}
                title="Rank similarity across all Census categories combined"
              >
                Match by: Full Ag Profile (All Topics)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {simMode === 'matchA' ? (
              <>
                <span className="font-bold text-slate-500">
                  Top Matches for {geoA.cleanName}:
                </span>
                {similarityEngine.topMatchesForA.slice(0, 5).map((m, idx) => {
                  const isActiveB = m.geo.id === geoB.id;
                  return (
                    <button
                      key={m.geo.id}
                      type="button"
                      onClick={() => onSelectGeoB(m.geo)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold border transition cursor-pointer ${
                        isActiveB
                          ? 'bg-[#D7182A] text-white border-[#D7182A]'
                          : 'bg-slate-50 hover:bg-slate-100 text-[#334B58] border-slate-200'
                      }`}
                      title={`Click to compare ${geoA.cleanName} vs. ${m.geo.name} (${formatCleanPct(m.similarityPct)} match)\nShared Strengths: ${m.topSharedSummary}\nBiggest Difference: ${m.biggestDiffSummary}`}
                    >
                      <span className="opacity-70">#{idx + 1}</span>
                      <span>{m.geo.cleanName}</span>
                      <span
                        className={`text-[10px] ${
                          isActiveB ? 'text-[#EDE6DE]' : 'text-[#D7182A]'
                        }`}
                      >
                        {formatCleanPct(m.similarityPct)}
                      </span>
                    </button>
                  );
                })}
              </>
            ) : (
              <>
                <span className="font-bold text-slate-500">
                  Most Alike Pairs ({simScope === 'province' ? provinceNameForA : 'Canada'}):
                </span>
                {similarityEngine.topPairsInScope.slice(0, 4).map((pair, idx) => {
                  const isCurrentPair =
                    (pair.geoA.id === geoA.id && pair.geoB.id === geoB.id) ||
                    (pair.geoA.id === geoB.id && pair.geoB.id === geoA.id);
                  return (
                    <button
                      key={`${pair.geoA.id}_${pair.geoB.id}`}
                      type="button"
                      onClick={() => {
                        onSelectGeoA(pair.geoA);
                        onSelectGeoB(pair.geoB);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold border transition cursor-pointer ${
                        isCurrentPair
                          ? 'bg-[#D7182A] text-white border-[#D7182A]'
                          : 'bg-slate-50 hover:bg-slate-100 text-[#334B58] border-slate-200'
                      }`}
                      title={`Click to compare ${pair.geoA.name} ↔ ${pair.geoB.name} (${formatCleanPct(pair.similarityPct)} match)`}
                    >
                      <span className="opacity-70">#{idx + 1}</span>
                      <span>
                        {pair.geoA.cleanName} ↔ {pair.geoB.cleanName}
                      </span>
                      <span
                        className={`text-[10px] ${
                          isCurrentPair ? 'text-[#EDE6DE]' : 'text-[#D7182A]'
                        }`}
                      >
                        {formatCleanPct(pair.similarityPct)}
                      </span>
                    </button>
                  );
                })}
              </>
            )}
          </div>
        </div>

        {/* Why They Match & Key Difference Summary Strip */}
        {similarityEngine.currentPairSimilarityPct !== null &&
          similarityEngine.currentPairSharedTraits.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#F8FAFC] border border-slate-200 px-2.5 py-1.5 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-extrabold text-[#334B58]">
                  Why {geoA.cleanName} &amp; {geoB.cleanName} Match:
                </span>
                {similarityEngine.currentPairSharedTraits.slice(0, 3).map((s) => (
                  <span
                    key={s.meta.id}
                    className="inline-flex items-center gap-1 rounded bg-white border border-slate-200 px-2 py-0.5 font-semibold text-slate-700"
                  >
                    <span className="font-bold text-[#1E293B]">{s.cleanName}:</span>
                    <span>
                      {s.formatted1} vs. {s.formatted2}
                    </span>
                  </span>
                ))}
              </div>

              {similarityEngine.currentPairDifferences[0] && (
                <div className="flex items-center gap-1.5 text-slate-600">
                  <span className="font-bold text-[#D7182A]">Largest Gap:</span>
                  <span className="rounded bg-[#FEF2F2] border border-[#D7182A]/20 px-2 py-0.5 font-semibold text-slate-800">
                    {similarityEngine.currentPairDifferences[0].cleanName} (
                    {similarityEngine.currentPairDifferences[0].formatted1} vs.{' '}
                    {similarityEngine.currentPairDifferences[0].formatted2})
                  </span>
                </div>
              )}
            </div>
          )}
      </div>

      {/* Main 3-Column Grid */}
      <div className="grid grid-cols-12 gap-2.5 flex-1">
        {/* LEFT COLUMN (3 cols): Geography A + Geography B (Clean, never pushes topic controls off-screen) */}
        <div className="col-span-12 lg:col-span-3 flex flex-col gap-2.5">
          <SingleGeographySlicer
            title="Geography A"
            geographies={dataset.geographies}
            selectedGeo={geoA}
            onSelectGeo={onSelectGeoA}
            onOpenGeoLocator={onOpenGeoLocator}
            accentColor="#334B58"
            onShowMapModal={() => setShowMapModal('A')}
          />

          <SingleGeographySlicer
            title="Geography B"
            geographies={dataset.geographies}
            selectedGeo={geoB}
            onSelectGeo={onSelectGeoB}
            onOpenGeoLocator={onOpenGeoLocator}
            accentColor="#D7182A"
            onShowMapModal={() => setShowMapModal('B')}
          />
        </div>

        {/* CENTER COLUMN (6 cols): Prominent Topic Controls + Diverging Butterfly Bar Chart */}
        <div className="col-span-12 lg:col-span-6 rounded-md bg-white p-3.5 shadow-xs border border-slate-200/90 flex flex-col min-h-[420px]">
          {/* Always-Visible Compare Topic & %/Counts Toolbar (Rescued from bottom-left so laptop users never miss it) */}
          <div className="rounded-md bg-[#F8FAFC] border border-slate-200/90 p-2 mb-2.5 flex flex-wrap items-center gap-2">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#334B58] shrink-0">
              Compare Topic:
            </span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Compare Topic Category"
              className="flex-1 min-w-[165px] rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-[#334B58]"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cleanCategoryLabel(cat)}
                </option>
              ))}
            </select>
            <select
              value={selectedLayer2}
              onChange={(e) => setSelectedLayer2(e.target.value)}
              aria-label="Compare Sub-Topic Breakdown"
              className="flex-1 min-w-[165px] rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
            >
              {layer2Options.map((sub) => (
                <option key={sub} value={sub}>
                  {cleanSubTopicLabel(sub)}
                </option>
              ))}
            </select>
            <div className="inline-flex rounded bg-slate-200/80 p-0.5 text-[11px] font-semibold shrink-0">
              <button
                type="button"
                onClick={() => setMetricMode('pct')}
                className={`px-2.5 py-1 rounded cursor-pointer transition ${
                  metricMode === 'pct'
                    ? 'bg-[#334B58] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                % Share
              </button>
              <button
                type="button"
                onClick={() => setMetricMode('count')}
                className={`px-2.5 py-1 rounded cursor-pointer transition ${
                  metricMode === 'count'
                    ? 'bg-[#334B58] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Counts
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#334B58]">
                  {cleanSubTopicLabel(selectedLayer2)}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowBaseTooltip((p) => !p)}
                  className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-200 cursor-pointer"
                >
                  <span>Base</span>
                  <HelpCircle className="w-3 h-3 text-[#334B58]" />
                </button>
              </div>
              <div className="mt-1 flex items-center gap-4 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-[#334B58]">
                  <span className="w-3 h-3 rounded-xs bg-[#334B58] inline-block" />
                  ◄ A: {geoA.cleanName}
                </span>
                <span className="flex items-center gap-1.5 text-[#D7182A]">
                  <span className="w-3 h-3 rounded-xs bg-[#D7182A] inline-block" />
                  B: {geoB.cleanName} ►
                </span>
              </div>
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700"
            >
              <option value="geoB">Sort: Geography B (High-Low)</option>
              <option value="geoA">Sort: Geography A (High-Low)</option>
              <option value="id">Sort: Census Order</option>
              <option value="alpha">Sort: Name (A-Z)</option>
            </select>
          </div>

          {showBaseTooltip && compareRows[0] && (
            <div className="mb-2.5 rounded bg-[#243640] p-2.5 text-xs text-white flex items-center justify-between">
              <div>
                <span className="font-bold">Denominator Base: </span>
                <span>{compareRows[0].meta.baseDescription}. </span>
                <span className="ml-2 font-semibold">
                  {geoA.cleanName} Base = {compareRows[0].obsA.baseVal2021?.toLocaleString() ?? 'N/A'}{' '}
                  | {geoB.cleanName} Base ={' '}
                  {compareRows[0].obsB.baseVal2021?.toLocaleString() ?? 'N/A'}
                </span>
              </div>
              <button onClick={() => setShowBaseTooltip(false)} className="text-slate-300 ml-2">
                ✕
              </button>
            </div>
          )}

          {subtotalCompareRows.length > 0 && (
            <div className="mb-2 rounded bg-[#EDE6DE]/55 border border-[#D7182A]/20 px-2.5 py-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#334B58]">
              <span className="font-extrabold uppercase tracking-wider text-[10px] text-[#D7182A]">
                Published Rollup Subtotals:
              </span>
              {subtotalCompareRows.map((sr) => {
                const subA =
                  metricMode === 'pct'
                    ? formatCleanPct(sr.valA)
                    : formatMetricValue(sr.obsA.val2021, sr.meta.unit, true, sr.obsA.status);
                const subB =
                  metricMode === 'pct'
                    ? formatCleanPct(sr.valB)
                    : formatMetricValue(sr.obsB.val2021, sr.meta.unit, true, sr.obsB.status);
                return (
                  <span key={sr.meta.id}>
                    <strong>{formatVisualLabel(sr.meta.shortName)}:</strong> {geoA.cleanName} {subA}{' '}
                    vs. {geoB.cleanName} {subB}
                  </span>
                );
              })}
            </div>
          )}

          {/* Butterfly Rows */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-2">
            {compareRows.map((row) => {
              const wA =
                row.valA !== null && row.valA > 0
                  ? Math.min(100, Math.max(3, (row.valA / maxAxisVal) * 100))
                  : 0;
              const wB =
                row.valB !== null && row.valB > 0
                  ? Math.min(100, Math.max(3, (row.valB / maxAxisVal) * 100))
                  : 0;

              const fmtA =
                metricMode === 'pct'
                  ? formatCleanPct(row.valA)
                  : formatMetricValue(row.obsA.val2021, row.meta.unit, true, row.obsA.status);

              const fmtB =
                metricMode === 'pct'
                  ? formatCleanPct(row.valB)
                  : formatMetricValue(row.obsB.val2021, row.meta.unit, true, row.obsB.status);

              return (
                <div
                  key={row.meta.id}
                  className="rounded p-2 bg-[#F8FAFC] border border-slate-100 hover:border-slate-200 transition"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    {/* Left Value (Geo A) */}
                    <div className="flex items-center gap-1.5 w-28">
                      <span className={row.isMaxA ? 'font-extrabold text-[#334B58]' : 'font-semibold text-slate-600'}>
                        {fmtA}
                      </span>
                      {row.isMaxA && (
                        <span
                          className="text-[#334B58] text-xs font-black"
                          title={`${geoA.cleanName} leads on this metric`}
                        >
                          ●
                        </span>
                      )}
                    </div>

                    {/* Center Label (plain-English, zero codes) */}
                    <span className="font-semibold text-slate-800 text-center flex-1 truncate px-2">
                      {formatVisualLabel(row.meta.shortName)}
                    </span>

                    {/* Right Value (Geo B) */}
                    <div className="flex items-center justify-end gap-1.5 w-28">
                      {row.isMaxB && (
                        <span
                          className="text-[#D7182A] text-xs font-black"
                          title={`${geoB.cleanName} leads on this metric`}
                        >
                          ●
                        </span>
                      )}
                      <span className={row.isMaxB ? 'font-extrabold text-[#D7182A]' : 'font-semibold text-slate-700'}>
                        {fmtB}
                      </span>
                    </div>
                  </div>

                  {/* Diverging Butterfly Bar Track */}
                  <div className="grid grid-cols-2 gap-1 items-center">
                    <div className="w-full h-3.5 bg-slate-200/70 rounded-l-xs flex justify-end overflow-hidden">
                      <div
                        className="h-full bg-[#334B58] transition-all duration-300"
                        style={{ width: `${wA}%` }}
                      />
                    </div>
                    <div className="w-full h-3.5 bg-slate-200/70 rounded-r-xs flex justify-start overflow-hidden">
                      <div
                        className="h-full bg-[#D7182A] transition-all duration-300"
                        style={{ width: `${wB}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN (3 cols): Side-by-Side Companion Benchmarks */}
        <div className="col-span-12 lg:col-span-3 rounded-md bg-white p-3.5 shadow-xs border border-slate-200/90 flex flex-col min-h-0">
          <div className="pb-2.5 mb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#334B58]">
              Companion Benchmarks
            </h3>
            <div className="mt-1 grid grid-cols-2 text-[11px] font-bold">
              <span className="text-[#334B58] truncate pr-1">A: {geoA.cleanName}</span>
              <span className="text-[#D7182A] truncate pl-1 text-right">B: {geoB.cleanName}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {aggCompareRows.map((item) => (
              <div
                key={item.meta.id}
                className="rounded p-2.5 bg-[#F8FAFC] border border-slate-100"
              >
                <div className="text-[11px] font-semibold text-slate-600 mb-1.5">
                  {formatVisualLabel(item.meta.shortName)}
                </div>
                <div className="grid grid-cols-2 gap-2 items-baseline">
                  <div className="flex items-center gap-1 rounded bg-white px-2 py-1 border border-slate-200/70">
                    <span className="text-xs font-bold text-[#334B58] truncate">
                      {formatMetricValue(
                        item.obsA.val2021,
                        item.meta.unit,
                        true,
                        item.obsA.status
                      )}
                    </span>
                    {item.isMaxA && (
                      <span className="text-[#334B58] text-xs font-black ml-auto">●</span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-1 rounded bg-[#FEF2F2] px-2 py-1 border border-[#D7182A]/20">
                    {item.isMaxB && (
                      <span className="text-[#D7182A] text-xs font-black mr-auto">●</span>
                    )}
                    <span className="text-xs font-extrabold text-[#D7182A] truncate">
                      {formatMetricValue(
                        item.obsB.val2021,
                        item.meta.unit,
                        true,
                        item.obsB.status
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Popup Map Modal for Geography A or B */}
      {showMapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-200 w-full max-w-4xl h-[480px] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-[#334B58] text-white border-b-2 border-[#D7182A]">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#ECA842]" />
                <span className="font-bold text-sm">
                  Comparison Map: A ({geoA.cleanName}) vs. B ({geoB.cleanName})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowMapModal(null)}
                className="rounded bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20 cursor-pointer"
              >
                Click here to hide map ✕
              </button>
            </div>
            <div className="flex-1 p-3">
              <InteractiveAgMap
                items={[
                  {
                    geo: geoA,
                    formattedValue: `Geography A: ${geoA.cleanName}`,
                    color: '#334B58',
                    radius: 10,
                    isSelected: showMapModal === 'A'
                  },
                  {
                    geo: geoB,
                    formattedValue: `Geography B: ${geoB.cleanName}`,
                    color: '#D7182A',
                    radius: 10,
                    isSelected: showMapModal === 'B'
                  }
                ]}
                focusGeo={showMapModal === 'A' ? geoA : geoB}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
