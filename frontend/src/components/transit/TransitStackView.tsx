import React from 'react';
import { Layers, MapPin, Navigation, TrainFront, Clock, ArrowRight } from 'lucide-react';

const MODULES = [
  {
    title: 'Network & Frequency Layer',
    desc: 'Route alignments styled by trips/hour across Peak (8–11 AM, 5–8 PM) and Off-Peak windows.',
    icon: TrainFront,
    badge: 'Phase 2'
  },
  {
    title: 'H3 Coverage & Transit Deserts',
    desc: 'Uber H3 resolution 8/9 hex grid measuring walking distance from centroids to nearest stops.',
    icon: Layers,
    badge: 'Phase 2'
  },
  {
    title: 'Station Gate-to-Bus Access',
    desc: 'OSM railway=entrance nodes snapped to pedestrian graphs with 400m–800m bus stop access.',
    icon: MapPin,
    badge: 'Phase 2'
  },
  {
    title: 'Multimodal OD Routing',
    desc: 'Unified GTFS + OSM street graph via r5py / OTP for door-to-door travel time isochrones.',
    icon: Navigation,
    badge: 'Phase 4'
  }
];

export const TransitStackView: React.FC = () => (
  <div className="flex-1 overflow-y-auto px-5 py-8 sm:px-8">
    <div className="mx-auto max-w-5xl animate-fadeInUp space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-slate-900/90 via-slate-950/90 to-cyan-950/40 p-7 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-[11px] font-semibold text-cyan-300">
              <Clock className="h-3.5 w-3.5" />
              Integrated Spatial Analytics Roadmap
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              India &amp; Maharashtra Transit Stack
            </h1>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-300">
              Unifying city buses (BEST, PMPML, TMT, NMMT), suburban rail, metro, and statewide
              intercity buses (MSRTC) onto Layerloom&apos;s interactive vector-tile engine.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {MODULES.map((mod) => {
          const Icon = mod.icon;
          return (
            <div
              key={mod.title}
              className="group rounded-2xl border border-white/10 bg-slate-950/80 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-cyan-400/35 hover:bg-slate-900/90"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 transition group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                  {mod.badge}
                </span>
              </div>
              <h2 className="mt-4 text-sm font-bold text-white">{mod.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{mod.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-5 text-xs text-slate-300">
        <div className="flex items-center gap-2 font-semibold text-white">
          <ArrowRight className="h-4 w-4 text-cyan-400" />
          <span>Data Sources Queued for Ingestion</span>
        </div>
        <p className="mt-2 text-slate-400">
          Mobility Database (`mdb-3137`, `mdb-2336` MSRTC), `croyla/mumbai-gtfs`,
          `croyla/pmpml-gtfs`, and OpenStreetMap (`OSMnx` pedestrian &amp; rail station graphs).
        </p>
      </div>
    </div>
  </div>
);
