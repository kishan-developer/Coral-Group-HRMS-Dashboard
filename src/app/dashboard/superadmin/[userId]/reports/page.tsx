'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Calendar,
  FileSpreadsheet,
  FileText,
  FileDown,
  BarChart3,
  CheckCircle2,
  Clock,
  DollarSign,
  Users,
  ShieldCheck,
  Search,
  Download,
  TrendingUp,
  Building2,
  RefreshCw,
  X,
  Activity,
  SlidersHorizontal,
  AlertCircle,
  PieChart as PieChartIcon,
  UserPlus,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

export type ReportCategoryTab =
  | 'overview'
  | 'workforce'
  | 'attendance'
  | 'payroll'
  | 'leave'
  | 'scheduled'
  | 'audit';

interface ReportItem {
  id: string;
  name: string;
  category: string;
  generatedBy: string;
  date: string;
  format: 'PDF' | 'Excel' | 'CSV';
  status: 'Ready' | 'Generating' | 'Scheduled';
  size: string;
  department?: string;
}

interface DeptBreakdown {
  name: string;
  count: number;
  pct: number;
  color: string;
}

interface AuditEntry {
  id: string;
  time: string;
  user: string;
  action: string;
  ip: string;
  status: string;
}

const DEPT_COLORS = ['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-teal-500', 'bg-indigo-500'];

