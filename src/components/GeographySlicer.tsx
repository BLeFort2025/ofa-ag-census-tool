import React, { useMemo, useState } from 'react';
import { GeoLevel, GeographyNode } from '../types/census';
import { cleanGeoLevelLabel } from '../utils/analytics';
import { searchGeographiesSmart } from '../utils/laypersonSearch';
import { HelpCircle, MapPin, RotateCcw, Search, Sparkles, X } from 'lucide-react';

export const GEO_LEVELS: GeoLevel[] = [
  'Country',
  'Provinces & Territories',
  'Census Agricultural Regions (CAR)',
  'Counties / Census Divisions (CD)',
  'Townships / Subdivisions (CCS)'
];

export const GEO_LEVEL_DEFINITIONS: Record<GeoLevel, string> = {
  Country:
    'National aggregate across all 10 provinces and 3 territories in the Statistics Canada Census of Agriculture.',
  'Provinces & Territories':
    'The 10 provinces of Canada published in the Census of Agriculture. Enables inter-provincial benchmarking of farm structure, commodities, and economics.',
  'Census Agricultural Regions (CAR)':
    'Sub-provincial agricultural regions (69 across Canada; 5 in Ontario: Southern, Western, Central, Eastern, and Northern Ontario) composed of groups of adjacent counties and districts.',
  'Counties / Census Divisions (CD)':
    'Counties, regional municipalities, and districts (283 agricultural counties and districts across Canada; 49 in Ontario aligned with OFA County & Regional Federations).',
  'Townships / Subdivisions (CCS)':
    'Consolidated municipal subdivisions and townships (1,750 active agricultural townships across Canada; 273 in Ontario) used for local municipal and official plan analysis.'
};

export function getGeoLevelDefinition(level: GeoLevel, geographies?: GeographyNode[]): string {
  if (!geographies || geographies.length === 0) return GEO_LEVEL_DEFINITIONS[level];
  const totalAtLevel = geographies.filter((g) => g.level === level).length;
  const onAtLevel = geographies.filter((g) => g.level === level && g.provinceCode === '35').length;
  if (level === 'Census Agricultural Regions (CAR)') {
    return `Sub-provincial agricultural regions (${totalAtLevel} across Canada; ${onAtLevel} in Ontario: Southern, Western, Central, Eastern, and Northern Ontario) composed of groups of adjacent counties and districts.`;
  }
  if (level === 'Counties / Census Divisions (CD)') {
    return `Counties, regional municipalities, and districts (${totalAtLevel.toLocaleString('en-CA')} agricultural counties and districts across Canada; ${onAtLevel} in Ontario aligned with OFA County & Regional Federations).`;
  }
  if (level === 'Townships / Subdivisions (CCS)') {
    return `Consolidated municipal subdivisions and townships (${totalAtLevel.toLocaleString('en-CA')} active agricultural townships across Canada; ${onAtLevel} in Ontario) used for local municipal and official plan analysis.`;
  }
  return GEO_LEVEL_DEFINITIONS[level];
}

interface SingleGeoSlicerProps {
  title?: string;
  geographies: GeographyNode[];
  selectedGeo: GeographyNode;
  onSelectGeo: (geo: GeographyNode) => void;
  onOpenGeoLocator?: () => void;
  accentColor?: string;
  onShowMapModal?: () => void;
  searchInputRef?: React.Ref<HTMLInputElement>;
}

