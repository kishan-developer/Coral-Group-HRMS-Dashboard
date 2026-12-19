'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, FileSpreadsheet, FileText } from 'lucide-react';
import PayrollFilters from './components/PayrollFilters';
import PayrollSummaryCards from './components/PayrollSummaryCards';
import PayrollTable, { type MonthlyPayrollRow } from './components/PayrollTable';
import PayrollDetailsDrawer from './components/PayrollDetailsDrawer';
import axiosInstance from '@/lib/axiosInstance';

export default function Page() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPayroll, setSelectedPayroll] = useState<MonthlyPayrollRow | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [payrollData, setPayrollData] = useState<MonthlyPayrollRow[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMonthlyPayroll = async () => {
    try {
      setLoading(true);
      const [yearStr, monthStr] = selectedMonth.split('-');
      const [payrollRes, deptRes] = await Promise.allSettled([
        axiosInstance.get('/payroll', {
          params: { year: Number(yearStr), month: Number(monthStr), pageSize: 100 },
        }),
        axiosInstance.get('/departments'),
      ]);

      if (payrollRes.status === 'fulfilled') {
        const raw = Array.isArray(payrollRes.value.data?.data?.items)
          ? payrollRes.value.data.data.items
          : Array.isArray(payrollRes.value.data?.data)
            ? payrollRes.value.data.data
            : [];
        const mapped: MonthlyPayrollRow[] = raw.map((item: any, idx: number) => {
          const emp = item.employee || {};
          const basic = Number(item.basicSalary ?? emp.salary ?? 0);
          const allowances = Number(item.allowances ?? 0);
          const deductions = Number(item.deductions ?? 0);
          const netPay = Number(item.netPay ?? Math.max(0, basic + allowances - deductions));
          return {
            id: item._id || item.id || String(idx),
            employeeId: emp.employeeId || item.employeeId || '',
            employee: `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Unknown Employee',
            department: item.department?.name || emp.department || 'Unassigned',
            basicSalary: basic,
            allowances,
            deductions,
            netPay,
            status: String(item.payrollStatus || item.status || 'pending').toLowerCase(),
          };
        });
        setPayrollData(mapped);
      } else {
        setPayrollData([]);
      }

      if (deptRes.status === 'fulfilled') {
        const rawDepts = Array.isArray(deptRes.value.data?.data) ? deptRes.value.data.data : [];
        setDepartments(rawDepts.map((d: any) => d.name).filter(Boolean));
      }
    } catch (error) {
      console.error('Error loading monthly payroll:', error);
      setPayrollData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthlyPayroll();
  }, [selectedMonth]);

  const filteredData = useMemo(() => {
    return payrollData.filter((row) => {
      const matchesDept = !selectedDepartment || row.department === selectedDepartment;
      const matchesStatus = !selectedStatus || row.status === selectedStatus;
      return matchesDept && matchesStatus;
    });
  }, [payrollData, selectedDepartment, selectedStatus]);

  const totalEmployees = filteredData.length;
  const totalPayroll = filteredData.reduce((acc, r) => acc + r.netPay, 0);
  const processedCount = filteredData.filter((r) => r.status === 'processed' || r.status === 'paid').length;
  const pendingCount = filteredData.filter((r) => r.status === 'pending' || r.status === 'draft').length;

  const handleProcessPayroll = async () => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    try {
      await axiosInstance.post('/payroll/process', {
        year: Number(yearStr),
        month: Number(monthStr),
      });
      fetchMonthlyPayroll();
    } catch (error) {
      console.error('Error processing payroll:', error);
    }
  };

  const handleExport = async () => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    try {
      await axiosInstance.get('/payroll/export', {
        params: { year: Number(yearStr), month: Number(monthStr) },
      });
    } catch (error) {
      console.error('Error exporting payroll:', error);
    }
  };

  const handleDownloadPayslip = async (row: MonthlyPayrollRow) => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    try {
      await axiosInstance.get('/payroll/payslip', {
        params: { employeeId: row.employeeId, year: Number(yearStr), month: Number(monthStr) },
      });
    } catch (error) {
      console.error('Error downloading payslip:', error);
    }
  };

  const handlePayrollClick = (payroll: MonthlyPayrollRow) => {
    setSelectedPayroll(payroll);
    setIsDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Monthly Payroll</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage and process monthly employee payroll</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleProcessPayroll}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Process Payroll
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
        <PayrollFilters
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          selectedDepartment={selectedDepartment}
          onDepartmentChange={setSelectedDepartment}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          departments={departments}
        />
      </div>

      {/* Summary Cards */}
      <PayrollSummaryCards
        totalEmployees={totalEmployees}
        totalPayroll={totalPayroll}
        pendingCount={pendingCount}
        processedCount={processedCount}
      />

      {/* Payroll Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        {loading ? (
          <div className="py-10 text-center text-sm text-zinc-500">Loading monthly payroll...</div>
        ) : (
          <PayrollTable
            payrollData={filteredData}
            searchQuery={searchQuery}
            onPayrollClick={handlePayrollClick}
            onDownloadPayslip={handleDownloadPayslip}
          />
        )}
      </div>

      {/* Payroll Details Drawer */}
      <PayrollDetailsDrawer
        payroll={selectedPayroll}
        isOpen={isDrawerOpen}
        onClose={() => { setIsDrawerOpen(false); setSelectedPayroll(null); }}
        onDownloadPayslip={handleDownloadPayslip}
      />
    </div>
  );
}