export default function SuperAdminReportsCenter() {
  const [activeTab, setActiveTab] = useState<ReportCategoryTab>('overview');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedFormat, setSelectedFormat] = useState('All');
  const [dateRange, setDateRange] = useState('This Month');

  // Real API-backed state
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);

  // KPI & Analytics State
  const [totalWorkforce, setTotalWorkforce] = useState(0);
  const [newHiresCount, setNewHiresCount] = useState(0);
  const [deptBreakdown, setDeptBreakdown] = useState<DeptBreakdown[]>([]);
  const [genderStats, setGenderStats] = useState({ male: 0, female: 0, other: 0 });
  const [contractStats, setContractStats] = useState({ fullTime: 0, other: 0 });

  const [attendanceStats, setAttendanceStats] = useState({
    totalEmployees: 0,
    present: 0,
    late: 0,
    activeNow: 0,
    rate: 0,
  });

  const [payrollStats, setPayrollStats] = useState({
    grossSalary: 0,
    deductions: 0,
    netSalary: 0,
  });

  const [leaveStats, setLeaveStats] = useState({
    totalRequests: 0,
    pendingCount: 0,
    avgBalance: 0,
  });

  const showToast = (message: string, type: 'success' | 'info' | 'warning') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchReportAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [
        attReportRes,
        leaveReportRes,
        perfReportRes,
        employeesRes,
        liveAttRes,
        payrollRes,
        leavesRes,
        leaveBalRes,
        deptsRes,
        logsRes,
      ] = await Promise.allSettled([
        axiosInstance.get('/reports/attendance'),
        axiosInstance.get('/reports/leave'),
        axiosInstance.get('/reports/performance'),
        axiosInstance.get('/employees'),
        axiosInstance.get('/attendance/live-overview'),
        axiosInstance.get('/payroll/summary'),
        axiosInstance.get('/leaves'),
        axiosInstance.get('/leaves/balances'),
        axiosInstance.get('/departments'),
        axiosInstance.get('/access-control/logs', { params: { limit: 25 } }),
      ]);

      // Combine real report records returned by /reports/*
      const combinedReports: ReportItem[] = [];
      const pushReports = (res: PromiseSettledResult<any>, category: string) => {
        if (res.status === 'fulfilled' && Array.isArray(res.value.data?.data)) {
          res.value.data.data.forEach((item: any, idx: number) => {
            combinedReports.push({
              id: String(item._id || item.id || `${category}-${idx}`),
              name: item.name || item.title || `${category} Report`,
              category,
              generatedBy: item.generatedBy || 'System',
              date: item.createdAt ? new Date(item.createdAt).toLocaleString() : '—',
              format: item.format || 'CSV',
              status: item.status || 'Ready',
              size: item.size || '—',
              department: item.department || 'All',
            });
          });
        }
      };
      pushReports(attReportRes, 'Attendance');
      pushReports(leaveReportRes, 'Leave');
      pushReports(perfReportRes, 'Performance');
      setReports(combinedReports);

      // Employees & Workforce Analytics
      if (employeesRes.status === 'fulfilled' && Array.isArray(employeesRes.value.data?.data)) {
        const emps = employeesRes.value.data.data;
        const total = emps.length;
        setTotalWorkforce(total);

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        setNewHiresCount(
          emps.filter((e: any) => e.createdAt && new Date(e.createdAt) >= startOfMonth).length
        );

        const deptMap = new Map<string, number>();
        let male = 0;
        let female = 0;
        let other = 0;
        let fullTime = 0;
        let otherContract = 0;

        emps.forEach((e: any) => {
          const dept = e.department || 'Unassigned';
          deptMap.set(dept, (deptMap.get(dept) || 0) + 1);

          const g = String(e.gender || '').toLowerCase();
          if (g === 'male') male++;
          else if (g === 'female') female++;
          else if (g) other++;

          const et = String(e.employmentType || '').toLowerCase();
          if (et === 'full-time' || !et) fullTime++;
          else otherContract++;
        });

        const breakdown: DeptBreakdown[] = Array.from(deptMap.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([name, count], idx) => ({
            name,
            count,
            pct: total > 0 ? Math.round((count / total) * 100) : 0,
            color: DEPT_COLORS[idx % DEPT_COLORS.length],
          }));

        setDeptBreakdown(breakdown);
        setGenderStats({ male, female, other });
        setContractStats({ fullTime, other: otherContract });
      } else {
        setTotalWorkforce(0);
        setNewHiresCount(0);
        setDeptBreakdown([]);
        setGenderStats({ male: 0, female: 0, other: 0 });
        setContractStats({ fullTime: 0, other: 0 });
      }

      // Live Attendance Overview
      if (liveAttRes.status === 'fulfilled' && liveAttRes.value.data?.data?.summary) {
        const s = liveAttRes.value.data.data.summary;
        const totalEmp = Number(s.totalEmployees || 0);
        const present = Number(s.totalPresent || 0);
        setAttendanceStats({
          totalEmployees: totalEmp,
          present,
          late: Number(s.lateComers || 0),
          activeNow: Number(s.activeNow || 0),
          rate: totalEmp > 0 ? Number(((present / totalEmp) * 100).toFixed(1)) : 0,
        });
      } else {
        setAttendanceStats({ totalEmployees: 0, present: 0, late: 0, activeNow: 0, rate: 0 });
      }

      // Payroll Summary
      if (payrollRes.status === 'fulfilled' && payrollRes.value.data?.data) {
        const p = payrollRes.value.data.data;
        const gross = Number(p.totalGrossSalary ?? p.totalGross ?? p.totalPayroll ?? 0);
        const deductions = Number(p.totalDeductions ?? 0);
        const net = Number(p.totalNetSalary ?? p.totalNet ?? Math.max(0, gross - deductions));
        setPayrollStats({ grossSalary: gross, deductions, netSalary: net });
      } else {
        setPayrollStats({ grossSalary: 0, deductions: 0, netSalary: 0 });
      }

      // Leave Summary & Balances
      let totalReq = 0;
      let pendingReq = 0;
      if (leavesRes.status === 'fulfilled' && Array.isArray(leavesRes.value.data?.data)) {
        const list = leavesRes.value.data.data;
        totalReq = list.length;
        pendingReq = list.filter((l: any) => String(l.status || '').toLowerCase() === 'pending').length;
      }
      let avgBal = 0;
      if (leaveBalRes.status === 'fulfilled' && Array.isArray(leaveBalRes.value.data?.data)) {
        const bals = leaveBalRes.value.data.data;
        if (bals.length > 0) {
          const sumBal = bals.reduce((acc: number, b: any) => {
            const cl = Number(b.casualLeave?.remaining ?? b.casualLeave ?? 0);
            const pl = Number(b.privilegeLeave?.remaining ?? b.earnedLeave?.remaining ?? b.privilegeLeave ?? 0);
            const sl = Number(b.sickLeave?.remaining ?? b.sickLeave ?? 0);
            return acc + cl + pl + sl;
          }, 0);
          avgBal = Number((sumBal / bals.length).toFixed(1));
        }
      }
      setLeaveStats({ totalRequests: totalReq, pendingCount: pendingReq, avgBalance: avgBal });

      // Departments
      if (deptsRes.status === 'fulfilled' && Array.isArray(deptsRes.value.data?.data)) {
        setDepartments(deptsRes.value.data.data.map((d: any) => d.name).filter(Boolean));
      } else {
        setDepartments([]);
      }

      // Audit Logs
      if (logsRes.status === 'fulfilled' && Array.isArray(logsRes.value.data?.data)) {
        setAuditLogs(
          logsRes.value.data.data.map((l: any) => ({
            id: String(l._id || l.id),
            time: l.createdAt ? new Date(l.createdAt).toLocaleString() : '—',
            user: l.userId || 'System',
            action: l.description || `${l.action || 'Event'} (${l.module || 'system'})`,
            ip: l.ipAddress || '—',
            status: String(l.status || 'success').toUpperCase(),
          }))
        );
      } else {
        setAuditLogs([]);
      }
    } catch (error) {
      console.error('Error loading report analytics:', error);
      setReports([]);
      setAuditLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReportAnalytics();
  }, [fetchReportAnalytics]);

  const handleExportCSV = () => {
    const headers = ['Metric', 'Value'];
    const rows = [
      ['Total Workforce', totalWorkforce],
      ['New Hires This Month', newHiresCount],
      ['Attendance Rate (%)', attendanceStats.rate],
      ['Present Today', attendanceStats.present],
      ['Late Arrivals', attendanceStats.late],
      ['Gross Payroll (INR)', payrollStats.grossSalary],
      ['Net Payroll (INR)', payrollStats.netSalary],
      ['Total Leave Requests', leaveStats.totalRequests],
      ['Pending Leave Requests', leaveStats.pendingCount],
    ];
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hrms-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Analytics summary exported to CSV', 'success');
  };

  // Filtered Reports List
  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesSearch =
        report.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        report.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        report.id.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDept =
        selectedDepartment === 'All' ||
        report.department === selectedDepartment ||
        report.department === 'All';

      const matchesFormat =
        selectedFormat === 'All' || report.format === selectedFormat;

      return matchesSearch && matchesDept && matchesFormat;
    });
  }, [reports, searchQuery, selectedDepartment, selectedFormat]);

  const genderTotal = genderStats.male + genderStats.female + genderStats.other;
  const malePct = genderTotal > 0 ? Math.round((genderStats.male / genderTotal) * 100) : 0;
  const femalePct = genderTotal > 0 ? Math.round((genderStats.female / genderTotal) * 100) : 0;
  const contractTotal = contractStats.fullTime + contractStats.other;
  const fullTimePct = contractTotal > 0 ? Math.round((contractStats.fullTime / contractTotal) * 100) : 0;
  const otherContractPct = contractTotal > 0 ? Math.round((contractStats.other / contractTotal) * 100) : 0;
  const auditSuccessRate =
    auditLogs.length > 0
      ? `${((auditLogs.filter((l) => l.status === 'SUCCESS').length / auditLogs.length) * 100).toFixed(1)}%`
      : '—';

  return (
    <div className="space-y-6 font-sans text-zinc-900 dark:text-zinc-100 pb-12">
      {/* Floating Toast Alert */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl text-white font-medium flex items-center gap-3 transition-all duration-300 transform translate-y-0 backdrop-blur-md border ${
            toast.type === 'success'
              ? 'bg-emerald-600/95 border-emerald-500 shadow-emerald-900/20'
              : toast.type === 'warning'
              ? 'bg-amber-600/95 border-amber-500 shadow-amber-900/20'
              : 'bg-zinc-900/95 border-zinc-700 shadow-zinc-900/40'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-white animate-pulse" />
          <span className="text-xs font-semibold tracking-wide">{toast.message}</span>
        </div>
      )}

      {/* Main Header Card */}
      <div className="relative overflow-hidden bg-gradient-to-r from-zinc-900 via-zinc-850 to-zinc-900 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 p-6 md:p-8 rounded-2xl border border-zinc-800 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-[#94cb3d]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-16 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#94cb3d]/20 border border-[#94cb3d]/40 text-[#94cb3d] text-xs font-bold tracking-wide uppercase">
                <Activity className="h-3.5 w-3.5" />
                <span>SuperAdmin Master Engine</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Live Sync Active
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Reports & Enterprise Analytics
            </h1>
            <p className="text-xs md:text-sm text-zinc-300 font-normal leading-relaxed">
              Consolidated intelligence suite across Payroll (INR), Biometric Attendance Logs, Leave Balances, Department Headcount, and Security Audit Trails.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={fetchReportAnalytics}
              disabled={loading}
              className="bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl text-xs px-4 py-2.5 border border-zinc-700 transition-all flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Data
            </Button>
            <Button
              onClick={handleExportCSV}
              className="bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs px-4 py-2.5 shadow-lg shadow-[#94cb3d]/20 transition-all flex items-center gap-2"
            >
              <FileDown className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Metric Summary Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Total Workforce
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {totalWorkforce}
            </h3>
            <div className="flex items-center gap-1 mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <span>{newHiresCount} added this month</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Attendance Rate
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {attendanceStats.rate}%
            </h3>
            <div className="flex items-center gap-1 mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <span>{attendanceStats.present} / {attendanceStats.totalEmployees} present</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Monthly Payroll
            </span>
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              ₹{payrollStats.netSalary.toLocaleString('en-IN')}
            </h3>
            <div className="flex items-center gap-1 mt-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              <span>Net disbursal</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Leave Requests
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
              <Calendar className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {leaveStats.totalRequests}
            </h3>
            <div className="flex items-center gap-1 mt-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
              <span>{leaveStats.pendingCount} pending</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              New Onboarded
            </span>
            <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 group-hover:scale-110 transition-transform">
              <UserPlus className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {newHiresCount}
            </h3>
            <div className="flex items-center gap-1 mt-1 text-[11px] font-semibold text-teal-600 dark:text-teal-400">
              <span>This month</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-4 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-200 group">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Audit Compliance
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {auditSuccessRate}
            </h3>
            <div className="flex items-center gap-1 mt-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
              <span>{auditLogs.length} audit records</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none border-b border-zinc-200 dark:border-zinc-800">
        {[
          { id: 'overview', label: 'Overview & Master Reports', icon: BarChart3, count: reports.length },
          { id: 'workforce', label: 'Workforce Analytics', icon: Users, badge: 'Demographics' },
          { id: 'attendance', label: 'Attendance & GPS Logs', icon: Clock, badge: 'Realtime' },
          { id: 'payroll', label: 'Payroll & Taxes (INR)', icon: DollarSign, badge: 'Statutory' },
          { id: 'leave', label: 'Leave & Balance Summary', icon: Calendar },
          { id: 'scheduled', label: 'Scheduled Automations', icon: RefreshCw, count: 0 },
          { id: 'audit', label: 'Security & Audit Logs', icon: ShieldCheck, count: auditLogs.length },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ReportCategoryTab)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold tracking-wide transition-all border-b-2 whitespace-nowrap ${
                isActive
                  ? 'border-[#94cb3d] text-[#94cb3d] bg-[#94cb3d]/5 rounded-t-xl'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100/60 dark:hover:bg-zinc-850 rounded-t-xl'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-[#94cb3d]' : 'text-zinc-400'}`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                    isActive ? 'bg-[#94cb3d] text-zinc-950' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
              {tab.badge && tab.count === undefined && (
                <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview & Master Reports Table */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Advanced Filter Toolbar */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#94cb3d]" />
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
                  Filter & Search Reports
                </span>
              </div>
              {(searchQuery || selectedDepartment !== 'All' || selectedFormat !== 'All') && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDepartment('All');
                    setSelectedFormat('All');
                  }}
                  className="text-xs font-semibold text-red-500 hover:text-red-600 flex items-center gap-1"
                >
                  <X className="h-3.5 w-3.5" />
                  Reset Filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
              <div className="relative md:col-span-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search report title, ID, or category..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
                />
              </div>

              <div>
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
                >
                  <option value="All">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={selectedFormat}
                  onChange={(e) => setSelectedFormat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
                >
                  <option value="All">All Formats</option>
                  <option value="PDF">PDF Document</option>
                  <option value="Excel">Excel Spreadsheet</option>
                  <option value="CSV">CSV Raw Data</option>
                </select>
              </div>

              <div>
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
                >
                  <option value="This Month">This Month</option>
                  <option value="Last Month">Last Month</option>
                  <option value="Year-to-Date">Year-to-Date</option>
                </select>
              </div>
            </div>
          </div>

          {/* Master Reports Data Table */}
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Generated Enterprise Master Reports
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Showing {filteredReports.length} of {reports.length} reports
                </p>
              </div>
              <Badge variant="outline" className="text-xs font-bold border-[#94cb3d] text-[#94cb3d] bg-[#94cb3d]/10">
                {filteredReports.length} Reports Ready
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-medium border-collapse">
                <thead className="bg-zinc-50 dark:bg-zinc-950/80 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-6">Report ID & Title</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Generated By</th>
                    <th className="py-3.5 px-4">Generated Date</th>
                    <th className="py-3.5 px-4">Format & Size</th>
                    <th className="py-3.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-zinc-500">
                        Loading report records...
                      </td>
                    </tr>
                  ) : filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-zinc-500 dark:text-zinc-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <AlertCircle className="h-8 w-8 text-zinc-400" />
                          <p className="font-semibold">No generated reports found</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((report) => (
                      <tr key={report.id} className="hover:bg-zinc-50/80 dark:hover:bg-zinc-850/60 transition-colors">
                        <td className="py-4 px-6">
                          <div className="flex flex-col">
                            <span className="font-bold text-zinc-900 dark:text-zinc-100">{report.name}</span>
                            <span className="text-[10px] font-mono text-zinc-400 mt-0.5">
                              ID: {report.id} • Dept: {report.department}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700">
                            {report.category}
                          </span>
                        </td>
                        <td className="py-4 px-4 font-semibold text-zinc-700 dark:text-zinc-300">{report.generatedBy}</td>
                        <td className="py-4 px-4 text-zinc-500 whitespace-nowrap">{report.date}</td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                            {report.format}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {report.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Workforce Analytics */}
      {activeTab === 'workforce' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <PieChartIcon className="h-4 w-4 text-blue-500" />
                Department Headcount Breakdown
              </h3>
              <Badge variant="outline">{totalWorkforce} Employees</Badge>
            </div>
            {deptBreakdown.length === 0 ? (
              <p className="text-xs text-zinc-500 py-8 text-center">No employee department data found</p>
            ) : (
              <div className="space-y-3 pt-2">
                {deptBreakdown.map((item) => (
                  <div key={item.name} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-zinc-700 dark:text-zinc-300">{item.name}</span>
                      <span className="text-zinc-500">{item.count} Employees ({item.pct}%)</span>
                    </div>
                    <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2.5 rounded-full overflow-hidden">
                      <div className={`${item.color} h-full rounded-full transition-all duration-500`} style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Users className="h-4 w-4 text-teal-500" />
                Employment Type & Gender Ratios
              </h3>
              <Badge variant="outline">Live Ratio</Badge>
            </div>

            <div className="space-y-4 pt-2">
              <div>
                <p className="text-xs font-semibold text-zinc-500 mb-2">Gender Demographics</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-zinc-100 dark:bg-zinc-800 h-3 rounded-full overflow-hidden flex">
                    <div className="bg-teal-500 h-full" style={{ width: `${malePct}%` }} />
                    <div className="bg-pink-500 h-full" style={{ width: `${femalePct}%` }} />
                  </div>
                </div>
                <div className="flex justify-between text-xs font-bold mt-1.5 text-zinc-600 dark:text-zinc-400">
                  <span className="text-teal-600 dark:text-teal-400">Male: {malePct}% ({genderStats.male})</span>
                  <span className="text-pink-600 dark:text-pink-400">Female: {femalePct}% ({genderStats.female})</span>
                </div>
              </div>

              <div className="border-t border-zinc-100 dark:border-zinc-800 pt-3">
                <p className="text-xs font-semibold text-zinc-500 mb-2">Contract Distribution</p>
                <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                  <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <p className="text-zinc-500 text-[10px]">Full-Time Permanent</p>
                    <p className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 mt-1">
                      {contractStats.fullTime} ({fullTimePct}%)
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                    <p className="text-zinc-500 text-[10px]">Part-Time / Contract / Intern</p>
                    <p className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 mt-1">
                      {contractStats.other} ({otherContractPct}%)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Attendance Analytics */}
      {activeTab === 'attendance' && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-500" />
                Real-Time Attendance & Biometric GPS Punch Audit
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">Live Attendance Rate: {attendanceStats.rate}%</p>
            </div>
            <Button
              size="sm"
              onClick={fetchReportAnalytics}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Refresh Attendance
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300">
              <p className="text-xs font-semibold uppercase tracking-wider">Present Today</p>
              <h4 className="text-3xl font-black mt-2">
                {attendanceStats.present} / {attendanceStats.totalEmployees}
              </h4>
              <p className="text-xs mt-1">{attendanceStats.rate}% Attendance Score</p>
            </div>

            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300">
              <p className="text-xs font-semibold uppercase tracking-wider">Late Arrivals</p>
              <h4 className="text-3xl font-black mt-2">{attendanceStats.late} Employees</h4>
              <p className="text-xs mt-1">Flagged today</p>
            </div>

            <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300">
              <p className="text-xs font-semibold uppercase tracking-wider">Currently Checked In</p>
              <h4 className="text-3xl font-black mt-2">{attendanceStats.activeNow} Active</h4>
              <p className="text-xs mt-1">Live active punches</p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Payroll & Taxes (INR) */}
      {activeTab === 'payroll' && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-purple-500" />
                Indian Payroll & Statutory Deductions Ledger (INR)
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Total Net Disbursal: ₹{payrollStats.netSalary.toLocaleString('en-IN')}
              </p>
            </div>
            <Badge variant="outline" className="border-purple-500 text-purple-600 dark:text-purple-400 bg-purple-500/10 font-bold">
              Live Payroll Summary
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs font-semibold text-zinc-500">Gross Salary Expense</p>
              <p className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 mt-1">
                ₹{payrollStats.grossSalary.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs font-semibold text-zinc-500">PF + ESIC + Statutory Deductions</p>
              <p className="text-2xl font-extrabold text-red-600 dark:text-red-400 mt-1">
                ₹{payrollStats.deductions.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <p className="text-xs font-semibold text-zinc-500">Net Salary Bank Disbursal</p>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                ₹{payrollStats.netSalary.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Leave Summary */}
      {activeTab === 'leave' && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Calendar className="h-4 w-4 text-amber-500" />
            Enterprise Leave Balances & Approval Queue
          </h3>
          <p className="text-xs text-zinc-500">
            Privilege Leave (PL), Casual Leave (CL), Sick Leave (SL), and balance overview from database.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <span className="text-xs font-semibold text-zinc-500">Total Leave Requests</span>
              <p className="text-2xl font-black text-zinc-900 dark:text-zinc-100 mt-1">
                {leaveStats.totalRequests}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <span className="text-xs font-semibold text-zinc-500">Pending Approval</span>
              <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                {leaveStats.pendingCount} Requests
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <span className="text-xs font-semibold text-zinc-500">Average Balance / Emp</span>
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {leaveStats.avgBalance} Days
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Scheduled Automations */}
      {activeTab === 'scheduled' && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-blue-500" />
              Automated Email & PDF Report Delivery Schedules
            </h3>
          </div>

          <div className="py-12 text-center text-sm text-zinc-500">
            No scheduled report automations configured yet
          </div>
        </div>
      )}

      {/* Tab 7: Security & Audit Logs */}
      {activeTab === 'audit' && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-indigo-500" />
            Security & Audit Activity Logs
          </h3>
          {auditLogs.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-500">No audit logs found</div>
          ) : (
            <div className="space-y-2 font-mono text-xs">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="text-zinc-500">{log.time}</span>
                  <span className="font-bold text-zinc-800 dark:text-zinc-200">
                    {log.user}: {log.action}
                  </span>
                  <span className="text-zinc-400">IP: {log.ip}</span>
                  <span className={log.status === 'SUCCESS' ? 'text-emerald-500 font-bold' : 'text-red-500 font-bold'}>
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
