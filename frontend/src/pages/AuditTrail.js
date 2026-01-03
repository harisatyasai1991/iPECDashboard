import React, { useState, useEffect } from 'react';
import { getAuditLogs, getAuditStats } from '@/lib/api';
import { toast } from 'sonner';
import { FileText, Filter, ChevronDown, ChevronRight, Clock, Activity, RefreshCw, User } from 'lucide-react';
import { AdminHeader } from '@/components/Header';
import AdminPageHeader from '@/components/AdminPageHeader';
import { useAuth } from '@/contexts/AuthContext';
import { formatDateTime, getRelativeTime } from '@/lib/timezone';

const ACTION_COLORS = {
  create: 'bg-green-100 text-green-700',
  update: 'bg-blue-100 text-blue-700',
  delete: 'bg-red-100 text-red-700'
};

const ENTITY_ICONS = {
  progress: '📊', substation: '🏭', phase: '📁', user: '👤', activity: '✅', stage: '📋'
};

function ChangeDetails({ changes }) {
  if (!changes || Object.keys(changes).length === 0) return null;
  return (
    <div className="mt-2 space-y-1">
      {Object.entries(changes).map(([field, change]) => (
        <div key={field} className="text-xs bg-slate-50 rounded px-2 py-1">
          <span className="font-medium text-slate-600">{field}:</span>
          <span className="text-red-500 line-through mx-1">{change.old === null ? 'empty' : String(change.old)}</span>→
          <span className="text-green-600 mx-1">{change.new === null ? 'empty' : String(change.new)}</span>
        </div>
      ))}
    </div>
  );
}

