'use client';

import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface Payslip {
  id: string;
  employeeId: string;
  name: string;
  department: string;
  month: string;
  year: string;
  basicSalary: number;
  netSalary: number;
  daysPresent: number;
  status: 'generated' | 'emailed' | 'downloaded';
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function Payslips() {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [selectedYear, setSelectedYear] = useState(String(now.getFullYear()));
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [payslipsData, setPayslipsData] = useState<Payslip[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);

  useEffect(() => {
    fetchPayslips();
  }, [selectedMonth, selectedYear]);

  const fetchPayslips = async () => {
    setLoading(true);
    try {
      const monthIdx = MONTH_NAMES.indexOf(selectedMonth);
      const queryParams: Record<string, string | number> = { page: 1, pageSize: 100 };
      if (monthIdx >= 0 && selectedYear !== 'All') {
        queryParams.month = monthIdx + 1;
        queryParams.year = Number(selectedYear);
      }

      const [payslipsRes, employeesRes] = await Promise.allSettled([
        axiosInstance.get('/payslips', { params: queryParams }),
        axiosInstance.get('/employees'),
      ]);

      const empList: any[] =
        employeesRes.status === 'fulfilled' && Array.isArray(employeesRes.value.data?.data)
          ? employeesRes.value.data.data
          : [];
      setEmployees(empList);

      const empMap = new Map<string, any>();
      empList.forEach((e) => {
        if (e._id) empMap.set(String(e._id), e);
        if (e.employeeId) empMap.set(String(e.employeeId), e);
      });

      const items: any[] =
        payslipsRes.status === 'fulfilled' && Array.isArray(payslipsRes.value.data?.data?.items)
          ? payslipsRes.value.data.data.items
          : [];

      const mapped: Payslip[] = items.map((item, idx) => {
        const emp = empMap.get(String(item.employeeId));
        const mNum = Number(item.month) || now.getMonth() + 1;
        const yNum = Number(item.year) || now.getFullYear();
        const salary = Number(emp?.salary) || 0;
        const pf = emp?.pfNumber && salary > 0 ? Math.round(salary * 0.12) : 0;
        const esi = emp?.esiNumber && salary > 0 ? Math.round(salary * 0.0075) : 0;

        return {
          id: `${item.employeeId}-${yNum}-${mNum}-${idx}`,
          employeeId: emp?.employeeId || String(item.employeeId || ''),
          name:
            (emp ? `${emp.firstName || ''} ${emp.lastName || ''}`.trim() : '') ||
            (item.employeeName && item.employeeName.trim() ? item.employeeName.trim() : 'Employee'),
          department: emp?.department || 'Unassigned',
          month: MONTH_NAMES[mNum - 1] || String(mNum),
          year: String(yNum),
          basicSalary: salary,
          netSalary: Math.max(0, salary - pf - esi),
          daysPresent: Number(item.daysPresent) || 0,
          status: 'generated',
        };
      });

      setPayslipsData(mapped);
    } catch (error) {
      console.error('Error fetching payslips:', error);
      setPayslipsData([]);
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

  const handleGeneratePayslips = async () => {
    if (employees.length === 0) return;
    setGenerating(true);
    try {
      const monthIdx = MONTH_NAMES.indexOf(selectedMonth);
      const targetMonth = monthIdx >= 0 ? monthIdx + 1 : now.getMonth() + 1;
      const targetYear = selectedYear !== 'All' ? Number(selectedYear) : now.getFullYear();

      await Promise.allSettled(
        employees.map((emp) =>
          axiosInstance.post('/payslips/generate', {
            employeeId: emp.employeeId || emp._id,
            month: targetMonth,
            year: targetYear,
          })
        )
      );
      await fetchPayslips();
    } catch (error) {
      console.error('Error generating payslips:', error);
    } finally {
      setGenerating(false);
    }
  };

  const handleDownloadPayslip = (payslip: Payslip) => {
    setSelectedPayslip(payslip);
    setShowViewModal(true);
    setPayslipsData((prev) =>
      prev.map((p) => (p.id === payslip.id ? { ...p, status: 'downloaded' as const } : p))
    );
  };

  const handleViewPayslip = (id: string) => {
    const payslip = payslipsData.find((p: Payslip) => p.id === id);
    if (payslip) {
      setSelectedPayslip(payslip);
      setShowViewModal(true);
    }
  };

  const departments = Array.from(new Set(payslipsData.map((p) => p.department).filter(Boolean)));

  const filteredPayslips = payslipsData.filter((p) => {
    const matchesMonth = selectedMonth === 'All' || p.month === selectedMonth;
    const matchesYear = selectedYear === 'All' || p.year === selectedYear;
    const matchesDept = selectedDepartment === 'All' || p.department === selectedDepartment;
    const matchesStatus = selectedStatus === 'All' || p.status === selectedStatus;
    return matchesMonth && matchesYear && matchesDept && matchesStatus;
  });

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
            Payslips
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Generate, view, and manage employee payslips
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleGeneratePayslips}
            disabled={generating || employees.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors disabled:opacity-50"
          >
            <Plus className="w-5 h-5" />
            {generating ? 'Generating...' : 'Bulk Generate'}
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6 mb-6">
        <div className="flex flex-wrap gap-4">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Months</option>
            {MONTH_NAMES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Years</option>
            {[now.getFullYear(), now.getFullYear() - 1, now.getFullYear() - 2].map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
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
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Status</option>
            <option value="generated">Generated</option>
            <option value="emailed">Emailed</option>
            <option value="downloaded">Downloaded</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-zinc-50 dark:bg-zinc-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Month</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Year</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Basic Salary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Net Salary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-zinc-500">
                    Loading payslips...
                  </td>
                </tr>
              ) : filteredPayslips.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredPayslips.map((payslip) => (
                  <tr key={payslip.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{payslip.name}</div>
                        <div className="text-sm text-zinc-600 dark:text-zinc-400">{payslip.employeeId}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {payslip.month}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {payslip.year}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(payslip.basicSalary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(payslip.netSalary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          payslip.status === 'emailed'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                            : payslip.status === 'downloaded'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300'
                        }`}
                      >
                        {payslip.status.charAt(0).toUpperCase() + payslip.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleViewPayslip(payslip.id)}
                          className="text-[#94cb3d] hover:text-[#7ab52f]"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleDownloadPayslip(payslip)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          Print
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showViewModal && selectedPayslip && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Payslip Details</h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.name}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee ID</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.employeeId}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Period</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.month} {selectedPayslip.year}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Days Present</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.daysPresent}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Basic Salary</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedPayslip.basicSalary)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Net Salary</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedPayslip.netSalary)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Status</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50 capitalize">{selectedPayslip.status}</p>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button
                onClick={() => window.print()}
                className="flex-1 px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors"
              >
                Print
              </button>
              <button
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedPayslip(null);
                }}
                className="flex-1 px-4 py-2 bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 rounded-md hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
