'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Printer } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface PayrollEntry {
  id: string;
  employeeId: string;
  name: string;
  department: string;
  basicSalary: number;
  reimbursements: number;
  deductions: number;
  netSalary: number;
  daysPresent: number;
  daysAbsent: number;
  daysLeave: number;
  status: string;
}

export default function EmployeePayslip() {
  const params = useParams();
  const router = useRouter();
  const employeeId = params.employeeId as string;

  const [payrollData, setPayrollData] = useState<PayrollEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const currentPeriodLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  useEffect(() => {
    fetchEmployeePayslip();
  }, [employeeId]);

  const fetchEmployeePayslip = async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const isMongoId = /^[a-fA-F0-9]{24}$/.test(employeeId);
      const empUrl = isMongoId ? `/employees/${employeeId}` : `/employees/employee-id/${employeeId}`;
      const empRes = await axiosInstance.get(empUrl);
      const emp = empRes.data?.data;

      if (!emp) {
        setNotFound(true);
        return;
      }

      let payslipExtras: any = null;
      try {
        const slipRes = await axiosInstance.get('/payroll/payslip', {
          params: { employeeId: emp.employeeId, month: currentMonth, year: currentYear },
        });
        payslipExtras = slipRes.data?.data;
      } catch {
        // Optional payslip attendance/reimbursement details
      }

      const basicSalary = Number(emp.salary) || 0;
      const reimbursements = Number(payslipExtras?.financials?.reimbursements) || 0;
      const pf = emp.pfNumber && basicSalary > 0 ? Math.round(basicSalary * 0.12) : 0;
      const esi = emp.esiNumber && basicSalary > 0 ? Math.round(basicSalary * 0.0075) : 0;
      const deductions = pf + esi;
      const netSalary = Math.max(0, basicSalary + reimbursements - deductions);

      setPayrollData({
        id: emp._id,
        employeeId: emp.employeeId || emp._id,
        name: `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Employee',
        department: payslipExtras?.employee?.department || emp.department || 'Unassigned',
        basicSalary,
        reimbursements,
        deductions,
        netSalary,
        daysPresent: Number(payslipExtras?.attendance?.daysPresent) || 0,
        daysAbsent: Number(payslipExtras?.attendance?.daysAbsent) || 0,
        daysLeave: Number(payslipExtras?.attendance?.daysLeave) || 0,
        status: emp.employeeStatus || 'Active',
      });
    } catch (error) {
      console.error('Error fetching employee payslip:', error);
      setNotFound(true);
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

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <div className="p-8 text-sm text-zinc-500">Loading payslip...</div>;
  }

  if (notFound || !payrollData) {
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
          No payslip record found for this employee.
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

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-8 max-w-2xl mx-auto">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Payslip</h1>
            <p className="text-zinc-600 dark:text-zinc-400 mt-1">{currentPeriodLabel}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-3 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
          </div>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-6 mb-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee Name</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{payrollData.name}</p>
            </div>
            <div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee ID</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{payrollData.employeeId}</p>
            </div>
            <div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Department</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{payrollData.department}</p>
            </div>
            <div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Status</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50 capitalize">{payrollData.status}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-6 mb-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Attendance Summary</h2>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-zinc-600 dark:text-zinc-400">Days Present</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{payrollData.daysPresent}</p>
            </div>
            <div>
              <p className="text-zinc-600 dark:text-zinc-400">Days Absent</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{payrollData.daysAbsent}</p>
            </div>
            <div>
              <p className="text-zinc-600 dark:text-zinc-400">Days on Leave</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50">{payrollData.daysLeave}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Salary Breakdown</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-zinc-600 dark:text-zinc-400">Basic Salary</span>
              <span className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(payrollData.basicSalary)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600 dark:text-zinc-400">Reimbursements</span>
              <span className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(payrollData.reimbursements)}</span>
            </div>
            <div className="flex justify-between text-red-600 dark:text-red-400">
              <span>Statutory Deductions (PF / ESI)</span>
              <span className="font-medium">-{formatCurrency(payrollData.deductions)}</span>
            </div>
            <div className="border-t border-zinc-200 dark:border-zinc-700 pt-3 mt-3">
              <div className="flex justify-between text-lg font-bold">
                <span className="text-zinc-900 dark:text-zinc-50">Net Salary</span>
                <span className="text-[#94cb3d]">{formatCurrency(payrollData.netSalary)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-6 mt-6">
          <div className="text-center text-sm text-zinc-600 dark:text-zinc-400">
            <p>This is a computer-generated payslip.</p>
            <p>Generated on: {new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
