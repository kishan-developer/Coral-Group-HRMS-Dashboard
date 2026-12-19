'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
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
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import ReportsFilters from './components/ReportsFilters';
import ReportsSummaryCards from './components/ReportsSummaryCards';
import ReportsTable, { type GeneratedReportRow } from './components/ReportsTable';
import WorkforceAnalytics from './components/WorkforceAnalytics';
import AttendanceAnalytics from './components/AttendanceAnalytics';
import PayrollAnalytics from './components/PayrollAnalytics';
import LeaveAnalytics from './components/LeaveAnalytics';
import CustomReportBuilder from './components/CustomReportBuilder';
import ScheduledReports from './components/ScheduledReports';
import AuditLogs, { type AuditLogRow } from './components/AuditLogs';
import QuickReports from './components/QuickReports';
import axiosInstance from '@/lib/axiosInstance';

export type ReportCategoryTab = 'overview' | 'workforce' | 'attendance' | 'payroll' | 'leave' | 'scheduled' | 'audit';

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<ReportCategoryTab>('overview');
  const [showCustomBuilder, setShowCustomBuilder] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [payrollReport, setPayrollReport] = useState<any[]>([]);
  const [attendanceReport, setAttendanceReport] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);

  useEffect(() => {
    const fetchAllReportsData = async () => {
      const [empRes, deptRes, leaveRes, payrollRes, attRes, logsRes] = await Promise.allSettled([
        axiosInstance.get('/employees'),
        axiosInstance.get('/departments'),
        axiosInstance.get('/leaves'),
        axiosInstance.get('/payroll/report'),
        axiosInstance.get('/reports/attendance'),
        axiosInstance.get('/access-control/logs', { params: { page: 1, limit: 50 } }),
      ]);

      if (empRes.status === 'fulfilled') {
        const raw = Array.isArray(empRes.value.data?.data)
          ? empRes.value.data.data
          : Array.isArray(empRes.value.data?.data?.employees)
            ? empRes.value.data.data.employees
            : [];
        setEmployees(raw);
      }
      if (deptRes.status === 'fulfilled') {
        const raw = Array.isArray(deptRes.value.data?.data) ? deptRes.value.data.data : [];
        setDepartments(raw.map((d: any) => d.name).filter(Boolean));
      }
      if (leaveRes.status === 'fulfilled') {
        const raw = Array.isArray(leaveRes.value.data?.data?.items)
          ? leaveRes.value.data.data.items
          : Array.isArray(leaveRes.value.data?.data)
            ? leaveRes.value.data.data
            : [];
        setLeaves(raw);
      }
      if (payrollRes.status === 'fulfilled') {
        const raw = Array.isArray(payrollRes.value.data?.data) ? payrollRes.value.data.data : [];
        setPayrollReport(raw);
      }
      if (attRes.status === 'fulfilled') {
        const raw = Array.isArray(attRes.value.data?.data) ? attRes.value.data.data : [];
        setAttendanceReport(raw);
      }
      if (logsRes.status === 'fulfilled') {
        const raw = Array.isArray(logsRes.value.data?.data?.logs)
          ? logsRes.value.data.data.logs
          : Array.isArray(logsRes.value.data?.data)
            ? logsRes.value.data.data
            : [];
        setAuditLogs(
          raw.map((l: any) => ({
            user: l.userName || l.userId || 'System',
            action: l.action || 'Activity',
            report: l.description || l.module || l.entityType || '-',
            date: l.createdAt ? new Date(l.createdAt).toLocaleString() : '-',
          }))
        );
      }
    };

    fetchAllReportsData();
  }, []);

  const showToast = (message: string, type: 'success' | 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // Summary calculations
  const totalEmployees = employees.length;
  const activeEmployees = employees.filter(
    (e) => e.isActive !== false && String(e.employeeStatus || '').toLowerCase() !== 'inactive'
  ).length;
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const newEmployees = employees.filter(
    (e) => e.createdAt && new Date(e.createdAt).getTime() >= thirtyDaysAgo
  ).length;
  const payrollExpense = employees.reduce((acc, e) => acc + Number(e.salary || 0), 0);

  // Workforce distribution
  const departmentDistribution = useMemo(() => {
    if (employees.length === 0) return [];
    const counts = new Map<string, number>();
    employees.forEach((e) => {
      const dept = typeof e.department === 'object' ? e.department?.name || 'Unassigned' : e.department || 'Unassigned';
      counts.set(dept, (counts.get(dept) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([label, count]) => ({
      label,
      count,
      percentage: Math.round((count / employees.length) * 100),
    }));
  }, [employees]);

  const genderDistribution = useMemo(() => {
    if (employees.length === 0) return [];
    const counts = new Map<string, number>();
    employees.forEach((e) => {
      const g = e.gender ? String(e.gender).charAt(0).toUpperCase() + String(e.gender).slice(1) : 'Unspecified';
      counts.set(g, (counts.get(g) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([label, count]) => ({
      label,
      count,
      percentage: Math.round((count / employees.length) * 100),
    }));
  }, [employees]);

  // Attendance breakdown from payrollReport / attendanceReport
  const attendanceStats = useMemo(() => {
    const src = attendanceReport.length > 0 ? attendanceReport : payrollReport;
    const present = src.reduce((a, r) => a + Number(r.daysPresent || (r.status === 'Present' ? 1 : 0)), 0);
    const absent = src.reduce((a, r) => a + Number(r.daysAbsent || (r.status === 'Absent' ? 1 : 0)), 0);
    const late = src.reduce((a, r) => a + Number(r.daysLate || (r.status === 'Late' ? 1 : 0)), 0);
    const leave = src.reduce((a, r) => a + Number(r.daysOnLeave || r.daysLeave || (r.status === 'Leave' ? 1 : 0)), 0);
    const total = present + absent + late + leave;
    if (total === 0) return { presentPct: 0, absentPct: 0, latePct: 0, leavePct: 0 };
    return {
      presentPct: (present / total) * 100,
      absentPct: (absent / total) * 100,
      latePct: (late / total) * 100,
      leavePct: (leave / total) * 100,
    };
  }, [attendanceReport, payrollReport]);

  // Leave analytics
  const leaveTypes = useMemo(() => {
    if (leaves.length === 0) return [];
    const counts = new Map<string, number>();
    leaves.forEach((l) => {
      const t = l.leaveType || l.type || 'Leave';
      counts.set(t, (counts.get(t) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([name, count]) => ({
      name,
      count,
      percentage: Math.round((count / leaves.length) * 100),
    }));
  }, [leaves]);

  // Payroll analytics per department
  const departmentPayrollCosts = useMemo(() => {
    const map = new Map<string, number>();
    employees.forEach((e) => {
      const dept = typeof e.department === 'object' ? e.department?.name || 'Unassigned' : e.department || 'Unassigned';
      map.set(dept, (map.get(dept) || 0) + Number(e.salary || 0));
    });
    const total = Array.from(map.values()).reduce((a, b) => a + b, 0);
    if (total === 0) return [];
    return Array.from(map.entries()).map(([name, amount]) => ({
      name,
      amount,
      pct: Math.round((amount / total) * 100),
    }));
  }, [employees]);

  const employeeOptions = useMemo(
    () =>
      employees.map((e) => ({
        id: e._id || e.id || '',
        name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.email || 'Unknown',
      })),
    [employees]
  );

  const generatedReports: GeneratedReportRow[] = useMemo(() => {
    const list: GeneratedReportRow[] = [];
    if (payrollReport.length > 0) {
      list.push({
        id: 'payroll-report',
        name: `Payroll Summary (${payrollReport.length} records)`,
        category: 'Payroll',
        generatedBy: 'System',
        date: new Date().toISOString().split('T')[0],
        format: 'CSV',
      });
    }
    if (attendanceReport.length > 0) {
      list.push({
        id: 'attendance-report',
        name: `Attendance Report (${attendanceReport.length} records)`,
        category: 'Attendance',
        generatedBy: 'System',
        date: new Date().toISOString().split('T')[0],
        format: 'CSV',
      });
    }
    if (leaves.length > 0) {
      list.push({
        id: 'leave-report',
        name: `Leave Summary (${leaves.length} requests)`,
        category: 'Leave',
        generatedBy: 'System',
        date: new Date().toISOString().split('T')[0],
        format: 'CSV',
      });
    }
    return list.filter((r) => {
      const matchesType = !selectedType || r.category.toLowerCase().includes(selectedType.toLowerCase());
      const matchesSearch = !searchQuery || r.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [payrollReport, attendanceReport, leaves, selectedType, searchQuery]);

  const handleGenerateReport = () => setShowCustomBuilder(true);
  const handleExport = async (format: string) => {
    try {
      await axiosInstance.get('/payroll/export');
      showToast(`Exported report data (${format})`, 'success');
    } catch {
      showToast(`Export requested (${format})`, 'info');
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-[#94cb3d]' : 'bg-zinc-800'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight">
              Reports & Analytics Command Center
            </h1>
            <Badge variant="brand">Master Reporting Engine</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Payroll (INR), Attendance, Leave Balances, and Audit Trails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleGenerateReport}
            className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium"
            size="sm"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Generate Custom Report
          </Button>
          <Button
            onClick={() => handleExport('Excel')}
            variant="outline"
            size="sm"
            className="rounded-lg text-xs font-medium border-zinc-200 dark:border-zinc-800"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 mr-1 text-emerald-600" />
            Excel
          </Button>
          <Button
            onClick={() => handleExport('PDF')}
            variant="outline"
            size="sm"
            className="rounded-lg text-xs font-medium border-zinc-200 dark:border-zinc-800"
          >
            <FileText className="h-3.5 w-3.5 mr-1 text-red-600" />
            PDF
          </Button>
          <Button
            onClick={() => handleExport('CSV')}
            variant="outline"
            size="sm"
            className="rounded-lg text-xs font-medium border-zinc-200 dark:border-zinc-800"
          >
            <FileDown className="h-3.5 w-3.5 mr-1 text-blue-600" />
            CSV
          </Button>
        </div>
      </div>

      {/* Category Tabs Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { id: 'overview', label: 'Overview & Master Reports', icon: BarChart3 },
          { id: 'workforce', label: 'Workforce Analytics', icon: Users },
          { id: 'attendance', label: 'Attendance & Punch Reports', icon: Clock },
          { id: 'payroll', label: 'Payroll & Taxes (INR)', icon: DollarSign },
          { id: 'leave', label: 'Leave & Balance Summary', icon: Calendar },
          { id: 'scheduled', label: 'Scheduled Automations', icon: Calendar },
          { id: 'audit', label: 'Security & Audit Logs', icon: ShieldCheck },
        ].map((cat) => {
          const Icon = cat.icon;
          const isActive = activeTab === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id as ReportCategoryTab)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-150 border ${
                isActive
                  ? 'bg-[#94cb3d] text-white border-[#94cb3d] shadow-sm'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview & Master Reports */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200/80 dark:border-zinc-800 p-4 shadow-sm">
            <ReportsFilters
              departments={departments}
              employees={employeeOptions}
              selectedDepartment={selectedDepartment}
              onDepartmentChange={setSelectedDepartment}
              selectedEmployee={selectedEmployee}
              onEmployeeChange={setSelectedEmployee}
              selectedType={selectedType}
              onTypeChange={setSelectedType}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />
          </div>
          <ReportsSummaryCards
            totalEmployees={totalEmployees}
            attendanceRate={attendanceStats.presentPct}
            payrollExpense={payrollExpense}
            leaveRequests={leaves.length}
            newEmployees={newEmployees}
            activeEmployees={activeEmployees}
          />
          <QuickReports />
          <Card className="rounded-lg">
            <CardContent className="p-6">
              <ReportsTable reports={generatedReports} />
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'workforce' && (
        <div className="space-y-6">
          <WorkforceAnalytics
            departmentDistribution={departmentDistribution}
            genderDistribution={genderDistribution}
          />
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <AttendanceAnalytics {...attendanceStats} />
        </div>
      )}

      {activeTab === 'payroll' && (
        <div className="space-y-6">
          <PayrollAnalytics
            grossPct={payrollExpense > 0 ? 100 : 0}
            netPct={payrollExpense > 0 ? 100 : 0}
            totalDeductions={0}
            departmentCosts={departmentPayrollCosts}
          />
        </div>
      )}

      {activeTab === 'leave' && (
        <div className="space-y-6">
          <LeaveAnalytics leaveTypes={leaveTypes} />
        </div>
      )}

      {activeTab === 'scheduled' && (
        <div className="space-y-6">
          <ScheduledReports scheduledReports={[]} />
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="space-y-6">
          <AuditLogs auditLogs={auditLogs} />
        </div>
      )}

      {showCustomBuilder && <CustomReportBuilder onClose={() => setShowCustomBuilder(false)} />}
    </div>
  );
}
