'use client';

import { useState, useEffect } from 'react';
import { Search, Check, X, Eye, RefreshCw, CheckCircle2 } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface LeaveRequestsTableProps {
  requests?: LeaveRequestItem[];
  loading?: boolean;
  onRefresh?: () => void;
  onLeaveRequestClick: (request: any) => void;
}

export interface LeaveRequestItem {
  id: string;
  rawId?: string;
  employee: string;
  employeeId?: string;
  department?: string;
  designation?: string;
  branch?: string;
  leaveType: string;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  attachment?: string;
}

export default function LeaveRequestsTable({
  requests: propRequests,
  loading: propLoading,
  onRefresh,
  onLeaveRequestClick,
}: LeaveRequestsTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);
  const [internalLoading, setInternalLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [internalRequests, setInternalRequests] = useState<LeaveRequestItem[]>([]);

  const leaveRequests = propRequests !== undefined ? propRequests : internalRequests;
  const loading = propLoading !== undefined ? propLoading : internalLoading;

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchLiveLeaves = async () => {
    if (onRefresh) {
      onRefresh();
      return;
    }
    setInternalLoading(true);
    try {
      const res = await axiosInstance.get('/leaves');
      const rows =
        res.data?.data?.leaves ||
        res.data?.data?.items ||
        (Array.isArray(res.data?.data) ? res.data.data : []);
      const mapped: LeaveRequestItem[] = rows.map((l: any, idx: number) => ({
        id: String(l._id || idx),
        rawId: String(l._id || ''),
        employee: l.employeeId?.firstName
          ? `${l.employeeId.firstName} ${l.employeeId.lastName || ''}`.trim()
          : l.employeeName || 'Employee',
        employeeId: l.employeeId?.employeeId || '—',
        leaveType: l.leaveType || 'Casual Leave',
        from: l.fromDate || l.startDate ? new Date(l.fromDate || l.startDate).toISOString().split('T')[0] : '',
        to: l.toDate || l.endDate ? new Date(l.toDate || l.endDate).toISOString().split('T')[0] : '',
        days: l.totalDays || l.days || 1,
        reason: l.reason || '',
        status: (String(l.status || 'pending').toLowerCase() as LeaveRequestItem['status']),
        rejectionReason: l.rejectionReason || l.managerNotes,
      }));
      setInternalRequests(mapped);
    } catch (err) {
      console.error('Error loading leave applications:', err);
      setInternalRequests([]);
    } finally {
      setInternalLoading(false);
    }
  };

  useEffect(() => {
    if (propRequests === undefined) {
      fetchLiveLeaves();
    }
  }, [propRequests]);

  const handleApprove = async (id: string) => {
    const item = leaveRequests.find((r) => r.id === id);
    const targetId = item?.rawId || id;
    try {
      await axiosInstance.put(`/leaves/${targetId}/approve`, {
        managerNotes: 'Approved by HR Manager',
      });
      showToast(`Leave request for ${item?.employee || 'Employee'} approved.`, 'success');
      fetchLiveLeaves();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to approve leave request', 'error');
    }
  };

  const handleReject = async (id: string) => {
    const item = leaveRequests.find((r) => r.id === id);
    const targetId = item?.rawId || id;
    const reason = window.prompt('Enter rejection reason (Optional):') || 'Rejected by HR Manager';
    try {
      await axiosInstance.put(`/leaves/${targetId}/reject`, {
        rejectionReason: reason,
        managerNotes: reason,
      });
      showToast(`Leave request for ${item?.employee || 'Employee'} rejected.`, 'error');
      fetchLiveLeaves();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to reject leave request', 'error');
    }
  };

  const handleSelectAll = () => {
    if (selectedRequests.length === leaveRequests.length) {
      setSelectedRequests([]);
    } else {
      setSelectedRequests(leaveRequests.map((r) => r.id));
    }
  };

  const handleSelectRequest = (id: string) => {
    setSelectedRequests((prev) =>
      prev.includes(id) ? prev.filter((r) => r !== id) : [...prev, id]
    );
  };

  const filteredRequests = leaveRequests.filter(
    (request) =>
      request.employee.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.leaveType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.reason.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4 font-sans">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl text-white font-medium flex items-center gap-3 border ${
            toast.type === 'success' ? 'bg-emerald-600 border-emerald-500' : 'bg-red-600 border-red-500'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-white animate-pulse" />
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
            Employee Leave Applications
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            CL & PL priority deduction engine: 1st Casual Leave ➔ 2nd Privilege Leave ➔ 3rd Unpaid Leave (LWP)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={fetchLiveLeaves}
            disabled={loading}
            variant="outline"
            className="rounded-xl text-xs font-bold gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync DB Applications
          </Button>
        </div>
      </div>

      <div className="relative w-full sm:w-80">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
        <input
          type="text"
          placeholder="Search employee, leave type, or reason..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 text-xs font-medium border border-zinc-300 dark:border-zinc-700 rounded-xl bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
        />
      </div>

      <div className="overflow-x-auto border border-zinc-200/80 dark:border-zinc-800 rounded-2xl">
        <table className="w-full text-left font-medium text-xs">
          <thead className="bg-zinc-50/80 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
            <tr>
              <th className="py-3.5 px-4 w-10">
                <input
                  type="checkbox"
                  checked={selectedRequests.length === leaveRequests.length && leaveRequests.length > 0}
                  onChange={handleSelectAll}
                  className="rounded border-zinc-300 text-[#94cb3d] focus:ring-[#94cb3d]"
                />
              </th>
              <th className="py-3.5 px-4">Employee</th>
              <th className="py-3.5 px-4">Leave Category</th>
              <th className="py-3.5 px-4">From Date</th>
              <th className="py-3.5 px-4">To Date</th>
              <th className="py-3.5 px-4">Duration</th>
              <th className="py-3.5 px-4">Reason / Purpose</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:border-zinc-800">
            {loading ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-xs text-zinc-400">
                  Loading leave applications...
                </td>
              </tr>
            ) : filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-xs text-zinc-400 font-medium">
                  No leave applications found.
                </td>
              </tr>
            ) : (
              filteredRequests.map((request) => (
                <tr key={request.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <input
                      type="checkbox"
                      checked={selectedRequests.includes(request.id)}
                      onChange={() => handleSelectRequest(request.id)}
                      className="rounded border-zinc-300 text-[#94cb3d] focus:ring-[#94cb3d]"
                    />
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">{request.employee}</p>
                    <p className="text-[10px] text-zinc-500 font-mono">{request.employeeId || '—'}</p>
                  </td>

                  <td className="py-3.5 px-4">
                    <Badge variant="secondary" className="text-[10px] font-semibold">
                      {request.leaveType}
                    </Badge>
                  </td>

                  <td className="py-3.5 px-4 font-mono text-zinc-600 dark:text-zinc-400">{request.from}</td>
                  <td className="py-3.5 px-4 font-mono text-zinc-600 dark:text-zinc-400">{request.to}</td>
                  <td className="py-3.5 px-4 font-extrabold text-zinc-900 dark:text-zinc-100">{request.days} Day(s)</td>
                  <td className="py-3.5 px-4 text-zinc-600 dark:text-zinc-400 max-w-xs truncate">{request.reason}</td>

                  <td className="py-3.5 px-4">
                    <Badge
                      variant={
                        request.status === 'approved'
                          ? 'success'
                          : request.status === 'rejected'
                          ? 'destructive'
                          : 'brand'
                      }
                      className="text-[10px] font-bold"
                    >
                      {request.status.toUpperCase()}
                    </Badge>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => onLeaveRequestClick(request)}
                        className="h-8 px-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 flex items-center gap-1 text-xs font-bold transition-all"
                        title="View Details"
                      >
                        <Eye className="h-3.5 w-3.5 text-blue-500" />
                        <span>View</span>
                      </button>

                      {request.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApprove(request.id)}
                            className="h-8 w-8 rounded-xl bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white border border-emerald-500/20 flex items-center justify-center transition-all shadow-sm"
                            title="Approve Request"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleReject(request.id)}
                            className="h-8 w-8 rounded-xl bg-red-500/10 text-red-600 hover:bg-red-500 hover:text-white border border-red-500/20 flex items-center justify-center transition-all shadow-sm"
                            title="Reject Request"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
