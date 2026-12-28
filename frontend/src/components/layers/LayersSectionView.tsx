import React, { useMemo, useState } from 'react';
import { Layers, Map, Search, Sparkles, Database, ArrowUpRight } from 'lucide-react';
import { PMTileLayerItem, LayerCategory } from '../../types';

interface LayersSectionViewProps {
  layers: PMTileLayerItem[];
  categories: LayerCategory[];
  activeLayerId: string;
  onSelectLayer: (layer: PMTileLayerItem) => void;
}

export const LayersSectionView: React.FC<LayersSectionViewProps> = ({
  layers,
  categories,
  activeLayerId,
  onSelectLayer
}) => {
  const [selectedCategory, setSelectedCategory] = useState<LayerCategory | 'All'>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return layers.filter((layer) => {
      const matchCat = selectedCategory === 'All' || layer.category === selectedCategory;
      const matchQuery =
        !q ||
        layer.name.toLowerCase().includes(q) ||
        layer.description.toLowerCase().includes(q) ||
        layer.attribution.toLowerCase().includes(q) ||
        layer.id.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [layers, selectedCategory, query]);

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-6 sm:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Hero Header */}
        <div className="animate-fade-in-up flex flex-col gap-4 rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-950/35 via-slate-900/70 to-slate-950/90 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Bharat Atlas + Hugging Face PMTiles Registry</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Interactive Layers Directory
            </h1>
            <p className="max-w-2xl text-xs leading-relaxed text-slate-400">
              Select any cloud-native PMTiles layer below to inspect it live on the interactive map.
              New layers from Bharat Atlas are synced daily into Hugging Face storage.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Total Layers</div>
              <div className="text-lg font-bold text-cyan-300">{layers.length}</div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="animate-fade-in-up flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                selectedCategory === 'All'
                  ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200 shadow-sm shadow-cyan-500/10'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200'
              }`}
            >
              All ({layers.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                  selectedCategory === cat
                    ? 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200 shadow-sm shadow-cyan-500/10'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <label className="catalog-search flex w-full items-center gap-2 rounded-xl border px-3 py-2 sm:w-72">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter layers by name or source..."
              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
            />
          </label>
        </div>

        {/* Layers Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((layer, idx) => {
            const isActive = layer.id === activeLayerId;
            return (
              <div
                key={layer.id}
                style={{ animationDelay: `${Math.min(idx * 25, 300)}ms` }}
                className={`layer-card-animate group relative flex flex-col justify-between rounded-2xl border p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-cyan-950/30 ${
                  isActive
                    ? 'border-cyan-400/50 bg-cyan-950/25'
                    : 'border-white/10 bg-white/[0.025] hover:border-cyan-400/30 hover:bg-white/[0.045]'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold text-cyan-300">
                      <Layers className="h-3 w-3" />
                      {layer.folderCategory}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {layer.sizeMB} MB
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-white group-hover:text-cyan-200 transition-colors">
                    {layer.name}
                  </h3>

                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                    {layer.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="inline-flex items-center gap-1 truncate text-[11px] text-slate-500">
                    <Database className="h-3 w-3 shrink-0" />
                    <span className="truncate">{layer.attribution}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectLayer(layer)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 transition-all duration-200 hover:bg-cyan-500/30 hover:text-white"
                  >
                    <Map className="h-3 w-3" />
                    <span>Open Map</span>
                    <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
