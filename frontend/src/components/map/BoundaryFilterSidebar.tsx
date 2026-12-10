import React, { useEffect, useMemo, useState } from 'react';
import { Filter, MapPin, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  AdminState,
  getIndiaBoundaries,
  SelectedBoundary
} from '../../services/indiaBoundaries';

interface BoundaryFilterSidebarProps {
  selectedBoundary: SelectedBoundary | null;
  onSelectBoundary: (boundary: SelectedBoundary | null) => void;
  clipToBoundary: boolean;
  onToggleClip: (clip: boolean) => void;
}

const featureKey = (featureIds: number[]) => featureIds.join(',');

export const BoundaryFilterSidebar: React.FC<BoundaryFilterSidebarProps> = ({
  selectedBoundary,
  onSelectBoundary,
  clipToBoundary,
  onToggleClip
}) => {
  const [states, setStates] = useState<AdminState[]>([]);
  const [loadingIndex, setLoadingIndex] = useState(true);
  const [indexError, setIndexError] = useState('');

  useEffect(() => {
    let active = true;
    getIndiaBoundaries()
      .then((boundaries) => {
        if (active) setStates(boundaries);
      })
      .catch((error: unknown) => {
        console.error('Failed to load the India LGD index', error);
        if (active) {
          setIndexError(
            error instanceof Error ? error.message : 'Unknown loading error'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingIndex(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedStateObj = useMemo(
    () => states.find((state) => state.name === selectedBoundary?.state) || null,
    [states, selectedBoundary?.state]
  );

  const selectedDistrictObj = useMemo(
    () => {
      if (!selectedStateObj || !selectedBoundary?.district) return null;
      const expectedFeatureIds =
        selectedBoundary.districtFeatureIds ||
        (selectedBoundary.level === 'district'
          ? selectedBoundary.featureIds
          : undefined);
      return selectedStateObj.districts.find(
        (district) =>
          district.name === selectedBoundary.district &&
          (!expectedFeatureIds ||
            featureKey(district.featureIds) === featureKey(expectedFeatureIds))
      ) || null;
    },
    [
      selectedStateObj,
      selectedBoundary?.district,
      selectedBoundary?.districtFeatureIds,
      selectedBoundary?.featureIds,
      selectedBoundary?.level
    ]
  );
  const availableSubDistricts = selectedDistrictObj?.subDistricts || [];

  const handleStateChange = (stateName: string) => {
    if (!stateName) {
      onSelectBoundary(null);
      return;
    }
    const st = states.find((state) => state.name === stateName);
    if (st) {
      onSelectBoundary({
        state: st.name,
        bbox: st.bbox,
        featureIds: st.featureIds,
        level: 'state'
      });
    }
  };

  const handleDistrictChange = (districtName: string) => {
    if (!selectedStateObj) return;
    if (!districtName) {
      onSelectBoundary({
        state: selectedStateObj.name,
        bbox: selectedStateObj.bbox,
        featureIds: selectedStateObj.featureIds,
        level: 'state'
      });
      return;
    }
    const dist = selectedStateObj.districts.find(
      (district) =>
        featureKey(district.featureIds) === districtName
    );
    if (dist) {
      onSelectBoundary({
        state: selectedStateObj.name,
        district: dist.name,
        bbox: dist.bbox,
        featureIds: dist.featureIds,
        level: 'district'
      });
    }
  };

  const handleSubDistrictChange = (subDistrictName: string) => {
    if (!selectedStateObj || !selectedDistrictObj) return;
    if (!subDistrictName) {
      onSelectBoundary({
        state: selectedStateObj.name,
        district: selectedDistrictObj.name,
        bbox: selectedDistrictObj.bbox,
        featureIds: selectedDistrictObj.featureIds,
        districtFeatureIds: selectedDistrictObj.featureIds,
        level: 'district'
      });
      return;
    }
    const sub = availableSubDistricts.find(
      (sd) => featureKey(sd.featureIds) === subDistrictName
    );
    if (sub) {
      onSelectBoundary({
        state: selectedStateObj.name,
        district: selectedDistrictObj.name,
        subDistrict: sub.name,
        bbox: sub.bbox,
        featureIds: sub.featureIds,
        districtFeatureIds: selectedDistrictObj.featureIds,
        level: 'subdistrict'
      });
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-white/10 bg-slate-900/90 p-3.5 backdrop-blur-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Filter className="h-3.5 w-3.5 text-cyan-400" />
          <span>Boundary Filter</span>
        </div>
        {selectedBoundary && (
          <button
            type="button"
            onClick={() => onSelectBoundary(null)}
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-slate-400 transition hover:bg-white/10 hover:text-white"
            title="Reset to All India"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      <div className="space-y-2 text-xs">
        <div>
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-slate-400">
            State / UT
          </label>
          <select
            value={selectedBoundary?.state || ''}
            onChange={(e) => handleStateChange(e.target.value)}
            disabled={loadingIndex || Boolean(indexError)}
            className="w-full rounded-lg border border-white/10 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400/60"
          >
            <option value="">
              {loadingIndex ? 'Loading boundaries...' : 'All India'}
            </option>
            {states.map((st) => (
              <option key={st.name} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-slate-400">
            District (Required for Export)
          </label>
          <select
            value={
              selectedDistrictObj
                ? featureKey(selectedDistrictObj.featureIds)
                : ''
            }
            onChange={(e) => handleDistrictChange(e.target.value)}
            disabled={!selectedStateObj || loadingIndex || Boolean(indexError)}
            className="w-full rounded-lg border border-white/10 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400/60 disabled:opacity-40"
          >
            <option value="">
              {loadingIndex ? 'Loading districts...' : 'All Districts'}
            </option>
            {(selectedStateObj?.districts || []).map((dist) => (
              <option
                key={featureKey(dist.featureIds)}
                value={featureKey(dist.featureIds)}
              >
                {dist.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Sub-District / Tehsil
          </label>
          <select
            value={
              selectedBoundary?.level === 'subdistrict'
                ? featureKey(selectedBoundary.featureIds)
                : ''
            }
            onChange={(e) => handleSubDistrictChange(e.target.value)}
            disabled={!selectedDistrictObj || loadingIndex || Boolean(indexError)}
            className="w-full rounded-lg border border-white/10 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-cyan-400/60 disabled:opacity-40"
          >
            <option value="">
              {loadingIndex ? 'Loading tehsils...' : 'All Tehsils'}
            </option>
            {availableSubDistricts.map((sub) => (
              <option
                key={featureKey(sub.featureIds)}
                value={featureKey(sub.featureIds)}
              >
                {sub.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {indexError && (
        <p role="alert" className="rounded-lg border border-rose-400/20 bg-rose-500/10 px-2.5 py-2 text-[10px] text-rose-200">
          Could not load the local India boundary index: {indexError}
        </p>
      )}

      {selectedBoundary && (
        <div className="space-y-2 border-t border-white/10 pt-2.5">
          <label className="flex cursor-pointer items-center justify-between text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-cyan-400" />
              Highlight &amp; Filter Map
            </span>
            <input
              type="checkbox"
              checked={clipToBoundary}
              onChange={(e) => onToggleClip(e.target.checked)}
              className="h-3.5 w-3.5 accent-cyan-400"
            />
          </label>

          <div className="flex items-start gap-1.5 rounded-lg bg-cyan-500/10 px-2.5 py-1.5 text-[10px] text-cyan-200">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
            <span>
              {selectedBoundary.level === 'state'
                ? 'Select a District or Tehsil to unlock multi-format downloads.'
                : `Export unlocked for ${selectedBoundary.subDistrict || selectedBoundary.district}.`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
