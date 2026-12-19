'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import {
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import axiosInstance from '@/lib/axiosInstance';
import { useAppSelector } from '@/store/hooks';

interface Ticket {
  _id: string;
  id: string;
  ticketId?: string;
  title: string;
  description?: string;
  category: 'Technical' | 'HR' | 'Payroll' | 'IT' | 'General';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  assignedTo?: string;
  createdBy: string;
  createdAt: string;
}

export default function SupportTicketsPage() {
  const params = useParams();
  const { user } = useAppSelector((state) => state.auth);

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [modalData, setModalData] = useState({
    title: '',
    description: '',
    category: 'Technical' as Ticket['category'],
    priority: 'Medium' as Ticket['priority'],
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

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/support/tickets');
      const data = response.data;
      if (data?.success && Array.isArray(data.data)) {
        setTickets(
          data.data.map((item: any) => ({
            _id: item._id,
            id: item._id || item.ticketId,
            ticketId: item.ticketId,
            title: item.title || item.subject || '',
            description: item.description,
            category: item.category || 'General',
            priority: item.priority || 'Medium',
            status: item.status || 'Open',
            assignedTo: item.assignedTo?.firstName
              ? `${item.assignedTo.firstName} ${item.assignedTo.lastName || ''}`.trim()
              : typeof item.assignedTo === 'string' && item.assignedTo
              ? item.assignedTo
              : 'Unassigned',
            createdBy: item.createdBy?.firstName
              ? `${item.createdBy.firstName} ${item.createdBy.lastName || ''}`.trim()
              : typeof item.createdBy === 'string' && item.createdBy
              ? item.createdBy
              : '—',
            createdAt: item.createdAt ? new Date(item.createdAt).toLocaleDateString() : '—',
          }))
        );
      } else {
        setTickets([]);
      }
    } catch (error) {
      console.error('Failed to fetch tickets:', error);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleStatusChange = async (ticket: Ticket, newStatus: Ticket['status']) => {
    try {
      const response = await axiosInstance.put(`/support/tickets/${ticket._id}`, {
        status: newStatus,
      });
      if (response.data?.success) {
        setTickets((prev) =>
          prev.map((t) => (t._id === ticket._id ? { ...t, status: newStatus } : t))
        );
        showToast(`Ticket status updated to "${newStatus}"`, 'success');
      } else {
        showToast(response.data?.message || 'Failed to update ticket status', 'error');
      }
    } catch (error: any) {
      console.error('Failed to update ticket status:', error);
      showToast(
        error?.response?.data?.error?.message ||
          error?.response?.data?.message ||
          'Failed to update ticket status',
        'error'
      );
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await axiosInstance.post('/support/tickets', {
        ...modalData,
        createdBy: getCurrentUserId(),
      });
      if (response.data?.success) {
        showToast('Ticket created successfully!', 'success');
        setShowCreateModal(false);
        setModalData({ title: '', description: '', category: 'Technical', priority: 'Medium' });
        await fetchTickets();
      } else {
        showToast(response.data?.message || 'Failed to create ticket', 'error');
      }
    } catch (error: any) {
      console.error('Failed to create ticket:', error);
      showToast(
        error?.response?.data?.error?.message ||
          error?.response?.data?.message ||
          'Failed to create ticket',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const titleText = t.title || '';
    const idText = t.ticketId || t._id || '';
    const matchesSearch =
      titleText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      idText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.createdBy.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight">
              Support Tickets Command Center
            </h1>
            <Badge variant="brand">{filteredTickets.length} Total Tickets</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Track, assign, and resolve customer and internal employee helpdesk tickets in real time.
          </p>
        </div>

        <Button
          onClick={() => setShowCreateModal(true)}
          className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium cursor-pointer"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Create Support Ticket
        </Button>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {['All', 'Open', 'In Progress', 'Resolved', 'Closed'].map((st) => {
          const isActive = statusFilter === st;
          const count = st === 'All' ? tickets.length : tickets.filter((t) => t.status === st).length;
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
              <span>{st === 'All' ? 'All Tickets' : st}</span>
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

      {/* Search Input */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <Input
            type="text"
            placeholder="Search ticket title, ID, or creator..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 rounded-lg text-xs font-medium text-zinc-900 dark:text-zinc-50"
          />
        </div>
      </div>

      {/* Command Table */}
      <Card className="rounded-lg">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs font-medium text-zinc-500">
              Loading support tickets from backend...
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
              <p className="text-sm font-medium text-zinc-500">No support tickets found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-medium">
                <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Ticket ID</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Subject Title</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Category</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Priority</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Status</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Created By</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Date</th>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredTickets.map((t) => (
                    <tr key={t._id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                      <td className="px-4 py-3.5 text-xs font-mono font-bold text-[#94cb3d]">
                        {t.ticketId || t._id?.substring(0, 8)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                        {t.title}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {t.category}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                            t.priority === 'Urgent'
                              ? 'bg-red-500/15 text-red-600'
                              : t.priority === 'High'
                              ? 'bg-amber-500/15 text-amber-600'
                              : t.priority === 'Medium'
                              ? 'bg-blue-500/15 text-blue-600'
                              : 'bg-zinc-100 text-zinc-600'
                          }`}
                        >
                          {t.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            t.status === 'Resolved' || t.status === 'Closed'
                              ? 'success'
                              : t.status === 'In Progress'
                              ? 'brand'
                              : 'default'
                          }
                          className="text-[10px] uppercase font-bold"
                        >
                          {t.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300">
                        {t.createdBy}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-500 whitespace-nowrap">
                        {t.createdAt}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {t.status !== 'Resolved' && t.status !== 'Closed' && (
                            <button
                              onClick={() => handleStatusChange(t, 'Resolved')}
                              className="h-7 px-2.5 rounded-md bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Resolve
                            </button>
                          )}
                          {t.status === 'Open' && (
                            <button
                              onClick={() => handleStatusChange(t, 'In Progress')}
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

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Log New Support Ticket</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  Ticket Subject Title *
                </label>
                <Input
                  required
                  placeholder="e.g. Biometric Attendance Not Syncing"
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
                  placeholder="Provide technical details..."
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
                  onChange={(e) => setModalData({ ...modalData, category: e.target.value as Ticket['category'] })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-50"
                >
                  <option value="Technical">Technical</option>
                  <option value="HR">HR</option>
                  <option value="Payroll">Payroll</option>
                  <option value="IT">IT Infrastructure</option>
                  <option value="General">General</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  Priority *
                </label>
                <select
                  value={modalData.priority}
                  onChange={(e) => setModalData({ ...modalData, priority: e.target.value as Ticket['priority'] })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-50"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={submitting} className="bg-[#94cb3d] text-white">
                  {submitting ? 'Logging...' : 'Log Ticket'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
