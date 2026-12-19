'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  Download,
  CheckCircle2,
  BarChart3,
  Printer,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface DepartmentPayroll {
  department: string;
  employees: number;
  totalSalary: number;
  averageSalary: number;
}

export default function PayrollReportsPage() {
  const params = useParams();
  const userId = params.userId as string;

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const [payrollSummary, setPayrollSummary] = useState({
    totalPayroll: 0,
    totalEmployees: 0,
    averageSalary: 0,
    taxDeductions: 0,
    netSalaryPaid: 0,
    bonusPaid: 0,
  });

  const [departmentPayroll, setDepartmentPayroll] = useState<DepartmentPayroll[]>([]);

  useEffect(() => {
    fetchPayrollReportData();
  }, [userId]);

  const fetchPayrollReportData = async () => {
    setLoading(true);
    try {
      const [employeesRes, reportRes] = await Promise.allSettled([
        axiosInstance.get('/employees'),
        axiosInstance.get('/payroll/report'),
      ]);

      const employees: any[] =
        employeesRes.status === 'fulfilled' && Array.isArray(employeesRes.value.data?.data)
          ? employeesRes.value.data.data
          : [];

      const reportRows: any[] =
        reportRes.status === 'fulfilled' && Array.isArray(reportRes.value.data?.data)
          ? reportRes.value.data.data
          : [];

      const reportDeptMap = new Map<string, string>();
      reportRows.forEach((r) => {
        if (r.employeeId && r.department) reportDeptMap.set(String(r.employeeId), r.department);
        if (r.empId && r.department) reportDeptMap.set(String(r.empId), r.department);
      });

      const totalEmployees = employees.length;
      const totalPayroll = employees.reduce((sum, emp) => sum + (Number(emp.salary) || 0), 0);
      const totalDeductions = employees.reduce((sum, emp) => {
        const sal = Number(emp.salary) || 0;
        const pf = emp.pfNumber && sal > 0 ? Math.round(sal * 0.12) : 0;
        const esi = emp.esiNumber && sal > 0 ? Math.round(sal * 0.0075) : 0;
        return sum + pf + esi;
      }, 0);
      const netSalaryPaid = Math.max(0, totalPayroll - totalDeductions);
      const averageSalary = totalEmployees > 0 ? Math.round(totalPayroll / totalEmployees) : 0;

      setPayrollSummary({
        totalPayroll,
        totalEmployees,
        averageSalary,
        taxDeductions: totalDeductions,
        netSalaryPaid,
        bonusPaid: 0,
      });

      const deptMap = new Map<string, { employees: number; totalSalary: number }>();
      employees.forEach((emp) => {
        const dept =
          reportDeptMap.get(String(emp._id)) ||
          reportDeptMap.get(String(emp.employeeId)) ||
          emp.department ||
          'Unassigned';
        const cur = deptMap.get(dept) || { employees: 0, totalSalary: 0 };
        cur.employees += 1;
        cur.totalSalary += Number(emp.salary) || 0;
        deptMap.set(dept, cur);
      });

      const deptList: DepartmentPayroll[] = Array.from(deptMap.entries()).map(([department, v]) => ({
        department,
        employees: v.employees,
        totalSalary: v.totalSalary,
        averageSalary: v.employees > 0 ? Math.round(v.totalSalary / v.employees) : 0,
      }));

      setDepartmentPayroll(deptList);
    } catch (error) {
      console.error('Error fetching payroll report:', error);
      setDepartmentPayroll([]);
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

  const handleExportCsv = () => {
    if (departmentPayroll.length === 0) {
      showToast('No payroll records to export.', 'info');
      return;
    }
    const headers = ['Department', 'Headcount', 'Total Salary', 'Average Salary'];
    const csv = [
      headers.join(','),
      ...departmentPayroll.map((d) =>
        [d.department, d.employees, d.totalSalary, d.averageSalary]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'department-payroll-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported payroll report CSV!', 'success');
  };

  return (
    <div className="space-y-6 font-sans">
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

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#94cb3d]" />
              Detailed Payroll & Salary Analytics Report
            </h1>
            <Badge variant="brand">Live Payroll Data</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Track salary disbursals, statutory deductions, bonuses, and department-wise payroll breakdown.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => window.print()}
            variant="outline"
            className="text-xs font-medium border-zinc-200 dark:border-zinc-700"
          >
            <Printer className="h-4 w-4 mr-1.5" /> Print
          </Button>

          <Button
            onClick={handleExportCsv}
            variant="outline"
            className="text-xs font-medium border-zinc-200 dark:border-zinc-700"
          >
            <Download className="h-4 w-4 mr-1.5 text-emerald-500" /> Export CSV
          </Button>

          <Button
            onClick={fetchPayrollReportData}
            className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium"
          >
            <BarChart3 className="h-4 w-4 mr-1.5" /> Refresh Analytics
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-zinc-500 uppercase">Total Payroll</p>
            <p className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mt-1">
              {loading ? '...' : formatCurrency(payrollSummary.totalPayroll)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-zinc-500 uppercase">Enrolled Workforce</p>
            <p className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mt-1">
              {loading ? '...' : `${payrollSummary.totalEmployees} Staff`}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-zinc-500 uppercase">Average Salary</p>
            <p className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mt-1">
              {loading ? '...' : formatCurrency(payrollSummary.averageSalary)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-zinc-500 uppercase">Statutory Deductions</p>
            <p className="text-lg font-bold text-red-500 mt-1">
              {loading ? '...' : formatCurrency(payrollSummary.taxDeductions)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-zinc-500 uppercase">Net Payable</p>
            <p className="text-lg font-bold text-[#94cb3d] mt-1">
              {loading ? '...' : formatCurrency(payrollSummary.netSalaryPaid)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-4">
            <p className="text-xs font-medium text-zinc-500 uppercase">Bonus & Incentives</p>
            <p className="text-lg font-bold text-purple-500 mt-1">
              {loading ? '...' : formatCurrency(payrollSummary.bonusPaid)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-lg">
        <CardContent className="p-0">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-50 uppercase tracking-wider">
              Department-Wise Payroll Disbursal Breakdown
            </h3>
            <Badge variant="secondary">{departmentPayroll.length} Departments</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-medium">
              <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Department Name</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase text-right">Headcount</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase text-right">Total Salary</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase text-right">Average Salary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-xs text-zinc-500">
                      Loading department payroll breakdown...
                    </td>
                  </tr>
                ) : departmentPayroll.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-xs text-zinc-500">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  departmentPayroll.map((dept) => (
                    <tr key={dept.department} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                      <td className="px-4 py-3.5 text-xs font-bold text-zinc-900 dark:text-zinc-50">{dept.department}</td>
                      <td className="px-4 py-3.5 text-xs text-right text-zinc-700 dark:text-zinc-300 font-mono">{dept.employees}</td>
                      <td className="px-4 py-3.5 text-xs font-bold text-[#94cb3d] text-right font-mono">
                        {formatCurrency(dept.totalSalary)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-right text-zinc-500 font-mono">
                        {formatCurrency(dept.averageSalary)}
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
