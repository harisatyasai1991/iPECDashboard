import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Layers, MapPin, Activity, Table, Download, Users, FileText } from 'lucide-react';
import { exportExcel } from '@/lib/api';
import { toast } from 'sonner';
import { AdminHeader } from '@/components/Header';

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleExport = async () => {
    try {
      const response = await exportExcel();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'project_tracking_data.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Data exported successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export data');
    }
  };

  const menuItems = [
    {
      title: 'Phase Management',
      description: 'Create and manage project phases',
      icon: Layers,
      path: '/admin/phases',
      color: 'bg-[#019CDC]',
    },
    {
      title: 'Substation Management',
      description: 'Add, edit, and organize substations',
      icon: MapPin,
      path: '/admin/substations',
      color: 'bg-amber-500',
    },
    {
      title: 'Stage & Activity Config',
      description: 'Configure stages, activities, and weightages',
      icon: Activity,
      path: '/admin/stages',
      color: 'bg-emerald-500',
    },
    {
      title: 'Data Entry',
      description: 'Update progress for substations and activities',
      icon: Table,
      path: '/admin/data-entry',
      color: 'bg-violet-500',
    },
  ];

  // Master Admin only menu items
  const adminOnlyItems = [
    {
      title: 'User Management',
      description: 'Manage users and access permissions',
      icon: Users,
      path: '/admin/users',
      color: 'bg-indigo-500',
    },
    {
      title: 'Audit Trail',
      description: 'View system change history and logs',
      icon: FileText,
      path: '/admin/audit',
      color: 'bg-purple-500',
    },
  ];

  const isMasterAdmin = user?.role === 'master_admin';
  const allMenuItems = isMasterAdmin ? [...menuItems, ...adminOnlyItems] : menuItems;

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="Admin Dashboard" subtitle={`Welcome, ${user?.full_name || user?.username}`} />
      
      {/* Export Button */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="flex justify-end">
          <button
            onClick={handleExport}
            data-testid="export-excel-button"
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-6 py-2.5 rounded-md shadow-sm transition-all active:scale-95 flex items-center gap-2"
          >
            <Download className="w-5 h-5" />
            Export Excel
          </button>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {allMenuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                data-testid={`menu-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                className="bg-white border border-slate-200 rounded-xl shadow-sm p-8 hover:border-[#019CDC]/50 transition-all text-left group hover:shadow-md"
              >
                <div className="flex items-start gap-4">
                  <div className={`${item.color} p-4 rounded-lg group-hover:scale-110 transition-transform`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-heading font-bold text-slate-900 mb-2">{item.title}</h3>
                    <p className="text-slate-600">{item.description}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

      </main>
    </div>
  );
}
