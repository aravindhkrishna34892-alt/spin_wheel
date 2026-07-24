import React from 'react';
import { Users, CheckCircle2, AlertTriangle, Layers, Shuffle } from 'lucide-react';
import { GroupStats } from '../types';

interface StatsBannerProps {
  stats: GroupStats;
  studentCount: number;
  seed: string;
  useSeed: boolean;
}

export const StatsBanner: React.FC<StatsBannerProps> = ({ stats, studentCount, seed, useSeed }) => {
  if (studentCount === 0) {
    return null;
  }

  // Format distribution message, e.g. "4 groups of 32, 12 groups of 31"
  const distEntries = Object.entries(stats.sizeDistribution).map(([size, count]) => ({
    size: Number(size),
    count: Number(count),
  }));
  
  // Sort descending by size
  distEntries.sort((a, b) => b.size - a.size);

  const distributionText = distEntries
    .map((item) => `${item.count} group${item.count > 1 ? 's' : ''} of ${item.size}`)
    .join(' and ');

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm text-slate-200">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        
        {/* Metric 1: Total Roster */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-400">Total Student Roster</div>
            <div className="text-lg font-bold text-white">{studentCount} Students</div>
          </div>
        </div>

        {/* Metric 2: Group Division Breakdown */}
        <div className="flex items-center gap-3 md:col-span-2">
          <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-400">Distribution Math ({stats.totalGroups} Groups)</span>
              {stats.isPerfectlyBalanced ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="h-3 w-3" />
                  Equal Size
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                  <AlertTriangle className="h-3 w-3" />
                  Manual Size Difference
                </span>
              )}
            </div>
            <div className="text-sm font-semibold text-white mt-0.5">
              {distributionText || `${stats.totalGroups} Groups`}
            </div>
          </div>
        </div>

        {/* Metric 3: Reproducible Seed Badge */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Shuffle className="h-5 w-5" />
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-medium text-slate-400">Randomization Seed</div>
            <div className="text-xs font-mono font-bold text-emerald-300 truncate" title={useSeed ? seed : 'Random on every generate'}>
              {useSeed ? seed : 'Random Mode'}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
