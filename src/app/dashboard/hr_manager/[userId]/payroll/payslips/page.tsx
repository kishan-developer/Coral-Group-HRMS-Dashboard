'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, FileSpreadsheet, FileText, Send } from 'lucide-react';
import PayslipFilters from './components/PayslipFilters';
import PayslipSummaryCards from './components/PayslipSummaryCards';
import PayslipsTable, { type PayslipItem } from './components/PayslipsTable';
import PayslipViewerDrawer from './components/PayslipViewerDrawer';
import BulkOperations from './components/BulkOperations';
import PayrollProcessingStatus from './components/PayrollProcessingStatus';
import PayslipDeliveryTracking from './components/PayslipDeliveryTracking';
import SalaryBreakdownChart from './components/SalaryBreakdownChart';
import DepartmentPayrollCost from './components/DepartmentPayrollCost';
import PayrollApprovalWorkflow from './components/PayrollApprovalWorkflow';
import axiosInstance from '@/lib/axiosInstance';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Page() {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [department, setDepartment] = useState('');
  const [employee, setEmployee] = useState('');
  const [status, setStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [payslips, setPayslips] = useState<PayslipItem[]>([]);
  const [employeesList, setEmployeesList] = useState<Array<{ id: string; employeeId: string; name: string; department: string }>>([]);
  const [departmentsList, setDepartmentsList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedPayslip, setSelectedPayslip] = useState<PayslipItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const fetchPayslipData = async () => {
    try {
      setLoading(true);
      const params: Record<string, any> = { pageSize: 100 };
      if (month) params.month = Number(month);
      if (year) params.year = Number(year);
      if (employee) params.employeeId = employee;

      const [payslipsRes, empRes, deptRes] = await Promise.allSettled([
        axiosInstance.get('/payslips', { params }),
        axiosInstance.get('/employees'),
        axiosInstance.get('/departments'),
      ]);

      const empMap = new Map<string, any>();
      if (empRes.status === 'fulfilled') {
        const rawEmps = Array.isArray(empRes.value.data?.data)
          ? empRes.value.data.data
          : Array.isArray(empRes.value.data?.data?.employees)
            ? empRes.value.data.data.employees
            : [];
        const mappedEmps = rawEmps.map((e: any) => {
          const item = {
            id: e._id || e.id || '',
            employeeId: e.employeeId || e._id || '',
            name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.email || 'Unknown',
            department: typeof e.department === 'object' ? e.department?.name || 'Unassigned' : e.department || 'Unassigned',
            designation: e.designation || '',
            joiningDate: e.joiningDate ? String(e.joiningDate).split('T')[0] : '',
            panNumber: e.panNumber || '',
            bankAccount: e.bankAccountNumber || '',
            uanNumber: e.uanNumber || '',
            salary: Number(e.salary || 0),
          };
          empMap.set(item.id, item);
          if (item.employeeId) empMap.set(item.employeeId, item);
          return item;
        });
        setEmployeesList(mappedEmps);
      } else {
        setEmployeesList([]);
      }

      if (deptRes.status === 'fulfilled') {
        const rawDepts = Array.isArray(deptRes.value.data?.data) ? deptRes.value.data.data : [];
        setDepartmentsList(rawDepts.map((d: any) => d.name).filter(Boolean));
      } else {
        setDepartmentsList([]);
      }

      if (payslipsRes.status === 'fulfilled') {
        const raw = Array.isArray(payslipsRes.value.data?.data?.items)
          ? payslipsRes.value.data.data.items
          : Array.isArray(payslipsRes.value.data?.data)
            ? payslipsRes.value.data.data
            : [];
        const mapped: PayslipItem[] = raw.map((item: any, idx: number) => {
          const empIdKey = String(item.employeeId || item._id?.employeeId || '');
          const empInfo = empMap.get(empIdKey);
          const mNum = Number(item.month || month || now.getMonth() + 1);
          const yNum = Number(item.year || year || now.getFullYear());
          const mLabel = `${MONTH_NAMES[(mNum - 1) % 12] || mNum} ${yNum}`;
          const basicSalary = Number(item.earnings?.baseSalary ?? item.basicSalary ?? empInfo?.salary ?? 0);
          const allowances = Number(item.earnings?.allowances ?? item.allowances ?? 0);
          const bonuses = Number(item.earnings?.bonus ?? item.earnings?.reimbursements ?? 0);
          const deductions = Number(item.deductions?.totalDeductions ?? item.deductions ?? 0);
          const netSalary = Number(item.netPay ?? item.netSalary ?? Math.max(0, basicSalary + allowances + bonuses - deductions));
          const empName =
            (item.employeeName && item.employeeName.trim()) ||
            empInfo?.name ||
            empIdKey ||
            'Unknown Employee';

          return {
            id: item.id || `${empIdKey}-${yNum}-${mNum}-${idx}`,
            payslipNo: item.payslipNo || `PSL-${yNum}-${String(mNum).padStart(2, '0')}-${String(idx + 1).padStart(3, '0')}`,
            employeeId: empInfo?.employeeId || empIdKey,
            employee: empName,
            department: empInfo?.department || item.department || 'Unassigned',
            designation: empInfo?.designation || '',
            joiningDate: empInfo?.joiningDate || '',
            panNumber: empInfo?.panNumber || '',
            bankAccount: empInfo?.bankAccount || '',
            uanNumber: empInfo?.uanNumber || '',
            month: mLabel,
            basicSalary,
            allowances,
            bonuses,
            deductions,
            netSalary,
            daysPresent: Number(item.daysPresent ?? item.attendance?.daysPresent ?? 0),
            daysAbsent: Number(item.daysAbsent ?? item.attendance?.daysAbsent ?? 0),
            daysLeave: Number(item.daysLeave ?? item.attendance?.daysLeave ?? 0),
            status: String(item.status || 'generated').toLowerCase(),
            sent: Boolean(item.sent),
            opened: Boolean(item.opened),
            downloaded: Boolean(item.downloaded),
          };
        });
        setPayslips(mapped);
      } else {
        setPayslips([]);
      }
    } catch (error) {
      console.error('Error loading payslips:', error);
      setPayslips([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayslipData();
  }, [month, year, employee]);

  const filteredPayslips = useMemo(() => {
    return payslips.filter((p) => {
      const matchesDept = !department || p.department === department;
      const matchesStatus = !status || p.status === status;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        p.employee.toLowerCase().includes(q) ||
        p.employeeId.toLowerCase().includes(q) ||
        p.payslipNo.toLowerCase().includes(q);
      return matchesDept && matchesStatus && matchesSearch;
    });
  }, [payslips, department, status, searchQuery]);

  const totalEmployees = employeesList.length || filteredPayslips.length;
  const generatedCount = filteredPayslips.length;
  const pendingCount = Math.max(0, totalEmployees - generatedCount);
  const totalPayrollAmount = filteredPayslips.reduce((acc, p) => acc + p.netSalary, 0);
  const sentCount = filteredPayslips.filter((p) => p.sent).length;
  const downloadedCount = filteredPayslips.filter((p) => p.downloaded).length;

  // Department processing stats
  const deptProcessing = useMemo(() => {
    const map = new Map<string, { employees: number; generated: number }>();
    employeesList.forEach((e) => {
      const d = e.department || 'Unassigned';
      if (!map.has(d)) map.set(d, { employees: 0, generated: 0 });
      map.get(d)!.employees += 1;
    });
    filteredPayslips.forEach((p) => {
      const d = p.department || 'Unassigned';
      if (!map.has(d)) map.set(d, { employees: 0, generated: 0 });
      map.get(d)!.generated += 1;
    });
    return Array.from(map.entries()).map(([name, val]) => ({
      name,
      employees: Math.max(val.employees, val.generated),
      generated: val.generated,
      pending: Math.max(0, val.employees - val.generated),
    }));
  }, [employeesList, filteredPayslips]);

  // Department payroll cost
  const deptCosts = useMemo(() => {
    const map = new Map<string, number>();
    filteredPayslips.forEach((p) => {
      const d = p.department || 'Unassigned';
      map.set(d, (map.get(d) || 0) + p.netSalary);
    });
    return Array.from(map.entries()).map(([name, cost]) => ({ name, cost }));
  }, [filteredPayslips]);

  // Salary breakdown percentages
  const breakdownPcts = useMemo(() => {
    const basic = filteredPayslips.reduce((a, p) => a + p.basicSalary, 0);
    const allowances = filteredPayslips.reduce((a, p) => a + p.allowances, 0);
    const bonuses = filteredPayslips.reduce((a, p) => a + p.bonuses, 0);
    const deductions = filteredPayslips.reduce((a, p) => a + p.deductions, 0);
    const total = basic + allowances + bonuses + deductions;
    if (total === 0) return { basicPct: 0, allowancesPct: 0, bonusesPct: 0, deductionsPct: 0 };
    return {
      basicPct: Math.round((basic / total) * 100),
      allowancesPct: Math.round((allowances / total) * 100),
      bonusesPct: Math.round((bonuses / total) * 100),
      deductionsPct: Math.round((deductions / total) * 100),
    };
  }, [filteredPayslips]);

  const deliveryTracking = useMemo(
    () =>
      filteredPayslips.map((p) => ({
        employee: p.employee,
        emailSent: p.sent,
        opened: Boolean(p.opened),
        downloaded: Boolean(p.downloaded),
      })),
    [filteredPayslips]
  );

  const handleGeneratePayslips = async (targetMonthYear?: string) => {
    const [yStr, mStr] = targetMonthYear ? targetMonthYear.split('-') : [year, month || String(now.getMonth() + 1)];
    const targetEmps = employee ? employeesList.filter((e) => e.id === employee || e.employeeId === employee) : employeesList;
    try {
      await Promise.allSettled(
        targetEmps.map((emp) =>
          axiosInstance.post('/payslips/generate', {
            employeeId: emp.employeeId || emp.id,
            month: Number(mStr),
            year: Number(yStr),
          })
        )
      );
      fetchPayslipData();
    } catch (error) {
      console.error('Error generating payslips:', error);
    }
  };

  const handleRegenerateSingle = async (p: PayslipItem) => {
    try {
      await axiosInstance.post('/payslips/generate', {
        employeeId: p.employeeId,
        month: Number(month || now.getMonth() + 1),
        year: Number(year || now.getFullYear()),
      });
      fetchPayslipData();
    } catch (error) {
      console.error('Error regenerating payslip:', error);
    }
  };

  const handleExport = async () => {
    try {
      await axiosInstance.get('/payroll/export', {
        params: { month: Number(month || now.getMonth() + 1), year: Number(year || now.getFullYear()) },
      });
    } catch (error) {
      console.error('Error exporting payslips:', error);
    }
  };

  const handleApproveAll = async () => {
    try {
      await axiosInstance.post('/payroll/approve', {
        payrollIds: filteredPayslips.map((p) => p.id),
      });
      fetchPayslipData();
    } catch (error) {
      console.error('Error approving payroll:', error);
    }
  };

  const handlePayslipClick = (payslip: PayslipItem) => {
    setSelectedPayslip(payslip);
    setIsDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Payslip Management</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage, generate, approve, and track employee payslips</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => handleGeneratePayslips()}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Generate Payslips
          </button>
          <button
            onClick={handleApproveAll}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Send className="h-4 w-4" />
            Approve All
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <FileText className="h-4 w-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        <PayslipFilters
          month={month}
          onMonthChange={setMonth}
          year={year}
          onYearChange={setYear}
          department={department}
          onDepartmentChange={setDepartment}
          employee={employee}
          onEmployeeChange={setEmployee}
          status={status}
          onStatusChange={setStatus}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          departments={departmentsList}
          employees={employeesList.map((e) => ({ id: e.employeeId || e.id, name: e.name }))}
        />
      </div>

      {/* Summary Cards */}
      <PayslipSummaryCards
        totalEmployees={totalEmployees}
        generatedCount={generatedCount}
        pendingCount={pendingCount}
        totalPayrollAmount={totalPayrollAmount}
        sentCount={sentCount}
        downloadedCount={downloadedCount}
      />

      {/* Payslips Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        {loading ? (
          <div className="py-10 text-center text-sm text-zinc-500">Loading payslips...</div>
        ) : (
          <PayslipsTable payslips={filteredPayslips} onPayslipClick={handlePayslipClick} />
        )}
      </div>

      {/* Bulk Operations */}
      <BulkOperations
        onGenerate={handleGeneratePayslips}
        onSendAll={handleApproveAll}
        onDownloadAll={handleExport}
        onLockPayroll={handleApproveAll}
      />

      {/* Payroll Processing Status */}
      <PayrollProcessingStatus departments={deptProcessing} />

      {/* Payslip Delivery Tracking */}
      <PayslipDeliveryTracking tracking={deliveryTracking} />

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SalaryBreakdownChart {...breakdownPcts} />
        <DepartmentPayrollCost departments={deptCosts} />
      </div>

      {/* Payroll Approval Workflow */}
      <PayrollApprovalWorkflow />

      {/* Payslip Viewer Drawer */}
      <PayslipViewerDrawer
        payslip={selectedPayslip}
        isOpen={isDrawerOpen}
        onClose={() => { setIsDrawerOpen(false); setSelectedPayslip(null); }}
        onRegenerate={handleRegenerateSingle}
      />
    </div>
  );
}
