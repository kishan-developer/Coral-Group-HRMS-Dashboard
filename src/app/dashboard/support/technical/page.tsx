'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  AlertCircle,
  Search,
  CheckCircle2,
  Bug,
  Plus,
  X,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import axiosInstance from '@/lib/axiosInstance';
import { useAppSelector } from '@/store/hooks';

interface TechnicalIssueItem {
  _id: string;
  id: string;
  issueId?: string;
  title: string;
  description?: string;
  category: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Reported' | 'Investigating' | 'In Progress' | 'Resolved';
  reportedBy: string;
  assignedTo?: string;
  createdAt: string;
}

export default function TechnicalIssuesPage() {
  const params = useParams();
  const { user } = useAppSelector((state) => state.auth);

  const [issues, setIssues] = useState<TechnicalIssueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [modalData, setModalData] = useState({
    title: '',
    description: '',
    category: 'Infrastructure',
    severity: 'High' as TechnicalIssueItem['severity'],
  });

  const getCurrentUserId = useCallback((): string => {
    const paramId = typeof params?.userId === 'string' ? params.userId : '';
    if (paramId) return paramId;
    if (user?.id) return user.id;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('user');
        if (stored) {
          const parsed = JSON.parse(stored);
          return parsed.id || parsed._id || parsed.email || '';
        }
      } catch {
        return '';
      }
    }
    return '';
  }, [params?.userId, user?.id]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchTechnicalIssues = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/support/technical-issues');
      const data = response.data;
      if (data?.success && Array.isArray(data.data)) {
        setIssues(
          data.data.map((item: any) => ({
            _id: item._id,
            id: item._id || item.issueId,
            issueId: item.issueId,
            title: item.title || '',
            description: item.description,
            category: item.category || 'General',
            severity: item.severity || 'Medium',
            status: item.status || 'Reported',
            reportedBy: item.reportedBy?.firstName
              ? `${item.reportedBy.firstName} ${item.reportedBy.lastName || ''}`.trim()
              : typeof item.reportedBy === 'string' && item.reportedBy
              ? item.reportedBy
              : '—',
            assignedTo: item.assignedTo?.firstName
              ? `${item.assignedTo.firstName} ${item.assignedTo.lastName || ''}`.trim()
              : typeof item.assignedTo === 'string' && item.assignedTo
              ? item.assignedTo
              : 'Unassigned',
            createdAt: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—',
          }))
        );
      } else {
        setIssues([]);
      }
    } catch (error) {
      console.error('Failed to fetch technical issues:', error);
      setIssues([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTechnicalIssues();
  }, [fetchTechnicalIssues]);

  const handleStatusChange = async (
    issueItem: TechnicalIssueItem,
    newStatus: TechnicalIssueItem['status']
  ) => {
    try {
      const response = await axiosInstance.put(
        `/support/technical-issues/${issueItem._id}/status`,
        { status: newStatus }
      );
      if (response.data?.success) {
        setIssues((prev) =>
          prev.map((i) => (i._id === issueItem._id ? { ...i, status: newStatus } : i))
        );
        showToast(`Issue status updated to "${newStatus}"`, 'success');
      } else {
        showToast(response.data?.message || 'Failed to update issue status', 'error');
      }
    } catch (error: any) {
      console.error('Status update failed:', error);
      showToast(
        error?.response?.data?.error?.message ||
          error?.response?.data?.message ||
          'Failed to update issue status',
        'error'
      );
    }
  };

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await axiosInstance.post('/support/technical-issues', {
        ...modalData,
        reportedBy: getCurrentUserId(),
      });
      if (response.data?.success) {
        showToast('Technical issue reported successfully!', 'success');
        setShowCreateModal(false);
        setModalData({ title: '', description: '', category: 'Infrastructure', severity: 'High' });
        await fetchTechnicalIssues();
      } else {
        showToast(response.data?.message || 'Failed to report issue', 'error');
      }
    } catch (error: any) {
      console.error('Failed to report issue:', error);
      showToast(
        error?.response?.data?.error?.message ||
          error?.response?.data?.message ||
          'Failed to report issue',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredIssues = issues.filter((i) => {
    const matchesSearch =
      i.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.reportedBy.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || i.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const criticalCount = issues.filter(
    (i) => i.severity === 'Critical' && i.status !== 'Resolved'
  ).length;

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-[#94cb3d]' : 'bg-red-600'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <AlertCircle className="h-4 w-4" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <Bug className="h-5 w-5 text-amber-500" />
              Technical Issues & Bug Command Center
            </h1>
            <Badge variant="brand">{filteredIssues.length} Reported Incidents</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Monitor, investigate, and resolve system outages, hardware glitches, and backend API errors.
          </p>
        </div>

        <Button
          onClick={() => setShowCreateModal(true)}
          className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Report Technical Issue
        </Button>
      </div>

      {/* Critical Alert */}
      {criticalCount > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 p-4 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0" />
            <span className="text-xs font-bold text-red-700 dark:text-red-400">
              {criticalCount} Critical Outage Incidents Currently Active — Immediate Developer Attention Needed!
            </span>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {['All', 'Reported', 'Investigating', 'In Progress', 'Resolved'].map((st) => {
          const isActive = statusFilter === st;
          const count = st === 'All' ? issues.length : issues.filter((i) => i.status === st).length;
          return (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 border cursor-pointer ${
                isActive
                  ? 'bg-[#94cb3d] text-white border-[#94cb3d] shadow-sm'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50'
              }`}
            >
              <span>{st === 'All' ? 'All Incidents' : st}</span>
              <span
                className={`px-1.5 py-0.2 text-[10px] rounded-full font-bold ${
                  isActive ? 'bg-white/20 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <Input
            type="text"
            placeholder="Search bug title, category, or reporter..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 rounded-lg text-xs font-medium text-zinc-900 dark:text-zinc-50"
          />
        </div>
      </div>

      {/* Command Data Table */}
      <Card className="rounded-lg">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs font-medium text-zinc-500">
              Loading technical incidents from backend...
            </div>
          ) : filteredIssues.length === 0 ? (
            <div className="text-center py-12">
              <Bug className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
              <p className="text-sm font-medium text-zinc-500">No technical issues found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-medium">
                <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Issue ID</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Incident Title</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Category</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Severity</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Status</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Reported By</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Assigned To</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredIssues.map((i) => (
                    <tr key={i._id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                      <td className="px-4 py-3.5 text-xs font-mono font-bold text-[#94cb3d]">
                        {i.issueId || i._id?.substring(0, 8)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                        {i.title}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {i.category}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                            i.severity === 'Critical'
                              ? 'bg-red-500/15 text-red-600'
                              : i.severity === 'High'
                              ? 'bg-amber-500/15 text-amber-600'
                              : i.severity === 'Medium'
                              ? 'bg-blue-500/15 text-blue-600'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {i.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            i.status === 'Resolved'
                              ? 'success'
                              : i.status === 'In Progress'
                              ? 'brand'
                              : 'default'
                          }
                          className="text-[10px] uppercase font-bold"
                        >
                          {i.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300">
                        {i.reportedBy}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-500">
                        {i.assignedTo || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {i.status !== 'Resolved' && (
                            <button
                              onClick={() => handleStatusChange(i, 'Resolved')}
                              className="h-7 px-2.5 rounded-md bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Resolve
                            </button>
                          )}
                          {i.status === 'Reported' && (
                            <button
                              onClick={() => handleStatusChange(i, 'Investigating')}
                              className="h-7 px-2.5 rounded-md bg-amber-500/10 text-amber-600 hover:bg-amber-500 hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Investigate
                            </button>
                          )}
                          {i.status === 'Investigating' && (
                            <button
                              onClick={() => handleStatusChange(i, 'In Progress')}
                              className="h-7 px-2.5 rounded-md bg-blue-500/10 text-blue-600 hover:bg-blue-500 hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              In Progress
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Report Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Report Technical Incident</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateIssue} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  Incident Title *
                </label>
                <Input
                  required
                  placeholder="e.g. Database connection pool exhaustion"
                  value={modalData.title}
                  onChange={(e) => setModalData({ ...modalData, title: e.target.value })}
                  className="rounded-lg text-xs font-medium text-zinc-900 dark:text-zinc-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  Description *
                </label>
                <Input
                  required
                  placeholder="Provide technical error stack or symptoms..."
                  value={modalData.description}
                  onChange={(e) => setModalData({ ...modalData, description: e.target.value })}
                  className="rounded-lg text-xs font-medium text-zinc-900 dark:text-zinc-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  Category *
                </label>
                <select
                  value={modalData.category}
                  onChange={(e) => setModalData({ ...modalData, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-50"
                >
                  <option value="Infrastructure">Infrastructure</option>
                  <option value="Hardware">Hardware</option>
                  <option value="Mobile">Mobile</option>
                  <option value="Performance">Performance</option>
                  <option value="Security">Security</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  Severity *
                </label>
                <select
                  value={modalData.severity}
                  onChange={(e) => setModalData({ ...modalData, severity: e.target.value as TechnicalIssueItem['severity'] })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-50"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={submitting} className="bg-[#94cb3d] text-white">
                  {submitting ? 'Reporting...' : 'Report Incident'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
