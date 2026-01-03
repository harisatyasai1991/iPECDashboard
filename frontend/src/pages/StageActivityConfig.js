import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStages, createStage, updateStage, deleteStage, getActivities, createActivity, updateActivity, deleteActivity } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Edit, Trash2 } from 'lucide-react';
import { AdminHeader } from '@/components/Header';

export default function StageActivityConfig() {
  const navigate = useNavigate();
  const [stages, setStages] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stages');
  const [showStageForm, setShowStageForm] = useState(false);
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [editingStageId, setEditingStageId] = useState(null);
  const [editingActivityId, setEditingActivityId] = useState(null);
  const [stageFormData, setStageFormData] = useState({ name: '', order: '', weightage: '' });
  const [activityFormData, setActivityFormData] = useState({ name: '', stage_id: '', weightage: '', order: '', is_last_step: false });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [stagesRes, activitiesRes] = await Promise.all([getStages(), getActivities()]);
      setStages(stagesRes.data);
      setActivities(activitiesRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleStageSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        name: stageFormData.name,
        order: parseInt(stageFormData.order),
        weightage: parseFloat(stageFormData.weightage),
      };
      if (editingStageId) {
        await updateStage(editingStageId, data);
        toast.success('Stage updated successfully!');
      } else {
        await createStage(data);
        toast.success('Stage created successfully!');
      }
      resetStageForm();
      loadData();
    } catch (error) {
      console.error('Error saving stage:', error);
      toast.error('Failed to save stage');
    }
  };

  const handleActivitySubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        name: activityFormData.name,
        stage_id: activityFormData.stage_id,
        weightage: parseFloat(activityFormData.weightage),
        order: parseInt(activityFormData.order) || 0,
        is_last_step: activityFormData.is_last_step || false,
      };
      if (editingActivityId) {
        await updateActivity(editingActivityId, data);
        toast.success('Activity updated successfully!');
      } else {
        await createActivity(data);
        toast.success('Activity created successfully!');
      }
      resetActivityForm();
      loadData();
    } catch (error) {
      console.error('Error saving activity:', error);
      toast.error('Failed to save activity');
    }
  };

  const handleEditStage = (stage) => {
    setEditingStageId(stage.id);
    setStageFormData({ name: stage.name, order: stage.order.toString(), weightage: stage.weightage.toString() });
    setShowStageForm(true);
  };

  const handleEditActivity = (activity) => {
    setEditingActivityId(activity.id);
    setActivityFormData({
      name: activity.name,
      stage_id: activity.stage_id,
      weightage: activity.weightage.toString(),
      order: (activity.order || 0).toString(),
      is_last_step: activity.is_last_step || false,
    });
    setShowActivityForm(true);
  };

  const handleDeleteStage = async (id) => {
    if (!window.confirm('Are you sure? This will also delete all activities under this stage.')) return;
    try {
      await deleteStage(id);
      toast.success('Stage deleted successfully!');
      loadData();
    } catch (error) {
      console.error('Error deleting stage:', error);
      toast.error('Failed to delete stage');
    }
  };

  const handleDeleteActivity = async (id) => {
    if (!window.confirm('Are you sure you want to delete this activity?')) return;
    try {
      await deleteActivity(id);
      toast.success('Activity deleted successfully!');
      loadData();
    } catch (error) {
      console.error('Error deleting activity:', error);
      toast.error('Failed to delete activity');
    }
  };

  const resetStageForm = () => {
    setShowStageForm(false);
    setEditingStageId(null);
    setStageFormData({ name: '', order: '', weightage: '' });
  };

  const resetActivityForm = () => {
    setShowActivityForm(false);
    setEditingActivityId(null);
    setActivityFormData({ name: '', stage_id: '', weightage: '', order: '', is_last_step: false });
  };

  // Sort activities by order
  const sortedActivities = [...activities].sort((a, b) => (a.order || 0) - (b.order || 0));

  const getStageName = (stageId) => {
    const stage = stages.find((s) => s.id === stageId);
    return stage ? stage.name : 'Unknown';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="Stage & Activity Configuration" subtitle="Configure stages, activities, and weightages" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button & Tabs */}
        <div className="flex justify-between items-center mb-6">
          <button onClick={() => navigate('/admin')} className="text-slate-600 hover:text-slate-900 flex items-center gap-2">
            <ArrowLeft className="w-5 h-5" />
            Back to Admin
          </button>
        </div>
        
        {/* Tabs */}
        <div className="flex gap-4 mb-6 border-b border-slate-200">
          <button
            onClick={() => setActiveTab('stages')}
            data-testid="stages-tab"
            className={`pb-3 px-4 font-medium transition-colors ${
              activeTab === 'stages'
                ? 'border-b-2 border-[#019CDC] text-[#019CDC]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Stages
          </button>
          <button
            onClick={() => setActiveTab('activities')}
            data-testid="activities-tab"
            className={`pb-3 px-4 font-medium transition-colors ${
              activeTab === 'activities'
                ? 'border-b-2 border-[#019CDC] text-[#019CDC]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Activities
          </button>
        </div>

        {activeTab === 'stages' && (
          <>
            <div className="flex justify-end mb-6">
              <button
                onClick={() => setShowStageForm(!showStageForm)}
                data-testid="add-stage-button"
                className="bg-[#019CDC] hover:bg-[#017bb0] text-white font-medium px-6 py-2.5 rounded-md shadow-sm transition-all active:scale-95 flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add Stage
              </button>
            </div>

            {showStageForm && (
              <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 mb-6" data-testid="stage-form">
                <h2 className="text-xl font-heading font-bold text-slate-900 mb-4">
                  {editingStageId ? 'Edit Stage' : 'New Stage'}
                </h2>
                <form onSubmit={handleStageSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Stage Name</label>
                      <input
                        type="text"
                        value={stageFormData.name}
                        onChange={(e) => setStageFormData({ ...stageFormData, name: e.target.value })}
                        required
                        data-testid="stage-name-input"
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                        placeholder="e.g., Survey Stage"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Order</label>
                      <input
                        type="number"
                        value={stageFormData.order}
                        onChange={(e) => setStageFormData({ ...stageFormData, order: e.target.value })}
                        required
                        min="1"
                        data-testid="stage-order-input"
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                        placeholder="1"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Weightage (%)</label>
                      <input
                        type="number"
                        value={stageFormData.weightage}
                        onChange={(e) => setStageFormData({ ...stageFormData, weightage: e.target.value })}
                        required
                        min="0"
                        max="100"
                        step="0.1"
                        data-testid="stage-weightage-input"
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                        placeholder="20"
                      />
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      data-testid="save-stage-button"
                      className="bg-[#019CDC] hover:bg-[#017bb0] text-white font-medium px-6 py-2 rounded-md transition-all"
                    >
                      {editingStageId ? 'Update' : 'Save'} Stage
                    </button>
                    <button
                      type="button"
                      onClick={resetStageForm}
                      className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium px-6 py-2 rounded-md transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden" data-testid="stages-table">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Stage Name</th>
                    <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Order</th>
                    <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Weightage</th>
                    <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-slate-500">
                        Loading...
                      </td>
                    </tr>
                  ) : stages.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-slate-500">
                        No stages yet. Click "Add Stage" to create one.
                      </td>
                    </tr>
                  ) : (
                    stages.map((stage) => (
                      <tr key={stage.id} className="border-b border-slate-100 hover:bg-slate-50/50" data-testid={`stage-row-${stage.id}`}>
                        <td className="px-6 py-4 text-sm font-medium text-slate-900">{stage.name}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{stage.order}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{stage.weightage}%</td>
                        <td className="px-6 py-4 text-sm">
                          <div className="flex gap-3">
                            <button
                              onClick={() => handleEditStage(stage)}
                              data-testid={`edit-stage-${stage.id}`}
                              className="text-[#019CDC] hover:text-[#017bb0] font-medium flex items-center gap-1"
                            >
                              <Edit className="w-4 h-4" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteStage(stage.id)}
                              data-testid={`delete-stage-${stage.id}`}
                              className="text-red-600 hover:text-red-800 font-medium flex items-center gap-1"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {activeTab === 'activities' && (
          <>
            <div className="flex justify-end mb-6">
              <button
                onClick={() => setShowActivityForm(!showActivityForm)}
                data-testid="add-activity-button"
                className="bg-[#019CDC] hover:bg-[#017bb0] text-white font-medium px-6 py-2.5 rounded-md shadow-sm transition-all active:scale-95 flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Add Activity
              </button>
            </div>

            {showActivityForm && (
              <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 mb-6" data-testid="activity-form">
                <h2 className="text-xl font-heading font-bold text-slate-900 mb-4">
                  {editingActivityId ? 'Edit Activity' : 'New Activity'}
                </h2>
                <form onSubmit={handleActivitySubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Activity Name</label>
                      <input
                        type="text"
                        value={activityFormData.name}
                        onChange={(e) => setActivityFormData({ ...activityFormData, name: e.target.value })}
                        required
                        data-testid="activity-name-input"
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                        placeholder="e.g., Site Survey"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Stage</label>
                      <select
                        value={activityFormData.stage_id}
                        onChange={(e) => setActivityFormData({ ...activityFormData, stage_id: e.target.value })}
                        required
                        data-testid="activity-stage-select"
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                      >
                        <option value="">Select Stage</option>
                        {stages.map((stage) => (
                          <option key={stage.id} value={stage.id}>
                            {stage.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Weightage (%)</label>
                      <input
                        type="number"
                        value={activityFormData.weightage}
                        onChange={(e) => setActivityFormData({ ...activityFormData, weightage: e.target.value })}
                        required
                        min="0"
                        max="100"
                        step="0.1"
                        data-testid="activity-weightage-input"
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                        placeholder="10"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Order (Sequence)</label>
                      <input
                        type="number"
                        value={activityFormData.order}
                        onChange={(e) => setActivityFormData({ ...activityFormData, order: e.target.value })}
                        required
                        min="1"
                        data-testid="activity-order-input"
                        className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                        placeholder="1"
                      />
                    </div>
                    <div className="flex items-center gap-3 mt-6">
                      <input
                        type="checkbox"
                        id="is_last_step"
                        checked={activityFormData.is_last_step}
                        onChange={(e) => setActivityFormData({ ...activityFormData, is_last_step: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 text-[#019CDC] focus:ring-[#019CDC]"
                      />
                      <label htmlFor="is_last_step" className="text-sm font-medium text-slate-700">
                        Mark as Final Step (Completion)
                      </label>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      data-testid="save-activity-button"
                      className="bg-[#019CDC] hover:bg-[#017bb0] text-white font-medium px-6 py-2 rounded-md transition-all"
                    >
                      {editingActivityId ? 'Update' : 'Save'} Activity
                    </button>
                    <button
                      type="button"
                      onClick={resetActivityForm}
                      className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium px-6 py-2 rounded-md transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden" data-testid="activities-table">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4 w-12">#</th>
                    <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Activity Name</th>
                    <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Stage</th>
                    <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Weightage</th>
                    <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-8 text-center text-slate-500">
                        Loading...
                      </td>
                    </tr>
                  ) : sortedActivities.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-8 text-center text-slate-500">
                        No activities yet. Click "Add Activity" to create one.
                      </td>
                    </tr>
                  ) : (
                    sortedActivities.map((activity) => (
                      <tr key={activity.id} className={`border-b border-slate-100 hover:bg-slate-50/50 ${activity.is_last_step ? 'bg-green-50' : ''}`} data-testid={`activity-row-${activity.id}`}>
                        <td className="px-6 py-4 text-sm font-medium text-slate-500">{activity.order || '-'}</td>
                        <td className="px-6 py-4 text-sm font-medium text-slate-900">
                          <div className="flex items-center gap-2">
                            {activity.name}
                            {activity.is_last_step && (
                              <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">
                                Final Step
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">{getStageName(activity.stage_id)}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{activity.weightage}%</td>
                        <td className="px-6 py-4 text-sm">
                          <div className="flex gap-3">
                            <button
                              onClick={() => handleEditActivity(activity)}
                              data-testid={`edit-activity-${activity.id}`}
                              className="text-[#019CDC] hover:text-[#017bb0] font-medium flex items-center gap-1"
                            >
                              <Edit className="w-4 h-4" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteActivity(activity.id)}
                              data-testid={`delete-activity-${activity.id}`}
                              className="text-red-600 hover:text-red-800 font-medium flex items-center gap-1"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
