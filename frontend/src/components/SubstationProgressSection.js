import React, { useState, useMemo } from 'react';
import { Search, ChevronDown, ChevronRight, MapPin } from 'lucide-react';

// Region colors matching RegionProgress component
const REGION_COLOR_MAP = {
  'Central': { bg: 'bg-sky-50', border: 'border-sky-200', text: 'text-sky-700', accent: 'bg-[#019CDC]' },
  'Eastern': { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', accent: 'bg-red-500' },
  'Southern': { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', accent: 'bg-emerald-500' },
  'Western': { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-700', accent: 'bg-amber-500' },
};

// Fixed region order matching RegionProgress component display order
const REGION_ORDER = ['Central', 'Southern', 'Western', 'Eastern'];

// Fallback color for unknown regions
const DEFAULT_COLOR = { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-700', accent: 'bg-slate-500' };

function getStatusBadge(progress) {
  if (progress === 100) {
    return { label: 'Complete', class: 'bg-emerald-100 text-emerald-700' };
  } else if (progress >= 75) {
    return { label: 'Almost Done', class: 'bg-blue-100 text-blue-700' };
  } else if (progress >= 50) {
    return { label: 'In Progress', class: 'bg-amber-100 text-amber-700' };
  } else if (progress > 0) {
    return { label: 'Started', class: 'bg-slate-100 text-slate-600' };
  }
  return { label: 'Not Started', class: 'bg-red-100 text-red-600' };
}

export default function SubstationProgressSection({ substationProgress = [] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [collapsedRegions, setCollapsedRegions] = useState({}); // Track collapsed (not expanded)

  // Group substations by region
  const regionData = useMemo(() => {
    const regions = {};
    
    substationProgress.forEach(sub => {
      const region = sub.region || 'Unknown';
      if (!regions[region]) {
        regions[region] = {
          name: region,
          substations: [],
          totalProgress: 0,
        };
      }
      regions[region].substations.push(sub);
      regions[region].totalProgress += sub.progress;
    });

    // Calculate average progress for each region
    Object.values(regions).forEach(region => {
      region.avgProgress = region.substations.length > 0 
        ? Math.round(region.totalProgress / region.substations.length) 
        : 0;
      region.completedCount = region.substations.filter(s => s.progress === 100).length;
    });

    // Sort regions by predefined order (matching RegionProgress component)
    return Object.values(regions).sort((a, b) => {
      const indexA = REGION_ORDER.indexOf(a.name);
      const indexB = REGION_ORDER.indexOf(b.name);
      // Known regions come first in their predefined order, unknown regions go to the end alphabetically
      if (indexA === -1 && indexB === -1) return a.name.localeCompare(b.name);
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    });
  }, [substationProgress]);

  // Filter substations based on search term
  const filteredRegionData = useMemo(() => {
    if (!searchTerm.trim()) return regionData;

    const term = searchTerm.toLowerCase();
    return regionData.map(region => ({
      ...region,
      substations: region.substations.filter(sub => 
        sub.substation_name.toLowerCase().includes(term)
      )
    })).filter(region => region.substations.length > 0);
  }, [regionData, searchTerm]);

  const toggleRegion = (regionName) => {
    setCollapsedRegions(prev => ({
      ...prev,
      [regionName]: !prev[regionName]
    }));
  };

  const expandAll = () => {
    setCollapsedRegions({});
  };

  const collapseAll = () => {
    const all = {};
    filteredRegionData.forEach(r => { all[r.name] = true; });
    setCollapsedRegions(all);
  };

  // Check if region is expanded (default is expanded, so check if NOT in collapsed)
  const isExpanded = (regionName) => !collapsedRegions[regionName];

  // Determine grid columns based on number of regions
  const getGridCols = (count) => {
    if (count === 1) return 'grid-cols-1';
    if (count === 2) return 'grid-cols-1 md:grid-cols-2';
    if (count === 3) return 'grid-cols-1 md:grid-cols-3';
    return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4';
  };

  if (substationProgress.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500">
        No substation data available
      </div>
    );
  }

  return (
    <div>
      {/* Header with Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900">Substation Progress</h2>
          <p className="text-sm text-slate-500 mt-1">
            {substationProgress.length} substations across {regionData.length} region{regionData.length !== 1 ? 's' : ''}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search substation..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 w-64 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#019CDC]/50 focus:border-[#019CDC]"
            />
          </div>
          
          {/* Expand/Collapse buttons */}
          <div className="flex gap-1">
            <button
              onClick={expandAll}
              className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
            >
              Expand All
            </button>
            <button
              onClick={collapseAll}
              className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded"
            >
              Collapse
            </button>
          </div>
        </div>
      </div>

      {/* Search Results Info */}
      {searchTerm && (
        <div className="mb-4 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
          Found {filteredRegionData.reduce((sum, r) => sum + r.substations.length, 0)} substation(s) matching &quot;{searchTerm}&quot;
          <button 
            onClick={() => setSearchTerm('')}
            className="ml-2 underline hover:no-underline"
          >
            Clear
          </button>
        </div>
      )}

      {/* Region Cards Grid */}
      <div className={`grid ${getGridCols(filteredRegionData.length)} gap-4`}>
        {filteredRegionData.map((region) => {
          const colors = REGION_COLOR_MAP[region.name] || DEFAULT_COLOR;
          const expanded = isExpanded(region.name);
          
          return (
            <div 
              key={region.name}
              className={`border rounded-lg overflow-hidden ${colors.border} ${colors.bg}`}
            >
              {/* Region Header */}
              <button
                onClick={() => toggleRegion(region.name)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {expanded ? (
                    <ChevronDown className={`w-4 h-4 ${colors.text}`} />
                  ) : (
                    <ChevronRight className={`w-4 h-4 ${colors.text}`} />
                  )}
                  <div className={`p-1.5 rounded-lg bg-white/70`}>
                    <MapPin className={`w-4 h-4 ${colors.text}`} />
                  </div>
                  <div className="text-left">
                    <h3 className={`font-semibold ${colors.text}`}>{region.name}</h3>
                    <p className="text-xs text-slate-500">
                      {region.substations.length} substation{region.substations.length !== 1 ? 's' : ''} • {region.completedCount} complete
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 bg-white/70 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${colors.accent}`}
                      style={{ width: `${region.avgProgress}%` }}
                    />
                  </div>
                  <span className={`text-sm font-bold ${colors.text}`}>{region.avgProgress}%</span>
                </div>
              </button>

              {/* Substations List */}
              {expanded && (
                <div className="bg-white border-t border-slate-100">
                  {region.substations.map((sub, subIdx) => {
                    const status = getStatusBadge(Math.round(sub.progress));
                    const progressRounded = Math.round(sub.progress);
                    return (
                      <div 
                        key={sub.substation_id}
                        className={`flex items-center justify-between px-4 py-2 ${subIdx !== region.substations.length - 1 ? 'border-b border-slate-50' : ''} hover:bg-slate-50`}
                      >
                        <div className="flex-1 min-w-0">
                          <span className="text-sm font-medium text-slate-900 truncate block">
                            {sub.substation_name}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 ml-2">
                          <div className="flex items-center gap-1.5">
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${progressRounded === 100 ? 'bg-emerald-500' : 'bg-[#019CDC]'}`}
                                style={{ width: `${progressRounded}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-slate-700 w-8 text-right">{progressRounded}%</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${status.class}`}>
                            {status.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* No results message */}
      {filteredRegionData.length === 0 && searchTerm && (
        <div className="text-center py-8 text-slate-500">
          No substations found matching &quot;{searchTerm}&quot;
        </div>
      )}
    </div>
  );
}
