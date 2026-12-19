'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, X, FileSpreadsheet, RefreshCw } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import LeaveRequestsFilters, { LeaveRequestFilterState } from './components/LeaveRequestsFilters';
import LeaveRequestsSummaryCards from './components/LeaveRequestsSummaryCards';
import LeaveRequestsStatusTabs from './components/LeaveRequestsStatusTabs';
import LeaveRequestsTable, { LeaveRequestRow } from './components/LeaveRequestsTable';
import LeaveRequestDetailDrawer from './components/LeaveRequestDetailDrawer';

const DEFAULT_FILTERS: LeaveRequestFilterState = {
  search: '',
  department: '',
  leaveType: '',
};

export default function Page() {
  const [requests, setRequests] = useState<LeaveRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [filters, setFilters] = useState<LeaveRequestFilterState>(DEFAULT_FILTERS);
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequestRow | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/leaves');
      const raw = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data?.data?.leaves)
        ? res.data.data.leaves
        : [];
      const mapped: LeaveRequestRow[] = raw.map((item: any, idx: number) => {
        const empObj = item.employeeId && typeof item.employeeId === 'object' ? item.employeeId : item.userId;
        const employeeName =
          item.employeeName ||
          (empObj && typeof empObj === 'object'
            ? `${empObj.firstName || ''} ${empObj.lastName || ''}`.trim() || empObj.name || empObj.email
            : '') ||
          String(item.employeeId || 'Employee');
        const start = item.startDate || item.fromDate;
        const end = item.endDate || item.toDate;
        const applied = item.createdAt || item.appliedOn;
        return {
          id: String(item._id || item.id || idx),
          requestId: item.requestId || `LR-${String(item._id || idx).slice(-5).toUpperCase()}`,
          employee: employeeName,
          department:
            item.department ||
            (empObj && typeof empObj === 'object' ? empObj.department : '') ||
            'General',
          leaveType:
            (item.leaveTypeId && typeof item.leaveTypeId === 'object'
              ? item.leaveTypeId.name
              : null) ||
            item.leaveType ||
            'Leave',
          startDate: start ? new Date(start).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
          endDate: end ? new Date(end).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
          days: Number(item.numberOfDays ?? item.days ?? 1),
          appliedOn: applied ? new Date(applied).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—',
          appliedIso: applied || '',
          status: String(item.status || 'pending').toLowerCase(),
          reason: item.reason || '',
        };
      });
      setRequests(mapped);
    } catch (err) {
      console.error('Failed to load leave requests:', err);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaves();
  }, [fetchLeaves]);

  const counts = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return {
      total: requests.length,
      pending: requests.filter((r) => r.status === 'pending').length,
      approved: requests.filter((r) => r.status === 'approved').length,
      rejected: requests.filter((r) => r.status === 'rejected').length,
      cancelled: requests.filter((r) => r.status === 'cancelled').length,
      today: requests.filter((r) => r.appliedIso && r.appliedIso.slice(0, 10) === todayStr).length,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return requests.filter((r) => {
      if (selectedStatus !== 'all' && r.status !== selectedStatus) return false;
      if (filters.department && r.department !== filters.department) return false;
      if (filters.leaveType && r.leaveType !== filters.leaveType) return false;
      if (q && !r.employee.toLowerCase().includes(q) && !r.requestId.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [requests, selectedStatus, filters]);

  const departments = useMemo(
    () => Array.from(new Set(requests.map((r) => r.department).filter(Boolean))).sort(),
    [requests]
  );

  const leaveTypes = useMemo(
    () => Array.from(new Set(requests.map((r) => r.leaveType).filter(Boolean))).sort(),
    [requests]
  );

  const handleAction = async (ids: string[], action: 'approve' | 'reject') => {
    if (ids.length === 0) return;
    try {
      await Promise.allSettled(
        ids.map((id) =>
          axiosInstance.put(`/leaves/${id}/${action}`, {
            comments: action === 'approve' ? 'Approved by HR' : 'Rejected by HR',
          })
        )
      );
      setSelectedRequests([]);
      setIsDrawerOpen(false);
      setSelectedRequest(null);
      await fetchLeaves();
    } catch (err) {
      console.error(`Failed to ${action} leave request:`, err);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Request ID', 'Employee', 'Department', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status'];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [
      headers.join(','),
      ...filteredRequests.map((r) =>
        [r.requestId, r.employee, r.department, r.leaveType, r.startDate, r.endDate, r.days, r.status]
          .map(escape)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leave-requests-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Leave Requests</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Manage employee leave applications, approvals, and rejections
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedRequests.length > 0 && (
            <>
              <button
                onClick={() => handleAction(selectedRequests, 'approve')}
                className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-sm text-xs font-medium hover:bg-green-600 transition-colors cursor-pointer"
              >
                <Check className="h-4 w-4" />
                Approve Selected ({selectedRequests.length})
              </button>
              <button
                onClick={() => handleAction(selectedRequests, 'reject')}
                className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-sm text-xs font-medium hover:bg-red-600 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
                Reject Selected ({selectedRequests.length})
              </button>
            </>
          )}
          <button
            onClick={fetchLeaves}
            className="flex items-center gap-2 px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 rounded-sm text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 rounded-sm text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 rounded-sm border border-zinc-200 dark:border-zinc-800 p-4">
        <LeaveRequestsFilters
          value={filters}
          onChange={setFilters}
          onClear={() => setFilters(DEFAULT_FILTERS)}
          departments={departments}
          leaveTypes={leaveTypes}
        />
      </div>

      {/* Summary Cards */}
      <LeaveRequestsSummaryCards counts={counts} />

      {/* Status Tabs */}
      <LeaveRequestsStatusTabs
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        counts={counts}
      />

      {/* Leave Requests Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-sm border border-zinc-200 dark:border-zinc-800 p-6">
        <LeaveRequestsTable
          requests={filteredRequests}
          loading={loading}
          selectedRequests={selectedRequests}
          onSelectionChange={setSelectedRequests}
          onRequestClick={(req) => {
            setSelectedRequest(req);
            setIsDrawerOpen(true);
          }}
          onApprove={(id) => handleAction([id], 'approve')}
          onReject={(id) => handleAction([id], 'reject')}
        />
      </div>

      {/* Request Detail Drawer */}
      <LeaveRequestDetailDrawer
        request={selectedRequest}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedRequest(null);
        }}
        onApprove={(id) => handleAction([id], 'approve')}
        onReject={(id) => handleAction([id], 'reject')}
      />
    </div>
  );
}
