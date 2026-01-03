import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronDown, ChevronRight, Check, Clock, AlertCircle, Upload, Download, Trash2, FileText, Paperclip } from 'lucide-react';
import { getSubstationDetail, updateProgress, uploadProgressFile, deleteProgressFile, getFileUrl, downloadAllSubstationFiles } from '@/lib/api';
import { toast } from 'sonner';

// Status helpers
function getActivityStatus(activity) {
  if (activity.completed) {
    if (activity.planned_date && activity.completed_at) {
      const planned = new Date(activity.planned_date);
      const actual = new Date(activity.completed_at);
      return actual <= planned ? 'on-time' : 'late';
    }
    return 'completed';
  }
  if (activity.planned_date) {
    const planned = new Date(activity.planned_date);
    const today = new Date();
    if (today > planned) return 'overdue';
  }
  return 'pending';
}

function StatusBadge({ status }) {
  const styles = {
    'on-time': 'bg-green-100 text-green-700 border-green-200',
    'completed': 'bg-green-100 text-green-700 border-green-200',
    'late': 'bg-amber-100 text-amber-700 border-amber-200',
    'overdue': 'bg-red-100 text-red-700 border-red-200',
    'pending': 'bg-slate-100 text-slate-600 border-slate-200'
  };
  const labels = {
    'on-time': 'On Time',
    'completed': 'Completed',
    'late': 'Late',
    'overdue': 'Overdue',
    'pending': 'Pending'
  };
  const icons = {
    'on-time': <Check className="w-3 h-3" />,
    'completed': <Check className="w-3 h-3" />,
    'late': <Clock className="w-3 h-3" />,
    'overdue': <AlertCircle className="w-3 h-3" />,
    'pending': <Clock className="w-3 h-3" />
  };
  
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${styles[status]}`}>
      {icons[status]}
      {labels[status]}
    </span>
  );
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function SubstationDetailModal({ substationId, onClose, onUpdate }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedStages, setExpandedStages] = useState({});
  const [savingActivity, setSavingActivity] = useState(null);
  const [uploadingActivity, setUploadingActivity] = useState(null);
  const fileInputRef = useRef(null);
  const [currentUploadActivity, setCurrentUploadActivity] = useState(null);

  useEffect(() => {
    loadDetail();
  }, [substationId]);

  const loadDetail = async () => {
    try {
      setLoading(true);
      const response = await getSubstationDetail(substationId);
      setDetail(response.data);
      // Expand first stage by default
      if (response.data.stages?.length > 0) {
        setExpandedStages({ [response.data.stages[0].id]: true });
      }
    } catch (error) {
      console.error('Error loading substation detail:', error);
      toast.error('Failed to load substation details');
    } finally {
      setLoading(false);
    }
  };

  const toggleStage = (stageId) => {
    setExpandedStages(prev => ({ ...prev, [stageId]: !prev[stageId] }));
  };

  const handleActivityUpdate = async (activityId, updates) => {
    setSavingActivity(activityId);
    try {
      await updateProgress(substationId, activityId, updates);
      await loadDetail();
      if (onUpdate) onUpdate();
      toast.success('Activity updated');
    } catch (error) {
      console.error('Error updating activity:', error);
      toast.error('Failed to update activity');
    } finally {
      setSavingActivity(null);
    }
  };

  const handleFileUpload = async (activityId, file) => {
    setUploadingActivity(activityId);
    try {
      await uploadProgressFile(substationId, activityId, file);
      await loadDetail();
      toast.success('File uploaded successfully');
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Failed to upload file');
    } finally {
      setUploadingActivity(null);
    }
  };

  const handleFileDelete = async (activityId, fileId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) return;
    try {
      await deleteProgressFile(substationId, activityId, fileId);
      await loadDetail();
      toast.success('File deleted');
    } catch (error) {
      console.error('Error deleting file:', error);
      toast.error('Failed to delete file');
    }
  };

  const handleDownloadAll = async () => {
    try {
      const response = await downloadAllSubstationFiles(substationId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${detail?.substation?.code || 'substation'}_all_files.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading files:', error);
      toast.error('Failed to download files');
    }
  };

  const triggerFileUpload = (activityId) => {
    setCurrentUploadActivity(activityId);
    fileInputRef.current?.click();
  };

  const onFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (file && currentUploadActivity) {
      handleFileUpload(currentUploadActivity, file);
    }
    e.target.value = '';
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-6">
          <div className="text-slate-600 text-sm">Loading...</div>
        </div>
      </div>
    );
  }

  if (!detail) return null;

  const { substation, phase, stages } = detail;
  const totalCompleted = stages.reduce((sum, s) => sum + s.completed_count, 0);
  const totalActivities = stages.reduce((sum, s) => sum + s.total_count, 0);
  const overallProgress = totalActivities > 0 ? Math.round((totalCompleted / totalActivities) * 100) : 0;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-2">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col">
        {/* Compact Header */}
        <div className="bg-gradient-to-r from-[#019CDC] to-[#017bb0] text-white px-4 py-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-6">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold">{substation.name}</h2>
                  <span className="bg-white/20 px-1.5 py-0.5 rounded text-xs">{substation.code}</span>
                </div>
                <p className="text-white/80 text-xs">{phase?.name} • {substation.region}</p>
              </div>
              <div className="text-xs text-white/90 flex items-center gap-3">
                <span>Start: {formatDate(substation.planned_start_date || phase?.start_date)}</span>
                <span>→</span>
                <span>End: {formatDate(phase?.target_end_date)}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-32 h-1.5 bg-white/30 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full" style={{ width: `${overallProgress}%` }} />
                </div>
                <span className="text-xs font-semibold">{overallProgress}%</span>
                <span className="text-xs text-white/70">({totalCompleted}/{totalActivities})</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadAll}
                className="text-xs text-white/90 hover:text-white flex items-center gap-1 bg-white/10 px-2 py-1 rounded"
              >
                <Download className="w-3 h-3" />
                ZIP
              </button>
              <button onClick={onClose} className="text-white/80 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={onFileSelected}
          accept=".pdf,.docx,.xlsx,.doc,.xls,.pptx,.ppt,.png,.jpg,.jpeg,.gif,.zip,.txt,.csv"
        />

        {/* Stages - Compact Layout */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
          {stages.map((stage) => (
            <div key={stage.id} className="border border-slate-200 rounded-lg overflow-hidden">
              {/* Stage Header */}
              <button
                onClick={() => toggleStage(stage.id)}
                className="w-full flex items-center justify-between px-3 py-2 bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-2">
                  {expandedStages[stage.id] ? (
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  )}
                  <div className="text-left">
                    <h3 className="text-sm font-semibold text-slate-900">{stage.name}</h3>
                    <p className="text-[10px] text-slate-500">
                      {formatDate(stage.planned_start)} → {formatDate(stage.planned_end)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-600">{stage.completed_count}/{stage.total_count}</span>
                  <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${stage.progress === 100 ? 'bg-green-500' : 'bg-[#019CDC]'}`}
                      style={{ width: `${stage.progress}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-700 w-8">{stage.progress}%</span>
                </div>
              </button>

              {/* Activities - Compact Table */}
              {expandedStages[stage.id] && (
                <div className="divide-y divide-slate-100">
                  {stage.activities.map((activity) => {
                    const status = getActivityStatus(activity);
                    const isUpdating = savingActivity === activity.id;
                    const isUploading = uploadingActivity === activity.id;
                    
                    return (
                      <div key={activity.id} className="px-3 py-2 hover:bg-slate-50 flex items-center gap-3">
                        {/* Checkbox */}
                        <input
                          type="checkbox"
                          checked={activity.completed}
                          disabled={isUpdating}
                          onChange={(e) => handleActivityUpdate(activity.id, {
                            completed: e.target.checked,
                            completed_at: e.target.checked ? new Date().toISOString().split('T')[0] : null
                          })}
                          className="w-4 h-4 rounded border-slate-300 text-[#019CDC] focus:ring-[#019CDC] cursor-pointer disabled:opacity-50 flex-shrink-0"
                        />
                        
                        {/* Activity Name & Status */}
                        <div className="flex-1 min-w-0 flex items-center gap-2">
                          <span className={`text-sm truncate ${activity.completed ? 'text-slate-900' : 'text-slate-600'}`}>
                            {activity.name}
                          </span>
                          <StatusBadge status={status} />
                        </div>
                        
                        {/* Dates - Compact */}
                        <div className="flex items-center gap-2 text-xs flex-shrink-0">
                          <span className="text-slate-400">Plan:</span>
                          <span className="text-slate-600 w-16">{formatDate(activity.planned_date)}</span>
                          <span className="text-slate-400">|</span>
                          <span className="text-slate-400">Done:</span>
                          {activity.completed ? (
                            <input
                              type="date"
                              value={activity.completed_at || ''}
                              onChange={(e) => handleActivityUpdate(activity.id, {
                                completed: true,
                                completed_at: e.target.value
                              })}
                              disabled={isUpdating}
                              className="text-xs border border-slate-200 rounded px-1.5 py-0.5 w-28 focus:outline-none focus:ring-1 focus:ring-[#019CDC]"
                            />
                          ) : (
                            <span className="text-slate-400 w-28">-</span>
                          )}
                        </div>

                        {/* Files - Compact */}
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => triggerFileUpload(activity.id)}
                            disabled={isUploading}
                            className="text-[10px] text-[#019CDC] hover:text-[#017bb0] flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-50"
                          >
                            <Upload className="w-2.5 h-2.5" />
                            {isUploading ? '...' : 'Upload'}
                          </button>
                          {activity.attachments?.length > 0 && (
                            <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                              <Paperclip className="w-2.5 h-2.5" />
                              {activity.attachments.length}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  
                  {/* File list if any files exist for this stage */}
                  {stage.activities.some(a => a.attachments?.length > 0) && (
                    <div className="px-3 py-2 bg-slate-50 border-t border-slate-200">
                      <div className="text-[10px] text-slate-500 mb-1 font-medium">Attached Files:</div>
                      <div className="flex flex-wrap gap-1">
                        {stage.activities.flatMap(a => 
                          (a.attachments || []).map(file => (
                            <div key={file.id} className="flex items-center gap-1 text-[10px] bg-white border border-slate-200 rounded px-1.5 py-0.5">
                              <FileText className="w-2.5 h-2.5 text-slate-400" />
                              <a
                                href={getFileUrl(substationId, file.stored_name)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#019CDC] hover:underline truncate max-w-[150px]"
                                title={file.original_name}
                              >
                                {file.stored_name}
                              </a>
                              <button
                                onClick={() => handleFileDelete(a.id, file.id)}
                                className="text-red-400 hover:text-red-600"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Compact Footer */}
        <div className="border-t border-slate-200 px-3 py-2 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-[#019CDC] hover:bg-[#017bb0] text-white rounded text-sm font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
