import React, { useState, useEffect } from 'react';
import { getUsers, createUser, updateUser, resetUserPassword, getPhases } from '@/lib/api';
import { toast } from 'sonner';
import { Users, Plus, Edit2, Key, Shield, UserCheck, UserX, X } from 'lucide-react';
import { AdminHeader } from '@/components/Header';
import AdminPageHeader from '@/components/AdminPageHeader';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [phases, setPhases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    full_name: '',
    role: 'project_manager',
    assigned_phases: []
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [usersRes, phasesRes] = await Promise.all([
        getUsers(),
        getPhases()
      ]);
      setUsers(usersRes.data);
      setPhases(phasesRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
      if (error.response?.status === 403) {
        toast.error('Access denied. Master Admin required.');
      } else {
        toast.error('Failed to load users');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await updateUser(editingUser.id, {
          full_name: formData.full_name,
          role: formData.role,
          assigned_phases: formData.assigned_phases
        });
        toast.success('User updated successfully');
      } else {
        await createUser(formData);
        toast.success('User created successfully');
      }
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving user:', error);
      toast.error(error.response?.data?.detail || 'Failed to save user');
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      password: '',
      full_name: user.full_name || '',
      role: user.role || 'project_manager',
      assigned_phases: user.assigned_phases || []
    });
    setShowModal(true);
  };

  const handleToggleActive = async (user) => {
    try {
      await updateUser(user.id, { is_active: !user.is_active });
      toast.success(`User ${user.is_active ? 'deactivated' : 'activated'} successfully`);
      loadData();
    } catch (error) {
      toast.error('Failed to update user status');
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    try {
      await resetUserPassword(selectedUserId, newPassword);
      toast.success('Password reset successfully');
      setShowPasswordModal(false);
      setNewPassword('');
      setSelectedUserId(null);
    } catch (error) {
      toast.error('Failed to reset password');
    }
  };

  const resetForm = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormData({
      username: '',
      password: '',
      full_name: '',
      role: 'project_manager',
      assigned_phases: []
    });
  };

  const togglePhaseAssignment = (phaseId) => {
    setFormData(prev => ({
      ...prev,
      assigned_phases: prev.assigned_phases.includes(phaseId)
        ? prev.assigned_phases.filter(id => id !== phaseId)
        : [...prev.assigned_phases, phaseId]
    }));
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 rounded w-1/4"></div>
          <div className="h-64 bg-slate-100 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="User Management" subtitle="Manage users and their access permissions" />
      
      <div className="p-6 max-w-6xl mx-auto">
        {/* Page Header with Navigation */}
        <div className="flex items-center justify-between mb-6">
          <AdminPageHeader
            title="User Management"
            subtitle="Manage users and their access permissions"
            icon={Users}
            iconBgColor="bg-indigo-100"
            iconColor="text-indigo-600"
            backPath="/admin"
          />
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-[#019CDC] hover:bg-[#017bb0] text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add User
          </button>
        </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">User</th>
              <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Role</th>
              <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Assigned Projects</th>
              <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Status</th>
              <th className="text-left text-xs font-semibold text-slate-700 uppercase tracking-wider px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                <td className="px-6 py-4">
                  <div>
                    <div className="font-medium text-slate-900">{user.full_name || user.username}</div>
                    <div className="text-sm text-slate-500">@{user.username}</div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                    user.role === 'master_admin' 
                      ? 'bg-purple-100 text-purple-700' 
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    <Shield className="w-3 h-3" />
                    {user.role === 'master_admin' ? 'Master Admin' : 'Project Manager'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {user.role === 'master_admin' ? (
                    <span className="text-sm text-slate-500 italic">All Projects</span>
                  ) : user.assigned_phases?.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {user.assigned_phases.map(phaseId => {
                        const phase = phases.find(p => p.id === phaseId);
                        return phase ? (
                          <span key={phaseId} className="px-2 py-0.5 bg-slate-100 text-slate-600 text-xs rounded">
                            {phase.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  ) : (
                    <span className="text-sm text-slate-400">No projects assigned</span>
                  )}
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                    user.is_active !== false
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {user.is_active !== false ? (
                      <><UserCheck className="w-3 h-3" /> Active</>
                    ) : (
                      <><UserX className="w-3 h-3" /> Inactive</>
                    )}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleEdit(user)}
                      className="p-1.5 hover:bg-slate-100 rounded text-slate-600 hover:text-[#019CDC]"
                      title="Edit user"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setSelectedUserId(user.id);
                        setShowPasswordModal(true);
                      }}
                      className="p-1.5 hover:bg-slate-100 rounded text-slate-600 hover:text-amber-600"
                      title="Reset password"
                    >
                      <Key className="w-4 h-4" />
                    </button>
                    {user.role !== 'master_admin' && (
                      <button
                        onClick={() => handleToggleActive(user)}
                        className={`p-1.5 hover:bg-slate-100 rounded ${
                          user.is_active !== false ? 'text-slate-600 hover:text-red-600' : 'text-slate-600 hover:text-green-600'
                        }`}
                        title={user.is_active !== false ? 'Deactivate' : 'Activate'}
                      >
                        {user.is_active !== false ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit User Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingUser ? 'Edit User' : 'Add New User'}
              </h2>
              <button onClick={resetForm} className="p-1 hover:bg-slate-100 rounded">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  disabled={!!editingUser}
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#019CDC] focus:border-transparent disabled:bg-slate-50"
                  placeholder="Enter username"
                />
              </div>
              {!editingUser && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    minLength={6}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#019CDC] focus:border-transparent"
                    placeholder="Minimum 6 characters"
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#019CDC] focus:border-transparent"
                  placeholder="Enter full name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#019CDC] focus:border-transparent"
                >
                  <option value="project_manager">Project Manager</option>
                  <option value="master_admin">Master Admin</option>
                </select>
              </div>
              {formData.role === 'project_manager' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Assign Projects</label>
                  <div className="space-y-2 max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-3">
                    {phases.map(phase => (
                      <label key={phase.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.assigned_phases.includes(phase.id)}
                          onChange={() => togglePhaseAssignment(phase.id)}
                          className="rounded border-slate-300 text-[#019CDC] focus:ring-[#019CDC]"
                        />
                        <span className="text-sm text-slate-700">{phase.name}</span>
                      </label>
                    ))}
                    {phases.length === 0 && (
                      <p className="text-sm text-slate-500 italic">No projects available</p>
                    )}
                  </div>
                </div>
              )}
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-[#019CDC] hover:bg-[#017bb0] text-white py-2 rounded-lg font-medium transition-colors"
                >
                  {editingUser ? 'Update User' : 'Create User'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">Reset Password</h2>
              <button 
                onClick={() => {
                  setShowPasswordModal(false);
                  setNewPassword('');
                }} 
                className="p-1 hover:bg-slate-100 rounded"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#019CDC] focus:border-transparent"
                  placeholder="Minimum 6 characters"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleResetPassword}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-2 rounded-lg font-medium transition-colors"
                >
                  Reset Password
                </button>
                <button
                  onClick={() => {
                    setShowPasswordModal(false);
                    setNewPassword('');
                  }}
                  className="px-6 py-2 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
