import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

interface ReferenceItem {
  name: string;
  role: string;
  url: string;
  license?: string;
}

const DATA_REFERENCES: ReferenceItem[] = [
  {
    name: 'Bharat Atlas',
    role: 'India thematic PMTiles, SOI forests & administrative vector layers',
    url: 'https://bharatlas.com',
    license: 'Open Data'
  },
  {
    name: 'OpenStreetMap (OSM)',
    role: 'Roads, railways, waterways, buildings & base map tiles',
    url: 'https://www.openstreetmap.org/copyright',
    license: 'ODbL'
  },
  {
    name: 'Esri World Imagery & Wayback',
    role: 'High-resolution satellite imagery & historical Wayback archives',
    url: 'https://livingatlas.arcgis.com/wayback/',
    license: 'Esri Master License'
  },
  {
    name: 'Local Government Directory (LGD)',
    role: 'Official State, District & Sub-District (Tehsil) codes',
    url: 'https://lgdirectory.gov.in',
    license: 'Govt. of India'
  },
  {
    name: 'Survey of India (SOI)',
    role: 'Topographic & forest boundary references',
    url: 'https://onlinemaps.surveyofindia.gov.in',
    license: 'SOI Open Series'
  }
];

export const ReferencesFooter: React.FC = () => {
  const [expanded, setExpanded] = useState(false);

  return (
    <footer className="border-t border-white/[0.08] bg-slate-950/90 px-4 py-2 text-[11px] text-slate-400 backdrop-blur-md transition-all duration-300 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-cyan-300/90 transition-colors hover:text-cyan-200"
            aria-expanded={expanded}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Data Sources &amp; References</span>
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>

          {!expanded && (
            <div className="hidden items-center gap-2 overflow-x-auto text-[10px] text-slate-500 md:flex">
              {DATA_REFERENCES.map((ref) => (
                <a
                  key={ref.name}
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-white/[0.06] bg-white/[0.02] px-2.5 py-0.5 transition-colors hover:border-cyan-400/30 hover:text-cyan-300"
                >
                  {ref.name}
                </a>
              ))}
            </div>
          )}
        </div>

        <div
          className={`grid transition-all duration-300 ease-out ${
            expanded ? 'mt-2.5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div className="grid grid-cols-1 gap-2 pb-1 sm:grid-cols-2 lg:grid-cols-5">
              {DATA_REFERENCES.map((ref) => (
                <a
                  key={ref.name}
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 transition-colors hover:border-cyan-400/30 hover:bg-cyan-400/[0.04]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-medium text-slate-200 group-hover:text-cyan-200">
                      {ref.name}
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-slate-500 group-hover:text-cyan-300" />
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">
                    {ref.role}
                  </p>
                  {ref.license && (
                    <span className="mt-1 inline-block text-[9px] font-medium text-slate-500">
                      {ref.license}
                    </span>
                  )}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
