'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Download,
  TrendingUp,
  DollarSign,
  Printer,
  Clock,
  CheckCircle2,
  AlertCircle,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface ClaimRecord {
  id: string;
  employee: string;
  department: string;
  category: string;
  amount: number;
  status: string;
  date: string;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function ExpenseReports() {
  const [activeTab, setActiveTab] = useState('Overview');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExpenseReportData();
  }, []);

  const fetchExpenseReportData = async () => {
    setLoading(true);
    try {
      const [reimbRes, empRes] = await Promise.allSettled([
        axiosInstance.get('/reimbursements', { params: { page: 1, pageSize: 200 } }),
        axiosInstance.get('/employees'),
      ]);

      const empList: any[] =
        empRes.status === 'fulfilled' && Array.isArray(empRes.value.data?.data)
          ? empRes.value.data.data
          : [];
      const empMap = new Map<string, any>();
      empList.forEach((e) => {
        if (e._id) empMap.set(String(e._id), e);
        if (e.employeeId) empMap.set(String(e.employeeId), e);
      });

      const items: any[] =
        reimbRes.status === 'fulfilled' && Array.isArray(reimbRes.value.data?.data?.items)
          ? reimbRes.value.data.data.items
          : [];

      const mapped: ClaimRecord[] = items.map((item) => {
        const rawEmp = item.employeeId;
        const empObj =
          typeof rawEmp === 'object' && rawEmp !== null ? rawEmp : empMap.get(String(rawEmp));
        return {
          id: `EXP-${String(item._id || '').slice(-6).toUpperCase()}`,
          employee:
            empObj
              ? `${empObj.firstName || ''} ${empObj.lastName || ''}`.trim() || empObj.email || 'Employee'
              : 'Employee',
          department: empObj?.department || 'Unassigned',
          category: item.claimType || 'Other',
          amount: Number(item.amountClaimed) || 0,
          status: item.status || 'Pending',
          date: item.claimDate || item.submittedOn || item.createdAt || '',
        };
      });

      setClaims(mapped);
    } catch (error) {
      console.error('Error fetching expense report:', error);
      setClaims([]);
    } finally {
      setLoading(false);
    }
  };

  const departments = useMemo(
    () => Array.from(new Set(claims.map((c) => c.department).filter(Boolean))),
    [claims]
  );
  const categories = useMemo(
    () => Array.from(new Set(claims.map((c) => c.category).filter(Boolean))),
    [claims]
  );

  const filteredClaims = useMemo(
    () =>
      claims.filter((c) => {
        const matchDept = selectedDepartment === 'All' || c.department === selectedDepartment;
        const matchCat = selectedCategory === 'All' || c.category === selectedCategory;
        return matchDept && matchCat;
      }),
    [claims, selectedDepartment, selectedCategory]
  );

  const expenseSummary = useMemo(() => {
    const totalExpenses = filteredClaims.reduce((s, c) => s + c.amount, 0);
    const pendingApprovals = filteredClaims.filter((c) => c.status === 'Pending').reduce((s, c) => s + c.amount, 0);
    const approvedClaims = filteredClaims
      .filter((c) => c.status === 'Approved' || c.status === 'Forwarded to Payroll' || c.status === 'Paid')
      .reduce((s, c) => s + c.amount, 0);
    const rejectedClaims = filteredClaims.filter((c) => c.status === 'Rejected').reduce((s, c) => s + c.amount, 0);
    const reimbursedAmount = filteredClaims.filter((c) => c.status === 'Paid').reduce((s, c) => s + c.amount, 0);
    const pendingReimbursement = filteredClaims
      .filter((c) => c.status === 'Approved' || c.status === 'Forwarded to Payroll')
      .reduce((s, c) => s + c.amount, 0);

    return {
      totalExpenses,
      pendingApprovals,
      approvedClaims,
      rejectedClaims,
      reimbursedAmount,
      pendingReimbursement,
    };
  }, [filteredClaims]);

  const categoryExpenses = useMemo(() => {
    const map = new Map<string, { amount: number; claims: number }>();
    filteredClaims.forEach((c) => {
      const cur = map.get(c.category) || { amount: 0, claims: 0 };
      cur.amount += c.amount;
      cur.claims += 1;
      map.set(c.category, cur);
    });
    const total = expenseSummary.totalExpenses || 1;
    return Array.from(map.entries()).map(([category, v]) => ({
      category,
      amount: v.amount,
      claims: v.claims,
      percentage: Math.round((v.amount / total) * 100),
    }));
  }, [filteredClaims, expenseSummary.totalExpenses]);

  const departmentExpenses = useMemo(() => {
    const map = new Map<string, { totalExpenses: number; employees: Set<string> }>();
    filteredClaims.forEach((c) => {
      const cur = map.get(c.department) || { totalExpenses: 0, employees: new Set<string>() };
      cur.totalExpenses += c.amount;
      cur.employees.add(c.employee);
      map.set(c.department, cur);
    });
    return Array.from(map.entries()).map(([department, v]) => ({
      department,
      totalExpenses: v.totalExpenses,
      employees: v.employees.size,
      avgPerEmployee: v.employees.size > 0 ? Math.round(v.totalExpenses / v.employees.size) : 0,
    }));
  }, [filteredClaims]);

  const monthlyExpenses = useMemo(() => {
    const map = new Map<string, { month: string; submitted: number; reimbursed: number }>();
    filteredClaims.forEach((c) => {
      const d = c.date ? new Date(c.date) : null;
      const label = d && !isNaN(d.getTime()) ? `${MONTH_SHORT[d.getMonth()]} ${d.getFullYear()}` : 'Unknown';
      const cur = map.get(label) || { month: label, submitted: 0, reimbursed: 0 };
      cur.submitted += c.amount;
      if (c.status === 'Paid') cur.reimbursed += c.amount;
      map.set(label, cur);
    });
    return Array.from(map.values());
  }, [filteredClaims]);

  const approvalStatus = useMemo(() => {
    const groups = ['Pending', 'Approved', 'Rejected'];
    return groups.map((status) => {
      const matching = filteredClaims.filter((c) => c.status === status);
      return {
        status,
        count: matching.length,
        amount: matching.reduce((s, c) => s + c.amount, 0),
      };
    });
  }, [filteredClaims]);

  const reimbursementStatus = useMemo(() => {
    const pendingPay = filteredClaims.filter((c) => c.status === 'Approved');
    const forwarded = filteredClaims.filter((c) => c.status === 'Forwarded to Payroll');
    const paid = filteredClaims.filter((c) => c.status === 'Paid');
    return [
      { status: 'Pending Payment', count: pendingPay.length, amount: pendingPay.reduce((s, c) => s + c.amount, 0) },
      { status: 'Forwarded to Payroll', count: forwarded.length, amount: forwarded.reduce((s, c) => s + c.amount, 0) },
      { status: 'Paid', count: paid.length, amount: paid.reduce((s, c) => s + c.amount, 0) },
    ];
  }, [filteredClaims]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'Pending':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300';
      case 'Rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      case 'Paid':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'Forwarded to Payroll':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleExportCsv = () => {
    if (filteredClaims.length === 0) return;
    const headers = ['Expense ID', 'Employee', 'Department', 'Category', 'Amount', 'Status', 'Date'];
    const csv = [
      headers.join(','),
      ...filteredClaims.map((c) =>
        [c.id, c.employee, c.department, c.category, c.amount, c.status, c.date]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expense-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxMonthlyValue = Math.max(1, ...monthlyExpenses.map((m) => m.submitted));
  const avgClaimAmount = filteredClaims.length > 0 ? Math.round(expenseSummary.totalExpenses / filteredClaims.length) : 0;

  return (
    <div className="p-6 space-y-6 overflow-x-hidden">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Expense Reports</h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Track employee expenses, reimbursements, approvals, and spending analytics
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
            disabled={filteredClaims.length === 0}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={fetchExpenseReportData}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg hover:bg-[#7ab52f] transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Total Expenses</p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{formatCurrency(expenseSummary.totalExpenses)}</p>
            </div>
            <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-full">
              <Receipt className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Pending Approval</p>
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{formatCurrency(expenseSummary.pendingApprovals)}</p>
            </div>
            <div className="p-2 bg-amber-100 dark:bg-amber-900/20 rounded-full">
              <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Approved Claims</p>
              <p className="text-lg font-bold text-green-600 dark:text-green-400">{formatCurrency(expenseSummary.approvedClaims)}</p>
            </div>
            <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-full">
              <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Rejected Claims</p>
              <p className="text-lg font-bold text-red-600 dark:text-red-400">{formatCurrency(expenseSummary.rejectedClaims)}</p>
            </div>
            <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-full">
              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Reimbursed</p>
              <p className="text-lg font-bold text-teal-600 dark:text-teal-400">{formatCurrency(expenseSummary.reimbursedAmount)}</p>
            </div>
            <div className="p-2 bg-teal-100 dark:bg-teal-900/20 rounded-full">
              <DollarSign className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Pending Reimbursement</p>
              <p className="text-lg font-bold text-purple-600 dark:text-purple-400">{formatCurrency(expenseSummary.pendingReimbursement)}</p>
            </div>
            <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-full">
              <TrendingUp className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
        <div className="flex flex-wrap gap-4">
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Monthly Expense Trend</h3>
          {monthlyExpenses.length === 0 ? (
            <p className="text-sm text-zinc-500 py-6 text-center">No records found.</p>
          ) : (
            <div className="space-y-3">
              {monthlyExpenses.map((data) => (
                <div key={data.month} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-600 dark:text-zinc-400">{data.month}</span>
                    <span className="text-zinc-900 dark:text-zinc-50">
                      Submitted: {formatCurrency(data.submitted)} | Reimbursed: {formatCurrency(data.reimbursed)}
                    </span>
                  </div>
                  <div className="flex gap-1 h-4">
                    <div className="bg-blue-500 rounded" style={{ width: `${(data.submitted / maxMonthlyValue) * 100}%` }}></div>
                    <div className="bg-green-500 rounded" style={{ width: `${(data.reimbursed / maxMonthlyValue) * 100}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Category Breakdown</h3>
          {categoryExpenses.length === 0 ? (
            <p className="text-sm text-zinc-500 py-6 text-center">No records found.</p>
          ) : (
            <div className="space-y-3">
              {categoryExpenses.map((category) => (
                <div key={category.category} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-600 dark:text-zinc-400">{category.category}</span>
                    <span className="text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(category.amount)} ({category.percentage}%)
                    </span>
                  </div>
                  <div className="h-4 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                    <div className="h-full bg-[#94cb3d] rounded-full" style={{ width: `${category.percentage}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-b border-zinc-200 dark:border-zinc-700">
        <nav className="flex gap-4 overflow-x-auto">
          {['Overview', 'Category Summary', 'Department Analysis', 'Approval Status', 'Reimbursement Status', 'Trends'].map((tab) => (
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
        {loading ? (
          <p className="text-sm text-zinc-500 py-8 text-center">Loading expense report data...</p>
        ) : (
          <>
            {activeTab === 'Overview' && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-700">
                      <th className="text-left py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Expense ID</th>
                      <th className="text-left py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Employee</th>
                      <th className="text-left py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Department</th>
                      <th className="text-left py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Category</th>
                      <th className="text-right py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Amount</th>
                      <th className="text-left py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Status</th>
                      <th className="text-left py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                    {filteredClaims.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-sm text-zinc-500">
                          No records found.
                        </td>
                      </tr>
                    ) : (
                      filteredClaims.map((expense) => (
                        <tr key={expense.id}>
                          <td className="py-3 px-3 text-sm text-zinc-900 dark:text-zinc-50">{expense.id}</td>
                          <td className="py-3 px-3 text-sm text-zinc-900 dark:text-zinc-50">{expense.employee}</td>
                          <td className="py-3 px-3 text-sm text-zinc-600 dark:text-zinc-400">{expense.department}</td>
                          <td className="py-3 px-3 text-sm text-zinc-600 dark:text-zinc-400">{expense.category}</td>
                          <td className="py-3 px-3 text-sm text-right text-zinc-900 dark:text-zinc-50">{formatCurrency(expense.amount)}</td>
                          <td className="py-3 px-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(expense.status)}`}>
                              {expense.status}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-sm text-zinc-600 dark:text-zinc-400">
                            {expense.date ? new Date(expense.date).toLocaleDateString() : '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'Category Summary' && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-700">
                      <th className="text-left py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Category</th>
                      <th className="text-right py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Total Amount</th>
                      <th className="text-right py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Percentage</th>
                      <th className="text-right py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">No. of Claims</th>
                      <th className="text-right py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Avg per Claim</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                    {categoryExpenses.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-sm text-zinc-500">
                          No records found.
                        </td>
                      </tr>
                    ) : (
                      categoryExpenses.map((category) => (
                        <tr key={category.category}>
                          <td className="py-3 px-3 text-sm text-zinc-900 dark:text-zinc-50">{category.category}</td>
                          <td className="py-3 px-3 text-sm text-right text-zinc-900 dark:text-zinc-50">{formatCurrency(category.amount)}</td>
                          <td className="py-3 px-3 text-sm text-right text-zinc-600 dark:text-zinc-400">{category.percentage}%</td>
                          <td className="py-3 px-3 text-sm text-right text-zinc-600 dark:text-zinc-400">{category.claims}</td>
                          <td className="py-3 px-3 text-sm text-right text-zinc-600 dark:text-zinc-400">
                            {formatCurrency(Math.round(category.amount / category.claims))}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'Department Analysis' && (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-700">
                      <th className="text-left py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Department</th>
                      <th className="text-right py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Total Expenses</th>
                      <th className="text-right py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Claimants</th>
                      <th className="text-right py-3 px-3 text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase">Avg per Employee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                    {departmentExpenses.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-sm text-zinc-500">
                          No records found.
                        </td>
                      </tr>
                    ) : (
                      departmentExpenses.map((dept) => (
                        <tr key={dept.department}>
                          <td className="py-3 px-3 text-sm text-zinc-900 dark:text-zinc-50">{dept.department}</td>
                          <td className="py-3 px-3 text-sm text-right text-zinc-900 dark:text-zinc-50">{formatCurrency(dept.totalExpenses)}</td>
                          <td className="py-3 px-3 text-sm text-right text-zinc-600 dark:text-zinc-400">{dept.employees}</td>
                          <td className="py-3 px-3 text-sm text-right text-zinc-600 dark:text-zinc-400">{formatCurrency(dept.avgPerEmployee)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'Approval Status' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {approvalStatus.map((status) => (
                  <div key={status.status} className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">{status.status}</p>
                    <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">{formatCurrency(status.amount)}</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{status.count} claims</p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'Reimbursement Status' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {reimbursementStatus.map((status) => (
                  <div key={status.status} className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">{status.status}</p>
                    <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">{formatCurrency(status.amount)}</p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{status.count} claims</p>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'Trends' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                  <h4 className="font-medium text-zinc-900 dark:text-zinc-50 mb-3">Total Claims</h4>
                  <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{filteredClaims.length}</span>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">recorded claims</p>
                </div>
                <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                  <h4 className="font-medium text-zinc-900 dark:text-zinc-50 mb-3">Avg Claim Amount</h4>
                  <span className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{formatCurrency(avgClaimAmount)}</span>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">per claim</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
