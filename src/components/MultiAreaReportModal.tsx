import React, { useEffect, useMemo, useState } from 'react';
import { AgCensusDataset, CharacteristicMeta, GeoLevel, GeographyNode } from '../types/census';
import {
  downloadCsvFile,
  escapeHtml,
  formatCleanPct,
  formatDelta,
  formatMetricValue,
  formatVisualLabel,
  getObservation,
  getRawNumber,
  resolveAppAssetUrl
} from '../utils/analytics';
import { searchGeographiesSmart } from '../utils/laypersonSearch';
import {
  AlertTriangle,
  Check,
  CheckSquare,
  FileSpreadsheet,
  FileText,
  Layers,
  ListChecks,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Square,
  Trash2,
  X
} from 'lucide-react';

interface MultiAreaReportModalProps {
  dataset: AgCensusDataset;
  initialGeos: GeographyNode[];
  onClose: () => void;
}

interface ReportSection {
  title: string;
  subtitle: string;
  metricIds: string[];
}

export const REPORT_SECTIONS: ReportSection[] = [
  {
    title: '1. Executive Farm Structure, Land Use & Tenure',
    subtitle: 'Statistics Canada Tables 32-10-0231-01, 32-10-0249-01, 32-10-0153-01 & 32-10-0234-01',
    metricIds: [
      'total_farms',
      'land_total_acres',
      'avg_farm_size_acres',
      'land_crops_acres',
      'land_tame_pasture_acres',
      'land_natural_pasture_acres',
      'land_woodland_wetland_acres',
      'tenure_owned_acres',
      'tenure_rented_acres'
    ]
  },
  {
    title: '2. Farm Revenues, Operating Expenses & Capital Value',
    subtitle:
      'Statistics Canada Tables 32-10-0240-01, 32-10-0241-01 & 32-10-0237-01 (Receipts & Operating Expenses: 2020 vs. 2015 reference year; Capital: 2021 vs. 2016)',
    metricIds: [
      'rev_total_dollars',
      'avg_rev_per_farm',
      'exp_total_dollars',
      'avg_exp_per_farm',
      'avg_net_income_per_farm',
      'net_operating_margin_pct',
      'cap_total_dollars',
      'avg_capital_per_farm',
      'land_bldg_value_per_acre',
      'cap_machinery',
      'cap_livestock'
    ]
  },
  {
    title: '3. Farms by Industry Classification (NAICS)',
    subtitle: 'Statistics Canada Table 32-10-0231-01 (Number of Farms by Primary Commodity)',
    metricIds: [
      'naics_other_crop',
      'naics_hay',
      'naics_maple',
      'naics_cattle_total',
      'naics_beef',
      'naics_dairy',
      'naics_other_animal',
      'naics_horse',
      'naics_apiculture',
      'naics_oilseed_grain',
      'naics_sheep_goat',
      'naics_poultry_egg',
      'naics_hog',
      'naics_fruit_nut',
      'naics_vegetable',
      'naics_greenhouse'
    ]
  },
  {
    title: '4. Major Field Crops, Hay, Forage & Horticulture',
    subtitle: 'Statistics Canada Tables 32-10-0309-01, 32-10-0315-01, 32-10-0355-01, 32-10-0360-01 & 32-10-0362-01',
    metricIds: [
      'crop_total_acres',
      'crop_other_hay_acres',
      'crop_alfalfa_acres',
      'crop_corn_silage_acres',
      'crop_oats_acres',
      'crop_barley_acres',
      'crop_wheat_total_acres',
      'crop_soybeans_acres',
      'crop_corn_grain_acres',
      'crop_canola_acres',
      'crop_potatoes_acres',
      'fruit_total_acres',
      'veg_total_acres',
      'gh_total_sqft',
      'maple_total_taps'
    ]
  },
  {
    title: '5. Livestock, Poultry & Apiculture Inventories',
    subtitle:
      'Statistics Canada Tables 32-10-0370-01, 32-10-0371-01, 32-10-0372-01, 32-10-0373-01, 32-10-0374-01 & 32-10-0378-01',
    metricIds: [
      'cattle_total_head',
      'cattle_beef_cows_head',
      'cattle_dairy_cows_head',
      'pigs_total_head',
      'sheep_total_head',
      'horses_ponies_head',
      'poultry_hens_chickens_birds',
      'poultry_turkeys_birds',
      'bees_colonies'
    ]
  },
  {
    title: '6. Operator Demographics, Succession & Stewardship Practices',
    subtitle: 'Statistics Canada Tables 32-10-0381-01, 32-10-0244-01, 32-10-0367-01, 32-10-0369-01, 32-10-0380-01, 32-10-0242-01, 32-10-0363-01 & 32-10-0243-01',
    metricIds: [
      'op_total_operators',
      'op_avg_age',
      'op_age_under_35',
      'op_age_55_plus',
      'op_sex_female',
      'succ_written',
      'till_notill_acres',
      'bmp_cover_crops_farms',
      'bmp_rotational_grazing_farms',
      'energy_solar_farms',
      'ds_total_farms',
      'org_total_farms',
      'labour_total_workers'
    ]
  }
];

function buildDefaultTitle(geos: GeographyNode[]): string {
  if (geos.length === 0) {
    return 'Custom Multi-Area Agricultural Profile Report';
  }
  if (geos.length <= 4) {
    return `${geos.map((g) => g.cleanName).join(', ')} — Combined & Individual Agricultural Profile`;
  }
  return `${geos
    .slice(0, 3)
    .map((g) => g.cleanName)
    .join(', ')} + ${geos.length - 3} More Areas — Combined & Individual Agricultural Profile`;
}

function formatGeoLevelLong(level: GeoLevel): string {
  switch (level) {
    case 'Country':
      return 'Country';
    case 'Provinces & Territories':
      return 'Province / Territory';
    case 'Census Agricultural Regions (CAR)':
      return 'Ag Region (CAR)';
    case 'Counties / Census Divisions (CD)':
      return 'County / District (CD)';
    case 'Townships / Subdivisions (CCS)':
      return 'Township (CCS)';
  }
}

function formatGeoLevelBadge(level: GeoLevel): string {
  switch (level) {
    case 'Country':
      return 'CAN';
    case 'Provinces & Territories':
      return 'PR';
    case 'Census Agricultural Regions (CAR)':
      return 'CAR';
    case 'Counties / Census Divisions (CD)':
      return 'CD';
    case 'Townships / Subdivisions (CCS)':
      return 'CCS';
  }
}

export interface GeoOverlapPair {
  child: GeographyNode;
  ancestor: GeographyNode;
}