export const SingleGeographySlicer: React.FC<SingleGeoSlicerProps> = ({
  title = 'Geography',
  geographies,
  selectedGeo,
  onSelectGeo,
  onOpenGeoLocator,
  accentColor = '#D7182A',
  onShowMapModal,
  searchInputRef
}) => {
  const [selectedLevel, setSelectedLevel] = useState<GeoLevel>(selectedGeo.level);
  const [provinceFilter, setProvinceFilter] = useState<string>(
    selectedGeo.provinceCode && selectedGeo.provinceCode !== '00' ? selectedGeo.provinceCode : '35'
  );
  const [quickSearchQuery, setQuickSearchQuery] = useState<string>('');
  const [showDefTooltip, setShowDefTooltip] = useState<boolean>(false);

  // Sync level & province filter if selectedGeo changes externally (e.g. from GeoLocator, Omnibox, or Map click)
  React.useEffect(() => {
    setSelectedLevel(selectedGeo.level);
    if (
      selectedGeo.provinceCode &&
      selectedGeo.provinceCode !== '00' &&
      provinceFilter !== 'ALL' &&
      provinceFilter !== selectedGeo.provinceCode
    ) {
      setProvinceFilter(selectedGeo.provinceCode);
    }
  }, [selectedGeo.id, selectedGeo.level, selectedGeo.provinceCode]);

  const provinces = useMemo(() => {
    return geographies
      .filter((g) => g.level === 'Provinces & Territories')
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [geographies]);

  // All-level smart search results when the user types in the Quick Find box
  const globalSmartMatches = useMemo(() => {
    if (!quickSearchQuery.trim()) return [];
    return searchGeographiesSmart(geographies, quickSearchQuery, {
      provinceFilter: 'ALL',
      levelFilter: 'ALL',
      limit: 25
    });
  }, [geographies, quickSearchQuery]);

  // Level-scoped dropdown options
  const matchingGeos = useMemo(() => {
    return geographies
      .filter((g) => {
        if (g.level !== selectedLevel) return false;
        if (selectedLevel !== 'Country' && selectedLevel !== 'Provinces & Territories') {
          if (provinceFilter !== 'ALL' && g.provinceCode !== provinceFilter) return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [geographies, selectedLevel, provinceFilter]);

  const handleLevelChange = (newLevel: GeoLevel) => {
    setSelectedLevel(newLevel);
    const candidates = geographies.filter((g) => {
      if (g.level !== newLevel) return false;
      if (newLevel !== 'Country' && newLevel !== 'Provinces & Territories' && provinceFilter !== 'ALL') {
        return g.provinceCode === provinceFilter;
      }
      return true;
    });
    // Prefer Ontario or Huron County when switching levels for instant OFA relevance
    const defaultPick =
      candidates.find((c) => c.provinceCode === '35' && c.cleanName.includes('Huron')) ||
      candidates.find((c) => c.provinceCode === '35') ||
      candidates[0];
    if (defaultPick) {
      onSelectGeo(defaultPick);
    }
  };

  return (
    <div className="rounded-md bg-white p-3 shadow-xs border border-slate-200/90 relative">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <span
            className="inline-block w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#334B58]">{title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {onOpenGeoLocator && (
            <button
              type="button"
              onClick={onOpenGeoLocator}
              className="text-[11px] font-semibold text-[#D7182A] underline hover:text-[#334B58] cursor-pointer"
            >
              Full Area Finder
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setProvinceFilter('35');
              setQuickSearchQuery('');
              const ont = geographies.find((g) => g.dguid === '2021A000235');
              if (ont) onSelectGeo(ont);
            }}
            title="Reset geography selection to Ontario"
            className="text-slate-400 hover:text-[#334B58] transition cursor-pointer p-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Layperson All-Level Quick Search Box */}
      <div className="relative mb-2">
        <Search className="w-3.5 h-3.5 text-[#334B58] absolute left-2.5 top-2" />
        <input
          ref={searchInputRef}
          type="text"
          value={quickSearchQuery}
          onChange={(e) => setQuickSearchQuery(e.target.value)}
          placeholder="Type any County, Township, Town, or OFA Area..."
          className="
            w-full rounded border border-slate-300 bg-[#F8FAFC] pl-8 pr-6 py-1.5
            text-[11px] font-medium text-slate-800 placeholder:text-slate-500
            focus:border-[#334B58] focus:bg-white focus:outline-none
          "
        />
        {quickSearchQuery && (
          <button
            type="button"
            onClick={() => setQuickSearchQuery('')}
            className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Instant All-Level Search Dropdown */}
        {quickSearchQuery.trim() && (
          <div className="absolute left-0 right-0 top-full mt-1 z-50 max-h-64 overflow-y-auto rounded-md bg-white shadow-xl border border-slate-300 divide-y divide-slate-100">
            {globalSmartMatches.length === 0 ? (
              <div className="p-2.5 text-[11px] text-slate-500">
                No matching area found. Try a nearby town or county name.
              </div>
            ) : (
              globalSmartMatches.map(({ geo, matchReason }) => (
                <button
                  key={geo.id}
                  type="button"
                  onClick={() => {
                    onSelectGeo(geo);
                    setSelectedLevel(geo.level);
                    setQuickSearchQuery('');
                  }}
                  className="w-full text-left px-2.5 py-2 hover:bg-[#EDE6DE]/45 transition flex flex-col gap-0.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#334B58]">{geo.cleanName}</span>
                    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                      {cleanGeoLevelLabel(geo.level)}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">{geo.hierarchyPath}</div>
                  {(matchReason || geo.ofaFederation) && (
                    <div className="text-[10px] font-semibold text-[#D7182A] flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate">{matchReason || geo.ofaFederation}</span>
                    </div>
                  )}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Stage 1: Geographic Level Selector + 'i' definition button */}
      <div className="relative mb-1.5 flex items-center gap-1">
        <select
          value={selectedLevel}
          onChange={(e) => handleLevelChange(e.target.value as GeoLevel)}
          className="
            w-full rounded border border-slate-300 bg-[#F8FAFC] px-2.5 py-1.5
            text-xs font-medium text-slate-800 focus:border-[#334B58] focus:outline-none
          "
        >
          {GEO_LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {cleanGeoLevelLabel(lvl)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowDefTooltip((prev) => !prev)}
          className="
            shrink-0 rounded bg-[#334B58] p-1.5 text-white hover:bg-[#243640]
            transition cursor-pointer
          "
          title="Geographic Level Definition"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      {showDefTooltip && (
        <div className="mb-2 rounded bg-[#334B58] p-2.5 text-[11px] text-white shadow-md">
          <div className="font-bold mb-1 flex items-center justify-between">
            <span>{cleanGeoLevelLabel(selectedLevel)}</span>
            <button
              type="button"
              onClick={() => setShowDefTooltip(false)}
              className="text-xs text-slate-300 hover:text-white"
            >
              ✕
            </button>
          </div>
          <p className="leading-relaxed text-slate-200">{getGeoLevelDefinition(selectedLevel, geographies)}</p>
        </div>
      )}

      {/* Optional Province Filter when CAR, CD, or CCS is active */}
      {selectedLevel !== 'Country' && selectedLevel !== 'Provinces & Territories' && (
        <div className="mb-1.5">
          <select
            value={provinceFilter}
            onChange={(e) => {
              const pCode = e.target.value;
              setProvinceFilter(pCode);
              const firstMatch = geographies.find(
                (g) => g.level === selectedLevel && (pCode === 'ALL' || g.provinceCode === pCode)
              );
              if (firstMatch) onSelectGeo(firstMatch);
            }}
            className="
              w-full rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px]
              font-medium text-slate-700 focus:border-[#334B58] focus:outline-none
            "
          >
            <option value="ALL">
              All of Canada ({geographies.filter((g) => g.level === selectedLevel).length})
            </option>
            {provinces.map((p) => {
              const pCount = geographies.filter(
                (g) => g.level === selectedLevel && g.provinceCode === p.provinceCode
              ).length;
              return (
                <option key={p.provinceCode} value={p.provinceCode}>
                  {p.cleanName} ({pCount})
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Stage 2: Specific Geography Dropdown */}
      <select
        value={selectedGeo.id}
        onChange={(e) => {
          const found = geographies.find((g) => g.id === e.target.value);
          if (found) onSelectGeo(found);
        }}
        className="
          w-full rounded border border-slate-300 bg-white px-2.5 py-1.5
          text-xs font-semibold text-[#334B58] focus:border-[#334B58] focus:outline-none
        "
      >
        {matchingGeos.map((g) => (
          <option key={g.id} value={g.id}>
            {g.cleanName}
          </option>
        ))}
      </select>

      {/* Sub-caption showing Hierarchy Path & OFA Federation Badge */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-500">
        <span className="truncate max-w-full" title={selectedGeo.hierarchyPath}>
          {selectedGeo.hierarchyPath}
        </span>
        {selectedGeo.ofaFederation && (
          <span className="inline-flex items-center rounded bg-[#EDE6DE] px-1.5 py-0.5 font-semibold text-[#334B58]">
            OFA: {selectedGeo.ofaFederation}
          </span>
        )}
      </div>

      {onShowMapModal && (
        <button
          type="button"
          onClick={onShowMapModal}
          className="
            mt-2 w-full flex items-center justify-center gap-1.5 rounded border border-slate-200
            bg-[#F8FAFC] py-1 text-[11px] font-medium text-[#334B58] hover:bg-slate-100
            transition cursor-pointer
          "
        >
          <MapPin className="w-3.5 h-3.5 text-[#D7182A]" />
          <span>Click here to show map & nearby regions</span>
        </button>
      )}
    </div>
  );
};

interface MultiGeoScopeSlicerProps {
  title?: string;
  geographies: GeographyNode[];
  selectedLevel: GeoLevel;
  onChangeLevel: (lvl: GeoLevel) => void;
  selectedProvince: string;
  onChangeProvince: (provCode: string) => void;
  selectedParentCarId: string;
  onChangeParentCarId: (carId: string) => void;
  onOpenGeoLocator?: () => void;
  matchingCount: number;
}

export const MultiGeographyScopeSlicer: React.FC<MultiGeoScopeSlicerProps> = ({
  title = 'Geographies',
  geographies,
  selectedLevel,
  onChangeLevel,
  selectedProvince,
  onChangeProvince,
  selectedParentCarId,
  onChangeParentCarId,
  onOpenGeoLocator,
  matchingCount
}) => {
  const [showDefTooltip, setShowDefTooltip] = useState(false);

  const provinces = useMemo(
    () =>
      geographies
        .filter((g) => g.level === 'Provinces & Territories')
        .sort((a, b) => a.name.localeCompare(b.name)),
    [geographies]
  );

  const availableCars = useMemo(() => {
    if (selectedProvince === 'ALL') return [];
    return geographies
      .filter(
        (g) =>
          g.level === 'Census Agricultural Regions (CAR)' && g.provinceCode === selectedProvince
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [geographies, selectedProvince]);

  return (
    <div className="rounded-md bg-white p-3 shadow-xs border border-slate-200/90">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#334B58]">{title}</h3>
        <div className="flex items-center gap-2">
          {onOpenGeoLocator && (
            <button
              type="button"
              onClick={onOpenGeoLocator}
              className="text-[11px] font-semibold text-[#D7182A] underline hover:text-[#334B58] cursor-pointer"
            >
              Full Area Finder
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onChangeLevel('Counties / Census Divisions (CD)');
              onChangeProvince('35');
              onChangeParentCarId('ALL');
            }}
            title="Reset scope to Ontario Counties & Districts"
            className="text-slate-400 hover:text-[#334B58] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Geographic Level */}
      <div className="flex items-center gap-1 mb-2">
        <select
          value={selectedLevel}
          onChange={(e) => {
            onChangeLevel(e.target.value as GeoLevel);
            onChangeParentCarId('ALL');
          }}
          className="
            w-full rounded border border-slate-300 bg-[#F8FAFC] px-2.5 py-1.5
            text-xs font-medium text-slate-800 focus:border-[#334B58] focus:outline-none
          "
        >
          {GEO_LEVELS.filter((l) => l !== 'Country').map((lvl) => (
            <option key={lvl} value={lvl}>
              {cleanGeoLevelLabel(lvl)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setShowDefTooltip((prev) => !prev)}
          className="shrink-0 rounded bg-[#334B58] p-1.5 text-white hover:bg-[#243640] transition cursor-pointer"
          title="Geographic Level Definition"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </div>

      {showDefTooltip && (
        <div className="mb-2 rounded bg-[#334B58] p-2.5 text-[11px] text-white shadow-md">
          <div className="font-bold mb-1 flex items-center justify-between">
            <span>{cleanGeoLevelLabel(selectedLevel)}</span>
            <button
              type="button"
              onClick={() => setShowDefTooltip(false)}
              className="text-xs text-slate-300 hover:text-white"
            >
              ✕
            </button>
          </div>
          <p className="leading-relaxed text-slate-200">{getGeoLevelDefinition(selectedLevel, geographies)}</p>
        </div>
      )}

      {/* Province / Scope Selector */}
      <select
        value={selectedProvince}
        onChange={(e) => {
          onChangeProvince(e.target.value);
          onChangeParentCarId('ALL');
        }}
        className="
          w-full rounded border border-slate-300 bg-white px-2.5 py-1.5
          text-xs font-semibold text-[#334B58] focus:border-[#334B58] focus:outline-none
        "
      >
        <option value="ALL">All of Canada</option>
        {provinces.map((p) => (
          <option key={p.provinceCode} value={p.provinceCode}>
            {p.cleanName}
          </option>
        ))}
      </select>

      {/* Sub-provincial CAR / OMAFA Region filter when a province is selected and level is CD or CCS */}
      {availableCars.length > 0 &&
        (selectedLevel === 'Counties / Census Divisions (CD)' ||
          selectedLevel === 'Townships / Subdivisions (CCS)') && (
          <select
            value={selectedParentCarId}
            onChange={(e) => onChangeParentCarId(e.target.value)}
            className="
              mt-1.5 w-full rounded border border-slate-200 bg-slate-50 px-2 py-1
              text-[11px] font-medium text-slate-700 focus:border-[#334B58] focus:outline-none
            "
          >
            <option value="ALL">All Agricultural Regions in Province</option>
            {availableCars.map((c) => (
              <option key={c.id} value={c.id}>
                {c.cleanName}
              </option>
            ))}
          </select>
        )}

      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
        <span>Active scope:</span>
        <span className="font-semibold text-[#334B58]">{matchingCount} geographies</span>
      </div>
    </div>
  );
};
