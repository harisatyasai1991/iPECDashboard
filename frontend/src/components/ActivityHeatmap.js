import React, { useState, useMemo } from 'react';
import { X, MapPin, Activity as ActivityIcon } from 'lucide-react';

// Region colors - more contrasting backgrounds for clear demarcation
const REGION_COLORS = {
  'Central': { bg: '#019CDC', light: '#7DD3FC', accent: '#019CDC' },    // Sky blue - brighter
  'Eastern': { bg: '#EF4444', light: '#FCA5A5', accent: '#EF4444' },    // Red - salmon pink
  'Southern': { bg: '#10B981', light: '#6EE7B7', accent: '#10B981' },   // Green - mint
  'Western': { bg: '#F59E0B', light: '#FCD34D', accent: '#F59E0B' },    // Amber - golden yellow
};

const REGION_ORDER = ['Central', 'Southern', 'Western', 'Eastern'];

const getColorForProgress = (progress) => {
  if (progress === 0) return '#EF4444';
  if (progress < 25) return '#F87171';
  if (progress < 50) return '#FB923C';
  if (progress < 75) return '#FACC15';
  if (progress < 100) return '#A3E635';
  return '#22C55E';
};

const getTextColorForProgress = (progress) => {
  if (progress === 0) return 'text-red-700';
  if (progress < 25) return 'text-red-600';
  if (progress < 50) return 'text-orange-600';
  if (progress < 75) return 'text-yellow-700';
  if (progress < 100) return 'text-lime-700';
  return 'text-green-700';
};

const getBgClassForProgress = (progress) => {
  if (progress === 0) return 'bg-red-500';
  if (progress < 25) return 'bg-red-400';
  if (progress < 50) return 'bg-orange-400';
  if (progress < 75) return 'bg-yellow-400';
  if (progress < 100) return 'bg-lime-400';
  return 'bg-green-500';
};

