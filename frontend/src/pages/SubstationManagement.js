import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSubstations, createSubstation, updateSubstation, deleteSubstation, getPhases, downloadSubstationTemplate, importSubstationsExcel } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Edit, Trash2, Download, Upload, Filter } from 'lucide-react';
import { AdminHeader } from '@/components/Header';

export default function SubstationManagement() {
  const navigate = useNavigate();
  const [substations, setSubstations] = useState([]);
  const [phases, setPhases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [filterPhaseId, setFilterPhaseId] = useState('');
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    name: '',
    region: '',
    phase_id: '',
  });

  const regions = ['Central', 'Eastern', 'Southern', 'Western'];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [substationsRes, phasesRes] = await Promise.all([getSubstations(), getPhases()]);
      setSubstations(substationsRes.data);
      setPhases(phasesRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Filter substations by selected phase
  const filteredSubstations = filterPhaseId
    ? substations.filter((s) => s.phase_id === filterPhaseId)
    : substations;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateSubstation(editingId, formData);
        toast.success('Substation updated successfully!');
      } else {
        await createSubstation(formData);
        toast.success('Substation created successfully!');
      }
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving substation:', error);
      toast.error('Failed to save substation');
    }
  };

  const handleEdit = (substation) => {
    setEditingId(substation.id);
    setFormData({
      name: substation.name,
      phase_id: substation.phase_id,
      region: substation.region,
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this substation?')) return;
    try {
      await deleteSubstation(id);
      toast.success('Substation deleted successfully!');
      loadData();
    } catch (error) {
      console.error('Error deleting substation:', error);
      toast.error('Failed to delete substation');
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ name: '', region: '', phase_id: '' });
  };

  const getPhaseName = (phaseId) => {
    const phase = phases.find((p) => p.id === phaseId);
    return phase ? phase.name : 'Unknown';
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await downloadSubstationTemplate();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'substations_template.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Template downloaded successfully!');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download template');
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const response = await importSubstationsExcel(file);
      const result = response.data;
      
      if (result.success) {
        toast.success(result.message);
        if (result.errors && result.errors.length > 0) {
          toast.warning(`${result.error_count} rows had errors. Check console for details.`);
          console.log('Import errors:', result.errors);
        }
        loadData();
      } else {
        toast.error('Import failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.detail || 'Failed to upload file');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="Substation Management" subtitle="Add, edit, and organize substations" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <button onClick={() => navigate('/admin')} className="text-slate-600 hover:text-slate-900 flex items-center gap-2">
            <ArrowLeft className="w-5 h-5" />
            Back to Admin
          </button>
          <div className="flex gap-3">
            <button
              onClick={handleDownloadTemplate}
              data-testid="download-template-button"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-6 py-2.5 rounded-md shadow-sm transition-all active:scale-95 flex items-center gap-2"
            >
              <Download className="w-5 h-5" />
              Download Template
            </button>
            <label
              className="bg-amber-600 hover:bg-amber-700 text-white font-medium px-6 py-2.5 rounded-md shadow-sm transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
              data-testid="upload-excel-button"
            >
              <Upload className="w-5 h-5" />
              {uploading ? 'Uploading...' : 'Upload Excel'}
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
            <button
              onClick={() => setShowForm(!showForm)}
              data-testid="add-substation-button"
              className="bg-[#019CDC] hover:bg-[#017bb0] text-white font-medium px-6 py-2.5 rounded-md shadow-sm transition-all active:scale-95 flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Add Substation
            </button>
          </div>
        </div>

        {/* Phase Filter */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 mb-6" data-testid="phase-filter-section">
          <div className="flex items-center gap-4">
            <Filter className="w-5 h-5 text-slate-600" />
            <select
              value={filterPhaseId}
              onChange={(e) => setFilterPhaseId(e.target.value)}
              data-testid="phase-filter"
              className="flex h-10 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2 min-w-[200px]"
            >
              <option value="">All Phases</option>
              {phases.map((phase) => (
                <option key={phase.id} value={phase.id}>
                  {phase.name}
                </option>
              ))}
            </select>
            <span className="text-sm text-slate-600">
              Showing {filteredSubstations.length} of {substations.length} substations
            </span>
          </div>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-blue-900 mb-1">Bulk Upload Guide</h3>
              <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                <li>Click &ldquo;Download Template&rdquo; to get the Excel file</li>
                <li>Fill in substation details (Name, Phase Name, Region, Category)</li>
                <li>Make sure Phase Names match existing phases exactly</li>
                <li>Click &ldquo;Upload Excel&rdquo; to import all substations at once</li>
              </ol>
            </div>
          </div>
        </div>

        {showForm && (
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 mb-6" data-testid="substation-form">
            <h2 className="text-xl font-heading font-bold text-slate-900 mb-4">
              {editingId ? 'Edit Substation' : 'New Substation'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Substation Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    data-testid="substation-name-input"
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                    placeholder="e.g., Al Nabaj"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Region</label>
                  <select
                    value={formData.region}
                    onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                    required
                    data-testid="region-select"
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                  >
                    <option value="">Select Region</option>
                    {regions.map((region) => (
                      <option key={region} value={region}>
                        {region}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Phase</label>
                  <select
                    value={formData.phase_id}
                    onChange={(e) => setFormData({ ...formData, phase_id: e.target.value })}
                    required
                    data-testid="phase-select"
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#019CDC] focus-visible:ring-offset-2"
                  >
                    <option value="">Select Phase</option>
                    {phases.map((phase) => (
                      <option key={phase.id} value={phase.id}>
                        {phase.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="submit"
                  data-testid="save-substation-button"
                  className="bg-[#019CDC] hover:bg-[#017bb0] text-white font-medium px-6 py-2 rounded-md transition-all"
                >
                  {editingId ? 'Update' : 'Save'} Substation
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium px-6 py-2 rounded-md transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden" data-testid="substations-table">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Name</th>
                <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Region</th>
                <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Phase</th>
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
              ) : filteredSubstations.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-slate-500">
                    {filterPhaseId ? 'No substations found for the selected phase.' : 'No substations yet. Click "Add Substation" to create one.'}
                  </td>
                </tr>
              ) : (
                filteredSubstations.map((substation) => (
                  <tr
                    key={substation.id}
                    className="border-b border-slate-100 hover:bg-slate-50/50"
                    data-testid={`substation-row-${substation.id}`}
                  >
                    <td className="px-6 py-4 text-sm font-medium text-slate-900">{substation.name}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{substation.region}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{getPhaseName(substation.phase_id)}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleEdit(substation)}
                          data-testid={`edit-substation-${substation.id}`}
                          className="text-[#019CDC] hover:text-[#017bb0] font-medium flex items-center gap-1"
                        >
                          <Edit className="w-4 h-4" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(substation.id)}
                          data-testid={`delete-substation-${substation.id}`}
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
      </main>
    </div>
  );
}
