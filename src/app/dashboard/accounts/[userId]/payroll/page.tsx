'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import {
  Wallet,
  CheckCircle2,
  Eye,
  Pencil,
  Calculator,
  FileText,
  ShieldCheck,
  Search,
  ArrowUpRight,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface PayrollEntry {
  id: string;
  employeeId: string;
  name: string;
  department: string;
  designation?: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  status: 'pending' | 'processed' | 'approved';
  daysPresent?: number;
  daysAbsent?: number;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function PayrollManagementPage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.userId as string;

  const now = new Date();
  const [selectedMonthNum, setSelectedMonthNum] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [payrollData, setPayrollData] = useState<PayrollEntry[]>([]);

  useEffect(() => {
    fetchLivePayroll();
  }, [userId, selectedMonthNum, selectedYear]);

  const fetchLivePayroll = async () => {
    setLoading(true);
    try {
      const [employeesRes, reportRes] = await Promise.allSettled([
        axiosInstance.get('/employees'),
        axiosInstance.get('/payroll/report', {
          params: { month: selectedMonthNum, year: selectedYear },
        }),
      ]);

      const employees: any[] =
        employeesRes.status === 'fulfilled' && Array.isArray(employeesRes.value.data?.data)
          ? employeesRes.value.data.data
          : [];

      const reportRows: any[] =
        reportRes.status === 'fulfilled' && Array.isArray(reportRes.value.data?.data)
          ? reportRes.value.data.data
          : [];

      const reportByKey = new Map<string, any>();
      reportRows.forEach((row) => {
        if (row.employeeId) reportByKey.set(String(row.employeeId), row);
        if (row.empId) reportByKey.set(String(row.empId), row);
      });

      const entries: PayrollEntry[] = employees.map((emp: any) => {
        const report =
          reportByKey.get(String(emp._id)) || reportByKey.get(String(emp.employeeId));
        const salary = Number(emp.salary) || 0;
        const pfDeduction = emp.pfNumber && salary > 0 ? Math.round(salary * 0.12) : 0;
        const esiDeduction = emp.esiNumber && salary > 0 ? Math.round(salary * 0.0075) : 0;
        const deductions = pfDeduction + esiDeduction;
        const netSalary = Math.max(0, salary - deductions);
        const hasAttendance = report && (report.daysPresent || 0) > 0;

        return {
          id: emp._id,
          employeeId: emp.employeeId || emp._id,
          name: `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Employee',
          department: report?.department || emp.department || 'Unassigned',
          designation: emp.designation || emp.role || '',
          basicSalary: salary,
          allowances: 0,
          deductions,
          netSalary,
          status: hasAttendance ? 'processed' : 'pending',
          daysPresent: report?.daysPresent || 0,
          daysAbsent: report?.daysAbsent || 0,
        };
      });

      setPayrollData(entries);
    } catch (error) {
      console.error('Error fetching live payroll report:', error);
      setPayrollData([]);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleProcessAllPayroll = async () => {
    setProcessing(true);
    try {
      const pendingIds = payrollData.filter((e) => e.status === 'pending').map((e) => e.id);
      await axiosInstance.post('/payroll/process', {
        month: selectedMonthNum,
        year: selectedYear,
        employeeIds: pendingIds.length > 0 ? pendingIds : undefined,
      });
      setPayrollData((prev) =>
        prev.map((entry) => (entry.status === 'pending' ? { ...entry, status: 'processed' } : entry))
      );
      showToast('Payroll processed successfully!');
    } catch (error) {
      console.error('Error processing payroll:', error);
      showToast('Failed to process payroll.', 'info');
    } finally {
      setProcessing(false);
    }
  };

  const handleCalculateSalary = (id: string, name: string) => {
    setPayrollData((prev) =>
      prev.map((e) => {
        if (e.id === id) {
          const recalculatedNet = Math.max(0, e.basicSalary + e.allowances - e.deductions);
          return { ...e, netSalary: recalculatedNet };
        }
        return e;
      })
    );
    showToast(`Recalculated salary & deductions for ${name}`, 'info');
  };

  const handleApprovePayroll = async (id: string, name: string) => {
    try {
      await axiosInstance.put(`/payroll/${id}/approve`);
      setPayrollData((prev) =>
        prev.map((entry) => (entry.id === id ? { ...entry, status: 'approved' } : entry))
      );
      showToast(`Approved salary disbursal for ${name}!`, 'success');
    } catch (error) {
      console.error('Error approving payroll:', error);
      showToast(`Failed to approve payroll for ${name}.`, 'info');
    }
  };

  const departments = Array.from(new Set(payrollData.map((p) => p.department).filter(Boolean)));

  const filteredPayroll = payrollData.filter((entry) => {
    const matchesDept = selectedDepartment === 'All' || entry.department === selectedDepartment;
    const matchesStatus = selectedStatus === 'All' || entry.status === selectedStatus;
    const matchesSearch =
      entry.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.department.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDept && matchesStatus && matchesSearch;
  });

  const totalGrossPayroll = filteredPayroll.reduce((acc, item) => acc + item.basicSalary + item.allowances, 0);
  const totalDeductions = filteredPayroll.reduce((acc, item) => acc + item.deductions, 0);
  const totalNetDisbursal = filteredPayroll.reduce((acc, item) => acc + item.netSalary, 0);

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-[#94cb3d]' : 'bg-blue-600'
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
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <Wallet className="h-5 w-5 text-[#94cb3d]" />
              Employee Payroll Command Center
            </h1>
            <Badge variant="brand">{payrollData.length} Employees Loaded</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Calculate earnings, deductions, approve bank salary disbursals, and generate employee PDF payslips.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleProcessAllPayroll}
            disabled={processing || payrollData.length === 0}
            className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium"
          >
            {processing ? (
              <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4 mr-1.5" />
            )}
            Process All Pending
          </Button>

          <Button
            onClick={() => router.push(`/dashboard/accounts/${userId}/payroll/monthly`)}
            variant="outline"
            className="text-xs font-medium border-zinc-200 dark:border-zinc-700"
          >
            Monthly Execution <ChevronRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </div>
      </div>

      {/* Quick Action Navigation Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href={`/dashboard/accounts/${userId}/payroll/monthly`}
          className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-[#94cb3d] transition-all group"
        >
          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-[#94cb3d]">
            Monthly Payroll
          </span>
          <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-[#94cb3d]" />
        </Link>

        <Link
          href={`/dashboard/accounts/${userId}/payroll/structure`}
          className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-blue-500 transition-all group"
        >
          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-blue-500">
            Salary Structure
          </span>
          <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-blue-500" />
        </Link>

        <Link
          href={`/dashboard/accounts/${userId}/payroll/reimbursement`}
          className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-amber-500 transition-all group"
        >
          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-amber-500">
            Reimbursements
          </span>
          <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-amber-500" />
        </Link>

        <Link
          href={`/dashboard/accounts/${userId}/payroll/payslips`}
          className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-purple-500 transition-all group"
        >
          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-purple-500">
            Payslips Directory
          </span>
          <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-purple-500" />
        </Link>
      </div>

      {/* KPI Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-zinc-500 uppercase">Gross Salary Expenditure</p>
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">{formatCurrency(totalGrossPayroll)}</p>
            <span className="text-[10px] text-zinc-400">Basic + Allowances</span>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-zinc-500 uppercase">Statutory & Tax Deductions</p>
            <p className="text-2xl font-bold text-red-500 mt-1">{formatCurrency(totalDeductions)}</p>
            <span className="text-[10px] text-red-600 font-bold">PF + ESI + TDS</span>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-zinc-500 uppercase">Net Disbursal Amount</p>
            <p className="text-2xl font-bold text-[#94cb3d] mt-1">{formatCurrency(totalNetDisbursal)}</p>
            <span className="text-[10px] text-emerald-600 font-bold">Total Net Transfer</span>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search employee, ID, or department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 focus:ring-2 focus:ring-[#94cb3d]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <select
            value={selectedMonthNum}
            onChange={(e) => setSelectedMonthNum(Number(e.target.value))}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
          >
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
          >
            {[now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
          >
            <option value="All">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
          >
            <option value="All">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="processed">Processed</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Payroll Master Table */}
      <Card className="rounded-lg">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-medium">
              <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Employee</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Department</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Basic Salary</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Deductions</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Net Salary</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Status</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-zinc-500">
                      Loading payroll records...
                    </td>
                  </tr>
                ) : filteredPayroll.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-xs text-zinc-500">
                      No payroll records found.
                    </td>
                  </tr>
                ) : (
                  filteredPayroll.map((entry) => (
                    <tr key={entry.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#94cb3d]/20 text-[#94cb3d] flex items-center justify-center font-bold text-xs">
                            {entry.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{entry.name}</p>
                            <span className="text-[10px] font-mono text-zinc-500">{entry.employeeId}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{entry.department}</p>
                        <p className="text-[10px] text-zinc-400">{entry.designation || '-'}</p>
                      </td>

                      <td className="px-4 py-3.5 text-xs font-semibold text-zinc-900 dark:text-zinc-50 font-mono">
                        {formatCurrency(entry.basicSalary)}
                      </td>

                      <td className="px-4 py-3.5 text-xs font-semibold text-red-500 font-mono">
                        -{formatCurrency(entry.deductions)}
                      </td>

                      <td className="px-4 py-3.5 text-xs font-bold text-[#94cb3d] font-mono">
                        {formatCurrency(entry.netSalary)}
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            entry.status === 'approved'
                              ? 'success'
                              : entry.status === 'processed'
                              ? 'secondary'
                              : 'brand'
                          }
                          className="text-[10px] uppercase font-bold"
                        >
                          {entry.status}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <div className="relative group">
                            <Link
                              href={`/dashboard/accounts/${userId}/payroll/view/${entry.id}`}
                              className="p-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition-all flex items-center justify-center"
                              title="View Payroll Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center px-2 py-1 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-bold rounded shadow-md whitespace-nowrap z-30 pointer-events-none transition-all">
                              View Details
                            </span>
                          </div>

                          <div className="relative group">
                            <Link
                              href={`/dashboard/accounts/${userId}/payroll/edit/${entry.id}`}
                              className="p-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 transition-all flex items-center justify-center"
                              title="Edit Salary Structure"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center px-2 py-1 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-bold rounded shadow-md whitespace-nowrap z-30 pointer-events-none transition-all">
                              Edit Structure
                            </span>
                          </div>

                          <div className="relative group">
                            <button
                              onClick={() => handleCalculateSalary(entry.id, entry.name)}
                              className="p-2 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 transition-all flex items-center justify-center"
                              title="Recalculate Net Salary"
                            >
                              <Calculator className="h-4 w-4" />
                            </button>
                            <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center px-2 py-1 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-bold rounded shadow-md whitespace-nowrap z-30 pointer-events-none transition-all">
                              Recalculate Pay
                            </span>
                          </div>

                          {entry.status !== 'approved' && (
                            <div className="relative group">
                              <button
                                onClick={() => handleApprovePayroll(entry.id, entry.name)}
                                className="p-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 transition-all flex items-center justify-center"
                                title="Approve Disbursal"
                              >
                                <ShieldCheck className="h-4 w-4" />
                              </button>
                              <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center px-2 py-1 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-bold rounded shadow-md whitespace-nowrap z-30 pointer-events-none transition-all">
                                Approve Disbursal
                              </span>
                            </div>
                          )}

                          <div className="relative group">
                            <Link
                              href={`/dashboard/accounts/${userId}/payroll/payslip/${entry.id}`}
                              className="p-2 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all flex items-center justify-center"
                              title="View & Print Payslip"
                            >
                              <FileText className="h-4 w-4" />
                            </Link>
                            <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center px-2 py-1 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[10px] font-bold rounded shadow-md whitespace-nowrap z-30 pointer-events-none transition-all">
                              View Payslip
                            </span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
