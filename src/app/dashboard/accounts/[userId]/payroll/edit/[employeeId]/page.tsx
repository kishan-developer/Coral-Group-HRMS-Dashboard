'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Save } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface PayrollEntry {
  id: string;
  employeeId: string;
  name: string;
  department: string;
  basicSalary: number;
  deductions: number;
  netSalary: number;
  bankName: string;
  bankAccountNumber: string;
  bankIfscCode: string;
}

export default function EmployeePayrollEdit() {
  const params = useParams();
  const router = useRouter();
  const employeeId = params.employeeId as string;

  const [payrollData, setPayrollData] = useState<PayrollEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchEmployee();
  }, [employeeId]);

  const fetchEmployee = async () => {
    setLoading(true);
    setError(null);
    try {
      const isMongoId = /^[a-fA-F0-9]{24}$/.test(employeeId);
      const url = isMongoId ? `/employees/${employeeId}` : `/employees/employee-id/${employeeId}`;
      const res = await axiosInstance.get(url);
      const emp = res.data?.data;

      if (!emp) {
        setError('Employee record not found.');
        return;
      }

      const salary = Number(emp.salary) || 0;
      const pf = emp.pfNumber && salary > 0 ? Math.round(salary * 0.12) : 0;
      const esi = emp.esiNumber && salary > 0 ? Math.round(salary * 0.0075) : 0;
      const deductions = pf + esi;

      setPayrollData({
        id: emp._id,
        employeeId: emp.employeeId || emp._id,
        name: `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Employee',
        department: emp.department || 'Unassigned',
        basicSalary: salary,
        deductions,
        netSalary: Math.max(0, salary - deductions),
        bankName: emp.bankName || '',
        bankAccountNumber: emp.bankAccountNumber || '',
        bankIfscCode: emp.bankIfscCode || '',
      });
    } catch (err) {
      console.error('Error loading employee payroll:', err);
      setError('Failed to load employee payroll record.');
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

  const handleSave = async () => {
    if (!payrollData) return;
    setSaving(true);
    setError(null);
    try {
      await Promise.all([
        axiosInstance.put(`/employees/${payrollData.id}`, {
          salary: payrollData.basicSalary,
          bankName: payrollData.bankName,
          bankAccountNumber: payrollData.bankAccountNumber,
          bankIfscCode: payrollData.bankIfscCode,
        }),
        axiosInstance.put(`/payroll/salary/${payrollData.id}`, {
          basicSalary: payrollData.basicSalary,
          deductions: payrollData.deductions,
          netSalary: payrollData.netSalary,
        }),
      ]);
      router.back();
    } catch (err) {
      console.error('Error updating salary structure:', err);
      setError('Failed to save payroll changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleCalculate = () => {
    if (!payrollData) return;
    setPayrollData({
      ...payrollData,
      netSalary: Math.max(0, payrollData.basicSalary - payrollData.deductions),
    });
  };

  if (loading) {
    return <div className="p-8 text-sm text-zinc-500">Loading employee payroll...</div>;
  }

  if (!payrollData) {
    return (
      <div className="p-8 space-y-4">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-[#94cb3d] hover:text-[#7ab52f]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Payroll
        </button>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-8 text-center text-sm text-zinc-500">
          {error || 'No employee payroll record found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-[#94cb3d] hover:text-[#7ab52f] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Payroll
      </button>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6 max-w-2xl">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-6">Edit Payroll Entry</h1>

        {error && (
          <div className="mb-4 p-3 rounded-md bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Employee Name</label>
            <input
              type="text"
              value={payrollData.name}
              disabled
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-zinc-100 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Employee ID</label>
            <input
              type="text"
              value={payrollData.employeeId}
              disabled
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-zinc-100 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Department</label>
            <input
              type="text"
              value={payrollData.department}
              disabled
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-zinc-100 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Basic Salary</label>
            <input
              type="number"
              value={payrollData.basicSalary}
              onChange={(e) => setPayrollData({ ...payrollData, basicSalary: Number(e.target.value) })}
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Deductions</label>
            <input
              type="number"
              value={payrollData.deductions}
              onChange={(e) => setPayrollData({ ...payrollData, deductions: Number(e.target.value) })}
              className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
            />
          </div>

          <button
            type="button"
            onClick={handleCalculate}
            className="w-full px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
          >
            Calculate Net Salary
          </button>

          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Net Salary</label>
            <p className="text-2xl font-bold text-[#94cb3d]">
              {formatCurrency(payrollData.netSalary)}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Bank Name</label>
              <input
                type="text"
                value={payrollData.bankName}
                onChange={(e) => setPayrollData({ ...payrollData, bankName: e.target.value })}
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Account Number</label>
              <input
                type="text"
                value={payrollData.bankAccountNumber}
                onChange={(e) => setPayrollData({ ...payrollData, bankAccountNumber: e.target.value })}
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">IFSC Code</label>
              <input
                type="text"
                value={payrollData.bankIfscCode}
                onChange={(e) => setPayrollData({ ...payrollData, bankIfscCode: e.target.value })}
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button
            onClick={() => router.back()}
            className="flex-1 px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
