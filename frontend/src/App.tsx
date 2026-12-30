import { lazy, Suspense, useMemo, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { ReferencesFooter } from './components/layout/ReferencesFooter';
import { Header } from './components/common/Header';
import { CategorySidebar } from './components/catalog/CategorySidebar';
import { LayerTable } from './components/catalog/LayerTable';
import { PMTILES_CATALOG, CATEGORIES } from './services/catalog';
import { PMTileLayerItem, LayerCategory } from './types';

const MapView = lazy(() =>
  import('./components/map/MapView').then((module) => ({ default: module.MapView }))
);
const FormatConverterView = lazy(() =>
  import('./components/converter/FormatConverterView').then((module) => ({
    default: module.FormatConverterView
  }))
);
const WaybackImageryView = lazy(() =>
  import('./components/imagery/WaybackImageryView').then((module) => ({
    default: module.WaybackImageryView
  }))
);
const ContributeLayerView = lazy(() =>
  import('./components/contribute/ContributeLayerView').then((module) => ({
    default: module.ContributeLayerView
  }))
);
const TransitStackView = lazy(() =>
  import('./components/transit/TransitStackView').then((module) => ({
    default: module.TransitStackView
  }))
);
const LayersSectionView = lazy(() =>
  import('./components/layers/LayersSectionView').then((module) => ({
    default: module.LayersSectionView
  }))
);

export default function App() {
  const [activeView, setActiveView] = useState<
    'catalog' | 'layers' | 'map' | 'converter' | 'imagery' | 'contribute' | 'transit'
  >('catalog');
  const [selectedCategory, setSelectedCategory] = useState<LayerCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLayer, setActiveLayer] = useState<PMTileLayerItem>(
    PMTILES_CATALOG.find((item) => item.id === 'lgd_districts') || PMTILES_CATALOG[0]
  );

  const filteredLayers = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return PMTILES_CATALOG.filter((item) => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.attribution.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  const handleSelectLayer = (layer: PMTileLayerItem) => {
    setActiveLayer(layer);
    setActiveView('map');
  };

  return (
    <div className="app-shell flex h-screen w-screen flex-col overflow-hidden text-slate-100">
      <Header
        activeView={activeView}
        onNavigateHome={() => setActiveView('catalog')}
        onNavigateLayers={() => setActiveView('layers')}
        onNavigateConverter={() => setActiveView('converter')}
        onNavigateImagery={() => setActiveView('imagery')}
        onNavigateContribute={() => setActiveView('contribute')}
        onNavigateTransit={() => setActiveView('transit')}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        {activeView === 'catalog' ? (
          <>
            <CategorySidebar
              categories={CATEGORIES}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              totalCount={PMTILES_CATALOG.length}
            />
            <LayerTable
              layers={filteredLayers}
              categories={CATEGORIES}
              onSelectCategory={setSelectedCategory}
              onSelectLayer={handleSelectLayer}
              activeCategory={selectedCategory}
              totalCount={PMTILES_CATALOG.length}
              searchQuery={searchQuery}
            />
          </>
        ) : activeView === 'layers' ? (
          <Suspense fallback={<div className="flex flex-1 items-center justify-center text-xs text-slate-400">Loading Layers Directory...</div>}>
            <LayersSectionView
              layers={PMTILES_CATALOG}
              categories={CATEGORIES.map((c) => c.id)}
              activeLayerId={activeLayer.id}
              onSelectLayer={handleSelectLayer}
            />
          </Suspense>
        ) : activeView === 'converter' ? (
          <Suspense fallback={<div className="flex flex-1 items-center justify-center text-xs text-slate-400">Loading Format Converter...</div>}>
            <FormatConverterView />
          </Suspense>
        ) : activeView === 'imagery' ? (
          <Suspense fallback={<div className="flex flex-1 items-center justify-center text-xs text-slate-400">Loading High-Res Imagery...</div>}>
            <WaybackImageryView />
          </Suspense>
        ) : activeView === 'contribute' ? (
          <Suspense fallback={<div className="flex flex-1 items-center justify-center text-xs text-slate-400">Loading Contribution Portal...</div>}>
            <ContributeLayerView />
          </Suspense>
        ) : activeView === 'transit' ? (
          <Suspense fallback={<div className="flex flex-1 items-center justify-center text-xs text-slate-400">Loading Transit Stack...</div>}>
            <TransitStackView />
          </Suspense>
        ) : (
          <Suspense fallback={<div className="flex flex-1 items-center justify-center text-xs text-slate-400">Preparing map...</div>}>
            <MapView
              layer={activeLayer}
              onBack={() => setActiveView('catalog')}
              allLayers={PMTILES_CATALOG}
            />
          </Suspense>
        )}
      </main>
      {activeView !== 'map' && <ReferencesFooter />}
      <Analytics />
    </div>
  );
}
