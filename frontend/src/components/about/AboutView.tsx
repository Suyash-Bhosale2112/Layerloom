import React from 'react';
import {
  Code2,
  Database,
  ExternalLink,
  Globe2,
  Layers,
  MapPin,
  Sparkles,
  User
} from 'lucide-react';

export const AboutView: React.FC = () => {
  return (
    <section className="catalog-content min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[1160px] px-5 pb-16 pt-8 sm:px-8 lg:px-10">
        {/* Portfolio Hero */}
        <div className="catalog-hero relative mb-8 overflow-hidden rounded-[24px] border p-6 sm:p-10">
          <div className="hero-grid absolute inset-0" aria-hidden="true" />
          <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <div className="hero-kicker mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.17em]">
                <User className="h-3 w-3" />
                Creator &amp; Geospatial Engineer
              </div>
              <h1 className="text-[clamp(28px,3.6vw,42px)] font-semibold leading-tight tracking-tight text-white">
                Suyash Bhosale
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Building open geospatial infrastructure, automated vector-tile pipelines, and interactive Web GIS
                platforms for India&apos;s public datasets.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="https://github.com/Suyash101"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-400/20"
                >
                  <Code2 className="h-4 w-4" />
                  GitHub
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
                <a
                  href="https://huggingface.co/datasets/suyashbhosale/PMTiles"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/30 hover:text-cyan-200"
                >
                  <Database className="h-4 w-4" />
                  Hugging Face PMTiles
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 rounded-2xl border border-white/[0.08] bg-slate-950/60 p-5 backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <MapPin className="h-4 w-4" />
                India · Open Geo Stack
              </div>
              <div className="text-[11px] text-slate-400">
                PMTiles · MapLibre GL · Python · React
              </div>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-emerald-400">
                <span className="status-dot" />
                Open to collaborations
              </div>
            </div>
          </div>
        </div>

        {/* Highlights Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <article className="dataset-card flex flex-col gap-3">
            <span className="dataset-glyph">
              <Globe2 className="h-4 w-4" />
            </span>
            <h2 className="text-[15px] font-semibold text-white">Layerloom Explorer</h2>
            <p className="text-xs leading-relaxed text-slate-400">
              A fast, serverless Web GIS portal streaming 90+ Indian administrative, environmental, hydrological, and
              infrastructure vector layers directly via HTTP range requests.
            </p>
          </article>

          <article className="dataset-card flex flex-col gap-3">
            <span className="dataset-glyph">
              <Layers className="h-4 w-4" />
            </span>
            <h2 className="text-[15px] font-semibold text-white">Automated Sync Pipeline</h2>
            <p className="text-xs leading-relaxed text-slate-400">
              Scheduled GitHub Actions + Python pipeline that syncs public geospatial layers, uploads PMTiles to
              Hugging Face Datasets, and keeps the catalog up to date.
            </p>
          </article>

          <article className="dataset-card flex flex-col gap-3">
            <span className="dataset-glyph">
              <Sparkles className="h-4 w-4" />
            </span>
            <h2 className="text-[15px] font-semibold text-white">Client-Side GIS Tools</h2>
            <p className="text-xs leading-relaxed text-slate-400">
              Built-in format conversion (GeoJSON, Shapefile, KML), boundary clipping by State/District/Tehsil, and
              historical Esri Wayback satellite imagery comparison.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
};
