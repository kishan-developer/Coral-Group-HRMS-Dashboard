'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Download, Users } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import LeaveSummaryWidgets from './components/LeaveSummaryWidgets';
import LeaveFilters from './components/LeaveFilters';
import LeaveRequestsTable from './components/LeaveRequestsTable';
import LeaveRequestDetailsModal from './components/LeaveRequestDetailsModal';
import AddLeaveEntryModal from './components/AddLeaveEntryModal';
import EmployeeLeaveBalancePanel from './components/EmployeeLeaveBalancePanel';

export default function Page() {
  const [searchTerm, setSearchTerm] = useState('');
  const [leaveType, setLeaveType] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [status, setStatus] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [duration, setDuration] = useState('');
  const [isAddEntryOpen, setIsAddEntryOpen] = useState(false);
  const [isBalancePanelOpen, setIsBalancePanelOpen] = useState(false);
  const [selectedLeaveRequest, setSelectedLeaveRequest] = useState<any>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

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
      const empChoices = usersRaw.map((u: any) => {
        const id = String(u._id || u.id);
        const name = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.name || u.email || 'Employee';
        userById[id] = { ...u, fullName: name };
        return { id, name, employeeId: u.employeeId || id.slice(-6).toUpperCase() };
      });
      setEmployees(empChoices);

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
          const rawType = String(l.leaveType || 'CL').toLowerCase();
          const mappedType = rawType.includes('privilege')
            ? 'PL'
            : rawType.includes('sick')
            ? 'SL'
            : rawType.includes('maternity')
            ? 'Maternity'
            : rawType.includes('lwp') || rawType.includes('unpaid')
            ? 'LWP'
            : 'CL';
          const rawStatus = String(l.status || 'pending').toLowerCase();
          const mappedStatus =
            rawStatus === 'approved' ? 'approved' : rawStatus === 'rejected' ? 'rejected' : 'pending';
          const startDate = l.fromDate ? new Date(l.fromDate).toISOString().split('T')[0] : '';
          const endDate = l.toDate ? new Date(l.toDate).toISOString().split('T')[0] : startDate;
          const days =
            l.totalDays ||
            l.days ||
            (startDate && endDate
              ? Math.max(1, Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400000) + 1)
              : 1);

          return {
            id: String(l._id || l.id),
            employeeName: empName,
            employeeId: empObj.employeeId || String(l.employeeId?._id || l.employeeId || ''),
            department: empObj.department || l.department || 'General',
            designation: empObj.designation || empObj.role || 'Staff',
            leaveType: mappedType,
            startDate,
            endDate,
            duration: days,
            reason: l.reason || '',
            hasDocument: Boolean(l.attachment || l.documentUrl),
            documentUrl: l.attachment || l.documentUrl,
            status: mappedStatus,
            approvedBy: l.approvedBy?.name || l.approvedByName,
            actionDate: l.updatedAt ? new Date(l.updatedAt).toISOString().split('T')[0] : undefined,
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
          const clAllowed = Number(b.casualLeave?.total ?? b.clTotal ?? 0);
          const clUsed = Number(b.casualLeave?.used ?? b.clUsed ?? 0);
          const plAllowed = Number(b.privilegeLeave?.total ?? b.plTotal ?? 0);
          const plUsed = Number(b.privilegeLeave?.used ?? b.plUsed ?? 0);
          const slAllowed = Number(b.sickLeave?.total ?? b.slTotal ?? 0);
          const slUsed = Number(b.sickLeave?.used ?? b.slUsed ?? 0);
          return {
            id: String(b._id || b.id || idx),
            name:
              empObj.fullName ||
              `${empObj.firstName || ''} ${empObj.lastName || ''}`.trim() ||
              b.employeeName ||
              'Employee',
            employeeId: empObj.employeeId || '—',
            department: empObj.department || 'General',
            cl: { allowed: clAllowed, used: clUsed, remaining: Math.max(0, clAllowed - clUsed) },
            pl: { allowed: plAllowed, used: plUsed, remaining: Math.max(0, plAllowed - plUsed), monthlyAccrual: 1.25 },
            sl: { allowed: slAllowed, used: slUsed, remaining: Math.max(0, slAllowed - slUsed) },
          };
        })
      );
    } catch (err) {
      console.error('Error loading employee leave management data:', err);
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
      if (leaveType && r.leaveType !== leaveType) return false;
      if (department && r.department.toLowerCase() !== department.toLowerCase()) return false;
      if (designation && !r.designation.toLowerCase().includes(designation.toLowerCase())) return false;
      if (status && r.status !== status) return false;
      return true;
    });
  }, [leaveRequests, searchTerm, leaveType, department, designation, status]);

  const summary = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const inSevenDays = new Date(today);
    inSevenDays.setDate(today.getDate() + 7);
    let todayOnLeave = 0;
    let upcoming = 0;
    leaveRequests.forEach((r) => {
      if (r.status === 'approved' && r.startDate && r.endDate) {
        const s = new Date(r.startDate);
        const e = new Date(r.endDate);
        if (s <= today && e >= today) todayOnLeave += 1;
        else if (s > today && s <= inSevenDays) upcoming += 1;
      }
    });
    return {
      total: leaveRequests.length,
      pending: leaveRequests.filter((r) => r.status === 'pending').length,
      approved: leaveRequests.filter((r) => r.status === 'approved').length,
      rejected: leaveRequests.filter((r) => r.status === 'rejected').length,
      todayOnLeave,
      upcoming,
    };
  }, [leaveRequests]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setLeaveType('');
    setDepartment('');
    setDesignation('');
    setStatus('');
    setDateRange('');
    setDuration('');
  };

  const handleView = (id: string) => {
    const request = leaveRequests.find((r) => r.id === id);
    if (request) {
      setSelectedLeaveRequest(request);
      setIsDetailsModalOpen(true);
    }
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

  const handleAddEntrySubmit = async (data: any) => {
    try {
      const ltMap: Record<string, string> = {
        CL: 'Casual Leave',
        PL: 'Privilege Leave',
        SL: 'Sick Leave',
      };
      await axiosInstance.post('/leaves', {
        employeeId: data.employeeId,
        leaveType: ltMap[data.leaveType] || 'Casual Leave',
        fromDate: data.startDate || data.fromDate,
        toDate: data.endDate || data.toDate || data.startDate,
        reason: data.reason || 'Added by HR',
      });
      await loadData();
    } catch (err) {
      console.error('Failed to add leave entry:', err);
    } finally {
      setIsAddEntryOpen(false);
    }
  };

  const handleExportReport = () => {
    const headers = ['Employee', 'Employee ID', 'Department', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status'];
    const csv = [
      headers.join(','),
      ...filteredRequests.map((r) =>
        [r.employeeName, r.employeeId, r.department, r.leaveType, r.startDate, r.endDate, r.duration, r.status]
          .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'employee-leave-management.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Employee Leave Management</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage all leave requests and balances</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsBalancePanelOpen(true)}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Users className="h-4 w-4" />
            View Balances
          </button>
          <button
            onClick={handleExportReport}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          <button
            onClick={() => setIsAddEntryOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Leave Entry
          </button>
        </div>
      </div>

      <LeaveSummaryWidgets {...summary} />

      <div className="space-y-6">
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
          <LeaveFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            leaveType={leaveType}
            onLeaveTypeChange={setLeaveType}
            department={department}
            onDepartmentChange={setDepartment}
            designation={designation}
            onDesignationChange={setDesignation}
            status={status}
            onStatusChange={setStatus}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            duration={duration}
            onDurationChange={setDuration}
            onClearFilters={handleClearFilters}
          />
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
          <LeaveRequestsTable
            leaveRequests={filteredRequests}
            onView={handleView}
            onEdit={() => {}}
            onApprove={handleApprove}
            onReject={handleReject}
            onDelete={handleDelete}
          />
        </div>
      </div>

      <AddLeaveEntryModal
        isOpen={isAddEntryOpen}
        onClose={() => setIsAddEntryOpen(false)}
        onSubmit={handleAddEntrySubmit}
        employees={employees}
      />

      <LeaveRequestDetailsModal
        leaveRequest={selectedLeaveRequest}
        isOpen={isDetailsModalOpen}
        onClose={() => { setIsDetailsModalOpen(false); setSelectedLeaveRequest(null); }}
        onApprove={handleApprove}
        onReject={handleReject}
        onEdit={() => {}}
        onDelete={handleDelete}
      />

      <EmployeeLeaveBalancePanel
        isOpen={isBalancePanelOpen}
        onClose={() => setIsBalancePanelOpen(false)}
        employeeBalances={employeeBalances}
      />
    </div>
  );
}
