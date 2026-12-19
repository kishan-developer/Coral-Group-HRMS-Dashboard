'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface PayrollEntry {
  id: string;
  employeeId: string;
  name: string;
  department: string;
  basicSalary: number;
  deductions: number;
  netSalary: number;
  status: string;
}

interface AttendanceData {
  month: string;
  present: number;
  absent: number;
  leave: number;
  totalDays: number;
}

interface EmployeeLeave {
  clBalance: number;
  plBalance: number;
}

export default function EmployeePayrollView() {
  const params = useParams();
  const router = useRouter();
  const employeeId = params.employeeId as string;

  const [payrollData, setPayrollData] = useState<PayrollEntry | null>(null);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [attendanceData, setAttendanceData] = useState<AttendanceData[]>([]);
  const [employeeLeave, setEmployeeLeave] = useState<EmployeeLeave>({ clBalance: 0, plBalance: 0 });
  const [calculatedSalary, setCalculatedSalary] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEmployeeDetails();
  }, [employeeId]);

  const fetchEmployeeDetails = async () => {
    setLoading(true);
    try {
      const isMongoId = /^[a-fA-F0-9]{24}$/.test(employeeId);
      const empUrl = isMongoId ? `/employees/${employeeId}` : `/employees/employee-id/${employeeId}`;
      const empRes = await axiosInstance.get(empUrl);
      const emp = empRes.data?.data;

      if (!emp) {
        setPayrollData(null);
        return;
      }

      const basicSalary = Number(emp.salary) || 0;
      const pf = emp.pfNumber && basicSalary > 0 ? Math.round(basicSalary * 0.12) : 0;
      const esi = emp.esiNumber && basicSalary > 0 ? Math.round(basicSalary * 0.0075) : 0;
      const deductions = pf + esi;

      setPayrollData({
        id: emp._id,
        employeeId: emp.employeeId || emp._id,
        name: `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Employee',
        department: emp.department || 'Unassigned',
        basicSalary,
        deductions,
        netSalary: Math.max(0, basicSalary - deductions),
        status: emp.employeeStatus || 'Active',
      });

      const [attRes, leaveRes] = await Promise.allSettled([
        axiosInstance.get(`/attendance/employee/${emp._id}`),
        axiosInstance.get(`/leaves/balance/${emp._id}`),
      ]);

      if (leaveRes.status === 'fulfilled' && leaveRes.value.data?.data) {
        const bal = leaveRes.value.data.data;
        setEmployeeLeave({
          clBalance: Number(bal.casualLeave?.remaining ?? bal.clBalance ?? 0),
          plBalance: Number(bal.privilegeLeave?.remaining ?? bal.plBalance ?? 0),
        });
      }

      if (attRes.status === 'fulfilled') {
        const records = Array.isArray(attRes.value.data?.data)
          ? attRes.value.data.data
          : Array.isArray(attRes.value.data?.data?.items)
          ? attRes.value.data.data.items
          : [];

        const grouped = new Map<string, AttendanceData>();
        records.forEach((rec: any) => {
          const d = rec.date ? new Date(rec.date) : null;
          if (!d || isNaN(d.getTime())) return;
          const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
          const current = grouped.get(label) || { month: label, present: 0, absent: 0, leave: 0, totalDays: 0 };
          current.totalDays += 1;
          if (rec.status === 'Present') current.present += 1;
          else if (rec.status === 'Absent') current.absent += 1;
          else if (rec.status === 'Leave') current.leave += 1;
          grouped.set(label, current);
        });

        const attList = Array.from(grouped.values());
        setAttendanceData(attList);
        if (attList.length > 0) {
          setSelectedMonth(attList[0].month);
        }
      }
    } catch (error) {
      console.error('Error fetching employee payroll details:', error);
      setPayrollData(null);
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

  const calculateSalary = () => {
    if (!payrollData) return;

    const selectedAttendance = attendanceData.find((a) => a.month === selectedMonth);
    if (!selectedAttendance || selectedAttendance.totalDays === 0) {
      setCalculatedSalary(payrollData.netSalary);
      return;
    }

    const perDaySalary = payrollData.basicSalary / selectedAttendance.totalDays;
    const unpaidDeduction = selectedAttendance.absent * perDaySalary;
    const calculatedNet = Math.max(0, payrollData.basicSalary - payrollData.deductions - unpaidDeduction);
    setCalculatedSalary(calculatedNet);
  };

  if (loading) {
    return <div className="p-8 text-sm text-zinc-500">Loading employee payroll details...</div>;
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
          Employee payroll record not found.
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

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6 mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-6">Employee Payroll Details</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee Name</p>
            <p className="font-medium text-zinc-900 dark:text-zinc-50 text-lg">{payrollData.name}</p>
          </div>
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee ID</p>
            <p className="font-medium text-zinc-900 dark:text-zinc-50 text-lg">{payrollData.employeeId}</p>
          </div>
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Department</p>
            <p className="font-medium text-zinc-900 dark:text-zinc-50 text-lg">{payrollData.department}</p>
          </div>
          <div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Status</p>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
              {payrollData.status}
            </span>
          </div>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-6 mb-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Leave Balance</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">CL Balance</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{employeeLeave.clBalance}</p>
              </div>
            </div>
            <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">PL Balance</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{employeeLeave.plBalance}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Attendance Summary</h2>
            {attendanceData.length > 0 && (
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
              >
                {attendanceData.map((att) => (
                  <option key={att.month} value={att.month}>
                    {att.month}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-zinc-50 dark:bg-zinc-900">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Month</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Present</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Absent</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Leave</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Total Days Logged</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                {attendanceData.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-sm text-zinc-500">
                      No attendance records found.
                    </td>
                  </tr>
                ) : (
                  attendanceData.map((att) => (
                    <tr key={att.month} className={att.month === selectedMonth ? 'bg-[#94cb3d]/10' : ''}>
                      <td className="px-4 py-3 text-sm font-medium text-zinc-900 dark:text-zinc-50">{att.month}</td>
                      <td className="px-4 py-3 text-sm text-green-600 dark:text-green-400">{att.present}</td>
                      <td className="px-4 py-3 text-sm text-red-600 dark:text-red-400">{att.absent}</td>
                      <td className="px-4 py-3 text-sm text-blue-600 dark:text-blue-400">{att.leave}</td>
                      <td className="px-4 py-3 text-sm text-zinc-900 dark:text-zinc-50">{att.totalDays}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Salary Calculation</h2>
            <button
              onClick={calculateSalary}
              className="px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors"
            >
              Calculate Salary
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Basic Salary</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50 text-lg">{formatCurrency(payrollData.basicSalary)}</p>
            </div>
            <div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Deductions</p>
              <p className="font-medium text-red-600 dark:text-red-400 text-lg">{formatCurrency(payrollData.deductions)}</p>
            </div>
            <div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Standard Net Salary</p>
              <p className="font-medium text-zinc-900 dark:text-zinc-50 text-lg">{formatCurrency(payrollData.netSalary)}</p>
            </div>
            <div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">Calculated Net Salary (Attendance-wise)</p>
              <p className="font-medium text-[#94cb3d] text-2xl">
                {calculatedSalary !== null ? formatCurrency(calculatedSalary) : 'Click Calculate'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
