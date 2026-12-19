'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import LeaveFilters from './components/LeaveFilters';
import LeaveSummaryCards from './components/LeaveSummaryCards';
import LeaveRequestsTable, { LeaveRequestItem } from './components/LeaveRequestsTable';
import LeaveCalendarView from './components/LeaveCalendarView';
import LeaveStatistics from './components/LeaveStatistics';
import EmployeeLeaveBalance from './components/EmployeeLeaveBalance';
import LeavePolicyManagement from './components/LeavePolicyManagement';
import EmployeesCurrentlyOnLeave from './components/EmployeesCurrentlyOnLeave';
import LeaveApprovalPanel from './components/LeaveApprovalPanel';
import HolidayManagement from './components/HolidayManagement';
import LeaveExportReports from './components/LeaveExportReports';

export default function Page() {
  const [dateRange, setDateRange] = useState('month');
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedLeaveType, setSelectedLeaveType] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedLeaveRequest, setSelectedLeaveRequest] = useState<any>(null);
  const [isApprovalPanelOpen, setIsApprovalPanelOpen] = useState(false);

  const [leaves, setLeaves] = useState<LeaveRequestItem[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [leavesRes, usersRes, holidaysRes] = await Promise.allSettled([
        axiosInstance.get('/leaves'),
        axiosInstance.get('/users', { params: { limit: 100 } }),
        axiosInstance.get('/leaves/holidays'),
      ]);

      const usersRaw =
        usersRes.status === 'fulfilled'
          ? usersRes.value.data?.data?.users ||
          usersRes.value.data?.data?.items ||
          (Array.isArray(usersRes.value.data?.data) ? usersRes.value.data.data : [])
          : [];
      setUsers(usersRaw);

      const userMap: Record<string, any> = {};
      usersRaw.forEach((u: any) => {
        userMap[String(u._id || u.id)] = u;
      });

      const leavesRaw =
        leavesRes.status === 'fulfilled'
          ? leavesRes.value.data?.data?.leaves ||
          leavesRes.value.data?.data?.items ||
          (Array.isArray(leavesRes.value.data?.data) ? leavesRes.value.data.data : [])
          : [];

      const mappedLeaves: LeaveRequestItem[] = leavesRaw.map((l: any, idx: number) => {
        const empObj =
          typeof l.employeeId === 'object' && l.employeeId
            ? l.employeeId
            : userMap[String(l.employeeId)] || {};
        const name =
          `${empObj.firstName || ''} ${empObj.lastName || ''}`.trim() ||
          empObj.name ||
          l.employeeName ||
          'Employee';
        const fromStr = l.fromDate || l.startDate
          ? new Date(l.fromDate || l.startDate).toISOString().split('T')[0]
          : '';
        const toStr = l.toDate || l.endDate
          ? new Date(l.toDate || l.endDate).toISOString().split('T')[0]
          : fromStr;
        const st = String(l.status || 'pending').toLowerCase();
        const normalizedStatus: 'pending' | 'approved' | 'rejected' =
          st === 'approved' ? 'approved' : st === 'rejected' ? 'rejected' : 'pending';
        return {
          id: String(l._id || l.id || idx),
          rawId: String(l._id || l.id || ''),
          employee: name,
          employeeId: empObj.employeeId || String(empObj._id || l.employeeId || ''),
          department: empObj.department || l.department || 'General',
          designation: empObj.designation || empObj.role || 'Staff',
          branch: empObj.branch || empObj.workLocation || '',
          leaveType: l.leaveType || 'Casual Leave',
          from: fromStr,
          to: toStr,
          days:
            l.totalDays ||
            l.days ||
            (fromStr && toStr
              ? Math.max(1, Math.round((new Date(toStr).getTime() - new Date(fromStr).getTime()) / 86400000) + 1)
              : 1),
          reason: l.reason || '',
          status: normalizedStatus,
          rejectionReason: l.rejectionReason || l.managerNotes,
          attachment: l.attachment || l.documentUrl,
        };
      });
      setLeaves(mappedLeaves);

      const holidaysRaw =
        holidaysRes.status === 'fulfilled'
          ? holidaysRes.value.data?.data?.holidays ||
          (Array.isArray(holidaysRes.value.data?.data) ? holidaysRes.value.data.data : [])
          : [];
      setHolidays(holidaysRaw);
    } catch (err) {
      console.error('Error loading leave dashboard:', err);
      setLeaves([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const filteredLeaves = useMemo(() => {
    return leaves.filter((l) => {
      if (selectedEmployee && l.employee !== selectedEmployee) return false;
      if (selectedDepartment && (l.department || '').toLowerCase() !== selectedDepartment.toLowerCase()) return false;
      if (selectedLeaveType && !l.leaveType.toLowerCase().includes(selectedLeaveType.toLowerCase())) return false;
      if (selectedStatus && l.status !== selectedStatus) return false;
      if (selectedBranch && (l.branch || '').toLowerCase() !== selectedBranch.toLowerCase()) return false;
      return true;
    });
  }, [leaves, selectedEmployee, selectedDepartment, selectedLeaveType, selectedStatus, selectedBranch]);

  const summaryCounts = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const onLeaveToday = leaves.filter((l) => {
      if (l.status !== 'approved' || !l.from || !l.to) return false;
      const s = new Date(l.from);
      const e = new Date(l.to);
      return s <= todayEnd && e >= today;
    });

    return {
      totalStaff: users.length,
      totalRequests: leaves.length,
      pending: leaves.filter((l) => l.status === 'pending').length,
      approved: leaves.filter((l) => l.status === 'approved').length,
      rejected: leaves.filter((l) => l.status === 'rejected').length,
      onLeaveTodayList: onLeaveToday,
    };
  }, [leaves, users]);

  const employeeOptions = useMemo(
    () =>
      users.map((u: any) => ({
        id: String(u._id || u.id),
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.name || u.email || 'Employee',
      })),
    [users]
  );

  const departmentOptions = useMemo(
    () => Array.from(new Set(users.map((u: any) => u.department).filter(Boolean))).sort() as string[],
    [users]
  );

  const branchOptions = useMemo(
    () => Array.from(new Set(users.map((u: any) => u.branch || u.workLocation).filter(Boolean))).sort() as string[],
    [users]
  );

  const handleLeaveRequestClick = (request: any) => {
    setSelectedLeaveRequest(request);
    setIsApprovalPanelOpen(true);
  };

  return (
    <div className="space-y-8 font-sans text-zinc-900 dark:text-zinc-100 pb-12">
      <div className="relative overflow-hidden bg-gradient-to-r from-zinc-900 via-zinc-850 to-zinc-900 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 p-6 md:p-8 rounded-2xl border border-zinc-800 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-[#94cb3d]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -bottom-16 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#94cb3d]/20 border border-[#94cb3d]/40 text-[#94cb3d] text-xs font-bold tracking-wide uppercase">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>CL & PL Rules Engine Active</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                {summaryCounts.pending} Pending Approvals
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Leave & Absence Management Command Center
            </h1>
            <p className="text-xs md:text-sm text-zinc-300 font-normal leading-relaxed">
              Manage employee Casual Leave (CL) & Privilege Leave (PL) quotas, enforce the 6-month probation rule, trigger monthly auto-accrual, and process absence conversions.
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
          Leave Telemetry & Filter Controls
        </h2>
        <LeaveExportReports />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-4 shadow-sm">
        <LeaveFilters
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          selectedEmployee={selectedEmployee}
          onEmployeeChange={setSelectedEmployee}
          selectedDepartment={selectedDepartment}
          onDepartmentChange={setSelectedDepartment}
          selectedLeaveType={selectedLeaveType}
          onLeaveTypeChange={setSelectedLeaveType}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          selectedBranch={selectedBranch}
          onBranchChange={setSelectedBranch}
          employees={employeeOptions}
          departments={departmentOptions}
          branches={branchOptions}
        />
      </div>

      <LeaveSummaryCards
        totalStaff={summaryCounts.totalStaff}
        totalRequests={summaryCounts.totalRequests}
        pending={summaryCounts.pending}
        approved={summaryCounts.approved}
        rejected={summaryCounts.rejected}
        onLeaveToday={summaryCounts.onLeaveTodayList.length}
      />

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm">
        <LeaveRequestsTable
          requests={filteredLeaves}
          loading={loading}
          onRefresh={fetchAll}
          onLeaveRequestClick={handleLeaveRequestClick}
        />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm">
        <EmployeeLeaveBalance />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm">
        <LeaveCalendarView leaves={leaves} holidays={holidays} />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm">
        <EmployeesCurrentlyOnLeave
          employeesOnLeave={summaryCounts.onLeaveTodayList.map((l) => ({
            id: String(l.id),
            name: String(l.employee || 'Employee'),
            department: String(l.department || 'General'),
            leaveType: String(l.leaveType || 'Leave'),
            returnDate: String(l.to || '—'),
          }))}
          onEmployeeClick={(emp) => {
            const matched = summaryCounts.onLeaveTodayList.find((l) => String(l.id) === String(emp.id));
            if (matched) handleLeaveRequestClick(matched);
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm">
          <LeaveStatistics leaves={leaves} />
        </div>
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm">
          <HolidayManagement />
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm">
        <LeavePolicyManagement />
      </div>

      <LeaveApprovalPanel
        leaveRequest={selectedLeaveRequest}
        isOpen={isApprovalPanelOpen}
        onClose={() => { setIsApprovalPanelOpen(false); setSelectedLeaveRequest(null); }}
        onActionComplete={fetchAll}
      />
    </div>
  );
}
