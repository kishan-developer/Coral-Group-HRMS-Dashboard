'use client';

import { useState, useEffect } from 'react';
import {
  Download,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Printer,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface ExpenseCategoryItem {
  category: string;
  amount: number;
  percentage: number;
}

export default function FinancialReports() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [loading, setLoading] = useState(true);

  const [financialSummary, setFinancialSummary] = useState({
    totalRevenue: 0,
    totalExpense: 0,
    netProfit: 0,
    taxLiability: 0,
    cashBalance: 0,
    bankBalance: 0,
    accountsReceivable: 0,
    accountsPayable: 0,
    gstPayable: 0,
    totalPayrollCost: 0,
    totalReimbursements: 0,
    totalActiveLoans: 0,
  });

  const [expenseBreakdown, setExpenseBreakdown] = useState<ExpenseCategoryItem[]>([]);

  useEffect(() => {
    fetchFinancialData();
  }, []);

  const fetchFinancialData = async () => {
    setLoading(true);
    try {
      const [empRes, reimbRes, loansRes] = await Promise.allSettled([
        axiosInstance.get('/employees'),
        axiosInstance.get('/reimbursements', { params: { page: 1, pageSize: 200 } }),
        axiosInstance.get('/loans', { params: { page: 1, pageSize: 200 } }),
      ]);

      const employees: any[] =
        empRes.status === 'fulfilled' && Array.isArray(empRes.value.data?.data)
          ? empRes.value.data.data
          : [];
      const reimbursements: any[] =
        reimbRes.status === 'fulfilled' && Array.isArray(reimbRes.value.data?.data?.items)
          ? reimbRes.value.data.data.items
          : [];
      const loans: any[] =
        loansRes.status === 'fulfilled' && Array.isArray(loansRes.value.data?.data?.items)
          ? loansRes.value.data.data.items
          : [];

      const totalPayrollCost = employees.reduce((sum, emp) => sum + (Number(emp.salary) || 0), 0);
      const totalReimbursements = reimbursements
        .filter((r) => r.status !== 'Rejected')
        .reduce((sum, r) => sum + (Number(r.amountClaimed) || 0), 0);
      const pendingReimbursements = reimbursements
        .filter((r) => r.status === 'Pending' || r.status === 'Approved' || r.status === 'Forwarded to Payroll')
        .reduce((sum, r) => sum + (Number(r.amountClaimed) || 0), 0);
      const totalActiveLoans = loans
        .filter((l) => l.status !== 'Rejected' && l.status !== 'Completed')
        .reduce((sum, l) => sum + (Number(l.remainingAmount) || 0), 0);

      const totalExpense = totalPayrollCost + totalReimbursements;

      setFinancialSummary({
        totalRevenue: 0,
        totalExpense,
        netProfit: 0 - totalExpense,
        taxLiability: 0,
        cashBalance: 0,
        bankBalance: 0,
        accountsReceivable: 0,
        accountsPayable: pendingReimbursements,
        gstPayable: 0,
        totalPayrollCost,
        totalReimbursements,
        totalActiveLoans,
      });

      const breakdownMap = new Map<string, number>();
      if (totalPayrollCost > 0) {
        breakdownMap.set('Payroll Salaries', totalPayrollCost);
      }
      reimbursements
        .filter((r) => r.status !== 'Rejected')
        .forEach((r) => {
          const cat = r.claimType || 'Reimbursements';
          breakdownMap.set(cat, (breakdownMap.get(cat) || 0) + (Number(r.amountClaimed) || 0));
        });

      const denom = totalExpense || 1;
      setExpenseBreakdown(
        Array.from(breakdownMap.entries()).map(([category, amount]) => ({
          category,
          amount,
          percentage: Math.round((amount / denom) * 100),
        }))
      );
    } catch (error) {
      console.error('Error fetching financial summary:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Amount'],
      ['Total Revenue', financialSummary.totalRevenue],
      ['Total Expense', financialSummary.totalExpense],
      ['Payroll Salaries', financialSummary.totalPayrollCost],
      ['Reimbursements', financialSummary.totalReimbursements],
      ['Active Employee Loans', financialSummary.totalActiveLoans],
      ['Pending Payables (Reimbursements)', financialSummary.accountsPayable],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v)}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'financial-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 space-y-6 overflow-x-hidden">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Financial Reports & Analytics</h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Track company financial performance, payroll expenses, reimbursements, and liabilities
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={fetchFinancialData}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg hover:bg-[#7ab52f] transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Total Revenue</p>
              <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {loading ? '...' : formatCurrency(financialSummary.totalRevenue)}
              </p>
            </div>
            <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-full">
              <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Total Expense</p>
              <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {loading ? '...' : formatCurrency(financialSummary.totalExpense)}
              </p>
            </div>
            <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-full">
              <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Monthly Payroll</p>
              <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {loading ? '...' : formatCurrency(financialSummary.totalPayrollCost)}
              </p>
            </div>
            <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-full">
              <DollarSign className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Active Loans</p>
              <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {loading ? '...' : formatCurrency(financialSummary.totalActiveLoans)}
              </p>
            </div>
            <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-full">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Pending Payables</p>
              <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                {loading ? '...' : formatCurrency(financialSummary.accountsPayable)}
              </p>
            </div>
            <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-full">
              <DollarSign className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Expense Breakdown</h3>
        {expenseBreakdown.length === 0 ? (
          <p className="text-sm text-zinc-500 py-6 text-center">No expense records found.</p>
        ) : (
          <div className="space-y-3">
            {expenseBreakdown.map((expense) => (
              <div key={expense.category} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-600 dark:text-zinc-400">{expense.category}</span>
                  <span className="text-zinc-900 dark:text-zinc-50">
                    {formatCurrency(expense.amount)} ({expense.percentage}%)
                  </span>
                </div>
                <div className="h-4 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                  <div className="h-full bg-[#94cb3d] rounded-full" style={{ width: `${expense.percentage}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-b border-zinc-200 dark:border-zinc-700">
        <nav className="flex gap-4 overflow-x-auto">
          {['Overview', 'Profit & Loss', 'Balance Sheet', 'Cash Flow', 'GST Reports', 'Receivables', 'Payables', 'Budget Analysis'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab
                  ? 'border-[#94cb3d] text-[#94cb3d]'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
        {activeTab === 'Overview' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">HRMS Financial Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Payroll Salaries</p>
                <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">
                  {formatCurrency(financialSummary.totalPayrollCost)}
                </p>
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Approved & Pending Claims</p>
                <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">
                  {formatCurrency(financialSummary.totalReimbursements)}
                </p>
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Outstanding Employee Loans</p>
                <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">
                  {formatCurrency(financialSummary.totalActiveLoans)}
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab !== 'Overview' && (
          <div className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No {activeTab.toLowerCase()} records found.
          </div>
        )}
      </div>
    </div>
  );
}
