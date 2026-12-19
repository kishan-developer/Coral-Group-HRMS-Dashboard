'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  Wallet,
  Plus,
  Search,
  Eye,
  TrendingUp,
  CheckCircle2,
  Clock,
  XCircle,
  X,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface Expense {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  status: 'Approved' | 'Pending' | 'Rejected' | 'Paid' | 'Forwarded to Payroll';
}

export default function ExpensesPage() {
  const params = useParams();
  const userId = params.userId as string;

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const [formData, setFormData] = useState({
    employeeId: '',
    category: 'Travel',
    description: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchExpensesFromBackend();
  }, [userId]);

  const fetchExpensesFromBackend = async () => {
    setLoading(true);
    try {
      const [reimbRes, empRes] = await Promise.allSettled([
        axiosInstance.get('/reimbursements', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/employees'),
      ]);

      const empList: any[] =
        empRes.status === 'fulfilled' && Array.isArray(empRes.value.data?.data)
          ? empRes.value.data.data
          : [];
      setEmployees(empList);

      const empMap = new Map<string, any>();
      empList.forEach((e) => {
        if (e._id) empMap.set(String(e._id), e);
        if (e.employeeId) empMap.set(String(e.employeeId), e);
      });

      const items: any[] =
        reimbRes.status === 'fulfilled' && Array.isArray(reimbRes.value.data?.data?.items)
          ? reimbRes.value.data.data.items
          : [];

      const liveItems: Expense[] = items.map((item: any) => {
        const rawEmp = item.employeeId;
        const empObj =
          typeof rawEmp === 'object' && rawEmp !== null ? rawEmp : empMap.get(String(rawEmp));
        return {
          id: item._id,
          employeeId: empObj?.employeeId || (typeof rawEmp === 'string' ? rawEmp : ''),
          employeeName:
            empObj
              ? `${empObj.firstName || ''} ${empObj.lastName || ''}`.trim() || empObj.email || 'Employee'
              : 'Employee',
          department: empObj?.department || 'Unassigned',
          category: item.claimType || 'Other',
          description: item.description || '-',
          amount: Number(item.amountClaimed) || 0,
          date: item.claimDate
            ? String(item.claimDate).split('T')[0]
            : item.submittedOn
            ? String(item.submittedOn).split('T')[0]
            : '',
          status: item.status || 'Pending',
        };
      });

      setExpenses(liveItems);
    } catch (error) {
      console.error('Error fetching expenses:', error);
      setExpenses([]);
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

  const handleAdd = async () => {
    if (!formData.employeeId || !formData.amount) {
      showToast('Please select an employee and amount.', 'info');
      return;
    }
    try {
      await axiosInstance.post('/reimbursements', {
        employeeId: formData.employeeId,
        claimType: formData.category,
        claimDate: formData.date,
        amountClaimed: Number(formData.amount),
        description: formData.description,
      });
      setShowAddForm(false);
      setFormData({
        employeeId: '',
        category: 'Travel',
        description: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
      });
      showToast('New expense entry recorded!', 'success');
      fetchExpensesFromBackend();
    } catch (error) {
      console.error('Error recording expense:', error);
      showToast('Failed to record expense.', 'info');
    }
  };

  const handleApprove = async (id: string, name: string) => {
    try {
      await axiosInstance.post(`/reimbursements/${id}/approve`);
      setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, status: 'Approved' } : e)));
      showToast(`Approved expense payout for ${name}!`, 'success');
    } catch (error) {
      console.error('Error approving expense:', error);
      showToast('Failed to approve expense.', 'info');
    }
  };

  const handleReject = async (id: string, name: string) => {
    try {
      await axiosInstance.post(`/reimbursements/${id}/reject`, { rejectionReason: 'Rejected by Accounts' });
      setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, status: 'Rejected' } : e)));
      showToast(`Rejected expense for ${name}`, 'info');
    } catch (error) {
      console.error('Error rejecting expense:', error);
      showToast('Failed to reject expense.', 'info');
    }
  };

  const departments = Array.from(new Set(expenses.map((e) => e.department).filter(Boolean)));
  const categories = Array.from(new Set(expenses.map((e) => e.category).filter(Boolean)));

  const filteredExpenses = expenses.filter((e) => {
    const matchesDepartment = selectedDepartment === 'All' || e.department === selectedDepartment;
    const matchesCategory = selectedCategory === 'All' || e.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || e.status === selectedStatus;
    const matchesSearch =
      searchTerm === '' ||
      e.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesDepartment && matchesCategory && matchesStatus && matchesSearch;
  });

  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const approvedExpenses = filteredExpenses
    .filter((e) => e.status === 'Approved' || e.status === 'Paid')
    .reduce((sum, e) => sum + e.amount, 0);
  const pendingExpenses = filteredExpenses
    .filter((e) => e.status === 'Pending' || e.status === 'Forwarded to Payroll')
    .reduce((sum, e) => sum + e.amount, 0);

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
              <Wallet className="h-5 w-5 text-[#94cb3d]" />
              Corporate Expenses & Payout Audit
            </h1>
            <Badge variant="brand">{expenses.length} Total Records</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Track company expenditure, approve office hardware, salary disbursements, and travel claims.
          </p>
        </div>

        <Button
          onClick={() => setShowAddForm(true)}
          className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium"
        >
          <Plus className="h-4 w-4 mr-1.5" /> Record New Expense
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-zinc-500 uppercase">Total Expenses</p>
              <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">{formatCurrency(totalExpenses)}</p>
            </div>
            <div className="p-3 bg-red-500/15 text-red-500 rounded-full">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-zinc-500 uppercase">Approved & Paid</p>
              <p className="text-2xl font-bold text-[#94cb3d] mt-1">{formatCurrency(approvedExpenses)}</p>
            </div>
            <div className="p-3 bg-[#94cb3d]/15 text-[#94cb3d] rounded-full">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-zinc-500 uppercase">Pending Review</p>
              <p className="text-2xl font-bold text-amber-500 mt-1">{formatCurrency(pendingExpenses)}</p>
            </div>
            <div className="p-3 bg-amber-500/15 text-amber-500 rounded-full">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search expense description or employee..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 focus:ring-2 focus:ring-[#94cb3d]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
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
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Paid">Paid</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      <Card className="rounded-lg">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-medium">
              <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Employee</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Department</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Category</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Description</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Amount</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Date</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">Status</th>
                  <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-xs text-zinc-500">
                      Loading expenses...
                    </td>
                  </tr>
                ) : filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-xs text-zinc-500">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((expense) => (
                    <tr key={expense.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{expense.employeeName}</p>
                        <span className="text-[10px] font-mono text-zinc-500">{expense.employeeId}</span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300">{expense.department}</td>
                      <td className="px-4 py-3.5">
                        <Badge variant="secondary" className="text-[10px] font-bold uppercase">
                          {expense.category}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-500 max-w-xs truncate">{expense.description}</td>
                      <td className="px-4 py-3.5 text-xs font-bold text-[#94cb3d] font-mono">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-500 font-mono">{expense.date || '-'}</td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            expense.status === 'Approved' || expense.status === 'Paid'
                              ? 'success'
                              : expense.status === 'Rejected'
                              ? 'destructive'
                              : 'brand'
                          }
                          className="text-[10px] uppercase font-bold"
                        >
                          {expense.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedExpense(expense);
                              setShowViewModal(true);
                            }}
                            className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-emerald-600 transition-colors"
                            title="View Expense Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {expense.status === 'Pending' && (
                            <>
                              <button
                                onClick={() => handleApprove(expense.id, expense.employeeName)}
                                className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[#94cb3d] transition-colors"
                                title="Approve Payout"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleReject(expense.id, expense.employeeName)}
                                className="p-1.5 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-red-500 transition-colors"
                                title="Reject Expense"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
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

      {showAddForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6 max-w-md w-full space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">Record New Expense</h3>
              <button onClick={() => setShowAddForm(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Employee</label>
                <select
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                >
                  <option value="">Select Employee</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {`${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                >
                  <option value="Travel">Travel</option>
                  <option value="Medical">Medical</option>
                  <option value="Training">Training</option>
                  <option value="Office">Office</option>
                  <option value="Equipment">Equipment</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Amount (INR)</label>
                <input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                />
              </div>
              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleAdd} className="bg-[#94cb3d] text-white hover:bg-[#82b632]">
                Save Expense
              </Button>
            </div>
          </div>
        </div>
      )}

      {showViewModal && selectedExpense && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-6 max-w-md w-full space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">Expense Details</h3>
              <button onClick={() => setShowViewModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-zinc-600 dark:text-zinc-400">
              Employee: <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedExpense.employeeName} ({selectedExpense.employeeId})</span>
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Department: <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedExpense.department}</span>
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Category: <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedExpense.category}</span>
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Amount: <span className="font-medium text-[#94cb3d]">{formatCurrency(selectedExpense.amount)}</span>
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Date: <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedExpense.date || '-'}</span>
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Status: <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedExpense.status}</span>
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              Description: <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedExpense.description}</span>
            </p>
            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => setShowViewModal(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