export function analyzeGeoHierarchyOverlaps(
  allGeos: GeographyNode[],
  selectedGeos: GeographyNode[]
): {
  overlaps: GeoOverlapPair[];
  disjointGeos: GeographyNode[];
  leafGeos: GeographyNode[];
} {
  if (selectedGeos.length <= 1) {
    return { overlaps: [], disjointGeos: selectedGeos, leafGeos: selectedGeos };
  }
  const byId = new Map<string, GeographyNode>(allGeos.map((g) => [g.id, g]));
  const selectedIds = new Set<string>(selectedGeos.map((g) => g.id));
  const overlaps: GeoOverlapPair[] = [];
  const childIdsWithSelectedAncestor = new Set<string>();
  const ancestorIdsWithSelectedChild = new Set<string>();

  for (const g of selectedGeos) {
    let cur = g.parentId ? byId.get(g.parentId) : undefined;
    while (cur) {
      if (selectedIds.has(cur.id)) {
        overlaps.push({ child: g, ancestor: cur });
        childIdsWithSelectedAncestor.add(g.id);
        ancestorIdsWithSelectedChild.add(cur.id);
        break;
      }
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }
  }

  return {
    overlaps,
    disjointGeos: selectedGeos.filter((g) => !childIdsWithSelectedAncestor.has(g.id)),
    leafGeos: selectedGeos.filter((g) => !ancestorIdsWithSelectedChild.has(g.id))
  };
}

export function computeCombinedMetric(
  dataset: AgCensusDataset,
  geos: GeographyNode[],
  meta: CharacteristicMeta
): {
  val2021: number | null;
  val2016: number | null;
  pctChange: number | null;
  pctOfBase: number | null;
  suppressedCount: number;
  isPartialSuppression: boolean;
  allSuppressed: boolean;
  isRateOrAvg: boolean;
} {
  if (geos.length === 0) {
    return {
      val2021: null,
      val2016: null,
      pctChange: null,
      pctOfBase: null,
      suppressedCount: 0,
      isPartialSuppression: false,
      allSuppressed: false,
      isRateOrAvg: false
    };
  }

  const isEntrySuppressed2021 = (entry: Array<number | string | null> | undefined): boolean => {
    if (!entry) return true; // Sparse omitted key = StatCan 'F' (unreliable / suppressed)
    const v = entry[0];
    if (typeof v === 'number' && !Number.isNaN(v)) return false;
    if (entry[2] === 'NA') return false; // 0-denominator Not Applicable is not confidentiality suppression
    return true;
  };

  const getFiniteAt = (
    gid: string,
    cid: string,
    idx: 0 | 1
  ): { val: number | null; entry: Array<number | string | null> | undefined } => {
    const entry = dataset.values[gid]?.[cid];
    const raw = entry ? entry[idx] : null;
    const val = typeof raw === 'number' && !Number.isNaN(raw) ? raw : null;
    return { val, entry };
  };

  // Paired ratio helper: sums numerator and denominator strictly across geographies where BOTH are unsuppressed
  const computePairedRatio = (numCid: string, denCid: string) => {
    let num21 = 0;
    let den21 = 0;
    let valid21 = 0;
    let sup21 = 0;

    let num16 = 0;
    let den16 = 0;
    let missing16 = 0;

    for (const g of geos) {
      const n21 = getFiniteAt(g.id, numCid, 0);
      const d21 = getFiniteAt(g.id, denCid, 0);
      if (n21.val !== null && d21.val !== null) {
        num21 += n21.val;
        den21 += d21.val;
        valid21++;
      } else if (isEntrySuppressed2021(n21.entry) || isEntrySuppressed2021(d21.entry)) {
        sup21++;
      }

      const n16 = getFiniteAt(g.id, numCid, 1);
      const d16 = getFiniteAt(g.id, denCid, 1);
      if (n16.val !== null && d16.val !== null) {
        num16 += n16.val;
        den16 += d16.val;
      } else {
        missing16++;
      }
    }

    const isPartialSuppression = sup21 > 0 && valid21 > 0;
    const allSuppressed = sup21 > 0 && valid21 === 0;
    const val2021 = valid21 > 0 && den21 > 0 ? num21 / den21 : null;
    const val2016 = missing16 === 0 && den16 > 0 ? num16 / den16 : null;
    const pctChange =
      !isPartialSuppression && val2021 !== null && val2016 !== null && val2016 > 0
        ? ((val2021 - val2016) / val2016) * 100
        : null;

    return {
      val2021,
      val2016,
      pctChange,
      pctOfBase: null,
      suppressedCount: sup21,
      isPartialSuppression,
      allSuppressed,
      isRateOrAvg: true
    };
  };

  if (meta.id === 'avg_farm_size_acres') {
    return computePairedRatio('land_total_acres', 'total_farms');
  }
  if (meta.id === 'avg_rev_per_farm') {
    return computePairedRatio('rev_total_dollars', 'total_farms');
  }
  if (meta.id === 'avg_exp_per_farm') {
    return computePairedRatio('exp_total_dollars', 'total_farms');
  }
  if (meta.id === 'avg_capital_per_farm') {
    return computePairedRatio('cap_total_dollars', 'total_farms');
  }

  if (meta.id === 'avg_net_income_per_farm' || meta.id === 'net_operating_margin_pct') {
    const needFarms = meta.id === 'avg_net_income_per_farm';
    let rev21 = 0;
    let exp21 = 0;
    let farms21 = 0;
    let valid21 = 0;
    let sup21 = 0;

    let rev16 = 0;
    let exp16 = 0;
    let farms16 = 0;
    let missing16 = 0;

    for (const g of geos) {
      const r21 = getFiniteAt(g.id, 'rev_total_dollars', 0);
      const e21 = getFiniteAt(g.id, 'exp_total_dollars', 0);
      const f21 = needFarms ? getFiniteAt(g.id, 'total_farms', 0) : { val: 1, entry: [1] };

      if (r21.val !== null && e21.val !== null && f21.val !== null) {
        rev21 += r21.val;
        exp21 += e21.val;
        farms21 += f21.val;
        valid21++;
      } else if (
        isEntrySuppressed2021(r21.entry) ||
        isEntrySuppressed2021(e21.entry) ||
        (needFarms && isEntrySuppressed2021(f21.entry))
      ) {
        sup21++;
      }

      const r16 = getFiniteAt(g.id, 'rev_total_dollars', 1);
      const e16 = getFiniteAt(g.id, 'exp_total_dollars', 1);
      const f16 = needFarms ? getFiniteAt(g.id, 'total_farms', 1) : { val: 1, entry: [1] };
      if (r16.val !== null && e16.val !== null && f16.val !== null) {
        rev16 += r16.val;
        exp16 += e16.val;
        farms16 += f16.val;
      } else {
        missing16++;
      }
    }

    const isPartialSuppression = sup21 > 0 && valid21 > 0;
    const allSuppressed = sup21 > 0 && valid21 === 0;

    if (meta.id === 'avg_net_income_per_farm') {
      const val2021 = valid21 > 0 && farms21 > 0 ? (rev21 - exp21) / farms21 : null;
      const val2016 = missing16 === 0 && farms16 > 0 ? (rev16 - exp16) / farms16 : null;
      const pctChange =
        !isPartialSuppression && val2021 !== null && val2016 !== null && val2016 > 0
          ? ((val2021 - val2016) / val2016) * 100
          : null;
      return {
        val2021,
        val2016,
        pctChange,
        pctOfBase: null,
        suppressedCount: sup21,
        isPartialSuppression,
        allSuppressed,
        isRateOrAvg: true
      };
    }

    const val2021 = valid21 > 0 && rev21 > 0 ? ((rev21 - exp21) / rev21) * 100 : null;
    const val2016 = missing16 === 0 && rev16 > 0 ? ((rev16 - exp16) / rev16) * 100 : null;
    const pctChange =
      !isPartialSuppression && val2021 !== null && val2016 !== null ? val2021 - val2016 : null;
    return {
      val2021,
      val2016,
      pctChange,
      pctOfBase: null,
      suppressedCount: sup21,
      isPartialSuppression,
      allSuppressed,
      isRateOrAvg: true
    };
  }

  if (meta.id === 'land_bldg_value_per_acre' || meta.id === 'op_avg_age') {
    const rateCid = meta.id;
    const primaryWeightCid =
      meta.id === 'land_bldg_value_per_acre' ? 'land_total_acres' : 'op_total_operators';
    const fallbackWeightCid = meta.id === 'op_avg_age' ? 'total_farms' : null;

    let weightedSum21 = 0;
    let totalWeight21 = 0;
    let valid21 = 0;
    let sup21 = 0;

    let weightedSum16 = 0;
    let totalWeight16 = 0;
    let missing16 = 0;

    for (const g of geos) {
      const r21 = getFiniteAt(g.id, rateCid, 0);
      let w21 = getFiniteAt(g.id, primaryWeightCid, 0);
      if ((w21.val === null || w21.val <= 0) && fallbackWeightCid) {
        w21 = getFiniteAt(g.id, fallbackWeightCid, 0);
      }

      if (r21.val !== null && w21.val !== null && w21.val > 0) {
        weightedSum21 += r21.val * w21.val;
        totalWeight21 += w21.val;
        valid21++;
      } else if (isEntrySuppressed2021(r21.entry) || isEntrySuppressed2021(w21.entry)) {
        sup21++;
      }

      const r16 = getFiniteAt(g.id, rateCid, 1);
      let w16 = getFiniteAt(g.id, primaryWeightCid, 1);
      if ((w16.val === null || w16.val <= 0) && fallbackWeightCid) {
        w16 = getFiniteAt(g.id, fallbackWeightCid, 1);
      }
      if (r16.val !== null && w16.val !== null && w16.val > 0) {
        weightedSum16 += r16.val * w16.val;
        totalWeight16 += w16.val;
      } else {
        missing16++;
      }
    }

    const isPartialSuppression = sup21 > 0 && valid21 > 0;
    const allSuppressed = sup21 > 0 && valid21 === 0;
    const val2021 = totalWeight21 > 0 ? weightedSum21 / totalWeight21 : null;
    const val2016 = missing16 === 0 && totalWeight16 > 0 ? weightedSum16 / totalWeight16 : null;
    const pctChange =
      !isPartialSuppression && val2021 !== null && val2016 !== null && val2016 > 0
        ? ((val2021 - val2016) / val2016) * 100
        : null;
    return {
      val2021,
      val2016,
      pctChange,
      pctOfBase: null,
      suppressedCount: sup21,
      isPartialSuppression,
      allSuppressed,
      isRateOrAvg: true
    };
  }

  let sum21 = 0;
  let valid21 = 0;
  let sup21 = 0;
  let sum16 = 0;
  let valid16 = 0;
  let missing16 = 0;

  let pairedNum21 = 0;
  let pairedBase21 = 0;

  for (const g of geos) {
    const e21 = getFiniteAt(g.id, meta.id, 0);
    if (e21.val !== null) {
      sum21 += e21.val;
      valid21++;
      if (meta.baseId) {
        const b21 = getFiniteAt(g.id, meta.baseId, 0);
        if (b21.val !== null) {
          pairedNum21 += e21.val;
          pairedBase21 += b21.val;
        }
      }
    } else if (isEntrySuppressed2021(e21.entry)) {
      sup21++;
    }

    const e16 = getFiniteAt(g.id, meta.id, 1);
    if (e16.val !== null) {
      sum16 += e16.val;
      valid16++;
    } else {
      missing16++;
    }
  }

  const isPartialSuppression = sup21 > 0 && valid21 > 0;
  const allSuppressed = sup21 > 0 && valid21 === 0;
  const val2021 = valid21 > 0 ? sum21 : null;
  const val2016 = valid16 > 0 && missing16 === 0 ? sum16 : null;

  // Only compute combined 2016-2021 % change when neither 2021 nor 2016 has missing/suppressed areas
  const pctChange =
    !isPartialSuppression && val2021 !== null && val2016 !== null && val2016 > 0
      ? ((val2021 - val2016) / val2016) * 100
      : null;

  let pctOfBase: number | null = null;
  if (meta.baseId && val2021 !== null && pairedBase21 > 0) {
    pctOfBase = (pairedNum21 / pairedBase21) * 100;
  }

  return {
    val2021,
    val2016,
    pctChange,
    pctOfBase,
    suppressedCount: sup21,
    isPartialSuppression,
    allSuppressed,
    isRateOrAvg: false
  };
}

