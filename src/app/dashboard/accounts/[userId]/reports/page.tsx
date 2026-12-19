'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  BarChart3,
  Download,
  Printer,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface ReportItem {
  id: string;
  name: string;
  description: string;
  category: 'payroll' | 'salary' | 'tax' | 'compliance' | 'loan' | 'reimbursement';
  route: string;
  exportType: 'payroll' | 'employees' | 'reimbursements' | 'loans';
}

export default function AccountsReportsHubPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [toast, setToast] = useState<{ message: string } | null>(null);

  const reports: ReportItem[] = [
    {
      id: '1',
      name: 'Monthly Payroll Report',
      description: 'Complete monthly payroll breakdown with earnings and deductions',
      category: 'payroll',
      route: `/dashboard/accounts/${userId}/reports/payroll`,
      exportType: 'payroll',
    },
    {
      id: '2',
      name: 'Salary Register',
      description: 'Comprehensive salary register for all enrolled employees',
      category: 'salary',
      route: `/dashboard/accounts/${userId}/reports/payroll`,
      exportType: 'employees',
    },
    {
      id: '3',
      name: 'Department Salary Report',
      description: 'Salary disbursal analysis grouped by department',
      category: 'salary',
      route: `/dashboard/accounts/${userId}/reports/payroll`,
      exportType: 'employees',
    },
    {
      id: '4',
      name: 'Tax Deduction (TDS) Summary',
      description: 'TDS and income tax deduction statutory summary',
      category: 'tax',
      route: `/dashboard/accounts/${userId}/tax-management`,
      exportType: 'employees',
    },
    {
      id: '5',
      name: 'Provident Fund (PF) & ESI Return',
      description: 'Provident Fund and ESI statutory filing status',
      category: 'compliance',
      route: `/dashboard/accounts/${userId}/compliance`,
      exportType: 'employees',
    },
    {
      id: '6',
      name: 'Loan & Advance Recovery Report',
      description: 'Employee loan balances and EMI deduction status',
      category: 'loan',
      route: `/dashboard/accounts/${userId}/loans`,
      exportType: 'loans',
    },
    {
      id: '7',
      name: 'Reimbursement & Expense Summary',
      description: 'Employee travel, medical, and claims summary',
      category: 'reimbursement',
      route: `/dashboard/accounts/${userId}/reports/expense`,
      exportType: 'reimbursements',
    },
    {
      id: '8',
      name: 'Financial Analytics Report',
      description: 'Organization-wide financial performance and payroll expenditure summary',
      category: 'payroll',
      route: `/dashboard/accounts/${userId}/reports/financial`,
      exportType: 'payroll',
    },
  ];

  const showToast = (message: string) => {
    setToast({ message });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredReports =
    selectedCategory === 'All' ? reports : reports.filter((r) => r.category === selectedCategory);

  const downloadCsv = (filename: string, headers: string[], rows: any[][]) => {
    const csv = [
      headers.join(','),
      ...rows.map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportReport = async (exportType: ReportItem['exportType'], name: string) => {
    try {
      if (exportType === 'payroll') {
        const res = await axiosInstance.get('/payroll/export');
        const items: any[] = Array.isArray(res.data?.data) ? res.data.data : [];
        if (items.length === 0) {
          showToast('No payroll records available to export.');
          return;
        }
        downloadCsv(
          'payroll-report.csv',
          ['Employee ID', 'First Name', 'Last Name', 'Department', 'Days Present', 'Total Hours'],
          items.map((i) => [i.employeeId, i.firstName, i.lastName, i.department, i.daysPresent, i.totalHours])
        );
      } else if (exportType === 'reimbursements') {
        const res = await axiosInstance.get('/reimbursements', { params: { page: 1, pageSize: 200 } });
        const items: any[] = Array.isArray(res.data?.data?.items) ? res.data.data.items : [];
        if (items.length === 0) {
          showToast('No reimbursement records available to export.');
          return;
        }
        downloadCsv(
          'reimbursements-report.csv',
          ['ID', 'Claim Type', 'Amount Claimed', 'Status', 'Claim Date', 'Description'],
          items.map((i) => [i._id, i.claimType, i.amountClaimed, i.status, i.claimDate, i.description])
        );
      } else if (exportType === 'loans') {
        const res = await axiosInstance.get('/loans', { params: { page: 1, pageSize: 200 } });
        const items: any[] = Array.isArray(res.data?.data?.items) ? res.data.data.items : [];
        if (items.length === 0) {
          showToast('No loan records available to export.');
          return;
        }
        downloadCsv(
          'loans-report.csv',
          ['ID', 'Loan Type', 'Amount', 'Monthly EMI', 'Remaining', 'Status'],
          items.map((i) => [i._id, i.loanType, i.amount, i.monthlyInstallment, i.remainingAmount, i.status])
        );
      } else {
        const res = await axiosInstance.get('/employees');
        const items: any[] = Array.isArray(res.data?.data) ? res.data.data : [];
        if (items.length === 0) {
          showToast('No employee records available to export.');
          return;
        }
        downloadCsv(
          'salary-register.csv',
          ['Employee ID', 'First Name', 'Last Name', 'Department', 'Designation', 'Salary', 'Status'],
          items.map((i) => [i.employeeId, i.firstName, i.lastName, i.department, i.designation, i.salary ?? 0, i.employeeStatus])
        );
      }
      showToast(`Exported ${name} successfully!`);
    } catch (error) {
      console.error('Error exporting report:', error);
      showToast(`Failed to export ${name}.`);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 bg-[#94cb3d]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast.message}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#94cb3d]" />
              Financial & Payroll Reports Hub
            </h1>
            <Badge variant="brand">{reports.length} Standard Reports</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Generate, audit, and export statutory PF/ESI returns, salary registers, TDS deductions, and financial reports.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {['All', 'payroll', 'salary', 'tax', 'compliance', 'loan', 'reimbursement'].map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border transition-all ${
                isActive
                  ? 'bg-[#94cb3d] text-white border-[#94cb3d] shadow-sm'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50'
              }`}
            >
              {cat === 'All' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredReports.map((r) => (
          <Card key={r.id} className="rounded-xl border-zinc-200/80 dark:border-zinc-800 hover:border-[#94cb3d]/40 transition-all">
            <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-[#94cb3d]/15 text-[#94cb3d] flex items-center justify-center">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <Badge variant="secondary" className="text-[10px] uppercase font-bold">
                    {r.category}
                  </Badge>
                </div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{r.name}</h3>
                <p className="text-xs text-zinc-500 mt-1">{r.description}</p>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <Button
                  onClick={() => router.push(r.route)}
                  size="sm"
                  className="flex-1 bg-[#94cb3d] text-white hover:bg-[#82b632] text-xs font-medium"
                >
                  Open Report
                </Button>
                <Button
                  onClick={() => handleExportReport(r.exportType, r.name)}
                  variant="outline"
                  size="sm"
                  className="text-xs font-medium border-zinc-200 dark:border-zinc-700"
                  title="Export CSV"
                >
                  <Download className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="rounded-xl">
        <CardContent className="p-6">
          <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-50 uppercase tracking-wider mb-3">
            Quick Export & Print Options
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => handleExportReport('payroll', 'Payroll Data')} variant="outline" size="sm" className="text-xs font-medium">
              <Download className="h-4 w-4 mr-1.5 text-emerald-500" /> Export Payroll CSV
            </Button>
            <Button onClick={() => handleExportReport('reimbursements', 'Reimbursements')} variant="outline" size="sm" className="text-xs font-medium">
              <Download className="h-4 w-4 mr-1.5 text-blue-500" /> Export Claims CSV
            </Button>
            <Button onClick={() => window.print()} variant="outline" size="sm" className="text-xs font-medium">
              <Printer className="h-4 w-4 mr-1.5 text-zinc-600" /> Print Summary
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
