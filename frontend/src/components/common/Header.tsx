import React from 'react';
import { Compass, Search, UploadCloud, TrainFront, Layers, User, Palette, Sparkles } from 'lucide-react';
import { TrafficBadge } from './TrafficBadge';
import type { UITheme } from '../../App';

const THEME_LABELS: Record<UITheme, string> = {
  'midnight-cyan': 'Midnight',
  'emerald-earth': 'Emerald',
  'solar-amber': 'Solar',
  'nebula-violet': 'Nebula'
};

interface HeaderProps {
  activeView: 'catalog' | 'layers' | 'map' | 'converter' | 'imagery' | 'contribute' | 'transit' | 'about';
  onNavigateHome: () => void;
  onNavigateLayers: () => void;
  onNavigateConverter: () => void;
  onNavigateImagery: () => void;
  onNavigateContribute: () => void;
  onNavigateTransit: () => void;
  onNavigateAbout: () => void;
  uiTheme: UITheme;
  autoTheme: boolean;
  onCycleTheme: () => void;
  onToggleAutoTheme: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onNavigateHome,
  onNavigateLayers,
  onNavigateConverter,
  onNavigateImagery,
  onNavigateContribute,
  onNavigateTransit,
  onNavigateAbout,
  uiTheme,
  autoTheme,
  onCycleTheme,
  onToggleAutoTheme,
  searchQuery,
  onSearchChange
}) => (
  <header className="app-header z-30 flex h-[68px] shrink-0 items-center justify-between border-b px-5 sm:px-8">
    <button
      type="button"
      onClick={onNavigateHome}
      className="brand-lockup flex shrink-0 items-center gap-3 text-left"
      aria-label="Layerloom home"
    >
      <span className="brand-mark flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
        <Compass className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="text-[17px] font-bold tracking-tight text-white">Layerloom</span>
        </span>
        <span className="block truncate text-[11px] text-zinc-400">
          Open geospatial data explorer
        </span>
      </span>
    </button>

    {activeView === 'catalog' && (
      <label className="catalog-search mx-3 hidden min-w-[180px] max-w-[300px] flex-1 items-center gap-2.5 rounded-xl border px-3.5 py-2 lg:flex">
        <Search className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search datasets, places, or themes..."
          aria-label="Search datasets"
          className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
        />
      </label>
    )}

    <nav className="flex shrink-0 items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-1 text-xs font-medium">
      <TrafficBadge />
      <button
        type="button"
        onClick={onNavigateHome}
        className={`nav-link ${activeView === 'catalog' || activeView === 'map' ? 'active' : ''}`}
      >
        Explore
      </button>
      <button
        type="button"
        onClick={onNavigateLayers}
        className={`nav-link flex items-center gap-1.5 ${activeView === 'layers' ? 'active' : ''}`}
      >
        <Layers className="h-3.5 w-3.5" />
        <span>Layers</span>
      </button>
      <button
        type="button"
        onClick={onNavigateConverter}
        className={`nav-link ${activeView === 'converter' ? 'active' : ''}`}
      >
        Converter
      </button>
      <button
        type="button"
        onClick={onNavigateImagery}
        className={`nav-link ${activeView === 'imagery' ? 'active' : ''}`}
      >
        High-Res Imagery
      </button>
      <button
        type="button"
        onClick={onNavigateContribute}
        className={`nav-link flex items-center gap-1.5 ${activeView === 'contribute' ? 'active' : ''}`}
      >
        <UploadCloud className="h-3.5 w-3.5" />
        <span>Contribute</span>
      </button>
      <button
        type="button"
        onClick={onNavigateTransit}
        className={`nav-link flex items-center gap-1.5 ${activeView === 'transit' ? 'active' : ''}`}
      >
        <TrainFront className="h-3.5 w-3.5" />
        <span>Transit Stack</span>
      </button>
      <button
        type="button"
        onClick={onNavigateAbout}
        className={`nav-link flex items-center gap-1.5 ${activeView === 'about' ? 'active' : ''}`}
      >
        <User className="h-3.5 w-3.5" />
        <span>About</span>
      </button>
      <div className="mx-1 h-4 w-px bg-white/10" aria-hidden="true" />
      <button
        type="button"
        onClick={onCycleTheme}
        title="Switch UI theme"
        className="nav-link flex items-center gap-1.5"
      >
        <Palette className="h-3.5 w-3.5" />
        <span className="hidden xl:inline">{THEME_LABELS[uiTheme]}</span>
      </button>
      <button
        type="button"
        onClick={onToggleAutoTheme}
        title={autoTheme ? 'Auto-cycle themes ON (45s)' : 'Auto-cycle themes OFF'}
        className={`nav-link flex items-center gap-1 ${autoTheme ? 'active' : ''}`}
      >
        <Sparkles className="h-3 w-3" />
        <span className="hidden xl:inline">Auto</span>
      </button>
    </nav>
  </header>
);