export default function AuditTrail() {
  const { timezone } = useAuth();
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [expandedRows, setExpandedRows] = useState(new Set());
  const [filters, setFilters] = useState({ entity_type: '', action: '', start_date: '', end_date: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);
  const limit = 50;

  useEffect(() => { loadData(); }, [page, filters]);
  useEffect(() => { loadStats(); }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const params = { skip: page * limit, limit, ...Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== '')) };
      const response = await getAuditLogs(params);
      setLogs(response.data.logs);
      setTotal(response.data.total);
    } catch (error) {
      if (error.response?.status === 403) toast.error('Access denied. Master Admin required.');
      else toast.error('Failed to load audit logs');
    } finally { setLoading(false); }
  };

  const loadStats = async () => {
    try { const response = await getAuditStats(); setStats(response.data); } catch (e) { /* Silent fail for stats */ }
  };

  const toggleExpand = (logId) => {
    setExpandedRows(prev => { const s = new Set(prev); s.has(logId) ? s.delete(logId) : s.add(logId); return s; });
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader title="Audit Trail" subtitle="Track all changes made to the system" />
      
      <div className="p-6 max-w-7xl mx-auto">
        {/* Page Header with Navigation */}
        <div className="flex items-center justify-between mb-6">
          <AdminPageHeader
            title="Audit Trail"
            subtitle="Track all changes made to the system"
            icon={FileText}
            iconBgColor="bg-purple-100"
            iconColor="text-purple-600"
            backPath="/admin"
          />
          <div className="flex items-center gap-2">
            <button onClick={() => { setPage(0); loadData(); loadStats(); }} className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg hover:bg-slate-50"><RefreshCw className="w-4 h-4" />Refresh</button>
            <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-2 px-3 py-2 rounded-lg font-medium ${showFilters ? 'bg-purple-100 text-purple-700' : 'border border-slate-200 hover:bg-slate-50'}`}><Filter className="w-4 h-4" />Filters</button>
          </div>
        </div>

      {stats && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4"><div className="flex items-center gap-2 text-slate-500 text-sm mb-1"><Clock className="w-4 h-4" />Last 24h</div><div className="text-2xl font-bold">{stats.recent_24h}</div></div>
          <div className="bg-white border border-slate-200 rounded-xl p-4"><div className="flex items-center gap-2 text-slate-500 text-sm mb-1"><Activity className="w-4 h-4" />Total</div><div className="text-2xl font-bold">{total}</div></div>
          <div className="bg-white border border-slate-200 rounded-xl p-4"><div className="text-green-600 text-sm mb-1">Creates</div><div className="text-2xl font-bold text-green-600">{stats.breakdown?.filter(b => b._id.action === 'create').reduce((a, b) => a + b.count, 0) || 0}</div></div>
          <div className="bg-white border border-slate-200 rounded-xl p-4"><div className="text-blue-600 text-sm mb-1">Updates</div><div className="text-2xl font-bold text-blue-600">{stats.breakdown?.filter(b => b._id.action === 'update').reduce((a, b) => a + b.count, 0) || 0}</div></div>
        </div>
      )}

      {showFilters && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 grid grid-cols-5 gap-4">
          <div><label className="block text-xs font-medium mb-1">Entity Type</label><select value={filters.entity_type} onChange={(e) => setFilters({ ...filters, entity_type: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm"><option value="">All</option><option value="progress">Progress</option><option value="substation">Substation</option><option value="user">User</option></select></div>
          <div><label className="block text-xs font-medium mb-1">Action</label><select value={filters.action} onChange={(e) => setFilters({ ...filters, action: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm"><option value="">All</option><option value="create">Create</option><option value="update">Update</option><option value="delete">Delete</option></select></div>
          <div><label className="block text-xs font-medium mb-1">Start Date</label><input type="date" value={filters.start_date} onChange={(e) => setFilters({ ...filters, start_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" /></div>
          <div><label className="block text-xs font-medium mb-1">End Date</label><input type="date" value={filters.end_date} onChange={(e) => setFilters({ ...filters, end_date: e.target.value })} className="w-full px-3 py-2 border rounded-lg text-sm" /></div>
          <div className="flex items-end"><button onClick={() => { setFilters({ entity_type: '', action: '', start_date: '', end_date: '' }); setPage(0); }} className="w-full px-3 py-2 border rounded-lg text-sm hover:bg-slate-50">Reset</button></div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {loading ? <div className="p-8 text-center text-slate-500">Loading...</div> : logs.length === 0 ? <div className="p-8 text-center text-slate-500">No audit logs found</div> : (
          <table className="w-full">
            <thead><tr className="bg-slate-50 border-b"><th className="w-8 px-4 py-3"></th><th className="text-left text-xs font-semibold uppercase px-4 py-3">Time</th><th className="text-left text-xs font-semibold uppercase px-4 py-3">User</th><th className="text-left text-xs font-semibold uppercase px-4 py-3">Action</th><th className="text-left text-xs font-semibold uppercase px-4 py-3">Entity</th><th className="text-left text-xs font-semibold uppercase px-4 py-3">Details</th></tr></thead>
            <tbody>
              {logs.map((log) => {
                const isExpanded = expandedRows.has(log.id);
                const hasChanges = log.changes && Object.keys(log.changes).length > 0;
                return (
                  <React.Fragment key={log.id}>
                    <tr className={`border-b hover:bg-slate-50/50 ${hasChanges ? 'cursor-pointer' : ''}`} onClick={() => hasChanges && toggleExpand(log.id)}>
                      <td className="px-4 py-3 text-slate-400">{hasChanges && (isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />)}</td>
                      <td className="px-4 py-3">
                        <div className="text-sm">{formatDateTime(log.timestamp, timezone)}</div>
                        <div className="text-xs text-slate-400">{getRelativeTime(log.timestamp)}</div>
                      </td>
                      <td className="px-4 py-3"><div className="flex items-center gap-2"><User className="w-4 h-4 text-slate-400" /><span className="text-sm font-medium">{log.username}</span></div></td>
                      <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${ACTION_COLORS[log.action]}`}>{log.action}</span></td>
                      <td className="px-4 py-3"><div className="flex items-center gap-2"><span>{ENTITY_ICONS[log.entity_type] || '📄'}</span><div><div className="text-sm font-medium capitalize">{log.entity_type}</div><div className="text-xs text-slate-500 truncate max-w-[180px]">{log.entity_name}</div></div></div></td>
                      <td className="px-4 py-3 text-sm text-slate-600">{log.details || (hasChanges ? `${Object.keys(log.changes).length} field(s)` : '-')}</td>
                    </tr>
                    {isExpanded && hasChanges && <tr className="bg-slate-50"><td colSpan="6" className="px-4 py-3"><div className="ml-8"><div className="text-xs font-medium mb-2">Changes:</div><ChangeDetails changes={log.changes} /></div></td></tr>}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-slate-50">
            <div className="text-sm text-slate-600">Page {page + 1} of {totalPages}</div>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="px-3 py-1 border rounded text-sm disabled:opacity-50">Previous</button>
              <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} className="px-3 py-1 border rounded text-sm disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
