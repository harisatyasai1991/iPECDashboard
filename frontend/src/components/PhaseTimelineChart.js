import React, { useMemo, useState, useEffect, useRef } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceDot, Line, ComposedChart } from 'recharts';

// Region colors matching other components
const REGION_COLORS = {
  'Central': '#019CDC',    // iPEC Blue
  'Eastern': '#EF4444',    // Red
  'Southern': '#10B981',   // Green
  'Western': '#F59E0B',    // Amber
};

const REGION_ORDER = ['Central', 'Southern', 'Western', 'Eastern'];

// Format date for display
function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Get today's date in YYYY-MM-DD format
function getTodayStr() {
  return new Date().toISOString().split('T')[0];
}

// Custom tooltip component
function CustomTooltip({ active, payload, completedSubstations = [], enabledRegions = [] }) {
  if (active && payload && payload.length) {
    const data = payload[0]?.payload;
    
    // Find any substations completed on this date
    const completedOnDate = completedSubstations.filter(
      sub => sub.completion_date === data.fullDate
    );
    
    // Group by region for cleaner display
    const completedByRegion = completedOnDate.reduce((acc, sub) => {
      if (!acc[sub.region]) acc[sub.region] = [];
      acc[sub.region].push(sub);
      return acc;
    }, {});
    
    return (
      <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 min-w-[200px] max-w-[320px]">
        <p className="font-semibold text-slate-900 mb-2 border-b pb-2">
          {new Date(data.fullDate).toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric',
            year: 'numeric'
          })}
        </p>
        <div className="space-y-1">
          {payload.map((entry, index) => (
            entry.value !== null && (
              <div key={index} className="flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="text-slate-600">{entry.name}:</span>
                </div>
                <span className="font-semibold text-slate-900">{entry.value}%</span>
              </div>
            )
          ))}
          {data.actual !== null && data.planned !== null && (
            <div className="border-t pt-1 mt-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Variance:</span>
                <span className={`font-semibold ${data.actual >= data.planned ? 'text-green-600' : 'text-red-600'}`}>
                  {data.actual >= data.planned ? '+' : ''}{(data.actual - data.planned).toFixed(1)}%
                </span>
              </div>
            </div>
          )}
          
          {/* Show completed substations on this date */}
          {completedOnDate.length > 0 && (
            <div className="border-t pt-2 mt-2">
              <p className="text-xs font-semibold text-emerald-700 mb-1">
                🎉 Completed: {completedOnDate.length} substation{completedOnDate.length > 1 ? 's' : ''}
              </p>
              {Object.entries(completedByRegion).map(([region, subs]) => (
                <div key={region} className="mb-1.5">
                  <div className="flex items-center gap-1 mb-0.5">
                    <div 
                      className="w-2 h-2 rounded-full" 
                      style={{ backgroundColor: REGION_COLORS[region] || '#64748b' }}
                    />
                    <span className="text-[10px] font-medium text-slate-600">{region} ({subs.length})</span>
                  </div>
                  <div className="pl-3 space-y-0.5">
                    {subs.slice(0, 5).map(sub => (
                      <div key={sub.substation_id} className="text-[10px] text-slate-500 truncate">
                        • {sub.substation_name}
                      </div>
                    ))}
                    {subs.length > 5 && (
                      <div className="text-[10px] text-slate-400 italic">
                        ...and {subs.length - 5} more
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
}

export default function PhaseTimelineChart({ analytics, selectedPhase, substations = [], progress = [], activities = [] }) {
  // State for region toggles
  const [enabledRegions, setEnabledRegions] = useState([]);
  const chartScrollRef = useRef(null);
  const hasScrolledToToday = useRef(false);
  
  // Get available regions from substations
  const availableRegions = useMemo(() => {
    const regions = new Set(substations.map(s => s.region).filter(Boolean));
    return REGION_ORDER.filter(r => regions.has(r));
  }, [substations]);

  // Process timeline data
  const timelineData = analytics?.timeline_data && analytics.timeline_data.length > 0
    ? analytics.timeline_data.map(item => ({
        ...item,
        dateLabel: formatDate(item.date),
        fullDate: item.date
      }))
    : [];

  // Calculate region-specific progress for each date
  const regionTimelineData = useMemo(() => {
    if (timelineData.length === 0 || substations.length === 0 || activities.length === 0 || progress.length === 0) {
      return timelineData;
    }

    const totalActivities = activities.length;
    
    // Group substations by region
    const substationsByRegion = {};
    substations.forEach(sub => {
      if (!substationsByRegion[sub.region]) {
        substationsByRegion[sub.region] = [];
      }
      substationsByRegion[sub.region].push(sub);
    });

    // For each date point, calculate region progress
    return timelineData.map(dataPoint => {
      const date = dataPoint.fullDate; // Format: YYYY-MM-DD
      const regionProgress = {};

      Object.entries(substationsByRegion).forEach(([region, regionSubs]) => {
        let totalCompleted = 0;
        const totalPossible = regionSubs.length * totalActivities;

        regionSubs.forEach(sub => {
          const subProgress = progress.filter(p => {
            if (p.substation_id !== sub.id || !p.completed || !p.completed_at) return false;
            // Compare date strings (both should be YYYY-MM-DD format)
            const completedDate = p.completed_at.split('T')[0]; // Handle ISO format
            return completedDate <= date;
          });
          totalCompleted += subProgress.length;
        });

        regionProgress[region] = totalPossible > 0 
          ? Math.round((totalCompleted / totalPossible) * 1000) / 10 
          : 0;
      });

      return {
        ...dataPoint,
        ...regionProgress
      };
    });
  }, [timelineData, substations, progress, activities]);

  // Find the last step activity
  const lastStepActivity = useMemo(() => {
    return activities.find(a => a.is_last_step) || null;
  }, [activities]);

  // Calculate region milestones (only for last step - substation completion)
  // Now also tracks count of completions per date
  const regionMilestones = useMemo(() => {
    if (substations.length === 0 || progress.length === 0 || timelineData.length === 0 || !lastStepActivity) {
      return {};
    }

    const milestones = {};
    
    // Group substations by region
    const substationsByRegion = {};
    substations.forEach(sub => {
      if (!substationsByRegion[sub.region]) {
        substationsByRegion[sub.region] = [];
      }
      substationsByRegion[sub.region].push(sub);
    });

    // For each region, collect completion and planned dates for LAST STEP ONLY
    // Track count per date
    Object.entries(substationsByRegion).forEach(([region, regionSubs]) => {
      const completedCounts = {}; // { date: count }
      const plannedCounts = {}; // { date: count }
      const completedSubstationIds = new Set();

      regionSubs.forEach(sub => {
        // Only look at the last step activity for this substation
        const lastStepProgress = progress.find(p => 
          p.substation_id === sub.id && 
          p.activity_id === lastStepActivity.id
        );
        
        if (lastStepProgress) {
          if (lastStepProgress.completed && lastStepProgress.completed_at) {
            // Substation is fully completed (last step done)
            const completedDate = lastStepProgress.completed_at.split('T')[0];
            completedCounts[completedDate] = (completedCounts[completedDate] || 0) + 1;
            completedSubstationIds.add(sub.id);
          } else if (lastStepProgress.planned_date && !completedSubstationIds.has(sub.id)) {
            // Last step is planned but not completed
            const plannedDate = lastStepProgress.planned_date.split('T')[0];
            plannedCounts[plannedDate] = (plannedCounts[plannedDate] || 0) + 1;
          }
        }
      });

      milestones[region] = {
        completed: completedCounts, // { date: count }
        planned: plannedCounts // { date: count }
      };
    });

    return milestones;
  }, [substations, progress, timelineData, lastStepActivity]);

  // Calculate overall (non-region) completion counts per date for the main line
  const overallCompletionCounts = useMemo(() => {
    if (!analytics?.completed_substations || timelineData.length === 0) return {};
    
    const counts = {};
    analytics.completed_substations
      .filter(sub => sub.completion_date)
      .forEach(sub => {
        counts[sub.completion_date] = (counts[sub.completion_date] || 0) + 1;
      });
    
    return counts;
  }, [analytics?.completed_substations, timelineData]);

  // Process completed substations for milestone dots
  const completedSubstations = useMemo(() => {
    if (!analytics?.completed_substations || timelineData.length === 0) return [];
    
    return analytics.completed_substations
      .filter(sub => sub.completion_date)
      .map(sub => {
        const dataPoint = timelineData.find(d => d.fullDate === sub.completion_date);
        return {
          ...sub,
          actualProgress: dataPoint?.actual || null,
          color: REGION_COLORS[sub.region] || '#64748b'
        };
      })
      .filter(sub => sub.actualProgress !== null);
  }, [analytics?.completed_substations, timelineData]);

  // Calculate variance
  const lastDataPoint = timelineData.filter(d => d.actual !== null).pop();
  const currentVariance = lastDataPoint 
    ? (lastDataPoint.actual - lastDataPoint.planned).toFixed(1) 
    : '0';
  const isAheadOfSchedule = parseFloat(currentVariance) >= 0;

  // Auto-scroll to today's date on initial load
  useEffect(() => {
    if (chartScrollRef.current && regionTimelineData.length > 0 && !hasScrolledToToday.current) {
      const today = getTodayStr();
      
      // Find the index of today or the closest date before today
      let todayIndex = regionTimelineData.findIndex(d => d.fullDate >= today);
      if (todayIndex === -1) {
        // Today is beyond the data, scroll to the end with some buffer
        todayIndex = regionTimelineData.length - 1;
      }
      
      if (todayIndex > 0) {
        const container = chartScrollRef.current;
        const containerWidth = container.clientWidth;
        const chartWidth = Math.max(800, regionTimelineData.length * 12);
        const pixelsPerDataPoint = chartWidth / regionTimelineData.length;
        
        // Position today about 80% from the left, leaving ~20% for future dates (about 1 week)
        const daysToShowOnRight = 7;
        const targetIndex = Math.max(0, todayIndex - Math.floor(containerWidth / pixelsPerDataPoint * 0.8));
        const scrollPosition = targetIndex * pixelsPerDataPoint;
        
        // Use requestAnimationFrame to ensure DOM is ready
        requestAnimationFrame(() => {
          if (chartScrollRef.current) {
            chartScrollRef.current.scrollLeft = scrollPosition;
            hasScrolledToToday.current = true;
          }
        });
      }
    }
  }, [regionTimelineData]);

  // Toggle region visibility
  const toggleRegion = (region) => {
    setEnabledRegions(prev => 
      prev.includes(region) 
        ? prev.filter(r => r !== region)
        : [...prev, region]
    );
  };

  // Show message if no phase selected
  if (!selectedPhase) {
    return (
      <div className="h-full">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-xl font-heading font-bold text-slate-900">Progress Timeline</h2>
            <p className="text-sm text-slate-600">Select a phase to view daily progress</p>
          </div>
        </div>
        <div className="h-64 flex items-center justify-center bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
          <p className="text-slate-500">Select a specific phase from the dropdown above to view the progress timeline</p>
        </div>
      </div>
    );
  }

  // Show message if no data
  if (timelineData.length === 0) {
    return (
      <div className="h-full">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-xl font-heading font-bold text-slate-900">Progress Timeline</h2>
            <p className="text-sm text-slate-600">{selectedPhase.name}</p>
          </div>
        </div>
        <div className="h-64 flex items-center justify-center bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
          <p className="text-slate-500">No timeline data available for this phase</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900">Progress Timeline</h2>
          <p className="text-sm text-slate-600">
            {selectedPhase.name} • Daily cumulative progress vs plan
          </p>
        </div>
        
        {/* Status Badge */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${
          isAheadOfSchedule 
            ? 'bg-green-100 text-green-700' 
            : 'bg-red-100 text-red-700'
        }`}>
          <span>{isAheadOfSchedule ? '↑' : '↓'}</span>
          <span>{isAheadOfSchedule ? 'Ahead' : 'Behind'} by {Math.abs(parseFloat(currentVariance))}%</span>
        </div>
      </div>

      {/* Legend with Region Toggles */}
      <div className="flex items-center gap-4 mb-4 flex-wrap">
        {/* Main lines legend */}
        <div className="flex items-center gap-3 pr-4 border-r border-slate-200">
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-0.5 bg-slate-400 rounded" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #94a3b8, #94a3b8 3px, transparent 3px, transparent 6px)' }}></div>
            <span className="text-xs text-slate-600">Planned</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-0.5 bg-[#019CDC] rounded"></div>
            <span className="text-xs text-slate-600">Actual</span>
          </div>
          {completedSubstations.length > 0 && (
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white shadow"></div>
              <span className="text-xs text-slate-600">100% ({completedSubstations.length})</span>
            </div>
          )}
        </div>

        {/* Region Toggle Buttons */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 mr-1">Regions:</span>
          {availableRegions.map(region => {
            const isEnabled = enabledRegions.includes(region);
            const dotShapeIcons = {
              'Central': '●',    // circle
              'Southern': '■',   // square
              'Western': '◆',    // diamond
              'Eastern': '▲'     // triangle
            };
            return (
              <button
                key={region}
                onClick={() => toggleRegion(region)}
                className={`px-2 py-0.5 text-xs rounded-full border transition-all flex items-center gap-1 ${
                  isEnabled 
                    ? 'border-transparent text-white shadow-sm' 
                    : 'border-slate-300 text-slate-500 bg-white hover:bg-slate-50'
                }`}
                style={isEnabled ? { backgroundColor: REGION_COLORS[region] } : {}}
              >
                <span className="text-[10px]">{dotShapeIcons[region]}</span>
                {region}
              </button>
            );
          })}
        </div>

        {/* Dot meaning legend - show only when regions are enabled */}
        {enabledRegions.length > 0 && (
          <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
            <span className="text-[10px] text-slate-400">Substation:</span>
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-500"></div>
              <span className="text-[10px] text-slate-500">Done</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-full bg-white border-2 border-slate-500"></div>
              <span className="text-[10px] text-slate-500">Target</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 rounded-full bg-slate-500 flex items-center justify-center">
                <span className="text-[8px] text-white font-bold">3</span>
              </div>
              <span className="text-[10px] text-slate-500">Count</span>
            </div>
          </div>
        )}
      </div>

      {/* Scrollable chart container */}
      <div ref={chartScrollRef} className="overflow-x-auto pb-2">
        <div style={{ minWidth: Math.max(800, regionTimelineData.length * 12) }}>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={regionTimelineData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#019CDC" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#019CDC" stopOpacity={0.05}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis 
                dataKey="dateLabel" 
                stroke="#64748b"
                tick={{ fontSize: 11 }}
                tickLine={{ stroke: '#cbd5e1' }}
                interval={Math.max(0, Math.floor(regionTimelineData.length / 15))}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis 
                stroke="#64748b"
                tick={{ fontSize: 11 }}
                tickLine={{ stroke: '#cbd5e1' }}
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                label={{ value: 'Progress (%)', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#64748b' } }}
              />
              <Tooltip content={(props) => <CustomTooltip {...props} completedSubstations={completedSubstations} enabledRegions={enabledRegions} />} />
          
          {/* Reference line at 100% */}
          <ReferenceLine y={100} stroke="#10B981" strokeDasharray="5 5" strokeOpacity={0.5} />
          
          {/* Planned Progress Line (dashed) */}
          <Area
            type="monotone"
            dataKey="planned"
            name="Planned"
            stroke="#94a3b8"
            strokeWidth={2}
            strokeDasharray="5 5"
            fill="none"
            dot={false}
            activeDot={{ r: 4, fill: '#94a3b8' }}
            connectNulls
          />
          
          {/* Actual Progress Line (solid with fill) */}
          <Area
            type="monotone"
            dataKey="actual"
            name="Actual"
            stroke="#019CDC"
            strokeWidth={3}
            fill="url(#colorActual)"
            dot={false}
            activeDot={{ r: 6, fill: '#019CDC', stroke: '#fff', strokeWidth: 2 }}
            connectNulls
          />

          {/* Region Lines - only show when enabled */}
          {REGION_ORDER.map((region, index) => {
            if (!enabledRegions.includes(region)) return null;
            
            const milestones = regionMilestones[region] || { completed: {}, planned: {} };
            const completedCounts = milestones.completed || {};
            const plannedCounts = milestones.planned || {};
            
            // Different dot shapes for each region
            const dotShapes = {
              'Central': 'circle',
              'Southern': 'square', 
              'Western': 'diamond',
              'Eastern': 'triangle'
            };
            
            // Custom dot renderer for different shapes with count support
            const renderShapeWithCount = (cx, cy, size, shape, fill, strokeColor, strokeWidth, count) => {
              const elements = [];
              
              // If count is 1, just render a simple shape
              if (count === 1) {
                switch(shape) {
                  case 'square':
                    elements.push(
                      <rect 
                        key="shape"
                        x={cx - size} 
                        y={cy - size} 
                        width={size * 2} 
                        height={size * 2} 
                        fill={fill}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                      />
                    );
                    break;
                  case 'diamond':
                    elements.push(
                      <polygon 
                        key="shape"
                        points={`${cx},${cy-size} ${cx+size},${cy} ${cx},${cy+size} ${cx-size},${cy}`}
                        fill={fill}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                      />
                    );
                    break;
                  case 'triangle':
                    elements.push(
                      <polygon 
                        key="shape"
                        points={`${cx},${cy-size} ${cx+size},${cy+size} ${cx-size},${cy+size}`}
                        fill={fill}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                      />
                    );
                    break;
                  default: // circle
                    elements.push(
                      <circle 
                        key="shape"
                        cx={cx} 
                        cy={cy} 
                        r={size} 
                        fill={fill}
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                      />
                    );
                }
                return <g>{elements}</g>;
              }
              
              // For count > 1, show a larger circle with the number
              const largerSize = size + 4;
              elements.push(
                <circle 
                  key="bg"
                  cx={cx} 
                  cy={cy} 
                  r={largerSize} 
                  fill={fill}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                />
              );
              elements.push(
                <text
                  key="text"
                  x={cx}
                  y={cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={fill === '#fff' ? strokeColor : '#fff'}
                  fontSize={count > 9 ? 8 : 10}
                  fontWeight="bold"
                >
                  {count}
                </text>
              );
              
              return <g>{elements}</g>;
            };
            
            // Custom dot renderer based on completion/planned status with counts
            const renderDot = (props) => {
              const { cx, cy, value, payload } = props;
              if (value === null || value === undefined || !cx || !cy || !payload) return null;
              
              const dateStr = payload.fullDate;
              const color = REGION_COLORS[region];
              const shape = dotShapes[region];
              
              // Check if this date has completions (solid fill with count)
              const completedCount = completedCounts[dateStr] || 0;
              if (completedCount > 0) {
                return renderShapeWithCount(cx, cy, 5, shape, color, '#fff', 2, completedCount);
              }
              
              // Check if this date has planned activities (hollow/outline with count)
              const plannedCount = plannedCounts[dateStr] || 0;
              if (plannedCount > 0) {
                return renderShapeWithCount(cx, cy, 5, shape, '#fff', color, 2, plannedCount);
              }
              
              // No milestone on this date
              return null;
            };
            
            return (
              <Line
                key={region}
                type="monotone"
                dataKey={region}
                name={region}
                stroke={REGION_COLORS[region]}
                strokeWidth={2}
                dot={renderDot}
                activeDot={{ r: 6, fill: REGION_COLORS[region], stroke: '#fff', strokeWidth: 2 }}
                connectNulls
              />
            );
          })}
          
          {/* Completed Substation Milestone Dots - Grouped by date with count */}
          {Object.entries(overallCompletionCounts).map(([date, count]) => {
            const dataPoint = regionTimelineData.find(d => d.fullDate === date);
            if (!dataPoint || dataPoint.actual === null) return null;
            
            // Get the color - use the first substation's region color or default
            const subsOnDate = completedSubstations.filter(s => s.completion_date === date);
            const color = subsOnDate.length > 0 ? subsOnDate[0].color : '#10B981';
            
            return (
              <ReferenceDot
                key={date}
                x={formatDate(date)}
                y={dataPoint.actual}
                isFront={true}
                shape={(props) => {
                  const { cx, cy } = props;
                  if (count === 1) {
                    // Single completion - show simple dot
                    return (
                      <circle 
                        cx={cx} 
                        cy={cy} 
                        r={7} 
                        fill={color}
                        stroke="#fff"
                        strokeWidth={2}
                      />
                    );
                  } else {
                    // Multiple completions - show larger dot with count
                    return (
                      <g>
                        <circle 
                          cx={cx} 
                          cy={cy} 
                          r={count > 9 ? 12 : 10} 
                          fill={color}
                          stroke="#fff"
                          strokeWidth={2}
                        />
                        <text
                          x={cx}
                          y={cy}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#fff"
                          fontSize={count > 9 ? 9 : 11}
                          fontWeight="bold"
                        >
                          {count}
                        </text>
                      </g>
                    );
                  }
                }}
              />
            );
          })}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Scroll hint */}
      {regionTimelineData.length > 60 && (
        <p className="text-xs text-slate-400 text-center mt-1">← Scroll horizontally to see full timeline →</p>
      )}

      {/* Summary Stats */}
      <div className="mt-4 grid grid-cols-4 gap-3">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
          <div className="text-xs text-slate-500 mb-1">Start Date</div>
          <div className="text-sm font-semibold text-slate-900">
            {selectedPhase.start_date ? new Date(selectedPhase.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '-'}
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
          <div className="text-xs text-slate-500 mb-1">Target Date</div>
          <div className="text-sm font-semibold text-slate-900">
            {selectedPhase.end_date ? new Date(selectedPhase.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '-'}
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
          <div className="text-xs text-slate-500 mb-1">Current Progress</div>
          <div className="text-sm font-semibold text-[#019CDC]">
            {lastDataPoint?.actual?.toFixed(1) || 0}%
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center">
          <div className="text-xs text-slate-500 mb-1">Planned Progress</div>
          <div className="text-sm font-semibold text-slate-600">
            {lastDataPoint?.planned?.toFixed(1) || 0}%
          </div>
        </div>
      </div>
    </div>
  );
}
