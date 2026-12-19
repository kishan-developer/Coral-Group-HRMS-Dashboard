'use client';

import { useEffect, useState } from 'react';
import { FileText, Download } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

export default function LeaveReports() {
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [employees, setEmployees] = useState<Array<{ id: string; name: string }>>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [branches, setBranches] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    axiosInstance
      .get('/users', { params: { limit: 100 } })
      .then((res) => {
        if (!mounted) return;
        const usersRaw =
          res.data?.data?.users ||
          res.data?.data?.items ||
          (Array.isArray(res.data?.data) ? res.data.data : []);
        setEmployees(
          usersRaw.map((u: any) => ({
            id: String(u._id || u.id),
            name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.name || u.email || 'Employee',
          }))
        );
        setDepartments(
          Array.from(new Set(usersRaw.map((u: any) => u.department).filter(Boolean))).sort() as string[]
        );
        setBranches(
          Array.from(new Set(usersRaw.map((u: any) => u.branch || u.workLocation).filter(Boolean))).sort() as string[]
        );
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleDownloadCSV = async () => {
    try {
      const res = await axiosInstance.get('/leaves');
      const rows =
        res.data?.data?.leaves ||
        res.data?.data?.items ||
        (Array.isArray(res.data?.data) ? res.data.data : []);
      const headers = ['Employee', 'Leave Type', 'From Date', 'To Date', 'Status', 'Reason'];
      const csv = [
        headers.join(','),
        ...rows.map((l: any) => {
          const empName = l.employeeId?.firstName
            ? `${l.employeeId.firstName} ${l.employeeId.lastName || ''}`.trim()
            : l.employeeName || '';
          return [empName, l.leaveType, l.fromDate, l.toDate, l.status, l.reason]
            .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
            .join(',');
        }),
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'leave-report.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export leave report:', err);
    }
  };

  return (
    <div>
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-6">Generate Reports</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Employee</label>
          <select
            value={selectedEmployee}
            onChange={(e) => setSelectedEmployee(e.target.value)}
            className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
          >
            <option value="">All Employees</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Department</label>
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Branch</label>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Date Range</label>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
          >
            <option value="">Select Range</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end mb-6">
        <button
          onClick={handleDownloadCSV}
          className="flex items-center gap-2 px-6 py-3 bg-[#94cb3d] text-white rounded-lg font-medium hover:bg-[#7ab32e] transition-colors"
        >
          <FileText className="h-5 w-5" />
          Generate Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5 border border-zinc-200 dark:border-zinc-700 hover:border-[#94cb3d] transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
              <FileText className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">Excel Report</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Detailed data in spreadsheet</p>
            </div>
          </div>
          <button
            onClick={handleDownloadCSV}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            Download Excel
          </button>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5 border border-zinc-200 dark:border-zinc-700 hover:border-[#94cb3d] transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-red-100 dark:bg-red-900/20 rounded-lg">
              <FileText className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">PDF Report</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Printable document format</p>
            </div>
          </div>
          <button
            onClick={() => window.print()}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5 border border-zinc-200 dark:border-zinc-700 hover:border-[#94cb3d] transition-colors">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
              <FileText className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">CSV Report</h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">Comma-separated values</p>
            </div>
          </div>
          <button
            onClick={handleDownloadCSV}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            Download CSV
          </button>
        </div>
      </div>
    </div>
  );
}