export default function ActivityHeatmap({ substations = [], stages = [], activities = [], progress = [], compact = false }) {
  const [selectedSubstation, setSelectedSubstation] = useState(null);
  const [showPanel, setShowPanel] = useState(false);

  const COLS = 10;

  // Calculate progress for each substation
  const substationProgress = useMemo(() => {
    return substations.map((substation) => {
      const substationProgressData = progress.filter((p) => p.substation_id === substation.id);
      const totalActivities = activities.length;
      const completedActivities = substationProgressData.filter((p) => p.completed).length;
      const progressPercentage = totalActivities > 0 ? (completedActivities / totalActivities) * 100 : 0;

      const stageProgress = stages.map((stage) => {
        const stageActivities = activities.filter((a) => a.stage_id === stage.id);
        const stageCompleted = stageActivities.filter((a) => {
          const activityProgress = substationProgressData.find((p) => p.activity_id === a.id);
          return activityProgress?.completed;
        }).length;
        return {
          stage_name: stage.name,
          stage_order: stage.order,
          completed: stageCompleted,
          total: stageActivities.length,
          percentage: stageActivities.length > 0 ? (stageCompleted / stageActivities.length) * 100 : 0,
        };
      });

      const regionColors = REGION_COLORS[substation.region] || { bg: '#64748b', light: '#F1F5F9', accent: '#64748b' };

      return {
        ...substation,
        progress: Math.round(progressPercentage),
        stageProgress: stageProgress.sort((a, b) => a.stage_order - b.stage_order),
        regionColors,
      };
    });
  }, [substations, stages, activities, progress]);

  // Sort substations by region (in fixed order) then by name
  const sortedSubstations = useMemo(() => {
    return [...substationProgress].sort((a, b) => {
      const regionOrderA = REGION_ORDER.indexOf(a.region);
      const regionOrderB = REGION_ORDER.indexOf(b.region);
      
      if (regionOrderA !== -1 && regionOrderB !== -1) {
        if (regionOrderA !== regionOrderB) return regionOrderA - regionOrderB;
      } else if (regionOrderA !== -1) return -1;
      else if (regionOrderB !== -1) return 1;
      else if (a.region !== b.region) return a.region.localeCompare(b.region);
      
      return a.name.localeCompare(b.name);
    });
  }, [substationProgress]);

  // Calculate region stats for legend
  const regionStats = useMemo(() => {
    const stats = {};
    substationProgress.forEach(sub => {
      if (!stats[sub.region]) {
        stats[sub.region] = { count: 0, totalProgress: 0, colors: sub.regionColors };
      }
      stats[sub.region].count++;
      stats[sub.region].totalProgress += sub.progress;
    });
    
    return REGION_ORDER
      .filter(region => stats[region])
      .map(region => ({
        region,
        count: stats[region].count,
        avgProgress: Math.round(stats[region].totalProgress / stats[region].count),
        colors: stats[region].colors
      }));
  }, [substationProgress]);

  // Get region for a cell index
  const getRegionForIndex = (idx) => {
    const cell = sortedSubstations[idx];
    return cell ? cell.region : null;
  };

  const handleCellClick = (cell) => {
    setSelectedSubstation(cell);
    setShowPanel(true);
  };

  const closePanel = () => {
    setShowPanel(false);
    setTimeout(() => setSelectedSubstation(null), 300);
  };

  // Build grid - fill to complete rows
  const totalCells = Math.ceil(sortedSubstations.length / COLS) * COLS;

  return (
    <div className="relative">
      {/* Heatmap Title & Legend */}
      <div className="mb-3">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-base font-heading font-bold text-slate-900">Activity Heatmap</h3>
          <div className="flex items-center gap-1 text-[10px]">
            <div className="w-2 h-2 bg-red-500 rounded-sm"></div>
            <span className="text-slate-500">0%</span>
            <div className="w-8 h-1.5 bg-gradient-to-r from-red-500 via-yellow-400 to-green-500 rounded"></div>
            <div className="w-2 h-2 bg-green-500 rounded-sm"></div>
            <span className="text-slate-500">100%</span>
          </div>
        </div>
        
        {/* Region Legend */}
        <div className="flex items-center gap-4 mb-2">
          <span className="text-[10px] text-slate-500">Region backgrounds:</span>
          {regionStats.map(({ region, count, colors }) => (
            <div key={region} className="flex items-center gap-1.5">
              <div 
                className="w-4 h-4 rounded-sm"
                style={{ backgroundColor: colors.light, border: `2px solid ${colors.bg}` }}
              />
              <span className="text-[10px] text-slate-600">{region}</span>
              <span className="text-[9px] text-slate-400">({count})</span>
            </div>
          ))}
        </div>
      </div>

      {/* Jigsaw Heatmap Grid - Fixed alignment */}
      <div className="rounded-lg overflow-hidden border border-slate-200" data-testid="activity-heatmap">
        <div 
          className="grid"
          style={{ 
            gridTemplateColumns: `repeat(${COLS}, 1fr)`,
          }}
        >
          {Array.from({ length: totalCells }).map((_, idx) => {
            const cell = sortedSubstations[idx];
            const isEmptyCell = !cell;
            const regionColors = cell?.regionColors || { light: '#F8FAFC', bg: '#94A3B8' };
            
            // Check if this is the first cell of a new region (for label)
            const prevCell = idx > 0 ? sortedSubstations[idx - 1] : null;
            const isFirstOfRegion = cell && (!prevCell || prevCell.region !== cell.region);
            
            // Calculate border positions for region boundaries
            const row = Math.floor(idx / COLS);
            const col = idx % COLS;
            
            // Check adjacent cells for region boundaries
            const rightIdx = idx + 1;
            const bottomIdx = idx + COLS;
            const leftIdx = idx - 1;
            const topIdx = idx - COLS;
            
            const rightCell = col < COLS - 1 ? sortedSubstations[rightIdx] : null;
            const bottomCell = sortedSubstations[bottomIdx];
            const leftCell = col > 0 ? sortedSubstations[leftIdx] : null;
            const topCell = sortedSubstations[topIdx];
            
            // Determine which borders to show (where region changes)
            const currentRegion = cell?.region;
            const showRightBorder = cell && rightCell && rightCell.region !== currentRegion;
            const showBottomBorder = cell && bottomCell && bottomCell.region !== currentRegion;
            const showLeftBorder = cell && col === 0; // Left edge of grid
            const showTopBorder = cell && row === 0; // Top edge of grid
            
            // Also show border at region start (left side)
            const showRegionStartBorder = isFirstOfRegion && col > 0;

            return (
              <div
                key={idx}
                className="relative"
                style={{
                  backgroundColor: regionColors.light,
                  height: '32px',
                  borderRight: showRightBorder ? `3px solid ${regionColors.bg}` : 'none',
                  borderBottom: showBottomBorder ? `3px solid ${regionColors.bg}` : 'none',
                  borderLeft: showRegionStartBorder ? `3px solid ${regionColors.bg}` : (showLeftBorder ? `3px solid ${regionColors.bg}` : 'none'),
                  borderTop: showTopBorder ? `3px solid ${regionColors.bg}` : 'none',
                }}
              >
                {/* Region label on first cell of region */}
                {isFirstOfRegion && (
                  <div 
                    className="absolute -top-0 left-0.5 text-[7px] font-bold z-10 px-1 rounded-b leading-tight"
                    style={{ 
                      color: 'white',
                      backgroundColor: regionColors.bg,
                    }}
                  >
                    {cell.region}
                  </div>
                )}

                {isEmptyCell ? (
                  <div className="w-full h-full" />
                ) : (
                  <div
                    onClick={() => handleCellClick(cell)}
                    data-testid={`heatmap-cell-${cell.id}`}
                    className="absolute inset-[2px] flex items-center justify-center text-[8px] font-semibold cursor-pointer hover:scale-110 hover:shadow-lg hover:z-20 transition-all duration-150 group rounded-sm"
                    style={{
                      backgroundColor: getColorForProgress(cell.progress),
                    }}
                  >
                    <span className="text-white drop-shadow-sm">{cell.progress}%</span>
                    
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-slate-900 text-white text-[10px] rounded py-1.5 px-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-30 shadow-lg">
                      <div className="font-semibold">{cell.name}</div>
                      <div className="flex items-center gap-1 text-[9px] mt-0.5">
                        <div 
                          className="w-2 h-2 rounded-full" 
                          style={{ backgroundColor: cell.regionColors.bg }}
                        />
                        <span className="text-slate-300">{cell.region}</span>
                        <span className="text-white">• {cell.progress}%</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary with region breakdown */}
      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
        <span>Total: {substations.length} substations across {regionStats.length} regions</span>
        <div className="flex items-center gap-3">
          {regionStats.map(({ region, avgProgress, colors }) => (
            <div key={region} className="flex items-center gap-1">
              <div 
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: colors.light, border: `1px solid ${colors.bg}` }}
              />
              <span>{region}: <strong className={getTextColorForProgress(avgProgress)}>{avgProgress}%</strong></span>
            </div>
          ))}
        </div>
      </div>

      {/* Side Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-96 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-50 ${
          showPanel ? 'translate-x-0' : 'translate-x-full'
        }`}
        data-testid="substation-detail-panel"
      >
        {selectedSubstation && (
          <div className="h-full flex flex-col">
            {/* Panel Header */}
            <div className="text-white p-6" style={{ backgroundColor: '#16204b' }}>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h2 className="text-2xl font-heading font-bold mb-2">{selectedSubstation.name}</h2>
                  <div className="flex items-center gap-4 text-sm text-white/80">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      <span 
                        className="px-2 py-0.5 rounded text-xs font-medium text-white"
                        style={{ backgroundColor: selectedSubstation.regionColors.bg }}
                      >
                        {selectedSubstation.region}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={closePanel}
                  data-testid="close-panel-button"
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Overall Progress */}
              <div className="mt-6 bg-white/10 backdrop-blur-sm rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-white/90">Overall Progress</span>
                  <span className={`text-2xl font-bold ${getTextColorForProgress(selectedSubstation.progress)} bg-white px-3 py-1 rounded`}>
                    {selectedSubstation.progress}%
                  </span>
                </div>
                <div className="w-full bg-white/20 rounded-full h-3">
                  <div
                    className="bg-white h-3 rounded-full transition-all duration-500"
                    style={{ width: `${selectedSubstation.progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Panel Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div>
                <h3 className="text-lg font-heading font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <ActivityIcon className="w-5 h-5 text-[#019CDC]" />
                  Stage-wise Progress
                </h3>

                <div className="space-y-4">
                  {selectedSubstation.stageProgress.map((stage) => (
                    <div
                      key={stage.stage_name}
                      className="bg-slate-50 border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <h4 className="font-semibold text-slate-900 text-sm">{stage.stage_name}</h4>
                          <p className="text-xs text-slate-600 mt-1">
                            {stage.completed} of {stage.total} activities completed
                          </p>
                        </div>
                        <div className={`text-xl font-bold ${getTextColorForProgress(stage.percentage)}`}>
                          {Math.round(stage.percentage)}%
                        </div>
                      </div>

                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div
                          className={`${getBgClassForProgress(stage.percentage)} h-2 rounded-full transition-all duration-500`}
                          style={{ width: `${stage.percentage}%` }}
                        />
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${
                            stage.percentage === 100
                              ? 'bg-green-100 text-green-700'
                              : stage.percentage > 50
                              ? 'bg-yellow-100 text-yellow-700'
                              : stage.percentage > 0
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {stage.percentage === 100
                            ? '✓ Completed'
                            : stage.percentage > 50
                            ? '⚡ In Progress'
                            : stage.percentage > 0
                            ? '🔄 Started'
                            : '⏸ Not Started'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Stats */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 text-sm mb-3">Quick Statistics</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-lg p-3">
                    <div className="text-xs text-slate-600 mb-1">Completed Stages</div>
                    <div className="text-2xl font-bold text-green-600">
                      {selectedSubstation.stageProgress.filter((s) => s.percentage === 100).length}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <div className="text-xs text-slate-600 mb-1">In Progress</div>
                    <div className="text-2xl font-bold text-yellow-600">
                      {selectedSubstation.stageProgress.filter((s) => s.percentage > 0 && s.percentage < 100).length}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <div className="text-xs text-slate-600 mb-1">Not Started</div>
                    <div className="text-2xl font-bold text-red-600">
                      {selectedSubstation.stageProgress.filter((s) => s.percentage === 0).length}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-3">
                    <div className="text-xs text-slate-600 mb-1">Total Stages</div>
                    <div className="text-2xl font-bold text-slate-900">
                      {selectedSubstation.stageProgress.length}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Overlay */}
      {showPanel && (
        <div
          className="fixed inset-0 bg-black/50 z-40 transition-opacity duration-300"
          onClick={closePanel}
          data-testid="panel-overlay"
        />
      )}
    </div>
  );
}
