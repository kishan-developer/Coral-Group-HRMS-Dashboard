'use client';

import { useState, useEffect } from 'react';
import { Search, Download, Printer, Eye, ChevronLeft } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface Payslip {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  department: string;
  designation: string;
  month: string;
  year: string;
  basicSalary: number;
  hra: number;
  medicalAllowance: number;
  specialAllowance: number;
  grossSalary: number;
  pf: number;
  esi: number;
  professionalTax: number;
  tds: number;
  totalDeductions: number;
  netSalary: number;
  paidDate?: string;
  workingDays: number;
  presentDays: number;
  absentDays: number;
  paidLeaves: number;
  unpaidLeaves: number;
  bankAccount: string;
  bankName: string;
  ifsc: string;
  pan: string;
  joiningDate?: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function PayrollPayslips() {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState('All');
  const [selectedYear, setSelectedYear] = useState(String(now.getFullYear()));
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewMode, setViewMode] = useState<'detailed' | 'pdf'>('detailed');
  const [loading, setLoading] = useState(true);
  const [payslips, setPayslips] = useState<Payslip[]>([]);

  useEffect(() => {
    fetchPayslips();
  }, [selectedMonth, selectedYear]);

  const fetchPayslips = async () => {
    setLoading(true);
    try {
      const monthIndex = MONTH_NAMES.indexOf(selectedMonth);
      const queryParams: Record<string, string | number> = { page: 1, pageSize: 100 };
      if (monthIndex >= 0 && selectedYear !== 'All') {
        queryParams.month = monthIndex + 1;
        queryParams.year = Number(selectedYear);
      }

      const [payslipsRes, employeesRes] = await Promise.allSettled([
        axiosInstance.get('/payslips', { params: queryParams }),
        axiosInstance.get('/employees'),
      ]);

      const rawItems: any[] =
        payslipsRes.status === 'fulfilled' && Array.isArray(payslipsRes.value.data?.data?.items)
          ? payslipsRes.value.data.data.items
          : [];

      const employees: any[] =
        employeesRes.status === 'fulfilled' && Array.isArray(employeesRes.value.data?.data)
          ? employeesRes.value.data.data
          : [];

      const empByKey = new Map<string, any>();
      employees.forEach((emp) => {
        if (emp._id) empByKey.set(String(emp._id), emp);
        if (emp.employeeId) empByKey.set(String(emp.employeeId), emp);
      });

      const mapped: Payslip[] = rawItems.map((item: any, idx: number) => {
        const emp = empByKey.get(String(item.employeeId)) || null;
        const mNum = Number(item.month) || now.getMonth() + 1;
        const yNum = Number(item.year) || now.getFullYear();
        const salary = Number(emp?.salary) || 0;
        const pf = emp?.pfNumber && salary > 0 ? Math.round(salary * 0.12) : 0;
        const esi = emp?.esiNumber && salary > 0 ? Math.round(salary * 0.0075) : 0;
        const totalDeductions = pf + esi;
        const netSalary = Math.max(0, salary - totalDeductions);
        const daysPresent = Number(item.daysPresent) || 0;
        const daysAbsent = Number(item.daysAbsent) || 0;
        const daysLeave = Number(item.daysLeave) || 0;

        return {
          id: `${item.employeeId}-${yNum}-${mNum}-${idx}`,
          employeeId: emp?.employeeId || String(item.employeeId || ''),
          employeeName:
            (emp ? `${emp.firstName || ''} ${emp.lastName || ''}`.trim() : '') ||
            (item.employeeName && item.employeeName.trim() ? item.employeeName.trim() : 'Employee'),
          employeeEmail: emp?.email || '',
          department: emp?.department || 'Unassigned',
          designation: emp?.designation || emp?.role || '-',
          month: MONTH_NAMES[mNum - 1] || String(mNum),
          year: String(yNum),
          basicSalary: salary,
          hra: 0,
          medicalAllowance: 0,
          specialAllowance: 0,
          grossSalary: salary,
          pf,
          esi,
          professionalTax: 0,
          tds: 0,
          totalDeductions,
          netSalary,
          workingDays: daysPresent + daysAbsent + daysLeave,
          presentDays: daysPresent,
          absentDays: daysAbsent,
          paidLeaves: daysLeave,
          unpaidLeaves: 0,
          bankAccount: emp?.bankAccountNumber || '-',
          bankName: emp?.bankName || '-',
          ifsc: emp?.bankIfscCode || '-',
          pan: emp?.panNumber || '-',
          joiningDate: emp?.joiningDate,
        };
      });

      setPayslips(mapped);
    } catch (error) {
      console.error('Error fetching payslips:', error);
      setPayslips([]);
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

  const handleView = (payslip: Payslip) => {
    setSelectedPayslip(payslip);
    setShowViewModal(true);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportAll = () => {
    if (filteredPayslips.length === 0) return;
    const headers = ['Employee ID', 'Name', 'Department', 'Month', 'Year', 'Gross Salary', 'Deductions', 'Net Salary'];
    const csv = [
      headers.join(','),
      ...filteredPayslips.map((p) =>
        [p.employeeId, p.employeeName, p.department, p.month, p.year, p.grossSalary, p.totalDeductions, p.netSalary]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payslips-${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const departments = Array.from(new Set(payslips.map((p) => p.department).filter(Boolean)));

  const filteredPayslips = payslips.filter((payslip) => {
    const matchesMonth = selectedMonth === 'All' || payslip.month === selectedMonth;
    const matchesYear = selectedYear === 'All' || payslip.year === selectedYear;
    const matchesDepartment = selectedDepartment === 'All' || payslip.department === selectedDepartment;
    const matchesMinSalary = minSalary === '' || payslip.netSalary >= Number(minSalary);
    const matchesMaxSalary = maxSalary === '' || payslip.netSalary <= Number(maxSalary);
    const matchesSearch =
      searchTerm === '' ||
      payslip.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payslip.employeeId.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesMonth && matchesYear && matchesDepartment && matchesMinSalary && matchesMaxSalary && matchesSearch;
  });

  return (
    <div className="p-8 space-y-6">
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-content,
          .print-content * {
            visibility: visible;
          }
          .print-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px;
            background: white;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="flex items-center justify-between no-print">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Payslips</h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">View and download employee payslips</p>
        </div>
        <button
          onClick={handleExportAll}
          disabled={filteredPayslips.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6 no-print">
        <div className="flex flex-wrap gap-4 mb-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
              />
            </div>
          </div>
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
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Min Salary"
            value={minSalary}
            onChange={(e) => setMinSalary(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          />
          <input
            type="number"
            placeholder="Max Salary"
            value={maxSalary}
            onChange={(e) => setMaxSalary(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          />
        </div>

        <div className="overflow-x-auto no-print">
          <table className="w-full min-w-[900px]">
            <thead className="bg-zinc-50 dark:bg-zinc-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Department</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Period</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Gross Salary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Deductions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Net Salary</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Days Present</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-sm text-zinc-500">
                    Loading payslips...
                  </td>
                </tr>
              ) : filteredPayslips.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredPayslips.map((payslip) => (
                  <tr key={payslip.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{payslip.employeeName}</div>
                        <div className="text-sm text-zinc-600 dark:text-zinc-400">{payslip.employeeId}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {payslip.department}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                      {payslip.month} {payslip.year}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 dark:text-green-400">
                      {formatCurrency(payslip.grossSalary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 dark:text-red-400">
                      {formatCurrency(payslip.totalDeductions)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(payslip.netSalary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {payslip.presentDays}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleView(payslip)}
                          className="text-blue-600 hover:text-blue-800"
                          title="View Payslip"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            handleView(payslip);
                            setTimeout(() => window.print(), 200);
                          }}
                          className="text-purple-600 hover:text-purple-800"
                          title="Print Payslip"
                        >
                          <Printer className="h-4 w-4" />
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
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 no-print">
          <div className="print-content bg-white dark:bg-zinc-800 rounded-lg p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6 no-print">
              <div className="flex gap-2">
                <button
                  onClick={() => setViewMode('detailed')}
                  className={`px-4 py-2 rounded-md transition-colors ${
                    viewMode === 'detailed'
                      ? 'bg-[#94cb3d] text-white'
                      : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  Detailed View
                </button>
                <button
                  onClick={() => setViewMode('pdf')}
                  className={`px-4 py-2 rounded-md transition-colors ${
                    viewMode === 'pdf'
                      ? 'bg-[#94cb3d] text-white'
                      : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  PDF View
                </button>
              </div>
              <button
                onClick={() => setShowViewModal(false)}
                className="text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            </div>

            {viewMode === 'detailed' ? (
              <>
                <div className="border-b-2 border-[#94cb3d] pb-4 mb-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <h1 className="text-2xl font-bold text-[#94cb3d]">CORAL GROUP</h1>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Payslip for {selectedPayslip.month} {selectedPayslip.year}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div className="space-y-2">
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-700 pb-2">
                      Employee Information
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <span className="text-zinc-600 dark:text-zinc-400">Name:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.employeeName}</span>
                      <span className="text-zinc-600 dark:text-zinc-400">Employee ID:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.employeeId}</span>
                      <span className="text-zinc-600 dark:text-zinc-400">Department:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.department}</span>
                      <span className="text-zinc-600 dark:text-zinc-400">Designation:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.designation}</span>
                      <span className="text-zinc-600 dark:text-zinc-400">Joining Date:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">
                        {selectedPayslip.joiningDate ? new Date(selectedPayslip.joiningDate).toLocaleDateString() : '-'}
                      </span>
                      <span className="text-zinc-600 dark:text-zinc-400">PAN:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.pan}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 border-b border-zinc-200 dark:border-zinc-700 pb-2">
                      Bank Details
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <span className="text-zinc-600 dark:text-zinc-400">Bank Name:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.bankName}</span>
                      <span className="text-zinc-600 dark:text-zinc-400">Account No:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.bankAccount}</span>
                      <span className="text-zinc-600 dark:text-zinc-400">IFSC Code:</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-50">{selectedPayslip.ifsc}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg mb-6">
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-3">Attendance Summary</h3>
                  <div className="grid grid-cols-4 gap-4 text-center">
                    <div>
                      <p className="text-2xl font-bold text-[#94cb3d]">{selectedPayslip.workingDays}</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">Logged Days</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">{selectedPayslip.presentDays}</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">Present</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400">{selectedPayslip.absentDays}</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">Absent</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{selectedPayslip.paidLeaves}</p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">Leaves</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div className="border border-zinc-200 dark:border-zinc-700 rounded-lg overflow-hidden">
                    <div className="bg-green-50 dark:bg-green-900/20 p-3">
                      <h3 className="font-semibold text-green-700 dark:text-green-400">Earnings</h3>
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-zinc-600 dark:text-zinc-400">Basic Salary</span>
                        <span className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedPayslip.basicSalary)}</span>
                      </div>
                      <div className="flex justify-between font-semibold pt-2 border-t border-zinc-200 dark:border-zinc-700">
                        <span className="text-zinc-900 dark:text-zinc-50">Gross Salary</span>
                        <span className="text-green-600 dark:text-green-400">{formatCurrency(selectedPayslip.grossSalary)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="border border-zinc-200 dark:border-zinc-700 rounded-lg overflow-hidden">
                    <div className="bg-red-50 dark:bg-red-900/20 p-3">
                      <h3 className="font-semibold text-red-700 dark:text-red-400">Deductions</h3>
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-zinc-600 dark:text-zinc-400">PF (Provident Fund)</span>
                        <span className="font-medium text-red-600 dark:text-red-400">{formatCurrency(selectedPayslip.pf)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-zinc-600 dark:text-zinc-400">ESI</span>
                        <span className="font-medium text-red-600 dark:text-red-400">{formatCurrency(selectedPayslip.esi)}</span>
                      </div>
                      <div className="flex justify-between font-semibold pt-2 border-t border-zinc-200 dark:border-zinc-700">
                        <span className="text-zinc-900 dark:text-zinc-50">Total Deductions</span>
                        <span className="text-red-600 dark:text-red-400">{formatCurrency(selectedPayslip.totalDeductions)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-[#94cb3d] bg-opacity-10 dark:bg-[#94cb3d] dark:bg-opacity-10 p-6 rounded-lg mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Net Salary Payable</span>
                    <span className="text-3xl font-bold text-[#94cb3d]">{formatCurrency(selectedPayslip.netSalary)}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="border-2 border-gray-400 p-6 text-sm bg-white text-black">
                <div className="flex justify-between items-start border-b-2 border-gray-600 pb-4 mb-4">
                  <div>
                    <h1 className="text-xl font-bold text-gray-900">CORAL GROUP</h1>
                    <p className="text-xs text-gray-700">
                      Salary Slip - {selectedPayslip.month} {selectedPayslip.year}
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="text-gray-900">
                      <strong>Employee ID:</strong> {selectedPayslip.employeeId}
                    </p>
                  </div>
                </div>
                <table className="w-full text-xs mb-4">
                  <tbody>
                    <tr>
                      <td className="py-1 text-gray-900"><strong>Name:</strong> {selectedPayslip.employeeName}</td>
                      <td className="py-1 text-gray-900"><strong>Designation:</strong> {selectedPayslip.designation}</td>
                      <td className="py-1 text-gray-900"><strong>Department:</strong> {selectedPayslip.department}</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-gray-900"><strong>PAN:</strong> {selectedPayslip.pan}</td>
                      <td className="py-1 text-gray-900"><strong>Bank:</strong> {selectedPayslip.bankName}</td>
                      <td className="py-1 text-gray-900"><strong>Account:</strong> {selectedPayslip.bankAccount}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="border-2 border-gray-600 p-3 bg-gray-50 flex justify-between items-center">
                  <span className="font-bold text-sm text-gray-900">NET SALARY PAYABLE</span>
                  <span className="font-bold text-lg text-gray-900">{formatCurrency(selectedPayslip.netSalary)}</span>
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-6 no-print">
              <button
                onClick={handlePrint}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors"
              >
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </button>
              <button
                onClick={() => setShowViewModal(false)}
                className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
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
