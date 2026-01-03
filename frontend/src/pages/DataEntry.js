import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSubstations, getActivities, getProgress, updateProgress, getStages, getPhases, lockSubstation, unlockSubstation, updateSubstation } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft, Save, Filter, Lock, AlertCircle, Paperclip, Calendar, ClipboardList, MessageSquare, X, Copy, Clipboard, Wand2, CalendarPlus, CheckSquare, Square } from 'lucide-react';
import { AdminHeader } from '@/components/Header';
import SubstationDetailModal from '@/components/SubstationDetailModal';

export default function DataEntry() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('actual');
  const [substations, setSubstations] = useState([]);
  const [activities, setActivities] = useState([]);
  const [stages, setStages] = useState([]);
  const [phases, setPhases] = useState([]);
  const [progress, setProgress] = useState({});
  const [planningData, setPlanningData] = useState({});
  const [planningNotes, setPlanningNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [filterRegion, setFilterRegion] = useState('');
  const [filterPhase, setFilterPhase] = useState('');
  const [regions, setRegions] = useState([]);
  const [lockedSubstations, setLockedSubstations] = useState({});
  const [editingSubstation, setEditingSubstation] = useState(null);
  const [pendingChanges, setPendingChanges] = useState({});
  const [pendingSubstationChanges, setPendingSubstationChanges] = useState({});
  const [pendingPlanChanges, setPendingPlanChanges] = useState({});
  const [selectedSubstationId, setSelectedSubstationId] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [notesModal, setNotesModal] = useState(null);
  
  // New states for mass planning features
  const [copiedDate, setCopiedDate] = useState(null);
  const [selectedCells, setSelectedCells] = useState(new Set());
  const [massPlannigModal, setMassPlanningModal] = useState(false);
  const [massViewMode, setMassViewMode] = useState('bySubstation'); // 'bySubstation' or 'byTask'
  const [massDate, setMassDate] = useState('');
  const [massSelectedSubstations, setMassSelectedSubstations] = useState(new Set());
  const [massSelectedActivities, setMassSelectedActivities] = useState(new Set());
  const [autoScheduleModal, setAutoScheduleModal] = useState(null); // substationId

  useEffect(() => {
    return () => {
      if (editingSubstation) {
        unlockSubstation(editingSubstation).catch(() => {});
      }
    };
  }, [editingSubstation]);

  useEffect(() => {
    loadData();
  }, []);

  // Warning when navigating away with unsaved changes
  useEffect(() => {
    const hasPending = Object.keys(pendingChanges).length > 0 || 
                       Object.keys(pendingSubstationChanges).length > 0 || 
                       Object.keys(pendingPlanChanges).length > 0;
    
    const handleBeforeUnload = (e) => {
      if (hasPending) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return e.returnValue;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [pendingChanges, pendingSubstationChanges, pendingPlanChanges]);

  const loadData = async () => {
    try {
      const [substationsRes, activitiesRes, stagesRes, progressRes, phasesRes] = await Promise.all([
        getSubstations(),
        getActivities(),
        getStages(),
        getProgress(),
        getPhases(),
      ]);
      
      setSubstations(substationsRes.data);
      setActivities(activitiesRes.data);
      setStages(stagesRes.data);
      setPhases(phasesRes.data);
      
      const uniqueRegions = [...new Set(substationsRes.data.map(s => s.region))];
      setRegions(uniqueRegions);
      
      const progressMap = {};
      const planningMap = {};
      const notesMap = {};
      
      progressRes.data.forEach((p) => {
        const key = `${p.substation_id}_${p.activity_id}`;
        progressMap[key] = {
          completed: p.completed,
          completed_at: p.completed_at || null,
          attachments: p.attachments || []
        };
        if (p.planned_date) {
          planningMap[key] = p.planned_date;
        }
        if (p.planning_notes) {
          notesMap[key] = p.planning_notes;
        }
      });
      
      setProgress(progressMap);
      setPlanningData(planningMap);
      setPlanningNotes(notesMap);
      setPendingChanges({});
      setPendingSubstationChanges({});
      setPendingPlanChanges({});
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Group activities by stage with order
  const activitiesByStage = useMemo(() => {
    const grouped = activities.reduce((acc, activity) => {
      const stage = stages.find((s) => s.id === activity.stage_id);
      const stageName = stage ? stage.name : 'Unknown';
      const stageOrder = stage ? stage.order : 999;
      if (!acc[stageName]) acc[stageName] = { activities: [], order: stageOrder, stageId: stage?.id };
      acc[stageName].activities.push(activity);
      return acc;
    }, {});
    
    // Sort activities within each stage by their order
    Object.keys(grouped).forEach(stageName => {
      grouped[stageName].activities.sort((a, b) => (a.order || 0) - (b.order || 0));
    });
    
    return grouped;
  }, [activities, stages]);

  // Get sorted stage names
  const sortedStageNames = useMemo(() => {
    return Object.keys(activitiesByStage).sort((a, b) => 
      activitiesByStage[a].order - activitiesByStage[b].order
    );
  }, [activitiesByStage]);

  const handleLockSubstation = async (substationId) => {
    try {
      const response = await lockSubstation(substationId);
      if (response.data.locked) {
        if (editingSubstation && editingSubstation !== substationId) {
          await unlockSubstation(editingSubstation).catch(() => {});
        }
        setEditingSubstation(substationId);
        setLockedSubstations(prev => ({
          ...prev,
          [substationId]: { locked: true, byMe: true }
        }));
        return true;
      } else {
        toast.error(response.data.message || 'Unable to lock substation');
        setLockedSubstations(prev => ({
          ...prev,
          [substationId]: { locked: true, byMe: false }
        }));
        return false;
      }
    } catch (error) {
      console.error('Error locking substation:', error);
      toast.error('Failed to lock substation');
      return false;
    }
  };

  const handleUnlockSubstation = async (substationId) => {
    try {
      await unlockSubstation(substationId);
      if (editingSubstation === substationId) {
        setEditingSubstation(null);
      }
      setLockedSubstations(prev => {
        const newState = { ...prev };
        delete newState[substationId];
        return newState;
      });
    } catch (error) {
      console.error('Error unlocking substation:', error);
    }
  };

  const getTodayDate = () => new Date().toISOString().split('T')[0];

  const handleCheckboxChange = async (e, substationId, activityId, newCompleted) => {
    e.stopPropagation();
    
    const lockState = lockedSubstations[substationId];
    if (!lockState?.byMe && editingSubstation !== substationId) {
      const locked = await handleLockSubstation(substationId);
      if (!locked) return;
    }
    
    const key = `${substationId}_${activityId}`;
    const currentData = progress[key] || { completed: false, completed_at: null };
    
    if (!newCompleted && currentData.completed && currentData.completed_at) {
      setConfirmDialog({
        type: 'uncheck',
        key,
        substationId,
        activityId,
        message: `This activity was marked complete on ${formatDate(currentData.completed_at)}. Uncheck will clear the completion date.`
      });
      return;
    }
    
    const newData = {
      completed: newCompleted,
      completed_at: newCompleted ? getTodayDate() : null,
      attachments: currentData.attachments || []
    };
    
    setProgress(prev => ({ ...prev, [key]: newData }));
    setPendingChanges(prev => ({ ...prev, [key]: true }));
  };

  const handlePlannedStartDateChange = (e, substationId) => {
    e.stopPropagation();
    const newDate = e.target.value;
    setSubstations(prev => prev.map(s => 
      s.id === substationId ? { ...s, planned_start_date: newDate } : s
    ));
    setPendingSubstationChanges(prev => ({ ...prev, [substationId]: newDate }));
  };

  const handlePlanDateChange = (e, substationId, activityId) => {
    e.stopPropagation();
    const key = `${substationId}_${activityId}`;
    const newDate = e.target.value;
    setPlanningData(prev => ({ ...prev, [key]: newDate }));
    setPendingPlanChanges(prev => ({ ...prev, [key]: true }));
  };

  // Copy date functionality
  const handleCopyDate = (e, substationId, activityId) => {
    e.stopPropagation();
    const key = `${substationId}_${activityId}`;
    const date = planningData[key];
    if (date) {
      setCopiedDate(date);
      toast.success(`Date copied: ${formatDate(date)}`);
    } else {
      toast.error('No date to copy');
    }
  };

  // Paste date functionality
  const handlePasteDate = (e, substationId, activityId) => {
    e.stopPropagation();
    if (!copiedDate) {
      toast.error('No date copied. Right-click a date cell to copy first.');
      return;
    }
    const key = `${substationId}_${activityId}`;
    setPlanningData(prev => ({ ...prev, [key]: copiedDate }));
    setPendingPlanChanges(prev => ({ ...prev, [key]: true }));
    toast.success('Date pasted');
  };

  // Toggle cell selection for multi-paste
  const toggleCellSelection = (e, substationId, activityId) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const key = `${substationId}_${activityId}`;
      setSelectedCells(prev => {
        const newSet = new Set(prev);
        if (newSet.has(key)) {
          newSet.delete(key);
        } else {
          newSet.add(key);
        }
        return newSet;
      });
    }
  };

  // Paste to all selected cells
  const handlePasteToSelected = () => {
    if (!copiedDate) {
      toast.error('No date copied');
      return;
    }
    if (selectedCells.size === 0) {
      toast.error('No cells selected. Ctrl+Click to select cells.');
      return;
    }
    
    const updates = {};
    selectedCells.forEach(key => {
      updates[key] = copiedDate;
    });
    
    setPlanningData(prev => ({ ...prev, ...updates }));
    setPendingPlanChanges(prev => {
      const newChanges = { ...prev };
      selectedCells.forEach(key => { newChanges[key] = true; });
      return newChanges;
    });
    
    toast.success(`Date pasted to ${selectedCells.size} cells`);
    setSelectedCells(new Set());
  };

  // Auto-schedule based on start date and stage durations
  const handleAutoSchedule = (substationId) => {
    const substation = substations.find(s => s.id === substationId);
    if (!substation?.planned_start_date) {
      toast.error('Please set a Plan Start date first');
      return;
    }
    
    const phase = phases.find(p => p.id === substation.phase_id);
    const stageDurations = phase?.stage_durations || {};
    
    let currentDate = new Date(substation.planned_start_date);
    const updates = {};
    const changeKeys = {};
    
    // Process each stage in order
    sortedStageNames.forEach(stageName => {
      const stageData = activitiesByStage[stageName];
      const stageDuration = stageDurations[stageData.stageId] || 7; // Default 7 days per stage
      
      // Calculate end date for this stage
      const stageEndDate = new Date(currentDate);
      stageEndDate.setDate(stageEndDate.getDate() + stageDuration);
      
      // Distribute activities within the stage
      const stageActivities = stageData.activities;
      const daysPerActivity = Math.ceil(stageDuration / stageActivities.length);
      
      stageActivities.forEach((activity, idx) => {
        const activityDate = new Date(currentDate);
        activityDate.setDate(activityDate.getDate() + (idx * daysPerActivity));
        
        const key = `${substationId}_${activity.id}`;
        updates[key] = activityDate.toISOString().split('T')[0];
        changeKeys[key] = true;
      });
      
      // Move to next stage
      currentDate = stageEndDate;
    });
    
    setPlanningData(prev => ({ ...prev, ...updates }));
    setPendingPlanChanges(prev => ({ ...prev, ...changeKeys }));
    toast.success(`Auto-scheduled ${Object.keys(updates).length} activities for ${substation.name}`);
    setAutoScheduleModal(null);
  };

  // Mass planning - apply date to selected substations and activities
  const handleMassPlanning = () => {
    if (!massDate) {
      toast.error('Please select a date');
      return;
    }
    if (massSelectedSubstations.size === 0) {
      toast.error('Please select at least one substation');
      return;
    }
    if (massSelectedActivities.size === 0) {
      toast.error('Please select at least one activity');
      return;
    }
    
    const updates = {};
    const changeKeys = {};
    
    massSelectedSubstations.forEach(substationId => {
      massSelectedActivities.forEach(activityId => {
        const key = `${substationId}_${activityId}`;
        updates[key] = massDate;
        changeKeys[key] = true;
      });
    });
    
    setPlanningData(prev => ({ ...prev, ...updates }));
    setPendingPlanChanges(prev => ({ ...prev, ...changeKeys }));
    
    // Also update Plan Start date for selected substations that don't have one yet
    const substationUpdates = {};
    massSelectedSubstations.forEach(substationId => {
      const substation = substations.find(s => s.id === substationId);
      if (substation && !substation.planned_start_date) {
        substationUpdates[substationId] = massDate;
      }
    });
    
    // Update substations state with new Plan Start dates
    if (Object.keys(substationUpdates).length > 0) {
      setSubstations(prev => prev.map(s => 
        substationUpdates[s.id] ? { ...s, planned_start_date: substationUpdates[s.id] } : s
      ));
      setPendingSubstationChanges(prev => ({ ...prev, ...substationUpdates }));
    }
    
    const count = massSelectedSubstations.size * massSelectedActivities.size;
    toast.success(`Planned ${count} activities for ${formatDate(massDate)}`);
    
    // Reset modal
    setMassPlanningModal(false);
    setMassDate('');
    setMassSelectedSubstations(new Set());
    setMassSelectedActivities(new Set());
  };

  const handleOpenNotesModal = (e, substationId, activityId) => {
    e.stopPropagation();
    const key = `${substationId}_${activityId}`;
    setNotesModal({
      substationId,
      activityId,
      key,
      note: planningNotes[key] || ''
    });
  };

  const handleSaveNote = () => {
    if (!notesModal) return;
    const { key, note } = notesModal;
    setPlanningNotes(prev => ({ ...prev, [key]: note }));
    setPendingPlanChanges(prev => ({ ...prev, [key]: true }));
    setNotesModal(null);
    toast.success('Note saved');
  };

  const handleConfirmDialogAction = (confirmed) => {
    if (!confirmDialog) return;
    
    const { key, type } = confirmDialog;
    
    if (confirmed && type === 'uncheck') {
      const currentData = progress[key] || {};
      setProgress(prev => ({
        ...prev,
        [key]: { completed: false, completed_at: null, attachments: currentData.attachments || [] }
      }));
      setPendingChanges(prev => ({ ...prev, [key]: true }));
    }
    
    setConfirmDialog(null);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const promises = [];
      
      Object.entries(progress).forEach(([key, data]) => {
        if (pendingChanges[key]) {
          const [substationId, activityId] = key.split('_');
          promises.push(updateProgress(substationId, activityId, {
            completed: data.completed,
            completed_at: data.completed_at,
            notes: null
          }));
        }
      });
      
      Object.keys(pendingPlanChanges).forEach((key) => {
        const [substationId, activityId] = key.split('_');
        promises.push(updateProgress(substationId, activityId, {
          planned_date: planningData[key] || null,
          planning_notes: planningNotes[key] || null
        }));
      });
      
      Object.entries(pendingSubstationChanges).forEach(([substationId, plannedDate]) => {
        const substation = substations.find(s => s.id === substationId);
        if (substation) {
          promises.push(updateSubstation(substationId, {
            name: substation.name,
            phase_id: substation.phase_id,
            region: substation.region,
            category: substation.category,
            planned_start_date: plannedDate,
            code: substation.code
          }));
        }
      });
      
      await Promise.all(promises);
      
      if (editingSubstation) {
        await handleUnlockSubstation(editingSubstation);
      }
      
      setPendingChanges({});
      setPendingPlanChanges({});
      setPendingSubstationChanges({});
      toast.success(activeTab === 'planning' ? 'Plan saved successfully!' : 'Progress saved successfully!');
      loadData();
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleRowClick = (substationId) => {
    if (activeTab === 'actual') {
      setSelectedSubstationId(substationId);
    }
  };

  const handleModalClose = () => {
    setSelectedSubstationId(null);
    loadData();
  };

  const getCellStatus = (substationId, activityId, plannedDate) => {
    const key = `${substationId}_${activityId}`;
    const data = progress[key];
    
    if (!data?.completed) {
      if (plannedDate && new Date(plannedDate) < new Date()) {
        return 'overdue';
      }
      return 'pending';
    }
    
    if (plannedDate && data.completed_at) {
      const planned = new Date(plannedDate);
      const actual = new Date(data.completed_at);
      if (actual > planned) return 'late';
    }
    
    return 'on-time';
  };

  const getCellStyle = (status) => {
    switch (status) {
      case 'on-time': return 'bg-green-50';
      case 'late': return 'bg-amber-50';
      case 'overdue': return 'bg-red-50';
      default: return '';
    }
  };

  let filteredSubstations = substations;
  if (filterRegion) {
    filteredSubstations = filteredSubstations.filter((s) => s.region === filterRegion);
  }
  if (filterPhase) {
    filteredSubstations = filteredSubstations.filter((s) => s.phase_id === filterPhase);
  }

  const hasPendingChanges = Object.keys(pendingChanges).length > 0 || 
                           Object.keys(pendingSubstationChanges).length > 0 || 
                           Object.keys(pendingPlanChanges).length > 0;

  const themeColors = activeTab === 'planning' 
    ? { primary: '#7C3AED', primaryHover: '#6D28D9', primaryLight: '#7C3AED', bg: 'bg-violet-50', ring: 'ring-violet-300', text: 'text-violet-600', border: 'border-violet-200' }
    : { primary: '#019CDC', primaryHover: '#017bb0', primaryLight: '#019CDC', bg: 'bg-blue-50', ring: 'ring-blue-300', text: 'text-blue-600', border: 'border-blue-200' };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-600 font-heading text-lg">Loading data...</div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${activeTab === 'planning' ? 'bg-violet-50/30' : 'bg-slate-50'}`}>
      <div className="sticky top-0 z-50">
        <AdminHeader 
          title={activeTab === 'planning' ? 'Project Planning' : 'Data Entry'} 
          subtitle={activeTab === 'planning' ? 'Plan and schedule activities for substations' : 'Update progress for substations and activities'} 
        />
      </div>

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md mx-4">
            <div className="flex items-start gap-3 mb-4">
              <div className="bg-amber-100 p-2 rounded-full">
                <AlertCircle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">Confirm Change</h3>
                <p className="text-sm text-slate-600 mt-1">{confirmDialog.message}</p>
              </div>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => handleConfirmDialogAction(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg">
                Cancel
              </button>
              <button onClick={() => handleConfirmDialogAction(true)} className="px-4 py-2 text-sm font-medium text-white bg-[#019CDC] hover:bg-[#017bb0] rounded-lg">
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notes Modal */}
      {notesModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-lg w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="bg-violet-100 p-2 rounded-full">
                  <MessageSquare className="w-5 h-5 text-violet-600" />
                </div>
                <h3 className="font-semibold text-slate-900">Planning Notes</h3>
              </div>
              <button onClick={() => setNotesModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-500 mb-3">Add notes about plan changes, obstacles, or reasons for rescheduling.</p>
            <textarea
              value={notesModal.note}
              onChange={(e) => setNotesModal(prev => ({ ...prev, note: e.target.value }))}
              placeholder="Enter notes about this plan change..."
              className="w-full h-32 p-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
            />
            <div className="flex gap-3 justify-end mt-4">
              <button onClick={() => setNotesModal(null)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg">
                Cancel
              </button>
              <button onClick={handleSaveNote} className="px-4 py-2 text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 rounded-lg">
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mass Planning Modal */}
      {massPlannigModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="bg-violet-100 p-2 rounded-full">
                  <CalendarPlus className="w-5 h-5 text-violet-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">Mass Planning</h3>
                  <p className="text-sm text-slate-500">
                    {massViewMode === 'bySubstation' 
                      ? 'Select substations first, then choose activities to assign'
                      : 'Select tasks first, then choose substations to assign'}
                  </p>
                </div>
              </div>
              <button onClick={() => setMassPlanningModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* View Mode Toggle */}
            <div className="mb-4 flex items-center gap-4">
              <span className="text-sm font-medium text-slate-700">Planning Mode:</span>
              <div className="bg-slate-100 rounded-lg p-1 inline-flex">
                <button
                  onClick={() => setMassViewMode('bySubstation')}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                    massViewMode === 'bySubstation'
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  By Substation
                </button>
                <button
                  onClick={() => setMassViewMode('byTask')}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                    massViewMode === 'byTask'
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  By Task
                </button>
              </div>
              <span className="text-xs text-slate-500 ml-2">
                {massViewMode === 'bySubstation' 
                  ? '📍 Best for location-based planning'
                  : '🔧 Best for team/skill-based planning'}
              </span>
            </div>
            
            {/* Date Selection */}
            <div className="mb-4 p-4 bg-violet-50 rounded-lg border border-violet-200">
              <label className="block text-sm font-medium text-violet-900 mb-2">Select Planned Date</label>
              <input
                type="date"
                value={massDate}
                onChange={(e) => setMassDate(e.target.value)}
                className="w-full max-w-xs px-3 py-2 border border-violet-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            
            <div className="flex-1 overflow-auto grid grid-cols-2 gap-4">
              {massViewMode === 'bySubstation' ? (
                <>
                  {/* Substations Selection (Primary) */}
                  <div className="border-2 border-violet-300 rounded-lg p-4 bg-violet-50/30">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-violet-900">① Select Substations</h4>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setMassSelectedSubstations(new Set(filteredSubstations.map(s => s.id)))}
                          className="text-xs text-violet-600 hover:text-violet-800"
                        >
                          Select All
                        </button>
                        <button 
                          onClick={() => setMassSelectedSubstations(new Set())}
                          className="text-xs text-slate-500 hover:text-slate-700"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1 max-h-60 overflow-y-auto">
                      {filteredSubstations.map(sub => (
                        <label key={sub.id} className="flex items-center gap-2 p-2 hover:bg-violet-100 rounded cursor-pointer">
                          <input
                            type="checkbox"
                            checked={massSelectedSubstations.has(sub.id)}
                            onChange={(e) => {
                              const newSet = new Set(massSelectedSubstations);
                              if (e.target.checked) {
                                newSet.add(sub.id);
                              } else {
                                newSet.delete(sub.id);
                              }
                              setMassSelectedSubstations(newSet);
                            }}
                            className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                          />
                          <span className="text-sm text-slate-700">{sub.name}</span>
                          <span className="text-xs text-slate-400">({sub.region})</span>
                        </label>
                      ))}
                    </div>
                    <div className="mt-2 text-xs text-violet-700 font-medium">
                      {massSelectedSubstations.size} substations selected
                    </div>
                  </div>
                  
                  {/* Activities Selection (Secondary) */}
                  <div className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-slate-900">② Then Select Activities</h4>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setMassSelectedActivities(new Set(activities.map(a => a.id)))}
                          className="text-xs text-violet-600 hover:text-violet-800"
                        >
                          Select All
                        </button>
                        <button 
                          onClick={() => setMassSelectedActivities(new Set())}
                          className="text-xs text-slate-500 hover:text-slate-700"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1 max-h-60 overflow-y-auto">
                      {sortedStageNames.map(stageName => (
                        <div key={stageName} className="mb-2">
                          <div className="flex items-center justify-between px-2">
                            <div className="text-xs font-semibold text-slate-500 uppercase mb-1">{stageName}</div>
                            <button
                              onClick={() => {
                                const stageActivityIds = activitiesByStage[stageName].activities.map(a => a.id);
                                const allSelected = stageActivityIds.every(id => massSelectedActivities.has(id));
                                const newSet = new Set(massSelectedActivities);
                                stageActivityIds.forEach(id => {
                                  if (allSelected) {
                                    newSet.delete(id);
                                  } else {
                                    newSet.add(id);
                                  }
                                });
                                setMassSelectedActivities(newSet);
                              }}
                              className="text-[10px] text-violet-600 hover:text-violet-800"
                            >
                              Toggle Stage
                            </button>
                          </div>
                          {activitiesByStage[stageName].activities.map(activity => (
                            <label key={activity.id} className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded cursor-pointer">
                              <input
                                type="checkbox"
                                checked={massSelectedActivities.has(activity.id)}
                                onChange={(e) => {
                                  const newSet = new Set(massSelectedActivities);
                                  if (e.target.checked) {
                                    newSet.add(activity.id);
                                  } else {
                                    newSet.delete(activity.id);
                                  }
                                  setMassSelectedActivities(newSet);
                                }}
                                className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                              />
                              <span className="text-sm text-slate-700">{activity.name}</span>
                            </label>
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      {massSelectedActivities.size} activities selected
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Activities Selection (Primary for By Task mode) */}
                  <div className="border-2 border-violet-300 rounded-lg p-4 bg-violet-50/30">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-violet-900">① Select Tasks/Activities</h4>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setMassSelectedActivities(new Set(activities.map(a => a.id)))}
                          className="text-xs text-violet-600 hover:text-violet-800"
                        >
                          Select All
                        </button>
                        <button 
                          onClick={() => setMassSelectedActivities(new Set())}
                          className="text-xs text-slate-500 hover:text-slate-700"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1 max-h-60 overflow-y-auto">
                      {sortedStageNames.map(stageName => (
                        <div key={stageName} className="mb-2">
                          <div className="flex items-center justify-between px-2">
                            <div className="text-xs font-semibold text-slate-500 uppercase mb-1">{stageName}</div>
                            <button
                              onClick={() => {
                                const stageActivityIds = activitiesByStage[stageName].activities.map(a => a.id);
                                const allSelected = stageActivityIds.every(id => massSelectedActivities.has(id));
                                const newSet = new Set(massSelectedActivities);
                                stageActivityIds.forEach(id => {
                                  if (allSelected) {
                                    newSet.delete(id);
                                  } else {
                                    newSet.add(id);
                                  }
                                });
                                setMassSelectedActivities(newSet);
                              }}
                              className="text-[10px] text-violet-600 hover:text-violet-800"
                            >
                              Toggle Stage
                            </button>
                          </div>
                          {activitiesByStage[stageName].activities.map(activity => (
                            <label key={activity.id} className="flex items-center gap-2 p-2 hover:bg-violet-100 rounded cursor-pointer">
                              <input
                                type="checkbox"
                                checked={massSelectedActivities.has(activity.id)}
                                onChange={(e) => {
                                  const newSet = new Set(massSelectedActivities);
                                  if (e.target.checked) {
                                    newSet.add(activity.id);
                                  } else {
                                    newSet.delete(activity.id);
                                  }
                                  setMassSelectedActivities(newSet);
                                }}
                                className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                              />
                              <span className="text-sm text-slate-700">{activity.name}</span>
                            </label>
                          ))}
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 text-xs text-violet-700 font-medium">
                      {massSelectedActivities.size} tasks selected
                    </div>
                  </div>
                  
                  {/* Substations Selection (Secondary for By Task mode) */}
                  <div className="border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-slate-900">② Then Select Substations</h4>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setMassSelectedSubstations(new Set(filteredSubstations.map(s => s.id)))}
                          className="text-xs text-violet-600 hover:text-violet-800"
                        >
                          Select All
                        </button>
                        <button 
                          onClick={() => setMassSelectedSubstations(new Set())}
                          className="text-xs text-slate-500 hover:text-slate-700"
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                    {/* Group substations by region for easier selection */}
                    <div className="space-y-1 max-h-60 overflow-y-auto">
                      {regions.map(region => {
                        const regionSubs = filteredSubstations.filter(s => s.region === region);
                        if (regionSubs.length === 0) return null;
                        return (
                          <div key={region} className="mb-2">
                            <div className="flex items-center justify-between px-2">
                              <div className="text-xs font-semibold text-slate-500 uppercase mb-1">{region}</div>
                              <button
                                onClick={() => {
                                  const regionSubIds = regionSubs.map(s => s.id);
                                  const allSelected = regionSubIds.every(id => massSelectedSubstations.has(id));
                                  const newSet = new Set(massSelectedSubstations);
                                  regionSubIds.forEach(id => {
                                    if (allSelected) {
                                      newSet.delete(id);
                                    } else {
                                      newSet.add(id);
                                    }
                                  });
                                  setMassSelectedSubstations(newSet);
                                }}
                                className="text-[10px] text-violet-600 hover:text-violet-800"
                              >
                                Toggle Region
                              </button>
                            </div>
                            {regionSubs.map(sub => (
                              <label key={sub.id} className="flex items-center gap-2 p-2 hover:bg-slate-50 rounded cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={massSelectedSubstations.has(sub.id)}
                                  onChange={(e) => {
                                    const newSet = new Set(massSelectedSubstations);
                                    if (e.target.checked) {
                                      newSet.add(sub.id);
                                    } else {
                                      newSet.delete(sub.id);
                                    }
                                    setMassSelectedSubstations(newSet);
                                  }}
                                  className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                                />
                                <span className="text-sm text-slate-700">{sub.name}</span>
                              </label>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      {massSelectedSubstations.size} substations selected
                    </div>
                  </div>
                </>
              )}
            </div>
            
            <div className="flex gap-3 justify-between mt-4 pt-4 border-t border-slate-200">
              <div className="text-sm text-slate-600">
                Will update <strong>{massSelectedSubstations.size * massSelectedActivities.size}</strong> planned dates
              </div>
              <div className="flex gap-3">
                <button onClick={() => setMassPlanningModal(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg">
                  Cancel
                </button>
                <button 
                  onClick={handleMassPlanning} 
                  disabled={!massDate || massSelectedSubstations.size === 0 || massSelectedActivities.size === 0}
                  className="px-4 py-2 text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Apply Date
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auto-Schedule Confirmation */}
      {autoScheduleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100]">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md mx-4">
            <div className="flex items-start gap-3 mb-4">
              <div className="bg-violet-100 p-2 rounded-full">
                <Wand2 className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">Auto-Schedule Activities</h3>
                <p className="text-sm text-slate-600 mt-1">
                  This will automatically calculate planned dates for all activities based on the Plan Start date and stage durations.
                </p>
              </div>
            </div>
            <div className="bg-slate-50 rounded-lg p-3 mb-4 text-sm">
              <div><strong>Substation:</strong> {substations.find(s => s.id === autoScheduleModal)?.name}</div>
              <div><strong>Start Date:</strong> {formatDate(substations.find(s => s.id === autoScheduleModal)?.planned_start_date)}</div>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setAutoScheduleModal(null)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg">
                Cancel
              </button>
              <button onClick={() => handleAutoSchedule(autoScheduleModal)} className="px-4 py-2 text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 rounded-lg">
                Auto-Schedule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Substation Detail Modal */}
      {selectedSubstationId && (
        <SubstationDetailModal
          substationId={selectedSubstationId}
          onClose={handleModalClose}
          onUpdate={loadData}
        />
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => navigate('/admin')} className="text-slate-600 hover:text-slate-900 flex items-center gap-2">
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>
          
          <div className="flex-1 flex justify-center">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-1 inline-flex">
              <button
                onClick={() => setActiveTab('planning')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium text-sm transition-all ${
                  activeTab === 'planning'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Calendar className="w-4 h-4" />
                Planning
              </button>
              <button
                onClick={() => setActiveTab('actual')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium text-sm transition-all ${
                  activeTab === 'actual'
                    ? 'bg-[#019CDC] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <ClipboardList className="w-4 h-4" />
                Actual Progress
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {hasPendingChanges && (
              <span className={`text-sm ${activeTab === 'planning' ? 'text-violet-600 bg-violet-50' : 'text-amber-600 bg-amber-50'} px-3 py-1 rounded-full`}>
                Unsaved changes
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={saving || !hasPendingChanges}
              style={{ backgroundColor: hasPendingChanges ? themeColors.primary : undefined }}
              className={`text-white font-medium px-6 py-2.5 rounded-md shadow-sm transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-slate-300 flex items-center gap-2`}
            >
              <Save className="w-5 h-5" />
              {saving ? 'Saving...' : activeTab === 'planning' ? 'Save Plan' : 'Save Progress'}
            </button>
          </div>
        </div>
        
        {/* Planning Tools Bar */}
        {activeTab === 'planning' && (
          <div className="bg-violet-50 border border-violet-200 rounded-xl shadow-sm p-4 mb-4">
            <div className="flex items-center gap-4 flex-wrap">
              <span className="text-sm font-medium text-violet-900">Quick Tools:</span>
              
              <button
                onClick={() => setMassPlanningModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white text-sm font-medium rounded-lg hover:bg-violet-700 transition-colors"
              >
                <CalendarPlus className="w-4 h-4" />
                Mass Planning
              </button>
              
              {copiedDate && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-white border border-violet-300 rounded-lg text-sm">
                  <Copy className="w-4 h-4 text-violet-600" />
                  <span className="text-slate-600">Copied: <strong>{formatDate(copiedDate)}</strong></span>
                  {selectedCells.size > 0 && (
                    <button
                      onClick={handlePasteToSelected}
                      className="ml-2 flex items-center gap-1 px-2 py-1 bg-violet-100 text-violet-700 rounded hover:bg-violet-200"
                    >
                      <Clipboard className="w-3 h-3" />
                      Paste to {selectedCells.size} cells
                    </button>
                  )}
                </div>
              )}
              
              <div className="ml-auto text-xs text-violet-700">
                <strong>Tips:</strong> Right-click cell to copy/paste • Ctrl+Click to multi-select • Click <Wand2 className="w-3 h-3 inline" /> for auto-schedule
              </div>
            </div>
          </div>
        )}
        
        {/* Filters */}
        <div className={`bg-white border ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'} rounded-xl shadow-sm p-4 mb-6`}>
          <div className="flex items-center gap-4 flex-wrap">
            <Filter className={`w-5 h-5 ${activeTab === 'planning' ? 'text-violet-600' : 'text-slate-600'}`} />
            <select
              value={filterPhase}
              onChange={(e) => setFilterPhase(e.target.value)}
              className={`h-10 rounded-md border ${activeTab === 'planning' ? 'border-violet-200 focus:ring-violet-500' : 'border-slate-200 focus:ring-[#019CDC]'} bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2`}
            >
              <option value="">All Phases</option>
              {phases.map((phase) => (
                <option key={phase.id} value={phase.id}>{phase.name}</option>
              ))}
            </select>
            <select
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className={`h-10 rounded-md border ${activeTab === 'planning' ? 'border-violet-200 focus:ring-violet-500' : 'border-slate-200 focus:ring-[#019CDC]'} bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2`}
            >
              <option value="">All Regions</option>
              {regions.map((region) => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
            <span className="text-sm text-slate-600">
              Showing {filteredSubstations.length} of {substations.length} substations
            </span>
            
            {/* Legend */}
            {activeTab === 'actual' ? (
              <div className="ml-auto flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-green-100 border border-green-300"></span>
                  On Time
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-amber-100 border border-amber-300"></span>
                  Late
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-red-100 border border-red-300"></span>
                  Overdue
                </span>
                <span className="flex items-center gap-1">
                  <Paperclip className="w-3 h-3 text-slate-500" />
                  Has Files
                </span>
              </div>
            ) : (
              <div className="ml-auto flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded bg-violet-100 border border-violet-300"></span>
                  Has Planned Date
                </span>
                <span className="flex items-center gap-1">
                  <MessageSquare className="w-3 h-3 text-violet-500" />
                  Has Notes
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-3 h-3 rounded ring-2 ring-violet-400 bg-white"></span>
                  Selected
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Data Grid */}
        <div className={`bg-white border ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'} rounded-xl shadow-sm overflow-x-auto`}>
          <table className="w-full">
            <thead>
              <tr className={`${activeTab === 'planning' ? 'bg-violet-50' : 'bg-slate-50'} border-b ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'}`}>
                <th className={`sticky left-0 z-10 ${activeTab === 'planning' ? 'bg-violet-50' : 'bg-slate-50'} text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-3 py-2 border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'} min-w-[130px]`}>
                  Substation
                </th>
                <th className={`sticky left-[130px] z-10 ${activeTab === 'planning' ? 'bg-violet-50' : 'bg-slate-50'} text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-2 py-2 border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'} min-w-[70px]`}>
                  Region
                </th>
                <th className={`sticky left-[200px] z-10 ${activeTab === 'planning' ? 'bg-violet-50' : 'bg-slate-50'} text-center text-xs font-semibold text-slate-700 uppercase tracking-wider px-1 py-2 border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'} min-w-[110px]`}>
                  Plan Start
                </th>
                {sortedStageNames.map((stageName) => (
                  <th
                    key={stageName}
                    colSpan={activitiesByStage[stageName].activities.length}
                    className={`text-center text-xs font-semibold text-slate-700 uppercase tracking-wider px-1 py-2 border-r ${activeTab === 'planning' ? 'border-violet-200 bg-violet-100/50' : 'border-slate-200 bg-[#019CDC]/10'}`}
                  >
                    {stageName.replace(' Installation', '').replace(' & Commissioning', '')}
                  </th>
                ))}
              </tr>
              <tr className={`${activeTab === 'planning' ? 'bg-violet-50' : 'bg-slate-50'} border-b ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'}`}>
                <th className={`sticky left-0 z-10 ${activeTab === 'planning' ? 'bg-violet-50' : 'bg-slate-50'} border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'} text-[9px] text-slate-400 px-3 py-0.5`}>
                  {activeTab === 'actual' ? 'Click for details' : 'Click ⚡ for auto-schedule'}
                </th>
                <th className={`sticky left-[130px] z-10 ${activeTab === 'planning' ? 'bg-violet-50' : 'bg-slate-50'} border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'}`}></th>
                <th className={`sticky left-[200px] z-10 ${activeTab === 'planning' ? 'bg-violet-50' : 'bg-slate-50'} border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'} text-[9px] text-slate-400`}>
                  YYYY-MM-DD
                </th>
                {sortedStageNames.flatMap(stageName => 
                  activitiesByStage[stageName].activities.map(activity => (
                    <th
                      key={activity.id}
                      className={`text-center text-[8px] font-medium text-slate-500 px-0.5 py-1 border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'} min-w-[55px]`}
                    >
                      <div className="truncate" title={activity.name}>{activity.name.slice(0, 6)}</div>
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {filteredSubstations.length === 0 ? (
                <tr>
                  <td colSpan={3 + activities.length} className="px-6 py-8 text-center text-slate-500">
                    No substations found
                  </td>
                </tr>
              ) : (
                filteredSubstations.map((substation) => {
                  const isLockedByMe = editingSubstation === substation.id;
                  const lockState = lockedSubstations[substation.id];
                  const isLockedByOther = lockState?.locked && !lockState?.byMe;
                  const hasPlannedDateChange = pendingSubstationChanges[substation.id] !== undefined;
                  
                  return (
                    <tr 
                      key={substation.id} 
                      onClick={() => handleRowClick(substation.id)}
                      className={`border-b ${activeTab === 'planning' ? 'border-violet-100' : 'border-slate-100'} hover:bg-slate-50/50 ${activeTab === 'actual' ? 'cursor-pointer' : ''} ${isLockedByMe ? 'bg-blue-50/30' : ''} ${isLockedByOther ? 'bg-red-50/30' : ''}`}
                    >
                      <td className={`sticky left-0 z-10 ${isLockedByMe ? 'bg-blue-50' : isLockedByOther ? 'bg-red-50/30' : 'bg-white'} px-3 py-1.5 text-xs font-medium text-slate-900 border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'}`}>
                        <div className="flex items-center gap-1">
                          <span className="truncate max-w-[95px]" title={substation.name}>{substation.name}</span>
                          {isLockedByMe && <Lock className="w-2.5 h-2.5 text-blue-600 flex-shrink-0" />}
                          {isLockedByOther && <AlertCircle className="w-2.5 h-2.5 text-red-600 flex-shrink-0" />}
                        </div>
                      </td>
                      <td className={`sticky left-[130px] z-10 ${isLockedByMe ? 'bg-blue-50' : isLockedByOther ? 'bg-red-50/30' : 'bg-white'} px-2 py-1.5 text-[10px] text-slate-600 border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'}`}>
                        {substation.region}
                      </td>
                      <td className={`sticky left-[200px] z-10 ${isLockedByMe ? 'bg-blue-50' : isLockedByOther ? 'bg-red-50/30' : 'bg-white'} px-1 py-1 border-r ${activeTab === 'planning' ? 'border-violet-200' : 'border-slate-200'} ${hasPlannedDateChange ? 'bg-amber-50' : ''}`}>
                        <div className="flex items-center gap-1">
                          <input
                            type="date"
                            value={substation.planned_start_date || ''}
                            onChange={(e) => handlePlannedStartDateChange(e, substation.id)}
                            onClick={(e) => e.stopPropagation()}
                            className={`w-full text-[10px] border ${activeTab === 'planning' ? 'border-violet-200 focus:ring-violet-500' : 'border-slate-200 focus:ring-[#019CDC]'} rounded px-1 py-0.5 focus:outline-none focus:ring-1`}
                          />
                          {activeTab === 'planning' && substation.planned_start_date && (
                            <button
                              onClick={(e) => { e.stopPropagation(); setAutoScheduleModal(substation.id); }}
                              className="p-1 text-violet-600 hover:bg-violet-100 rounded"
                              title="Auto-schedule all activities"
                            >
                              <Wand2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                      {sortedStageNames.flatMap(stageName =>
                        activitiesByStage[stageName].activities.map((activity) => {
                          const key = `${substation.id}_${activity.id}`;
                          const data = progress[key] || { completed: false, completed_at: null, attachments: [] };
                          const plannedDate = planningData[key];
                          const hasNote = planningNotes[key];
                          const hasChange = activeTab === 'actual' ? pendingChanges[key] : pendingPlanChanges[key];
                          const status = getCellStatus(substation.id, activity.id, plannedDate);
                          const hasFiles = data.attachments?.length > 0;
                          const isSelected = selectedCells.has(key);
                          
                          if (activeTab === 'planning') {
                            return (
                              <td 
                                key={activity.id} 
                                onClick={(e) => toggleCellSelection(e, substation.id, activity.id)}
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  if (plannedDate) {
                                    handleCopyDate(e, substation.id, activity.id);
                                  } else if (copiedDate) {
                                    handlePasteDate(e, substation.id, activity.id);
                                  }
                                }}
                                className={`text-center px-0.5 py-1 border-r border-violet-200 ${plannedDate ? 'bg-violet-50' : ''} ${hasChange ? 'ring-2 ring-inset ring-violet-300' : ''} ${isSelected ? 'ring-2 ring-inset ring-violet-500 bg-violet-100' : ''}`}
                              >
                                <div className="flex flex-col items-center gap-0.5">
                                  <input
                                    type="date"
                                    value={plannedDate || ''}
                                    onChange={(e) => handlePlanDateChange(e, substation.id, activity.id)}
                                    onClick={(e) => e.stopPropagation()}
                                    className="w-full text-[9px] border border-violet-200 rounded px-0.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-violet-500"
                                  />
                                  <button
                                    onClick={(e) => handleOpenNotesModal(e, substation.id, activity.id)}
                                    className={`p-0.5 rounded ${hasNote ? 'text-violet-600 bg-violet-100' : 'text-slate-400 hover:text-violet-600 hover:bg-violet-50'}`}
                                    title={hasNote ? 'View/Edit note' : 'Add note'}
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                  </button>
                                </div>
                              </td>
                            );
                          } else {
                            return (
                              <td 
                                key={activity.id} 
                                className={`text-center px-1 py-1 border-r border-slate-200 ${getCellStyle(status)} ${hasChange ? 'ring-2 ring-inset ring-amber-300' : ''}`}
                              >
                                <div className="flex flex-col items-center gap-0.5">
                                  <div className="flex items-center gap-0.5">
                                    <input
                                      type="checkbox"
                                      checked={data.completed}
                                      onChange={(e) => handleCheckboxChange(e, substation.id, activity.id, e.target.checked)}
                                      disabled={isLockedByOther}
                                      onClick={(e) => e.stopPropagation()}
                                      className={`w-4 h-4 rounded border-slate-300 text-[#019CDC] focus:ring-[#019CDC] focus:ring-1 ${isLockedByOther ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                                    />
                                    {hasFiles && <Paperclip className="w-2.5 h-2.5 text-slate-400" />}
                                  </div>
                                  {data.completed && data.completed_at && (
                                    <span className="text-[8px] text-slate-500">
                                      {formatDate(data.completed_at)}
                                    </span>
                                  )}
                                </div>
                              </td>
                            );
                          }
                        })
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Tips */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {activeTab === 'planning' ? (
            <>
              <div className="bg-violet-50 border border-violet-200 rounded-lg p-4">
                <p className="text-sm text-violet-800">
                  <strong>Mass Planning:</strong> Click &quot;Mass Planning&quot; to assign the same date to multiple substations and activities at once.
                </p>
              </div>
              <div className="bg-violet-50 border border-violet-200 rounded-lg p-4">
                <p className="text-sm text-violet-800">
                  <strong>Auto-Schedule:</strong> Set a Plan Start date, then click ⚡ to auto-calculate all activity dates based on stage durations.
                </p>
              </div>
              <div className="bg-violet-50 border border-violet-200 rounded-lg p-4">
                <p className="text-sm text-violet-800">
                  <strong>Copy-Paste:</strong> Right-click a cell to copy/paste dates. Ctrl+Click to select multiple cells, then paste to all.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <p className="text-sm text-amber-800">
                  <strong>Quick Edit:</strong> Click checkboxes directly to mark activities complete. Changes are highlighted until saved.
                </p>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 md:col-span-2">
                <p className="text-sm text-blue-800">
                  <strong>Full Details:</strong> Click anywhere on a row to open the detail modal with planned dates, file uploads, and more options.
                </p>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Floating Save Button - appears when there are unsaved changes */}
      {hasPendingChanges && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 ${activeTab === 'planning' ? 'bg-violet-600' : 'bg-[#019CDC]'} text-white px-5 py-3 rounded-xl shadow-2xl animate-bounce-subtle`}>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${activeTab === 'planning' ? 'bg-violet-300' : 'bg-blue-300'} animate-pulse`}></div>
              <span className="text-sm font-medium">
                Unsaved changes
              </span>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-semibold transition-all active:scale-95"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Now'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
