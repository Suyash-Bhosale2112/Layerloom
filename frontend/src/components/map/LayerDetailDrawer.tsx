import React from 'react';
import {
  Calendar,
  Database,
  Download,
  FileArchive,
  FileCode2,
  FileJson,
  HardDrive,
  Info,
  Layers,
  X
} from 'lucide-react';
import { PMTileLayerItem } from '../../types';
import { SelectedBoundary } from '../../services/indiaBoundaries';
import { VectorFormat } from '../../services/vectorConverter';
import { BoundaryFilterSidebar } from './BoundaryFilterSidebar';

interface LayerDetailDrawerProps {
  layer: PMTileLayerItem;
  onClose: () => void;
  selectedBoundary?: SelectedBoundary | null;
  onSelectBoundary?: (boundary: SelectedBoundary | null) => void;
  clipToBoundary?: boolean;
  onToggleClip?: (clip: boolean) => void;
  onExportFormat?: (format: VectorFormat) => void;
}

const CLIENT_EXPORT_FORMATS: {
  id: VectorFormat;
  label: string;
  ext: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'geojson', label: 'GeoJSON', ext: '.geojson', desc: 'Web & GIS standard', icon: FileJson },
  { id: 'kml', label: 'KML', ext: '.kml', desc: 'Google Earth format', icon: FileCode2 },
  { id: 'csv', label: 'CSV', ext: '.csv', desc: 'Spreadsheet + Lat/Lng', icon: Database },
  { id: 'gpx', label: 'GPX', ext: '.gpx', desc: 'GPS Exchange format', icon: FileArchive }
];

export const LayerDetailDrawer: React.FC<LayerDetailDrawerProps> = ({
  layer,
  onClose,
  selectedBoundary,
  onSelectBoundary,
  clipToBoundary = true,
  onToggleClip,
  onExportFormat
}) => {
  const canDownloadRestricted =
    Boolean(selectedBoundary) &&
    (selectedBoundary?.level === 'district' || selectedBoundary?.level === 'subdistrict');

  return (
    <aside className="layer-detail-panel flex h-full w-[min(390px,calc(100vw-24px))] flex-col overflow-y-auto bg-slate-950/85 backdrop-blur-xl transition-all duration-300">
      <div className="flex items-start justify-between border-b border-white/[0.08] p-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.17em] text-cyan-300">
            <Layers className="h-2.5 w-2.5" />
            {layer.category}
          </span>
          <h2 className="mt-2 text-lg font-semibold leading-snug text-white">{layer.name}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="icon-button transition-transform duration-150 hover:scale-105"
          aria-label="Close layer details"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-5 p-5 text-xs">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="detail-meta transition-colors duration-150 hover:border-white/15">
            <Calendar className="h-3.5 w-3.5 text-cyan-400/80" />
            <span>{layer.vintage || 'Vintage not specified'}</span>
          </div>
          <div className="detail-meta transition-colors duration-150 hover:border-white/15">
            <HardDrive className="h-3.5 w-3.5 text-cyan-400/80" />
            <span>{layer.sizeMB} MB</span>
          </div>
        </div>

        <section>
          <h3 className="detail-heading"><Info className="h-3.5 w-3.5 text-cyan-300" /> About this layer</h3>
          <p className="detail-copy">{layer.description}</p>
          <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
            Listed source: <span className="text-slate-400">{layer.attribution}</span>. Verify source terms before reuse; a dataset-specific licence is not supplied here.
          </p>
        </section>

        {layer.fields.length > 0 && (
          <section>
            <h3 className="detail-heading"><Database className="h-3.5 w-3.5 text-cyan-300" /> Listed attributes ({layer.fields.length})</h3>
            <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-white/[0.08] bg-black/20 p-3">
              {layer.fields.map((field) => (
                <span key={field} className="field-chip transition-colors duration-150 hover:border-cyan-400/30 hover:text-cyan-200">
                  {field}
                </span>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="detail-heading mb-0"><Download className="h-3.5 w-3.5 text-cyan-300" /> District / Tehsil Export</h3>
            <span className="rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-200">
              {canDownloadRestricted
                ? selectedBoundary?.subDistrict || selectedBoundary?.district
                : 'Restricted'}
            </span>
          </div>

          {onSelectBoundary && (
            <BoundaryFilterSidebar
              selectedBoundary={selectedBoundary || null}
              onSelectBoundary={onSelectBoundary}
              clipToBoundary={clipToBoundary}
              onToggleClip={onToggleClip || (() => {})}
            />
          )}

          {!canDownloadRestricted && (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-200">
              Full-India bulk downloads are disabled to keep exports fast and free. Select a{' '}
              <strong>District</strong> or <strong>Tehsil</strong> above to unlock downloads.
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {CLIENT_EXPORT_FORMATS.map((fmt) => {
              const Icon = fmt.icon;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  disabled={!canDownloadRestricted}
                  onClick={() => onExportFormat?.(fmt.id)}
                  className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-all duration-200 ${
                    canDownloadRestricted
                      ? 'border-white/10 bg-white/[0.03] hover:-translate-y-0.5 hover:border-cyan-400/40 hover:bg-cyan-500/[0.07]'
                      : 'cursor-not-allowed border-white/[0.06] bg-white/[0.015] opacity-50'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon className="h-4 w-4 text-cyan-300" />
                    <Download className="h-3.5 w-3.5 text-slate-400" />
                  </div>
                  <div className="mt-2">
                    <div className="font-semibold text-slate-100">{fmt.label}</div>
                    <div className="text-[10px] text-slate-500">{fmt.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
};
