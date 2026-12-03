import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';

interface TrafficStats {
  activeVisitors: number;
  totalVisitors: number;
}

const POLL_INTERVAL_MS = 30000;

export const TrafficBadge: React.FC = () => {
  const [stats, setStats] = useState<TrafficStats | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchStats = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/stats', { cache: 'no-store' });
        if (!res.ok) throw new Error('Stats unavailable');
        const data = (await res.json()) as TrafficStats;
        if (mounted && typeof data.activeVisitors === 'number') {
          setStats({
            activeVisitors: data.activeVisitors,
            totalVisitors: data.totalVisitors
          });
        }
      } catch {
        // Local dev / offline fallback
        if (mounted && !stats) {
          const localVisits = Number(localStorage.getItem('ll_local_visits') || '0') + 1;
          localStorage.setItem('ll_local_visits', String(localVisits));
          setStats({ activeVisitors: 1, totalVisitors: localVisits });
        }
      }
    };

    fetchStats();
    const timer = window.setInterval(fetchStats, POLL_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchStats();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      mounted = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  if (!stats) return null;

  return (
    <div
      className="hidden items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-slate-300 md:flex"
      title="Real-time active visitors and total unique visitors"
    >
      <span className="flex items-center gap-1.5 font-medium text-emerald-400">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        {stats.activeVisitors} live
      </span>
      <span className="text-slate-600">|</span>
      <span className="flex items-center gap-1 text-slate-300">
        <Users className="h-3 w-3 text-slate-400" />
        {stats.totalVisitors.toLocaleString('en-IN')} visits
      </span>
    </div>
  );
};
