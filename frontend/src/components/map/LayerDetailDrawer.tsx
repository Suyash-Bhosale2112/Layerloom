import React, { useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Database,
  Download,
  FileArchive,
  FileCode2,
  FileJson,
  Filter,
  Globe,
  HardDrive,
  Info,
  Layers,
  X
} from 'lucide-react';
import { PMTileLayerItem } from '../../types';
import { getPmtilesUrl } from '../../services/catalog';

interface LayerDetailDrawerProps {
  layer: PMTileLayerItem;
  onClose: () => void;
}

type ExportFormat = 'parquet' | 'geojson' | 'shapefile' | 'kml';

const FORMAT_OPTIONS: {
  id: ExportFormat;
  label: string;
  ext: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'parquet', label: 'GeoParquet', ext: '.parquet', desc: 'Cloud-native columnar', icon: Database },
  { id: 'geojson', label: 'GeoJSON', ext: '.geojson', desc: 'Web & GIS standard', icon: FileJson },
  { id: 'shapefile', label: 'Shapefile', ext: '.zip', desc: 'ArcGIS / QGIS bundle', icon: FileArchive },
  { id: 'kml', label: 'KML', ext: '.kml', desc: 'Google Earth format', icon: FileCode2 }
];

export const LayerDetailDrawer: React.FC<LayerDetailDrawerProps> = ({ layer, onClose }) => {
  const [downloadMode, setDownloadMode] = useState<'complete' | 'filtered'>('complete');
  const downloads = (layer.downloads || {}) as Record<string, string | undefined>;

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
            <h3 className="detail-heading mb-0"><Download className="h-3.5 w-3.5 text-cyan-300" /> Export & Data</h3>
            <div className="flex items-center rounded-lg border border-white/10 bg-black/30 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setDownloadMode('complete')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-all duration-150 ${
                  downloadMode === 'complete'
                    ? 'bg-cyan-500/20 text-cyan-200 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Globe className="h-3 w-3" /> Complete
              </button>
              <button
                type="button"
                onClick={() => setDownloadMode('filtered')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-all duration-150 ${
                  downloadMode === 'filtered'
                    ? 'bg-cyan-500/20 text-cyan-200 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Filter className="h-3 w-3" /> Filtered
              </button>
            </div>
          </div>

          <a
            href={downloads.pmtiles || getPmtilesUrl(layer.fileName)}
            target="_blank"
            rel="noopener noreferrer"
            className="pmtiles-link group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 transition-all duration-200 hover:border-cyan-400/40 hover:bg-cyan-500/[0.06]"
          >
            <span>
              <span className="block font-semibold text-slate-100 group-hover:text-cyan-200">Open PMTiles source</span>
              <span className="mt-0.5 block text-[10px] leading-relaxed text-slate-500">
                Hosted vector tiles · {layer.fileName}
              </span>
            </span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-cyan-300 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>

          <div className="grid grid-cols-2 gap-2">
            {FORMAT_OPTIONS.map((fmt) => {
              const Icon = fmt.icon;
              const url = downloads[fmt.id];
              const isAvailable = Boolean(url);

              if (isAvailable && downloadMode === 'complete') {
                return (
                  <a
                    key={fmt.id}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/40 hover:bg-cyan-500/[0.07]"
                  >
                    <div className="flex items-center justify-between">
                      <Icon className="h-4 w-4 text-cyan-300" />
                      <Download className="h-3.5 w-3.5 text-slate-400 transition-colors group-hover:text-cyan-300" />
                    </div>
                    <div className="mt-2">
                      <div className="font-semibold text-slate-100 group-hover:text-cyan-200">{fmt.label}</div>
                      <div className="text-[10px] text-slate-500">{fmt.desc}</div>
                    </div>
                  </a>
                );
              }

              return (
                <div
                  key={fmt.id}
                  className="flex flex-col justify-between rounded-xl border border-white/[0.06] bg-white/[0.015] p-3 opacity-70"
                  title={
                    downloadMode === 'filtered'
                      ? `Filtered ${fmt.label} export coming soon`
                      : `${fmt.label} (${fmt.ext}) not yet published for this layer`
                  }
                >
                  <div className="flex items-center justify-between">
                    <Icon className="h-4 w-4 text-slate-500" />
                    <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[8px] font-medium uppercase tracking-wider text-slate-400">
                      {downloadMode === 'filtered' ? 'BBox' : fmt.ext}
                    </span>
                  </div>
                  <div className="mt-2">
                    <div className="font-semibold text-slate-300">{fmt.label}</div>
                    <div className="text-[10px] text-slate-500">
                      {downloadMode === 'filtered' ? 'Filter export soon' : 'Pending publish'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
};
