'use client';

import { useState, useEffect, useMemo } from 'react';
import { Play, Plus, Settings, Download } from 'lucide-react';
import PayrollOverviewWidgets from './components/PayrollOverviewWidgets';
import PayrollFilters from './components/PayrollFilters';
import PayrollTable from './components/PayrollTable';
import SalaryBreakdownModal from './components/SalaryBreakdownModal';
import RunPayrollModal from './components/RunPayrollModal';
import axiosInstance from '@/lib/axiosInstance';

interface PayrollRecord {
  id: string;
  employeePhoto?: string;
  employeeName: string;
  employeeId: string;
  department: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netPay: number;
  payrollStatus: 'draft' | 'processed' | 'paid' | 'on-hold';
  paymentStatus: 'pending' | 'completed' | 'failed';
}

export default function Page() {
  const [searchTerm, setSearchTerm] = useState('');
  const [monthYear, setMonthYear] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [salaryStatus, setSalaryStatus] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [isRunPayrollOpen, setIsRunPayrollOpen] = useState(false);
  const [selectedPayrollRecord, setSelectedPayrollRecord] = useState<PayrollRecord | null>(null);
  const [isBreakdownModalOpen, setIsBreakdownModalOpen] = useState(false);
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [summaryData, setSummaryData] = useState<{
    totalPayroll: number;
    processedPayroll: number;
    pendingPayroll: number;
    employeeCount: number;
  }>({ totalPayroll: 0, processedPayroll: 0, pendingPayroll: 0, employeeCount: 0 });
  const [loading, setLoading] = useState(true);

  const fetchPayrollData = async () => {
    try {
      setLoading(true);
      const queryParams: Record<string, any> = { pageSize: 100 };
      if (monthYear) {
        const [y, m] = monthYear.split('-');
        if (y && m) {
          queryParams.year = Number(y);
          queryParams.month = Number(m);
        }
      }

      const [listRes, summaryRes] = await Promise.allSettled([
        axiosInstance.get('/payroll', { params: queryParams }),
        axiosInstance.get('/payroll/summary', { params: queryParams }),
      ]);

      if (listRes.status === 'fulfilled') {
        const raw = Array.isArray(listRes.value.data?.data?.items)
          ? listRes.value.data.data.items
          : Array.isArray(listRes.value.data?.data)
            ? listRes.value.data.data
            : [];
        const mapped: PayrollRecord[] = raw.map((item: any) => {
          const emp = item.employee || {};
          const fullName =
            item.employeeName ||
            `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
            emp.email ||
            'Unknown Employee';
          const basic = Number(item.basicSalary ?? emp.salary ?? 0);
          const allowances = Number(item.allowances ?? 0);
          const deductions = Number(item.deductions ?? 0);
          const netPay = Number(item.netPay ?? Math.max(0, basic + allowances - deductions));
          const rawStatus = String(item.payrollStatus || item.status || 'draft').toLowerCase();
          const payrollStatus: PayrollRecord['payrollStatus'] =
            rawStatus === 'paid'
              ? 'paid'
              : rawStatus === 'processed' || rawStatus === 'approved'
                ? 'processed'
                : rawStatus === 'on-hold'
                  ? 'on-hold'
                  : 'draft';
          const paymentStatus: PayrollRecord['paymentStatus'] =
            payrollStatus === 'paid' ? 'completed' : rawStatus === 'failed' ? 'failed' : 'pending';

          return {
            id: item._id || item.id || `${emp._id || ''}-${Math.random()}`,
            employeePhoto: emp.profilePhoto || emp.avatar,
            employeeName: fullName,
            employeeId: emp.employeeId || item.employeeId || '',
            department: item.department?.name || (typeof item.department === 'string' ? item.department : emp.department || 'Unassigned'),
            basicSalary: basic,
            allowances,
            deductions,
            netPay,
            payrollStatus,
            paymentStatus,
          };
        });
        setPayrollRecords(mapped);
      } else {
        setPayrollRecords([]);
      }

      if (summaryRes.status === 'fulfilled' && summaryRes.value.data?.data) {
        const s = summaryRes.value.data.data;
        setSummaryData({
          totalPayroll: Number(s.totalPayroll || 0),
          processedPayroll: Number(s.processedPayroll || 0),
          pendingPayroll: Number(s.pendingPayroll || 0),
          employeeCount: Number(s.employeeCount || 0),
        });
      }
    } catch (error) {
      console.error('Error loading payroll data:', error);
      setPayrollRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayrollData();
  }, [monthYear]);

  const filteredRecords = useMemo(() => {
    return payrollRecords.filter((r) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        r.employeeName.toLowerCase().includes(q) ||
        r.employeeId.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q);
      const matchesDept = !department || r.department.toLowerCase().includes(department.toLowerCase());
      const matchesStatus = !salaryStatus || r.payrollStatus === salaryStatus;
      return matchesSearch && matchesDept && matchesStatus;
    });
  }, [payrollRecords, searchTerm, department, salaryStatus]);

  const totalEmployees = summaryData.employeeCount || payrollRecords.length;
  const grossSalary = payrollRecords.reduce((acc, r) => acc + r.basicSalary + r.allowances, 0) || summaryData.totalPayroll;
  const totalDeductions = payrollRecords.reduce((acc, r) => acc + r.deductions, 0);
  const netSalary = payrollRecords.reduce((acc, r) => acc + r.netPay, 0) || summaryData.processedPayroll;
  const pendingCount = payrollRecords.filter((r) => r.payrollStatus === 'draft' || r.paymentStatus === 'pending').length || summaryData.pendingPayroll;

  const handleClearFilters = () => {
    setSearchTerm('');
    setMonthYear('');
    setDepartment('');
    setDesignation('');
    setSalaryStatus('');
    setPaymentMode('');
  };

  const handleViewBreakdown = (id: string) => {
    const record = payrollRecords.find((r) => r.id === id);
    if (record) {
      setSelectedPayrollRecord(record);
      setIsBreakdownModalOpen(true);
    }
  };

  const handleEditSalary = (id: string) => {
    const record = payrollRecords.find((r) => r.id === id);
    if (record) {
      setSelectedPayrollRecord(record);
      setIsBreakdownModalOpen(true);
    }
  };

  const handleApprovePayroll = async (id: string) => {
    try {
      await axiosInstance.put(`/payroll/${id}/approve`);
      fetchPayrollData();
    } catch (error) {
      console.error('Error approving payroll:', error);
    }
  };

  const handleMarkAsPaid = async (id: string) => {
    try {
      await axiosInstance.put(`/payroll/${id}/paid`);
      fetchPayrollData();
    } catch (error) {
      console.error('Error marking payroll paid:', error);
    }
  };

  const handleDownloadPayslip = async (id: string) => {
    const record = payrollRecords.find((r) => r.id === id);
    if (!record) return;
    const now = new Date();
    const [y, m] = monthYear ? monthYear.split('-') : [String(now.getFullYear()), String(now.getMonth() + 1)];
    try {
      await axiosInstance.get('/payroll/payslip', {
        params: { employeeId: record.employeeId, month: Number(m), year: Number(y) },
      });
    } catch (error) {
      console.error('Error fetching payslip:', error);
    }
  };

  const handleRunPayroll = async (data: { month?: string }) => {
    try {
      const now = new Date();
      const [y, m] = data?.month ? data.month.split('-') : [String(now.getFullYear()), String(now.getMonth() + 1)];
      await axiosInstance.post('/payroll/process', {
        month: Number(m),
        year: Number(y),
      });
      setIsRunPayrollOpen(false);
      fetchPayrollData();
    } catch (error) {
      console.error('Error processing payroll:', error);
    }
  };

  const handleExportPayroll = async () => {
    try {
      const params: Record<string, any> = {};
      if (monthYear) {
        const [y, m] = monthYear.split('-');
        params.year = Number(y);
        params.month = Number(m);
      }
      await axiosInstance.get('/payroll/export', { params });
    } catch (error) {
      console.error('Error exporting payroll:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Payroll Management</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage employee salaries and payroll processing</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportPayroll}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          <button
            onClick={() => setIsRunPayrollOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Play className="h-4 w-4" />
            Run Payroll
          </button>
        </div>
      </div>

      {/* Payroll Overview Widgets */}
      <PayrollOverviewWidgets
        totalEmployees={totalEmployees}
        grossSalary={grossSalary}
        netSalary={netSalary}
        pendingCount={pendingCount}
        lastMonthNet={summaryData.processedPayroll}
      />

      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        <PayrollFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          monthYear={monthYear}
          onMonthYearChange={setMonthYear}
          department={department}
          onDepartmentChange={setDepartment}
          designation={designation}
          onDesignationChange={setDesignation}
          salaryStatus={salaryStatus}
          onSalaryStatusChange={setSalaryStatus}
          paymentMode={paymentMode}
          onPaymentModeChange={setPaymentMode}
          onClearFilters={handleClearFilters}
        />
      </div>

      {/* Payroll Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        {loading ? (
          <div className="py-10 text-center text-sm text-zinc-500">Loading payroll records...</div>
        ) : (
          <PayrollTable
            payrollRecords={filteredRecords}
            onViewBreakdown={handleViewBreakdown}
            onEditSalary={handleEditSalary}
            onApprovePayroll={handleApprovePayroll}
            onMarkAsPaid={handleMarkAsPaid}
            onDownloadPayslip={handleDownloadPayslip}
          />
        )}
      </div>

      {/* Run Payroll Modal */}
      <RunPayrollModal
        isOpen={isRunPayrollOpen}
        onClose={() => setIsRunPayrollOpen(false)}
        onSubmit={handleRunPayroll}
        totalEmployees={totalEmployees}
        totalGross={grossSalary}
        totalDeductions={totalDeductions}
        totalNet={netSalary}
      />

      {/* Salary Breakdown Modal */}
      <SalaryBreakdownModal
        payrollRecord={selectedPayrollRecord}
        isOpen={isBreakdownModalOpen}
        onClose={() => { setIsBreakdownModalOpen(false); setSelectedPayrollRecord(null); }}
      />
    </div>
  );
}
