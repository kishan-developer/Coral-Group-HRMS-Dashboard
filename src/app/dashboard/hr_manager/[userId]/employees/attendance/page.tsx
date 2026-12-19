'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Download } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import LeaveSummaryWidgets from './components/LeaveSummaryWidgets';
import LeaveFilters from './components/LeaveFilters';
import LeaveTable from './components/LeaveTable';
import EmployeeLeaveBalance from './components/EmployeeLeaveBalance';
import ManualLeaveEntryModal from './components/ManualLeaveEntryModal';

export default function Page() {
  const [searchTerm, setSearchTerm] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [status, setStatus] = useState('');
  const [leaveType, setLeaveType] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [balanceRange, setBalanceRange] = useState('');
  const [isManualEntryOpen, setIsManualEntryOpen] = useState(false);

  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [employeeBalances, setEmployeeBalances] = useState<any[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; name: string; employeeId: string }>>([]);

  const loadData = useCallback(async () => {
    try {
      const [leavesRes, balancesRes, usersRes] = await Promise.allSettled([
        axiosInstance.get('/leaves'),
        axiosInstance.get('/leaves/balances'),
        axiosInstance.get('/users', { params: { limit: 100 } }),
      ]);

      const usersRaw =
        usersRes.status === 'fulfilled'
          ? usersRes.value.data?.data?.users ||
            usersRes.value.data?.data?.items ||
            (Array.isArray(usersRes.value.data?.data) ? usersRes.value.data.data : [])
          : [];

      const userById: Record<string, any> = {};
      const mappedEmps = usersRaw.map((u: any) => {
        const id = String(u._id || u.id);
        const name = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.name || u.email || 'Employee';
        userById[id] = { ...u, fullName: name };
        return { id, name, employeeId: u.employeeId || id.slice(-6).toUpperCase() };
      });
      setEmployees(mappedEmps);

      const leavesRaw =
        leavesRes.status === 'fulfilled'
          ? leavesRes.value.data?.data?.leaves ||
            leavesRes.value.data?.data?.items ||
            (Array.isArray(leavesRes.value.data?.data) ? leavesRes.value.data.data : [])
          : [];

      setLeaveRequests(
        leavesRaw.map((l: any) => {
          const empObj = typeof l.employeeId === 'object' && l.employeeId ? l.employeeId : userById[String(l.employeeId)] || {};
          const empName =
            empObj.fullName ||
            `${empObj.firstName || ''} ${empObj.lastName || ''}`.trim() ||
            l.employeeName ||
            'Employee';
          const lt = String(l.leaveType || '').toLowerCase();
          const normalizedType: 'CL' | 'PL' = lt.includes('privilege') || lt === 'pl' ? 'PL' : 'CL';
          const st = String(l.status || 'pending').toLowerCase();
          const normalizedStatus: 'approved' | 'pending' | 'rejected' =
            st === 'approved' ? 'approved' : st === 'rejected' ? 'rejected' : 'pending';
          return {
            id: String(l._id || l.id),
            employeeName: empName,
            employeeId: empObj.employeeId || String(l.employeeId?._id || l.employeeId || ''),
            department: empObj.department || l.department || 'General',
            date: l.fromDate ? new Date(l.fromDate).toISOString().split('T')[0] : '',
            leaveType: normalizedType,
            duration: l.isHalfDay ? ('Half Day' as const) : ('Full Day' as const),
            reason: l.reason || '',
            approvedBy: l.approvedBy?.name || l.approvedByName || undefined,
            hasDocument: Boolean(l.attachment || l.documentUrl),
            documentUrl: l.attachment || l.documentUrl || undefined,
            status: normalizedStatus,
          };
        })
      );

      const balancesRaw =
        balancesRes.status === 'fulfilled'
          ? balancesRes.value.data?.data?.balances ||
            (Array.isArray(balancesRes.value.data?.data) ? balancesRes.value.data.data : [])
          : [];

      setEmployeeBalances(
        balancesRaw.map((b: any, idx: number) => {
          const empObj = typeof b.employeeId === 'object' && b.employeeId ? b.employeeId : userById[String(b.employeeId || b.userId)] || {};
          const clTotal = Number(b.casualLeave?.total ?? b.clTotal ?? 0);
          const clUsed = Number(b.casualLeave?.used ?? b.clUsed ?? 0);
          const plTotal = Number(b.privilegeLeave?.total ?? b.plTotal ?? 0);
          const plUsed = Number(b.privilegeLeave?.used ?? b.plUsed ?? 0);
          return {
            id: String(b._id || b.id || idx),
            name:
              empObj.fullName ||
              `${empObj.firstName || ''} ${empObj.lastName || ''}`.trim() ||
              b.employeeName ||
              'Employee',
            employeeId: empObj.employeeId || b.empCode || '—',
            department: empObj.department || b.department || 'General',
            clTotal,
            clUsed,
            clRemaining: Number(b.casualLeave?.remaining ?? b.clRemaining ?? Math.max(0, clTotal - clUsed)),
            plTotal,
            plUsed,
            plRemaining: Number(b.privilegeLeave?.remaining ?? b.plRemaining ?? Math.max(0, plTotal - plUsed)),
            monthlyAccrual: Number(b.monthlyAccrual ?? 1.25),
          };
        })
      );
    } catch (err) {
      console.error('Error loading employee attendance CL/PL data:', err);
      setLeaveRequests([]);
      setEmployeeBalances([]);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredRequests = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return leaveRequests.filter((r) => {
      if (q && !r.employeeName.toLowerCase().includes(q) && !r.employeeId.toLowerCase().includes(q)) return false;
      if (department && r.department.toLowerCase() !== department.toLowerCase()) return false;
      if (status && r.status !== status) return false;
      if (leaveType && r.leaveType !== leaveType) return false;
      return true;
    });
  }, [leaveRequests, searchTerm, department, status, leaveType]);

  const summary = useMemo(() => {
    return employeeBalances.reduce(
      (acc, b) => ({
        clTotal: acc.clTotal + b.clTotal,
        clUsed: acc.clUsed + b.clUsed,
        clRemaining: acc.clRemaining + b.clRemaining,
        plTotal: acc.plTotal + b.plTotal,
        plUsed: acc.plUsed + b.plUsed,
        plRemaining: acc.plRemaining + b.plRemaining,
      }),
      { clTotal: 0, clUsed: 0, clRemaining: 0, plTotal: 0, plUsed: 0, plRemaining: 0 }
    );
  }, [employeeBalances]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setDepartment('');
    setDesignation('');
    setStatus('');
    setLeaveType('');
    setDateRange('');
    setBalanceRange('');
  };

  const handleApprove = async (id: string) => {
    try {
      await axiosInstance.put(`/leaves/${id}/approve`, { managerNotes: 'Approved by HR' });
      await loadData();
    } catch (err) {
      console.error('Failed to approve leave:', err);
    }
  };

  const handleReject = async (id: string, reason: string) => {
    try {
      await axiosInstance.put(`/leaves/${id}/reject`, { rejectionReason: reason || 'Rejected by HR' });
      await loadData();
    } catch (err) {
      console.error('Failed to reject leave:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to cancel this leave request?')) return;
    try {
      await axiosInstance.post(`/leaves/${id}/cancel`);
      await loadData();
    } catch (err) {
      console.error('Failed to cancel leave:', err);
    }
  };

  const handleManualEntrySubmit = async (data: any) => {
    try {
      await axiosInstance.post('/leaves', {
        employeeId: data.employeeId,
        leaveType: data.leaveType === 'PL' ? 'Privilege Leave' : 'Casual Leave',
        fromDate: data.date || data.fromDate,
        toDate: data.toDate || data.date || data.fromDate,
        reason: data.reason || 'Manual entry by HR',
      });
      await loadData();
    } catch (err) {
      console.error('Failed to create leave entry:', err);
    } finally {
      setIsManualEntryOpen(false);
    }
  };

  const handleExportReport = () => {
    const headers = ['Employee', 'Employee ID', 'Department', 'Date', 'Type', 'Duration', 'Reason', 'Status'];
    const csv = [
      headers.join(','),
      ...filteredRequests.map((r) =>
        [r.employeeName, r.employeeId, r.department, r.date, r.leaveType, r.duration, r.reason, r.status]
          .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'employee-cl-pl-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Employee Attendance – CL & PL</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage casual and privilege leave requests</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportReport}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            Export Report
          </button>
          <button
            onClick={() => setIsManualEntryOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Manual Entry
          </button>
        </div>
      </div>

      <LeaveSummaryWidgets {...summary} />

      <div className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
          <LeaveFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            department={department}
            onDepartmentChange={setDepartment}
            designation={designation}
            onDesignationChange={setDesignation}
            status={status}
            onStatusChange={setStatus}
            leaveType={leaveType}
            onLeaveTypeChange={setLeaveType}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            balanceRange={balanceRange}
            onBalanceRangeChange={setBalanceRange}
            onClearFilters={handleClearFilters}
          />
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
          <LeaveTable
            leaveRequests={filteredRequests}
            onView={() => {}}
            onEdit={() => {}}
            onApprove={handleApprove}
            onReject={handleReject}
            onDelete={handleDelete}
          />
        </div>

        <EmployeeLeaveBalance employeeBalances={employeeBalances} />
      </div>

      <ManualLeaveEntryModal
        isOpen={isManualEntryOpen}
        onClose={() => setIsManualEntryOpen(false)}
        onSubmit={handleManualEntrySubmit}
        employees={employees}
      />
    </div>
  );
}