export const MultiAreaReportModal: React.FC<MultiAreaReportModalProps> = ({
  dataset,
  initialGeos,
  onClose
}) => {
  const [selectedGeos, setSelectedGeos] = useState<GeographyNode[]>(() => initialGeos);

  const [customTitleEdited, setCustomTitleEdited] = useState<boolean>(false);
  const [reportTitle, setReportTitle] = useState<string>(() => buildDefaultTitle(initialGeos));
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Interactive Area Checklist Drawer state (automatically shown when 0 areas are selected, or toggled by user)
  const [showAreaPicker, setShowAreaPicker] = useState<boolean>(() => initialGeos.length === 0);
  const [pickerLevel, setPickerLevel] = useState<GeoLevel>('Counties / Census Divisions (CD)');
  const [pickerProvince, setPickerProvince] = useState<string>('35');
  const [pickerRegionFilter, setPickerRegionFilter] = useState<string>('ALL');
  const [pickerFilterText, setPickerFilterText] = useState<string>('');

  // Keep reportTitle automatically synced with selectedGeos unless the user explicitly typed a custom title
  const updateSelectedGeos = (nextGeos: GeographyNode[], explicitTitle?: string) => {
    setSelectedGeos(nextGeos);
    if (explicitTitle) {
      setReportTitle(explicitTitle);
      setCustomTitleEdited(false);
    } else if (!customTitleEdited) {
      setReportTitle(buildDefaultTitle(nextGeos));
    }
  };

  const charById = useMemo(
    () => new Map(dataset.characteristics.map((c) => [c.id, c])),
    [dataset.characteristics]
  );

  const hierarchyAnalysis = useMemo(
    () => analyzeGeoHierarchyOverlaps(dataset.geographies, selectedGeos),
    [dataset.geographies, selectedGeos]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  const { overlaps, disjointGeos, leafGeos } = hierarchyAnalysis;
  const hasHierarchyOverlap = overlaps.length > 0;

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchGeographiesSmart(dataset.geographies, searchQuery, {
      provinceFilter: 'ALL',
      levelFilter: 'ALL',
      limit: 20
    });
  }, [dataset.geographies, searchQuery]);

  // Browseable checklist items for the visual Area Picker
  const browsableGeos = useMemo(() => {
    return dataset.geographies
      .filter((g) => {
        if (g.level !== pickerLevel) return false;
        if (pickerProvince !== 'ALL' && g.provinceCode !== pickerProvince) return false;
        if (pickerRegionFilter !== 'ALL' && !g.hierarchyPath.includes(pickerRegionFilter)) {
          return false;
        }
        if (pickerFilterText.trim()) {
          const q = pickerFilterText.toLowerCase();
          return (
            g.name.toLowerCase().includes(q) ||
            g.hierarchyPath.toLowerCase().includes(q) ||
            (g.ofaFederation && g.ofaFederation.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => a.cleanName.localeCompare(b.cleanName));
  }, [dataset.geographies, pickerLevel, pickerProvince, pickerRegionFilter, pickerFilterText]);

  const toggleGeoSelection = (geo: GeographyNode) => {
    const exists = selectedGeos.some((g) => g.id === geo.id);
    if (exists) {
      updateSelectedGeos(selectedGeos.filter((g) => g.id !== geo.id));
    } else {
      updateSelectedGeos([...selectedGeos, geo]);
    }
  };

  // Quick Multi-Area Presets for OFA Staff
  const applyPreset = (presetKey: string) => {
    setShowAreaPicker(false);
    if (presetKey === 'nipissing_parry_sound_cd') {
      const ps = dataset.geographies.find((g) => g.dguid === '2021A00033549');
      const nip = dataset.geographies.find((g) => g.dguid === '2021A00033548');
      updateSelectedGeos(
        [ps, nip].filter(Boolean) as GeographyNode[],
        'Parry Sound & Nipissing Districts — Combined & Individual Agricultural Profile'
      );
    } else if (presetKey === 'east_nipissing_parry_sound_exact_ofa') {
      const ps = dataset.geographies.find((g) => g.dguid === '2021A00033549');
      const eastNipTwps = dataset.geographies.filter(
        (g) =>
          g.level === 'Townships / Subdivisions (CCS)' &&
          g.hierarchyPath.includes('Nipissing (CD)') &&
          !g.name.includes('West Nipissing')
      );
      updateSelectedGeos(
        [ps, ...eastNipTwps].filter(Boolean) as GeographyNode[],
        'East Nipissing-Parry Sound OFA Federation (Parry Sound District + East Nipissing Townships)'
      );
    } else if (presetKey === 'nipissing_parry_sound_all_townships') {
      const twps = dataset.geographies.filter(
        (g) =>
          g.level === 'Townships / Subdivisions (CCS)' &&
          (g.hierarchyPath.includes('Parry Sound (CD)') ||
            g.hierarchyPath.includes('Nipissing (CD)'))
      );
      updateSelectedGeos(
        twps,
        'East Nipissing & Parry Sound — Complete Township-by-Township Breakdown'
      );
    } else if (presetKey === 'haldimand_norfolk') {
      const hn = dataset.geographies.filter(
        (g) =>
          g.level === 'Townships / Subdivisions (CCS)' &&
          g.hierarchyPath.includes('Haldimand-Norfolk')
      );
      updateSelectedGeos(
        hn,
        'Haldimand County & Norfolk County — Combined & Individual Agricultural Profile'
      );
    } else if (presetKey === 'sdg') {
      const sdg = dataset.geographies.filter(
        (g) =>
          g.level === 'Townships / Subdivisions (CCS)' &&
          g.hierarchyPath.includes('Stormont, Dundas and Glengarry')
      );
      updateSelectedGeos(
        sdg,
        'Stormont, Dundas & Glengarry — Combined & Township Agricultural Profile'
      );
    } else if (presetKey === 'western_ont_core') {
      const ids = ['2021A00033540', '2021A00033531', '2021A00033523', '2021A00033532'];
      const gs = ids
        .map((id) => dataset.geographies.find((g) => g.dguid === id))
        .filter(Boolean) as GeographyNode[];
      updateSelectedGeos(
        gs,
        'Huron, Perth, Wellington & Oxford — Combined & County Breakdown Profile'
      );
    }
  };

  // Open a dedicated, publication-grade printable HTML/PDF report window and trigger Print/Save as PDF
  const handlePrintPdfReport = () => {
    if (selectedGeos.length === 0) return;
    const w = window.open('', '_blank', 'width=1200,height=900');
    if (!w) {
      window.print();
      return;
    }

    const areaListText = escapeHtml(selectedGeos.map((g) => `${g.cleanName} (${g.provinceName})`).join(' • '));
    const logoUrl = escapeHtml(resolveAppAssetUrl('/ofa-logo-full.svg'));
    const safeReportTitle = escapeHtml(reportTitle);
    const combinedColSubtitle = hasHierarchyOverlap
      ? `Deduped Union (${disjointGeos.length} disjoint of ${selectedGeos.length} areas)`
      : `2021 Total & Change`;

    // Format >=$1B compactly per invisible plain-language billions rule, and compact values on wide (5+) column tables
    const fmtPrintVal = (val: number | null, unit: CharacteristicMeta['unit'], status: string | null | undefined, isWide: boolean): string => {
      const useCompact = isWide || (unit === 'DOLLARS' && val !== null && Math.abs(val) >= 999_950_000);
      return formatMetricValue(val, unit, useCompact, status);
    };

    // Split selectedGeos into horizontal slices of at most 6 areas per table so wide presets (e.g. 16 townships) never overflow or crush columns
    const MAX_AREAS_PER_SLICE = 6;
    const geoSlices: GeographyNode[][] = [];
    for (let i = 0; i < selectedGeos.length; i += MAX_AREAS_PER_SLICE) {
      geoSlices.push(selectedGeos.slice(i, i + MAX_AREAS_PER_SLICE));
    }

    let sectionsHtml = '';
    for (const sec of REPORT_SECTIONS) {
      let sliceTablesHtml = '';

      geoSlices.forEach((geoSlice, sliceIdx) => {
        const isWideSlice = geoSlice.length >= 5;
        const charColPct = geoSlice.length <= 2 ? 32 : geoSlice.length <= 4 ? 25 : 21;
        const combColPct = geoSlice.length <= 2 ? 20 : geoSlice.length <= 4 ? 16 : 14;
        const sliceStartNum = sliceIdx * MAX_AREAS_PER_SLICE + 1;
        const sliceEndNum = sliceStartNum + geoSlice.length - 1;
        const sliceBadge =
          geoSlices.length > 1
            ? `<div style="font-size:9.5px;font-weight:700;color:#334B58;margin:6px 0 4px 0;">Area Columns ${sliceStartNum}–${sliceEndNum} of ${selectedGeos.length} (Combined Total repeated for reference)</div>`
            : '';

        let rowsHtml = '';
        for (const mid of sec.metricIds) {
          const meta = charById.get(mid);
          if (!meta) continue;
          const comb = computeCombinedMetric(dataset, disjointGeos, meta);
          const combDelta = formatDelta(comb.pctChange, meta.unit);

          const is2020OperatingMetric =
            mid === 'rev_total_dollars' ||
            mid === 'avg_rev_per_farm' ||
            mid === 'exp_total_dollars' ||
            mid === 'avg_exp_per_farm' ||
            mid === 'avg_net_income_per_farm' ||
            mid === 'net_operating_margin_pct';
          const baseYearLabel = is2020OperatingMetric ? '2015' : '2016';

          let geoCellsHtml = '';
          for (const g of geoSlice) {
            const obs = getObservation(dataset, g.id, meta);
            const d = formatDelta(obs.pctChange, meta.unit);
            const mainStr = escapeHtml(fmtPrintVal(obs.val2021, meta.unit, obs.status, isWideSlice));
            const subStr =
              obs.pctOfBase !== null && meta.unit === 'FARMS'
                ? `${formatCleanPct(obs.pctOfBase)} of farms`
                : obs.pctChange !== null
                ? `${escapeHtml(d.text)} vs ${baseYearLabel}`
                : '';
            geoCellsHtml += `
              <td style="text-align:right;padding:5px 6px;border:1px solid #CBD5E1;vertical-align:top;overflow-wrap:break-word;">
                <div style="font-weight:700;color:#0F172A;font-size:${isWideSlice ? '10px' : '11px'};line-height:1.25;">${mainStr}</div>
                <div style="font-size:${isWideSlice ? '8.5px' : '9.5px'};color:#475569;line-height:1.2;margin-top:1px;min-height:11px;white-space:normal;">${subStr || '&nbsp;'}</div>
              </td>
            `;
          }

          const rawCombFormatted = escapeHtml(fmtPrintVal(comb.val2021, meta.unit, null, isWideSlice));
          const combMainStr = comb.allSuppressed
            ? 'x / F (Withheld)'
            : comb.isPartialSuppression
            ? comb.isRateOrAvg
              ? `${rawCombFormatted}*`
              : comb.val2021 === 0
              ? 'Withheld (x/F)*'
              : `≥ ${rawCombFormatted}*`
            : rawCombFormatted;

          const combSubStr = comb.allSuppressed
            ? `All ${disjointGeos.length} areas withheld`
            : comb.isPartialSuppression
            ? comb.isRateOrAvg
              ? `*Unsuppressed avg (${comb.suppressedCount}/${disjointGeos.length} withheld)`
              : `*Min. total (${comb.suppressedCount}/${disjointGeos.length} withheld)`
            : comb.pctOfBase !== null && meta.unit === 'FARMS'
            ? `${formatCleanPct(comb.pctOfBase)} of farms`
            : comb.pctChange !== null
            ? `${escapeHtml(combDelta.text)} vs ${baseYearLabel}`
            : '';

          const combSubColor = comb.isPartialSuppression || comb.allSuppressed ? '#B45309' : '#334B58';

          rowsHtml += `
            <tr>
              <td style="padding:5px 7px;border:1px solid #CBD5E1;font-weight:600;color:#1E293B;font-size:${isWideSlice ? '10px' : '11px'};vertical-align:top;overflow-wrap:break-word;">
                <div style="line-height:1.25;">${escapeHtml(formatVisualLabel(meta.shortName))}</div>
                <span style="display:block;font-size:8.8px;color:#334155;font-weight:500;font-family:Arial,sans-serif;margin-top:1px;">StatCan Table ${escapeHtml(meta.statcanTable)}</span>
              </td>
              <td style="text-align:right;padding:5px 7px;border:1px solid #D7182A;background:#EDE6DE;border-left:2px solid #D7182A;border-right:2px solid #D7182A;vertical-align:top;overflow-wrap:break-word;">
                <div style="font-weight:800;color:#334B58;font-size:${isWideSlice ? '10.5px' : '11.5px'};line-height:1.25;">${combMainStr}</div>
                <div style="font-size:${isWideSlice ? '8.5px' : '9.2px'};color:${combSubColor};font-weight:600;line-height:1.2;margin-top:1px;min-height:11px;white-space:normal;">${combSubStr || '&nbsp;'}</div>
              </td>
              ${geoCellsHtml}
            </tr>
          `;
        }

        const geoHeadersHtml = geoSlice
          .map(
            (g) => `
            <th style="text-align:right;padding:6px 6px;background:#334B58;color:#FFFFFF;font-size:${isWideSlice ? '9.5px' : '10.5px'};font-weight:700;border:1px solid #334B58;overflow-wrap:break-word;">
              ${escapeHtml(g.cleanName)}
              <span style="display:block;font-size:8px;font-weight:400;color:#EDE6DE;">
                ${escapeHtml(formatGeoLevelLong(g.level))}
              </span>
            </th>
          `
          )
          .join('');

        sliceTablesHtml += `
          ${sliceBadge}
          <table style="width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:${sliceIdx < geoSlices.length - 1 ? '10px' : '0'};">
            <thead>
              <tr>
                <th style="text-align:left;padding:6px 7px;background:#334B58;color:#FFFFFF;font-size:10px;width:${charColPct}%;border:1px solid #334B58;">
                  Agricultural Characteristic
                </th>
                <th style="text-align:right;padding:6px 7px;background:#D7182A;color:#FFFFFF;font-size:10px;width:${combColPct}%;font-weight:800;border:1px solid #D7182A;border-left:2px solid #D7182A;border-right:2px solid #D7182A;">
                  COMBINED TOTAL (${disjointGeos.length} ${disjointGeos.length === 1 ? 'Area' : 'Areas'})
                  <span style="display:block;font-size:8px;font-weight:400;color:#EDE6DE;">${escapeHtml(combinedColSubtitle)}</span>
                </th>
                ${geoHeadersHtml}
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        `;
      });

      sectionsHtml += `
        <div class="report-section" style="margin-bottom:18px;">
          <div class="section-header-block" style="background:#F8FAFC;border-left:4px solid #D7182A;padding:6px 10px;margin-bottom:6px;">
            <div style="font-size:12.5px;font-weight:800;color:#334B58;text-transform:uppercase;">${escapeHtml(sec.title.replace(/\s*\(NAICS\)/gi, ''))}</div>
            <div style="font-size:9.5px;color:#475569;">${escapeHtml(sec.subtitle)}</div>
          </div>
          ${sliceTablesHtml}
        </div>
      `;
    }

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${safeReportTitle}</title>
          <style>
            @page { size: landscape; margin: 10mm; }
            body {
              font-family: Arial, Roboto, Helvetica, sans-serif;
              color: #0F172A;
              margin: 0;
              padding: 16px;
              background: #FFFFFF;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            table { page-break-inside: auto; }
            thead { display: table-header-group; }
            tr, td, th {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            .section-header-block {
              page-break-after: avoid !important;
              break-after: avoid !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            @media print {
              .no-print-bar { display: none !important; }
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="no-print-bar" style="background:#334B58;color:#FFFFFF;padding:10px 16px;border-radius:6px;margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;">
            <div>
              <strong>OFA Printable Multi-Area Profile Ready</strong> — Select <em>"Save as PDF"</em> or your printer in the print dialog.
            </div>
            <button onclick="window.print()" style="background:#D7182A;color:#FFFFFF;border:none;padding:8px 16px;border-radius:4px;font-weight:700;cursor:pointer;">
              Print / Save as PDF Now
            </button>
          </div>

          <div style="border-bottom:3px solid #D7182A;padding-bottom:10px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:16px;">
            <div>
              <div style="font-size:10px;font-weight:800;color:#D7182A;letter-spacing:0.06em;text-transform:uppercase;">
                ONTARIO FEDERATION OF AGRICULTURE (OFA) • MULTI-AREA PROFILE REPORT
              </div>
              <h1 style="margin:3px 0 4px 0;font-size:18px;font-weight:900;color:#334B58;">
                ${safeReportTitle}
              </h1>
              <div style="font-size:10.5px;color:#475569;">
                <strong>Included Geographies (${selectedGeos.length}):</strong> ${areaListText}
              </div>
            </div>
            <div style="text-align:right;font-size:9.5px;color:#64748B;flex-shrink:0;">
              <img src="${logoUrl}" alt="Ontario Federation of Agriculture" style="height:30px;width:auto;display:inline-block;margin-bottom:4px;" />
              <div><strong>Source:</strong> Statistics Canada Census of Agriculture (2021 &amp; 2016)</div>
              <div>Official Tables 32-10-0153-01 to 32-10-0445-01</div>
            </div>
          </div>

          ${sectionsHtml}

          <div style="margin-top:12px;padding-top:8px;border-top:1px solid #CBD5E1;font-size:9px;color:#475569;">
            <strong>Methodology &amp; Confidentiality Note:</strong> Combined totals marked with <strong>≥ [Value]*</strong> indicate a minimum unsuppressed floor where one or more constituent geographies are suppressed (<strong>x</strong>) by Statistics Canada under the <em>Statistics Act</em>. Percentage-unit metrics (such as Net Operating Margin %) report 2016–2021 shifts in percentage points (<strong>pts</strong>); all count, acreage, and dollar metrics report relative percentage growth (<strong>%</strong>).
          </div>
          <div style="margin-top:6px;padding-top:6px;border-top:1px solid #D7182A;font-size:9.5px;font-weight:700;color:#000000;display:flex;justify-content:space-between;align-items:center;">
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

  // Export CSV for Excel
  const handleExportCsv = () => {
    if (selectedGeos.length === 0) return;
    const combHeaderPrefix = hasHierarchyOverlap
      ? `COMBINED UNION (${disjointGeos.length} Disjoint of ${selectedGeos.length} Areas)`
      : `COMBINED TOTAL`;
    const headers = [
      'Section',
      'Characteristic',
      'StatCan Table',
      'Unit',
      `${combHeaderPrefix} (2021)`,
      `${combHeaderPrefix} (2016)`,
      `COMBINED CHANGE`,
      ...selectedGeos.flatMap((g) => [
        `${g.cleanName} (2021)`,
        `${g.cleanName} (2016)`,
        `${g.cleanName} (Change)`
      ])
    ];

    const rows: Array<Array<string | number | null>> = [];
    for (const sec of REPORT_SECTIONS) {
      for (const mid of sec.metricIds) {
        const meta = charById.get(mid);
        if (!meta) continue;
        const comb = computeCombinedMetric(dataset, disjointGeos, meta);
        const deltaUnit = meta.unit === 'PERCENT' ? ' pts' : '%';
        const comb21Cell = comb.allSuppressed
          ? 'x / F (All Suppressed)'
          : comb.isPartialSuppression && comb.val2021 !== null
          ? comb.isRateOrAvg
            ? `${Math.round(comb.val2021 * 10) / 10}* (Unsuppressed avg; ${comb.suppressedCount} area[s] 'x'/'F')`
            : `>= ${Math.round(comb.val2021 * 10) / 10} (Min. unsuppressed; ${comb.suppressedCount} area[s] 'x'/'F')`
          : comb.val2021 !== null
          ? Math.round(comb.val2021 * 10) / 10
          : 'N/A';

        const row: Array<string | number | null> = [
          sec.title,
          meta.name,
          meta.statcanTable,
          meta.unit,
          comb21Cell,
          comb.val2016 !== null ? Math.round(comb.val2016 * 10) / 10 : 'N/A',
          comb.pctChange !== null ? `${comb.pctChange.toFixed(1)}${deltaUnit}` : 'N/A'
        ];
        for (const g of selectedGeos) {
          const obs = getObservation(dataset, g.id, meta);
          row.push(
            obs.val2021 !== null
              ? obs.val2021
              : obs.status === 'x'
              ? 'x (Suppressed)'
              : obs.status === 'F'
              ? 'F (Unreliable)'
              : 'N/A',
            obs.val2016 !== null ? obs.val2016 : 'N/A',
            obs.pctChange !== null ? `${obs.pctChange.toFixed(1)}${deltaUnit}` : 'N/A'
          );
        }
        rows.push(row);
      }
    }

    downloadCsvFile('OFA_Combined_Multi_Area_Farm_Profile.csv', headers, rows);
  };

  const isPickerVisible = showAreaPicker || selectedGeos.length === 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Custom Multi-Area Combined and Individual Breakdown Report Builder"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 print:static print:inset-auto print:bg-white print:p-0 print:block"
    >
      <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-7xl h-[92vh] flex flex-col overflow-hidden print:h-auto print:max-w-none print:overflow-visible print:shadow-none print:border-0">
        {/* Top Modal Header */}
        <div className="no-print bg-[#334B58] border-b-2 border-[#D7182A] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#ECA842]" />
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wide">
                Custom Multi-Area Combined &amp; Individual Breakdown Report Builder
              </h2>
              <p className="text-[11px] text-[#EDE6DE]">
                Combine any Counties, Districts, or Townships into a single Combined Total column alongside each Individual Area&apos;s breakdown
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedGeos.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded bg-white/15 hover:bg-white/25 disabled:opacity-40 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel (CSV)</span>
            </button>
            <button
              type="button"
              disabled={selectedGeos.length === 0}
              onClick={handlePrintPdfReport}
              className="inline-flex items-center gap-1.5 rounded bg-[#D7182A] hover:bg-[#B81423] disabled:opacity-40 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded bg-white/10 hover:bg-white/20 p-1.5 text-white cursor-pointer"
              title="Close Report Builder"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Controls Bar: Presets + Add Area Search + Selected Areas Pills */}
        <div className="no-print bg-slate-50 border-b border-slate-200 p-3 space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold text-[#334B58] uppercase mr-1">
                1-Click OFA Presets:
              </span>
              <button
                type="button"
                onClick={() => applyPreset('nipissing_parry_sound_cd')}
                className="px-2.5 py-1 rounded bg-[#334B58] text-white text-[11px] font-bold hover:bg-[#243640] cursor-pointer"
              >
                Parry Sound + Nipissing (Districts)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('east_nipissing_parry_sound_exact_ofa')}
                className="px-2.5 py-1 rounded bg-[#D7182A] text-white text-[11px] font-bold hover:bg-[#B81423] cursor-pointer"
              >
                East Nipissing Twps + Parry Sound (Exact OFA Federation)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('nipissing_parry_sound_all_townships')}
                className="px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
              >
                All 16 Nipissing &amp; Parry Sound Townships
              </button>
              <button
                type="button"
                onClick={() => applyPreset('haldimand_norfolk')}
                className="px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Haldimand + Norfolk
              </button>
              <button
                type="button"
                onClick={() => applyPreset('sdg')}
                className="px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Stormont, Dundas &amp; Glengarry
              </button>
              <button
                type="button"
                onClick={() => applyPreset('western_ont_core')}
                className="px-2.5 py-1 rounded bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
              >
                Huron + Perth + Wellington + Oxford
              </button>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2 items-center">
            {/* Report Title Input */}
            <div className="col-span-12 md:col-span-5 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => {
                  setReportTitle(e.target.value);
                  setCustomTitleEdited(true);
                }}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-[#334B58]"
                placeholder="Custom Report Title..."
              />
            </div>

            {/* Add Any Area Search Input + Visual Checklist Button */}
            <div className="col-span-12 md:col-span-7 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#334B58] absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Type to add any County, District, Township, or Town..."
                  className="w-full rounded border border-slate-300 bg-white pl-8 pr-7 py-1.5 text-xs font-medium text-slate-800 focus:border-[#334B58] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {searchQuery.trim() && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-50 max-h-60 overflow-y-auto rounded-md bg-white shadow-xl border border-slate-300 divide-y divide-slate-100">
                    {searchResults.map(({ geo }) => {
                      const alreadyAdded = selectedGeos.some((g) => g.id === geo.id);
                      return (
                        <button
                          key={geo.id}
                          type="button"
                          onClick={() => {
                            if (!alreadyAdded) {
                              updateSelectedGeos([...selectedGeos, geo]);
                            }
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-slate-50 flex items-center justify-between text-xs cursor-pointer"
                        >
                          <div>
                            <span className="font-bold text-[#334B58]">{geo.cleanName}</span>
                            <span className="ml-2 text-[10px] text-slate-500">
                              {geo.hierarchyPath}
                            </span>
                          </div>
                          {alreadyAdded ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#334B58]">
                              <Check className="w-3 h-3" /> Added
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#D7182A]">
                              <Plus className="w-3 h-3" /> Add to Report
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowAreaPicker((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold border transition cursor-pointer shrink-0 ${
                  isPickerVisible
                    ? 'bg-[#334B58] text-white border-[#334B58]'
                    : 'bg-white text-[#334B58] border-[#334B58]/30 hover:bg-slate-100'
                }`}
              >
                <ListChecks className="w-4 h-4" />
                <span>{isPickerVisible ? 'Hide Area Checklist' : 'Browse & Check Areas'}</span>
              </button>
            </div>
          </div>

          {/* Active Areas Pills + Prominent "Clear All Areas" Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase text-[#334B58]">
                Areas in Report ({selectedGeos.length}):
              </span>
              {selectedGeos.length === 0 ? (
                <span className="text-xs italic text-amber-700 font-medium">
                  No areas selected — check the boxes below or type an area name above to build your custom report.
                </span>
              ) : (
                selectedGeos.map((g) => (
                  <span
                    key={g.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE6DE] border border-[#334B58]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#334B58]"
                  >
                    <span>{g.cleanName}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedGeos(selectedGeos.filter((item) => item.id !== g.id))
                      }
                      className="text-slate-500 hover:text-[#D7182A] cursor-pointer ml-0.5"
                      title={`Remove ${g.cleanName}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))
              )}
            </div>

            {selectedGeos.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  updateSelectedGeos([], 'Custom Multi-Area Agricultural Profile Report');
                  setShowAreaPicker(true);
                }}
                className="inline-flex items-center gap-1.5 rounded bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1 text-xs font-bold text-[#D7182A] transition cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Areas &amp; Start Fresh</span>
              </button>
            )}
          </div>

          {/* Hierarchy Overlap Guard Banner */}
          {hasHierarchyOverlap && (
            <div className="rounded-md bg-amber-50 border border-amber-300 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold">Overlapping Geography Hierarchy Detected: </span>
                  <span>
                    {overlaps
                      .slice(0, 3)
                      .map(
                        (p) =>
                          `${p.child.cleanName} (${formatGeoLevelBadge(p.child.level)}) is inside ${p.ancestor.cleanName} (${formatGeoLevelBadge(p.ancestor.level)})`
                      )
                      .join('; ')}
                    {overlaps.length > 3 ? ` (+${overlaps.length - 3} more)` : ''}. To prevent
                    double-counting, <strong>COMBINED TOTAL</strong> sums only the{' '}
                    <strong>{disjointGeos.length}</strong> non-overlapping parent union.
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => updateSelectedGeos(leafGeos)}
                  className="rounded bg-amber-700 hover:bg-amber-800 px-2.5 py-1 text-[11px] font-bold text-white transition cursor-pointer"
                  title="Drop parent region(s) and keep only the selected finer sub-areas"
                >
                  Keep Sub-Areas Only ({leafGeos.length})
                </button>
                <button
                  type="button"
                  onClick={() => updateSelectedGeos(disjointGeos)}
                  className="rounded bg-white hover:bg-amber-100 border border-amber-400 px-2.5 py-1 text-[11px] font-bold text-amber-900 transition cursor-pointer"
                  title="Drop child sub-areas already contained inside a selected parent region"
                >
                  Keep Parent Union ({disjointGeos.length})
                </button>
              </div>
            </div>
          )}

          {/* Interactive Visual Area Checklist Drawer */}
          {isPickerVisible && (
            <div className="mt-2 rounded-md bg-white border-2 border-[#334B58]/20 p-3 shadow-inner">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase text-[#334B58]">
                    Check Any Areas Below to Add/Remove Them:
                  </span>
                  <span className="text-[11px] text-slate-500">
                    ({browsableGeos.length} available in current filter)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={pickerLevel}
                    onChange={(e) => setPickerLevel(e.target.value as GeoLevel)}
                    className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-[#334B58]"
                  >
                    <option value="Counties / Census Divisions (CD)">
                      Counties &amp; Districts
                    </option>
                    <option value="Townships / Subdivisions (CCS)">
                      Townships &amp; Municipalities
                    </option>
                    <option value="Census Agricultural Regions (CAR)">
                      Agricultural Regions
                    </option>
                    <option value="Provinces & Territories">Provinces</option>
                  </select>

                  <select
                    value={pickerProvince}
                    onChange={(e) => {
                      setPickerProvince(e.target.value);
                      setPickerRegionFilter('ALL');
                    }}
                    className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700"
                  >
                    <option value="35">Ontario Only</option>
                    <option value="ALL">All Provinces</option>
                  </select>

                  {pickerProvince === '35' && (
                    <select
                      value={pickerRegionFilter}
                      onChange={(e) => setPickerRegionFilter(e.target.value)}
                      className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700"
                    >
                      <option value="ALL">All 5 Ontario Regions</option>
                      <option value="Northern Ontario">Northern Ontario</option>
                      <option value="Eastern Ontario">Eastern Ontario</option>
                      <option value="Central Ontario">Central Ontario</option>
                      <option value="Western Ontario">Western Ontario</option>
                      <option value="Southern Ontario">Southern Ontario</option>
                    </select>
                  )}

                  <input
                    type="text"
                    value={pickerFilterText}
                    onChange={(e) => setPickerFilterText(e.target.value)}
                    placeholder="Filter checklist..."
                    className="rounded border border-slate-300 px-2 py-1 text-xs w-36"
                  />

                  {selectedGeos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAreaPicker(false)}
                      className="rounded bg-[#D7182A] px-3 py-1 text-xs font-bold text-white hover:bg-[#B81423] cursor-pointer"
                    >
                      Done Picking ({selectedGeos.length}) ✓
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5 max-h-48 overflow-y-auto p-1">
                {browsableGeos.map((g) => {
                  const isChecked = selectedGeos.some((item) => item.id === g.id);
                  const farms = getRawNumber(dataset, g.id, 'total_farms', 0);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGeoSelection(g)}
                      className={`text-left px-2.5 py-1.5 rounded border text-xs flex items-center justify-between gap-1.5 transition cursor-pointer ${
                        isChecked
                          ? 'bg-[#334B58] text-white border-[#334B58] font-bold shadow-2xs'
                          : 'bg-slate-50/70 hover:bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isChecked ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#ECA842] shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate" title={g.name}>
                          {g.cleanName}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] shrink-0 ${
                          isChecked ? 'text-[#EDE6DE]' : 'text-slate-400'
                        }`}
                      >
                        {farms ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Main Scrollable Report Preview Table */}
        <div className="flex-1 overflow-auto p-4 space-y-5 bg-white">
          {selectedGeos.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
              <Layers className="w-10 h-10 text-[#D7182A] mb-2 opacity-80" />
              <div className="text-base font-extrabold text-[#334B58] mb-1">
                Ready to Build Your Custom Multi-Area Report
              </div>
              <p className="text-xs max-w-md mb-4">
                Check the boxes for any Counties, Districts, or Townships in the checklist above (or type a name in the search box) to generate a side-by-side &amp; combined profile.
              </p>
              <button
                type="button"
                onClick={() => applyPreset('nipissing_parry_sound_cd')}
                className="inline-flex items-center gap-1.5 rounded bg-[#334B58] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#243640] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Parry Sound + Nipissing Example</span>
              </button>
            </div>
          ) : (
            REPORT_SECTIONS.map((sec) => (
              <div
                key={sec.title}
                className="border border-slate-200 rounded-md overflow-hidden shadow-2xs"
              >
                <div className="bg-slate-100 px-3.5 py-2 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#334B58]">
                      {sec.title.replace(/\s*\(NAICS\)/gi, '')}
                    </h3>
                    <p className="text-[10px] text-slate-500">{sec.subtitle}</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#334B58] text-white text-[11px]">
                        <th className="py-2 px-3 min-w-[210px] sticky left-0 bg-[#334B58] z-10">
                          Agricultural Metric
                        </th>
                        <th className="py-2 px-3 text-right min-w-[160px] bg-[#D7182A] font-extrabold border-x-2 border-[#D7182A]">
                          <div>{hasHierarchyOverlap ? 'COMBINED UNION' : 'COMBINED TOTAL'}</div>
                          <div className="text-[9px] font-normal text-[#EDE6DE]">
                            {hasHierarchyOverlap
                              ? `${disjointGeos.length} Disjoint of ${selectedGeos.length} Areas`
                              : `All ${selectedGeos.length} Selected Area${selectedGeos.length > 1 ? 's' : ''}`}
                          </div>
                        </th>
                        {selectedGeos.map((g) => (
                          <th key={g.id} className="py-2 px-3 text-right min-w-[135px]">
                            <div className="font-bold">{g.cleanName}</div>
                            <div className="text-[9px] font-normal text-[#EDE6DE]">
                              {formatGeoLevelLong(g.level).replace(/\s*\([A-Z]+\)/g, '')}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {sec.metricIds.map((mid) => {
                        const meta = charById.get(mid);
                        if (!meta) return null;
                        const is2020OperatingMetric =
                          mid === 'rev_total_dollars' ||
                          mid === 'avg_rev_per_farm' ||
                          mid === 'exp_total_dollars' ||
                          mid === 'avg_exp_per_farm' ||
                          mid === 'avg_net_income_per_farm' ||
                          mid === 'net_operating_margin_pct';
                        const baseYearLong = is2020OperatingMetric ? '2015' : '2016';
                        const baseYearShort = is2020OperatingMetric ? '15' : '16';
                        const comb = computeCombinedMetric(dataset, disjointGeos, meta);
                        const combDelta = formatDelta(comb.pctChange, meta.unit);
                        const rawCombFormatted = formatMetricValue(comb.val2021, meta.unit, false);
                        const combDisplayStr = comb.allSuppressed
                          ? 'x / F (Suppressed)'
                          : comb.isPartialSuppression
                          ? comb.isRateOrAvg
                            ? `${rawCombFormatted}*`
                            : `≥ ${rawCombFormatted}*`
                          : rawCombFormatted;

                        return (
                          <tr key={mid} className="hover:bg-slate-50">
                            <td className="py-2 px-3 font-semibold text-slate-800 sticky left-0 bg-white z-10 border-r border-slate-100">
                              <div>{formatVisualLabel(meta.shortName)}</div>
                              <div className="text-[10px] text-slate-500 font-mono font-normal">
                                StatCan Table {meta.statcanTable}
                              </div>
                            </td>

                            {/* Combined Rollup Cell */}
                            <td className="py-2 px-3 text-right bg-[#EDE6DE]/55 border-x-2 border-[#D7182A]/35">
                              <div className="font-extrabold text-[#334B58] text-xs">
                                {combDisplayStr}
                              </div>
                              <div className="text-[10px] font-semibold">
                                {comb.allSuppressed ? (
                                  <span className="text-amber-700">
                                    All {disjointGeos.length} areas suppressed
                                  </span>
                                ) : comb.isPartialSuppression ? (
                                  <span
                                    className="text-amber-700"
                                    title={
                                      comb.isRateOrAvg
                                        ? "Computed strictly across paired unsuppressed geographies; one or more selected geographies are suppressed ('x'/'F') by Statistics Canada."
                                        : "Minimum unsuppressed floor: one or more selected geographies are suppressed ('x'/'F') by Statistics Canada for confidentiality."
                                    }
                                  >
                                    {comb.isRateOrAvg
                                      ? `*Unsuppressed avg (${comb.suppressedCount} of ${disjointGeos.length} areas suppressed)`
                                      : `*Min. total (${comb.suppressedCount} of ${disjointGeos.length} areas suppressed)`}
                                  </span>
                                ) : comb.pctOfBase !== null && meta.unit === 'FARMS' ? (
                                  <span className="text-[#D7182A]">
                                    {formatCleanPct(comb.pctOfBase)} of farms
                                  </span>
                                ) : comb.pctChange !== null ? (
                                  <span className="text-[#334B58]">{combDelta.text} vs {baseYearLong}</span>
                                ) : null}
                              </div>
                            </td>

                            {/* Individual Area Breakdown Cells */}
                            {selectedGeos.map((g) => {
                              const obs = getObservation(dataset, g.id, meta);
                              const delta = formatDelta(obs.pctChange, meta.unit);
                              return (
                                <td key={g.id} className="py-2 px-3 text-right">
                                  <div className="font-bold text-slate-800">
                                    {formatMetricValue(obs.val2021, meta.unit, false, obs.status)}
                                  </div>
                                  <div className="text-[10px] text-slate-500">
                                    {obs.pctOfBase !== null && meta.unit === 'FARMS' ? (
                                      <span className="text-[#334B58] font-medium">
                                        {formatCleanPct(obs.pctOfBase)}
                                      </span>
                                    ) : obs.pctChange !== null ? (
                                      <span
                                        className={
                                          delta.isPositive
                                            ? 'text-[#334B58] font-medium'
                                            : !delta.isNeutral
                                            ? 'text-amber-700 font-medium'
                                            : 'text-slate-400'
                                        }
                                      >
                                        {delta.text} vs {baseYearShort}
                                      </span>
                                    ) : null}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
