export interface AdminSubDistrict {
  name: string;
  featureIds: number[];
  bbox: [number, number, number, number];
}

export interface AdminDistrict {
  name: string;
  featureIds: number[];
  bbox: [number, number, number, number];
  subDistricts: AdminSubDistrict[];
}

export interface AdminState {
  name: string;
  featureIds: number[];
  bbox: [number, number, number, number];
  districts: AdminDistrict[];
}

export interface SelectedBoundary {
  state: string;
  district?: string;
  subDistrict?: string;
  featureIds: number[];
  districtFeatureIds?: number[];
  bbox: [number, number, number, number];
  level: 'state' | 'district' | 'subdistrict';
}

export const INDIA_BBOX: [number, number, number, number] = [68.1, 6.7, 97.4, 37.1];

interface CompactIndex {
  v: number;
  s: [string, number, [number, number, number, number]][];
  d: [
    number,
    string,
    number,
    [number, number, number, number]
  ][];
  t: [
    number,
    string,
    number[],
    [number, number, number, number]
  ][];
}

let boundariesPromise: Promise<AdminState[]> | undefined;

function decodeBbox(
  bbox: [number, number, number, number]
): [number, number, number, number] {
  return bbox.map((coordinate) => coordinate / 10_000) as [
    number,
    number,
    number,
    number
  ];
}

export function getIndiaBoundaries(): Promise<AdminState[]> {
  if (!boundariesPromise) {
    boundariesPromise = fetch('/data/india_lgd_index.json')
      .then((response) => {
        if (!response.ok) {
          throw new Error(`India LGD index request failed (${response.status})`);
        }
        return response.json() as Promise<CompactIndex>;
      })
      .then((index) => {
        if (
          index.v !== 1 ||
          !Array.isArray(index.s) ||
          !Array.isArray(index.d) ||
          !Array.isArray(index.t)
        ) {
          throw new Error('India LGD index has an unsupported format');
        }

        const states: AdminState[] = index.s.map(
          ([name, featureId, bbox]) => ({
            name,
            featureIds: [featureId],
            bbox: decodeBbox(bbox),
            districts: []
          })
        );
        const districts: AdminDistrict[] = index.d.map(
          ([stateIndex, name, featureId, bbox]) => {
            const state = states[stateIndex];
            if (!state) {
              throw new Error('India LGD index contains an invalid state reference');
            }
            const district = {
              name,
              featureIds: [featureId],
              bbox: decodeBbox(bbox),
              subDistricts: []
            };
            state.districts.push(district);
            return district;
          }
        );

        for (const [districtIndex, name, featureIds, bbox] of index.t) {
          const district = districts[districtIndex];
          if (!district) {
            throw new Error('India LGD index contains an invalid district reference');
          }
          district.subDistricts.push({
            name,
            featureIds,
            bbox: decodeBbox(bbox)
          });
        }

        return states;
      })
      .catch((error: unknown) => {
        boundariesPromise = undefined;
        throw error;
      });
  }
  return boundariesPromise;
}
