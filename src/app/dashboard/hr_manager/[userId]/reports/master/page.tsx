'use client';

import { useEffect, useState, useMemo } from 'react';
import { Plus, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import MasterReportsFilters from './components/MasterReportsFilters';
import MasterSummaryCards from './components/MasterSummaryCards';
import MasterReportCategories from './components/MasterReportCategories';
import MasterReportsGrid, { type MasterGridItem } from './components/MasterReportsGrid';
import EmployeeMasterReport from './components/EmployeeMasterReport';
import DepartmentMasterReport, { type DepartmentMasterRow } from './components/DepartmentMasterReport';
import DesignationMasterReport, { type DesignationMasterRow } from './components/DesignationMasterReport';
import ShiftMasterReport, { type ShiftMasterRow } from './components/ShiftMasterReport';
import LeaveMasterReport, { type LeaveMasterRow } from './components/LeaveMasterReport';
import PayrollMasterReport, { type PayrollMasterStructureRow } from './components/PayrollMasterReport';
import MasterDataAuditReport, { type MasterAuditRow } from './components/MasterDataAuditReport';
import DataIntegrityReport, { type IntegrityIssue } from './components/DataIntegrityReport';
import ScheduledMasterReports from './components/ScheduledMasterReports';
import ReportTemplates from './components/ReportTemplates';
import axiosInstance from '@/lib/axiosInstance';

export default function Page() {
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  const [employees, setEmployees] = useState<any[]>([]);
  const [departmentsRaw, setDepartmentsRaw] = useState<any[]>([]);
  const [shiftsRaw, setShiftsRaw] = useState<any[]>([]);
  const [rolesRaw, setRolesRaw] = useState<any[]>([]);
  const [leavesRaw, setLeavesRaw] = useState<any[]>([]);
  const [salaryStructuresRaw, setSalaryStructuresRaw] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<MasterAuditRow[]>([]);

  const fetchMasterData = async () => {
    const [empRes, deptRes, shiftRes, roleRes, leaveRes, structRes, logsRes] = await Promise.allSettled([
      axiosInstance.get('/employees'),
      axiosInstance.get('/departments'),
      axiosInstance.get('/shifts'),
      axiosInstance.get('/roles'),
      axiosInstance.get('/leaves'),
      axiosInstance.get('/payroll/salary/components'),
      axiosInstance.get('/access-control/logs', { params: { page: 1, limit: 25 } }),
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
      setDepartmentsRaw(Array.isArray(deptRes.value.data?.data) ? deptRes.value.data.data : []);
    }
    if (shiftRes.status === 'fulfilled') {
      setShiftsRaw(Array.isArray(shiftRes.value.data?.data) ? shiftRes.value.data.data : []);
    }
    if (roleRes.status === 'fulfilled') {
      const raw = Array.isArray(roleRes.value.data?.data?.roles)
        ? roleRes.value.data.data.roles
        : Array.isArray(roleRes.value.data?.data)
          ? roleRes.value.data.data
          : [];
      setRolesRaw(raw);
    }
    if (leaveRes.status === 'fulfilled') {
      const raw = Array.isArray(leaveRes.value.data?.data?.items)
        ? leaveRes.value.data.data.items
        : Array.isArray(leaveRes.value.data?.data)
          ? leaveRes.value.data.data
          : [];
      setLeavesRaw(raw);
    }
    if (structRes.status === 'fulfilled') {
      setSalaryStructuresRaw(Array.isArray(structRes.value.data?.data) ? structRes.value.data.data : []);
    }
    if (logsRes.status === 'fulfilled') {
      const raw = Array.isArray(logsRes.value.data?.data?.logs)
        ? logsRes.value.data.data.logs
        : Array.isArray(logsRes.value.data?.data)
          ? logsRes.value.data.data
          : [];
      setAuditLogs(
        raw.map((l: any) => ({
          module: l.module || l.entityType || 'System',
          action: l.action || 'Updated',
          user: l.userName || l.userId || 'System',
          date: l.createdAt ? new Date(l.createdAt).toLocaleDateString() : '-',
        }))
      );
    }
  };

  useEffect(() => {
    fetchMasterData();
  }, []);

  const departmentRows: DepartmentMasterRow[] = useMemo(() => {
    return departmentsRaw.map((d: any) => {
      const deptId = String(d._id || d.id || '');
      const count = employees.filter(
        (e) =>
          String(e.departmentId || '') === deptId ||
          (typeof e.department === 'string' && e.department === d.name) ||
          (typeof e.department === 'object' && e.department?.name === d.name)
      ).length;
      const headObj = typeof d.headId === 'object' ? d.headId : null;
      const headName = headObj
        ? `${headObj.firstName || ''} ${headObj.lastName || ''}`.trim()
        : d.headName || '-';
      return {
        code: d.code || String(d._id || '').slice(-6).toUpperCase(),
        name: d.name || '-',
        head: headName,
        employees: count,
      };
    });
  }, [departmentsRaw, employees]);

  const designationRows: DesignationMasterRow[] = useMemo(() => {
    const map = new Map<string, { department: string; count: number }>();
    employees.forEach((e) => {
      const desig = typeof e.designation === 'object' ? e.designation?.name : e.designation;
      if (!desig) return;
      const dept = typeof e.department === 'object' ? e.department?.name || 'Unassigned' : e.department || 'Unassigned';
      const key = `${desig}__${dept}`;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { department: dept, count: 1 });
      }
    });
    return Array.from(map.entries()).map(([key, val]) => ({
      name: key.split('__')[0],
      department: val.department,
      employees: val.count,
    }));
  }, [employees]);

  const shiftRows: ShiftMasterRow[] = useMemo(() => {
    return shiftsRaw.map((s: any) => {
      const shiftId = String(s._id || s.id || '');
      const count = employees.filter((e) => String(e.shiftId || '') === shiftId).length;
      return {
        name: s.name || '-',
        startTime: s.startTime || '-',
        endTime: s.endTime || '-',
        employees: count,
      };
    });
  }, [shiftsRaw, employees]);

  const leaveRows: LeaveMasterRow[] = useMemo(() => {
    const uniqueTypes = Array.from(new Set(leavesRaw.map((l: any) => l.leaveType || l.type).filter(Boolean)));
    return uniqueTypes.map((name) => ({
      name: String(name),
      annualLimit: 0,
      paid: !String(name).toLowerCase().includes('unpaid'),
      active: true,
    }));
  }, [leavesRaw]);

  const structureRows: PayrollMasterStructureRow[] = useMemo(() => {
    return salaryStructuresRaw.map((s: any) => ({
      name: s.structureName || s.name || '-',
      assignedEmployees: Number(s.assignedEmployees || 0),
      status: s.status || 'Active',
    }));
  }, [salaryStructuresRaw]);

  const gridReports: MasterGridItem[] = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return [
      { id: 'employees', name: 'Employee Master', module: 'Employee', records: employees.length, lastUpdated: today },
      { id: 'departments', name: 'Department Master', module: 'Organization', records: departmentsRaw.length, lastUpdated: today },
      { id: 'shifts', name: 'Shift Master', module: 'Attendance', records: shiftsRaw.length, lastUpdated: today },
      { id: 'leaves', name: 'Leave Type Master', module: 'Leave', records: leaveRows.length, lastUpdated: today },
      { id: 'structures', name: 'Salary Structure Master', module: 'Payroll', records: salaryStructuresRaw.length, lastUpdated: today },
      { id: 'roles', name: 'Role Master', module: 'User & Role', records: rolesRaw.length, lastUpdated: today },
    ];
  }, [employees.length, departmentsRaw.length, shiftsRaw.length, leaveRows.length, salaryStructuresRaw.length, rolesRaw.length]);

  const integrityIssues: IntegrityIssue[] = useMemo(() => {
    const issues: IntegrityIssue[] = [];
    const missingHead = departmentsRaw.filter((d) => !d.headId && !d.headName).length;
    if (missingHead > 0) {
      issues.push({ name: 'Missing Department Head', count: `${missingHead} Departments`, severity: 'warning' });
    }
    const missingManager = employees.filter((e) => !e.reportingManagerId).length;
    if (missingManager > 0) {
      issues.push({ name: 'Employees Without Manager', count: `${missingManager} Employees`, severity: 'warning' });
    }
    const missingDept = employees.filter((e) => !e.department && !e.departmentId).length;
    if (missingDept > 0) {
      issues.push({ name: 'Employees Without Department', count: `${missingDept} Employees`, severity: 'error' });
    }
    return issues;
  }, [departmentsRaw, employees]);

  const handleExport = async () => {
    try {
      await axiosInstance.get('/payroll/export');
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Master Reports</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Centralized reporting for all master records in the HRMS system</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={fetchMasterData}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Refresh Reports
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <FileText className="h-4 w-4" />
            Export PDF
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Printer className="h-4 w-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        <MasterReportsFilters
          departments={departmentsRaw.map((d: any) => d.name).filter(Boolean)}
          selectedDepartment={selectedDepartment}
          onDepartmentChange={setSelectedDepartment}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
        />
      </div>

      {/* Summary Cards */}
      <MasterSummaryCards
        totalEmployees={employees.length}
        totalDepartments={departmentsRaw.length}
        totalDesignations={designationRows.length}
        totalShifts={shiftsRaw.length}
        totalLeaveTypes={leaveRows.length}
        totalSalaryStructures={salaryStructuresRaw.length}
      />

      {/* Report Categories */}
      <MasterReportCategories />

      {/* Master Reports Grid */}
      <MasterReportsGrid reports={gridReports} />

      {/* Detailed Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <EmployeeMasterReport />
        <DepartmentMasterReport departments={departmentRows} />
        <DesignationMasterReport designations={designationRows} />
        <ShiftMasterReport shifts={shiftRows} />
        <LeaveMasterReport leaveTypes={leaveRows} />
        <PayrollMasterReport structures={structureRows} />
      </div>

      {/* Audit & Integrity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MasterDataAuditReport auditLogs={auditLogs} />
        <DataIntegrityReport issues={integrityIssues} />
      </div>

      {/* Scheduled Reports */}
      <ScheduledMasterReports />

      {/* Report Templates */}
      <ReportTemplates />
    </div>
  );
}
