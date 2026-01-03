import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getPhases, createPhase, deletePhase } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { AdminHeader } from '@/components/Header';

export default function PhaseManagement() {
  const navigate = useNavigate();
  const [phases, setPhases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ 
    name: '', 
    substation_count: '',
    start_date: '',
    target_end_date: ''
  });

  useEffect(() => {
    loadPhases();
  }, []);

  const loadPhases = async () => {
    try {
      const response = await getPhases();
      setPhases(response.data);
    } catch (error) {
      console.error('Error loading phases:', error);
      toast.error('Failed to load phases');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createPhase({
        name: formData.name,
        substation_count: parseInt(formData.substation_count),
        start_date: formData.start_date || null,
        target_end_date: formData.target_end_date || null,
      });
      toast.success('Phase created successfully!');
      setShowForm(false);
      setFormData({ name: '', substation_count: '', start_date: '', target_end_date: '' });
      loadPhases();
    } catch (error) {
      console.error('Error creating phase:', error);
      toast.error('Failed to create phase');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this phase?')) return;
    try {
      await deletePhase(id);
      toast.success('Phase deleted successfully!');
      loadPhases();
    } catch (error) {
      console.error('Error deleting phase:', error);
      toast.error('Failed to delete phase');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="Phase Management" subtitle="Create and manage project phases" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <button onClick={() => navigate('/admin')} className="text-slate-600 hover:text-slate-900 flex items-center gap-2">
            <ArrowLeft className="w-5 h-5" />
            Back to Admin
          </button>
          <div>
          <button
            onClick={() => setShowForm(!showForm)}
            data-testid="add-phase-button"
            className="bg-[#019CDC] hover:bg-[#017bb0] text-white font-medium px-6 py-2.5 rounded-md shadow-sm transition-all active:scale-95 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Phase
          </button>
          </div>
        </div>

        {showForm && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 mb-6" data-testid="phase-form">
            <h2 className="text-xl font-heading font-bold text-slate-900 mb-4">New Phase</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Phase Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="phase-name-input"
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                  placeholder="e.g., Phase-1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Substation Count</label>
                <input
                  type="number"
                  value={formData.substation_count}
                  onChange={(e) => setFormData({ ...formData, substation_count: e.target.value })}
                  required
                  min="1"
                  data-testid="substation-count-input"
                  className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                  placeholder="e.g., 10"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Start Date <span className="text-slate-500 text-xs">(optional, defaults to today)</span>
                  </label>
                  <input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    data-testid="start-date-input"
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Target End Date <span className="text-slate-500 text-xs">(optional, defaults to +6 months)</span>
                  </label>
                  <input
                    type="date"
                    value={formData.target_end_date}
                    onChange={(e) => setFormData({ ...formData, target_end_date: e.target.value })}
                    data-testid="target-end-date-input"
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  data-testid="save-phase-button"
                  className="bg-[#019CDC] hover:bg-[#017bb0] text-white font-medium px-6 py-2 rounded-md transition-all"
                >
                  Save Phase
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium px-6 py-2 rounded-md transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden" data-testid="phases-table">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Phase Name</th>
                <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Substations</th>
                <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Start Date</th>
                <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Target End Date</th>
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
              ) : phases.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-slate-500">
                    No phases yet. Click "Add Phase" to create one.
                  </td>
                </tr>
              ) : (
                phases.map((phase) => (
                  <tr key={phase.id} className="border-b border-slate-100 hover:bg-slate-50/50" data-testid={`phase-row-${phase.id}`}>
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{phase.name}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{phase.substation_count}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {phase.start_date ? new Date(phase.start_date).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {phase.target_end_date ? new Date(phase.target_end_date).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <button
                        onClick={() => handleDelete(phase.id)}
                        data-testid={`delete-phase-${phase.id}`}
                        className="text-red-600 hover:text-red-800 font-medium flex items-center gap-1"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
