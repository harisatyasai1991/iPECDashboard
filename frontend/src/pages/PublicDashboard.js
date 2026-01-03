import React, { useState, useEffect, useRef } from 'react';
import { getDashboardAnalytics, getSubstations, getStages, getActivities, getProgress, getPhases, getWeeklyActivity } from '@/lib/api';
import { TrendingUp } from 'lucide-react';
import { PublicHeader } from '@/components/Header';
import ActivityHeatmap from '@/components/ActivityHeatmap';
import RegionProgress from '@/components/RegionProgress';
import PhaseTimelineChart from '@/components/PhaseTimelineChart';
import SubstationProgressSection from '@/components/SubstationProgressSection';
import WeeklyActivityWidget from '@/components/WeeklyActivityWidget';

export default function PublicDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [substations, setSubstations] = useState([]);
  const [stages, setStages] = useState([]);
  const [activities, setActivities] = useState([]);
  const [progress, setProgress] = useState([]);
  const [phases, setPhases] = useState([]);
  const [selectedPhaseId, setSelectedPhaseId] = useState(null); // null until we determine default
  const [allPhases, setAllPhases] = useState([]);
  const [weeklyActivity, setWeeklyActivity] = useState(null);
  const [weeklyActivityLoading, setWeeklyActivityLoading] = useState(true);
  const initialLoadDone = useRef(false);

  // Initial load to get phases and determine default selection
  useEffect(() => {
    const initializeDashboard = async () => {
      try {
        // First, get all phases to determine which one to select
        const phasesRes = await getPhases();
        const allPhasesData = phasesRes.data;
        
        if (allPhasesData.length > 0) {
          // Find the currently running phase (current date is between start and end)
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          
          const runningPhase = allPhasesData.find(phase => {
            if (phase.start_date && phase.target_end_date) {
              const startDate = new Date(phase.start_date);
              const endDate = new Date(phase.target_end_date);
              startDate.setHours(0, 0, 0, 0);
              endDate.setHours(23, 59, 59, 999);
              return today >= startDate && today <= endDate;
            }
            return false;
          });
          
          if (runningPhase) {
            // Found a currently running phase
            setSelectedPhaseId(runningPhase.id);
          } else {
            // No running phase, find the latest phase (by start_date or created_at)
            const sortedPhases = [...allPhasesData].sort((a, b) => {
              const dateA = new Date(a.start_date || a.created_at);
              const dateB = new Date(b.start_date || b.created_at);
              return dateB - dateA; // Most recent first
            });
            setSelectedPhaseId(sortedPhases[0].id);
          }
        } else {
          // No phases exist, use empty string (all phases view)
          setSelectedPhaseId('');
        }
        
        initialLoadDone.current = true;
      } catch (error) {
        console.error('Error initializing dashboard:', error);
        setSelectedPhaseId('');
        initialLoadDone.current = true;
      }
    };
    
    initializeDashboard();
  }, []);

  // Load dashboard data when selectedPhaseId changes (after initial determination)
  useEffect(() => {
    if (selectedPhaseId !== null) {
      loadDashboard();
    }
  }, [selectedPhaseId]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setWeeklyActivityLoading(true);
      const [analyticsRes, stagesRes, activitiesRes, weeklyRes] = await Promise.all([
        getDashboardAnalytics(selectedPhaseId || null),
        getStages(),
        getActivities(),
        getWeeklyActivity(selectedPhaseId || null),
      ]);
      
      setAnalytics(analyticsRes.data);
      setStages(stagesRes.data);
      setActivities(activitiesRes.data);
      setWeeklyActivity(weeklyRes.data);
      setWeeklyActivityLoading(false);
      
      // Set all phases from analytics response
      if (analyticsRes.data.all_phases) {
        setAllPhases(analyticsRes.data.all_phases);
      }
      
      // Get substations filtered by phase
      const substationsRes = await getSubstations(selectedPhaseId ? { phase_id: selectedPhaseId } : {});
      setSubstations(substationsRes.data);
      
      // Get progress for current substations
      const progressRes = await getProgress();
      // Filter progress by substations if phase is selected
      if (selectedPhaseId) {
        const substationIds = new Set(substationsRes.data.map(s => s.id));
        setProgress(progressRes.data.filter(p => substationIds.has(p.substation_id)));
      } else {
        setProgress(progressRes.data);
      }
      
      // Get phases for timeline chart
      const phasesRes = await getPhases();
      if (selectedPhaseId) {
        setPhases(phasesRes.data.filter(p => p.id === selectedPhaseId));
      } else {
        setPhases(phasesRes.data);
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
      setWeeklyActivityLoading(false);
    }
  };

  const handlePhaseChange = (phaseId) => {
    setSelectedPhaseId(phaseId);
  };

  const getSelectedPhaseName = () => {
    if (!selectedPhaseId) return 'All Phases';
    const phase = allPhases.find(p => p.id === selectedPhaseId);
    return phase ? phase.name : 'All Phases';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-600 font-heading text-lg">Loading dashboard...</div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-600 font-heading text-lg">No data available</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicHeader 
        phases={allPhases}
        selectedPhaseId={selectedPhaseId}
        onPhaseChange={handlePhaseChange}
        selectedPhaseInfo={analytics?.selected_phase}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid - 3 columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8" data-testid="stats-grid">
          {/* Overall Progress */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-sm font-medium">Overall Progress</p>
                <p className="text-3xl font-heading font-bold text-slate-900 mt-1" data-testid="overall-progress">
                  {analytics.overall_progress}%
                </p>
              </div>
              <div className="bg-[#019CDC]/10 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-[#019CDC]" />
              </div>
            </div>
            <div className="mt-3 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-[#019CDC] rounded-full transition-all duration-500"
                style={{ width: `${analytics.overall_progress}%` }}
              />
            </div>
            {/* Substation Status Breakdown */}
            <div className="mt-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                <span className="text-slate-600">Completed</span>
                <span className="font-semibold text-slate-900">{analytics.substation_status_counts?.completed || 0}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                <span className="text-slate-600">In Progress</span>
                <span className="font-semibold text-slate-900">{analytics.substation_status_counts?.in_progress || 0}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-slate-300"></div>
                <span className="text-slate-600">Not Started</span>
                <span className="font-semibold text-slate-900">{analytics.substation_status_counts?.not_started || 0}</span>
              </div>
            </div>
          </div>

          {/* This Week's Activity */}
          <WeeklyActivityWidget data={weeklyActivity} loading={weeklyActivityLoading} />

          {/* Stage-wise Progress */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5" data-testid="stage-progress-widget">
            <p className="text-slate-500 text-sm font-medium mb-3">Stage-wise Progress</p>
            <div className="space-y-2">
              {analytics.stage_progress && analytics.stage_progress.length > 0 ? (
                analytics.stage_progress.slice(0, 5).map((stage, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-xs text-slate-600 w-24 truncate" title={stage.stage_name}>
                      {stage.stage_name.replace(' Installation', '').replace(' & Commissioning', '')}
                    </span>
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${stage.progress === 100 ? 'bg-green-500' : 'bg-[#019CDC]'}`}
                        style={{ width: `${stage.progress}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-700 w-10 text-right">{stage.progress}%</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">No stage data</p>
              )}
            </div>
          </div>
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Activity Heatmap */}
          <div className="col-span-full lg:col-span-5 bg-white border border-slate-200 rounded-xl shadow-sm p-4" data-testid="activity-heatmap-card">
            <ActivityHeatmap
              substations={substations}
              stages={stages}
              activities={activities}
              progress={progress}
              compact={true}
            />
          </div>

          {/* Region Progress Circular */}
          <div className="col-span-full lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-sm p-4" data-testid="region-progress-chart">
            <RegionProgress 
              regionProgress={analytics?.region_progress || []}
              substations={substations}
              stages={stages}
              activities={activities}
              progress={progress}
            />
          </div>

          {/* Phase Progress Timeline Chart */}
          <div className="col-span-full bg-white border border-slate-200 rounded-xl shadow-sm p-6" data-testid="phase-progress-chart">
            <PhaseTimelineChart
              analytics={analytics}
              selectedPhase={analytics?.selected_phase}
              substations={substations}
              progress={progress}
              activities={activities}
            />
          </div>

          {/* Substation Progress by Region */}
          <div className="col-span-full bg-white border border-slate-200 rounded-xl shadow-sm p-6" data-testid="substation-progress-section">
            <SubstationProgressSection 
              substationProgress={analytics?.substation_progress || []}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-slate-500 text-sm">© 2024 Project Tracking System. Powered by iPEC.</p>
        </div>
      </footer>
    </div>
  );
}
