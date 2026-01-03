import React from 'react';

const CircularProgress = ({ region, progress, substationCount, color, stageBreakdown = [] }) => {
  const radius = 32;
  const strokeWidth = 6;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const stageColors = {
    'Survey Stage': '#EF4444',           // Red
    'Stage 1 & 2 Installation': '#F59E0B', // Orange
    'Stage 3 Installation': '#FBBF24',   // Yellow
    'Testing & Commissioning': '#84CC16', // Lime
    'Training': '#10B981'                 // Green
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Region Name */}
      <h4 className="text-xs font-semibold text-slate-700 mb-1">{region}</h4>
      
      {/* Circular Progress */}
      <div className="relative mb-2">
        <svg height={radius * 2} width={radius * 2} className="transform -rotate-90">
          {/* Background Circle (Grey) */}
          <circle
            stroke="#e2e8f0"
            fill="transparent"
            strokeWidth={strokeWidth}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          {/* Progress Circle (Colored) */}
          <circle
            stroke={color}
            fill="transparent"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            className="transition-all duration-500 ease-in-out"
          />
        </svg>
        
        {/* Center Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-bold text-slate-900">{Math.round(progress)}%</span>
          <span className="text-[7px] text-slate-500">{substationCount}</span>
        </div>
      </div>
      
      {/* Stage Breakdown */}
      <div className="w-full space-y-0.5">
        {stageBreakdown.map((stage, index) => (
          <div key={index} className="flex items-center gap-1">
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-1.5 rounded-full transition-all duration-500"
                style={{ 
                  width: `${stage.progress}%`,
                  backgroundColor: stageColors[stage.stage_name] || '#94A3B8'
                }}
              />
            </div>
            <span className="text-[7px] text-slate-600 min-w-[18px] text-right font-medium">
              {Math.round(stage.progress)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function RegionProgress({ regionProgress = [], substations = [], stages = [], activities = [], progress = [] }) {
  // Fixed region order matching other widgets
  const REGION_ORDER = ['Central', 'Southern', 'Western', 'Eastern'];
  
  const regionColors = {
    Central: '#019CDC',    // iPEC Blue
    Eastern: '#EF4444',    // Red
    Southern: '#10B981',   // Green
    Western: '#F59E0B',    // Amber
  };

  // Sort regionProgress by fixed order
  const sortedRegionProgress = [...regionProgress].sort((a, b) => {
    const indexA = REGION_ORDER.indexOf(a.region);
    const indexB = REGION_ORDER.indexOf(b.region);
    if (indexA === -1 && indexB === -1) return a.region.localeCompare(b.region);
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });

  // Calculate stage breakdown for each region
  const calculateStageBreakdown = (region) => {
    const regionSubstations = substations.filter(s => s.region === region);
    
    return stages.map(stage => {
      const stageActivities = activities.filter(a => a.stage_id === stage.id);
      let totalProgress = 0;
      
      regionSubstations.forEach(substation => {
        const stageCompleted = stageActivities.filter(activity => {
          const activityProgress = progress.find(p => 
            p.substation_id === substation.id && p.activity_id === activity.id
          );
          return activityProgress?.completed;
        }).length;
        
        const stageProgress = stageActivities.length > 0 
          ? (stageCompleted / stageActivities.length) * 100 
          : 0;
        totalProgress += stageProgress;
      });
      
      return {
        stage_name: stage.name,
        progress: regionSubstations.length > 0 ? totalProgress / regionSubstations.length : 0
      };
    });
  };

  return (
    <div>
      <h2 className="text-base font-heading font-bold text-slate-900 mb-3">Region Progress by Stage</h2>
      
      {regionProgress && regionProgress.length > 0 ? (
        <div className="grid grid-cols-4 gap-3">
          {sortedRegionProgress.map((region) => (
            <CircularProgress
              key={region.region}
              region={region.region}
              progress={region.progress}
              substationCount={region.substation_count}
              color={regionColors[region.region] || '#64748b'}
              stageBreakdown={calculateStageBreakdown(region.region)}
            />
          ))}
        </div>
      ) : (
        <div className="h-32 flex items-center justify-center text-slate-500">
          No region data available
        </div>
      )}
      
      {/* Stage Legend */}
      {regionProgress && regionProgress.length > 0 && stages.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-200">
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[9px]">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-red-500"></div>
              <span className="text-slate-600">Survey</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-orange-500"></div>
              <span className="text-slate-600">Stage 1&2</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
              <span className="text-slate-600">Stage 3</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-lime-500"></div>
              <span className="text-slate-600">Testing</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span className="text-slate-600">Training</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
