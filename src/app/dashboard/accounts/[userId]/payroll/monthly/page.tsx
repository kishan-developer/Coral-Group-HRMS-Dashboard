'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  Download,
  CheckCircle2,
  Eye,
  ShieldCheck,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface MonthlyPayroll {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  month: string;
  basicSalary: number;
  earnings: number;
  deductions: number;
  netSalary: number;
  status: 'processed' | 'pending' | 'approved';
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function PayrollMonthlyPage() {
  const params = useParams();
  const userId = params.userId as string;

  const now = new Date();
  const [selectedMonthNum, setSelectedMonthNum] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [processing, setProcessing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [payrollData, setPayrollData] = useState<MonthlyPayroll[]>([]);

  const selectedMonthLabel = `${MONTH_NAMES[selectedMonthNum - 1]} ${selectedYear}`;

  useEffect(() => {
    fetchMonthlyPayrollData();
  }, [userId, selectedMonthNum, selectedYear]);

  const fetchMonthlyPayrollData = async () => {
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

      const reportMap = new Map<string, any>();
      reportRows.forEach((row) => {
        if (row.employeeId) reportMap.set(String(row.employeeId), row);
        if (row.empId) reportMap.set(String(row.empId), row);
      });

      const items: MonthlyPayroll[] = employees.map((emp: any) => {
        const report = reportMap.get(String(emp._id)) || reportMap.get(String(emp.employeeId));
        const basicSalary = Number(emp.salary) || 0;
        const pf = emp.pfNumber && basicSalary > 0 ? Math.round(basicSalary * 0.12) : 0;
        const esi = emp.esiNumber && basicSalary > 0 ? Math.round(basicSalary * 0.0075) : 0;
        const deductions = pf + esi;
        const earnings = 0;
        const netSalary = Math.max(0, basicSalary + earnings - deductions);

        return {
          id: emp._id,
          employeeId: emp.employeeId || emp._id,
          employeeName: `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Employee',
          department: report?.department || emp.department || 'Unassigned',
          month: selectedMonthLabel,
          basicSalary,
          earnings,
          deductions,
          netSalary,
          status: report && (report.daysPresent || 0) > 0 ? 'processed' : 'pending',
        };
      });

      setPayrollData(items);
    } catch (error) {
      console.error('Error fetching monthly payroll:', error);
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

  const handleProcessPayroll = async () => {
    setProcessing(true);
    try {
      await axiosInstance.post('/payroll/process', {
        month: selectedMonthNum,
        year: selectedYear,
      });
      setPayrollData((prev) =>
        prev.map((entry) => (entry.status === 'pending' ? { ...entry, status: 'processed' } : entry))
      );
      showToast('Monthly payroll processed successfully!', 'success');
    } catch (err) {
      console.error('Error processing payroll:', err);
      showToast('Failed to process monthly payroll.', 'info');
    } finally {
      setProcessing(false);
    }
  };

  const handleApprovePayroll = async (id: string, name: string) => {
    try {
      await axiosInstance.post('/payroll/approve', { payrollIds: [id] });
      setPayrollData((prev) =>
        prev.map((entry) => (entry.id === id ? { ...entry, status: 'approved' } : entry))
      );
      showToast(`Approved salary disbursal for ${name}!`, 'success');
    } catch (err) {
      console.error('Error approving payroll:', err);
      showToast(`Failed to approve payroll for ${name}.`, 'info');
    }
  };

  const handleExport = async () => {
    try {
      const res = await axiosInstance.get('/payroll/export', {
        params: { month: selectedMonthNum, year: selectedYear },
      });
      const rows = Array.isArray(res.data?.data) ? res.data.data : [];
      if (rows.length === 0) {
        showToast('No payroll records to export for this period.', 'info');
        return;
      }
      const headers = ['Employee ID', 'First Name', 'Last Name', 'Department', 'Days Present', 'Total Hours', 'Overtime Hours'];
      const csvLines = [
        headers.join(','),
        ...rows.map((r: any) =>
          [
            r.employeeId || '',
            r.firstName || '',
            r.lastName || '',
            r.department || '',
            r.daysPresent ?? 0,
            r.totalHours ?? 0,
            r.overtimeHours ?? 0,
          ]
            .map((v) => `"${String(v).replace(/"/g, '""')}"`)
            .join(',')
        ),
      ];
      const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payroll-${selectedYear}-${selectedMonthNum}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported monthly payroll CSV!', 'success');
    } catch (error) {
      console.error('Export failed:', error);
      showToast('Failed to export payroll data.', 'info');
    }
  };

  const departments = Array.from(new Set(payrollData.map((p) => p.department).filter(Boolean)));

  const filteredData = payrollData.filter((entry) => {
    const matchesDepartment = selectedDepartment === 'All' || entry.department === selectedDepartment;
    const matchesStatus = selectedStatus === 'All' || entry.status === selectedStatus;
    const matchesSearch =
      searchTerm === '' ||
      entry.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.employeeId.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesDepartment && matchesStatus && matchesSearch;
  });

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
              Monthly Payroll Execution
            </h1>
            <Badge variant="brand">{payrollData.length} Employee Slips</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Execute monthly salary disbursals, review earnings breakdowns, and post to company accounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleExport}
            variant="outline"
            className="text-xs font-medium border-zinc-200 dark:border-zinc-700"
          >
            <Download className="h-4 w-4 mr-1.5" /> Export CSV
          </Button>

          <Button
            onClick={handleProcessPayroll}
            disabled={processing || payrollData.length === 0}
            className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium"
          >
            {processing ? <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-1.5" />}
            {processing ? 'Processing...' : 'Run Monthly Processing'}
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search employee or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
            <option value="processed">Processed</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
          </select>
        </div>
      </div>

      {/* Monthly Payroll Data Table */}
      <Card className="rounded-lg">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-medium">
              <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Employee</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Department</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Basic Pay</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Earnings</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Deductions</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Net Salary</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Status</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-xs text-zinc-500">
                      Loading monthly payroll...
                    </td>
                  </tr>
                ) : filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-xs text-zinc-500">
                      No payroll records found for {selectedMonthLabel}.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((entry) => (
                    <tr key={entry.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{entry.employeeName}</p>
                        <span className="text-[10px] font-mono text-zinc-500">{entry.employeeId}</span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300">{entry.department}</td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-zinc-900 dark:text-zinc-50 font-mono">
                        {formatCurrency(entry.basicSalary)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-emerald-500 font-mono">
                        +{formatCurrency(entry.earnings)}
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
                              className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-emerald-600 transition-colors"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center px-2 py-1 bg-zinc-900 text-white text-[10px] font-bold rounded shadow-md whitespace-nowrap z-30 pointer-events-none">
                              View Details
                            </span>
                          </div>

                          {entry.status !== 'approved' && (
                            <div className="relative group">
                              <button
                                onClick={() => handleApprovePayroll(entry.id, entry.employeeName)}
                                className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-amber-500 transition-colors"
                              >
                                <ShieldCheck className="h-4 w-4" />
                              </button>
                              <span className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 hidden group-hover:flex items-center px-2 py-1 bg-zinc-900 text-white text-[10px] font-bold rounded shadow-md whitespace-nowrap z-30 pointer-events-none">
                                Approve Salary
                              </span>
                            </div>
                          )}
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
