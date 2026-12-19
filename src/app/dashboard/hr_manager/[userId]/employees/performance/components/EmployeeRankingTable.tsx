'use client';

import { useState } from 'react';
import { Search, ArrowUpDown, Download, Eye } from 'lucide-react';

export interface RankedEmployee {
  id: string;
  rank: number;
  employeeId?: string;
  name: string;
  department: string;
  branch?: string;
  role?: string;
  joiningDate?: string;
  attendance: string;
  tasksCompleted: number;
  sales: string;
  score: number;
  productivity?: number;
  achievement?: number;
  status?: string;
  remarks?: string;
}

interface EmployeeRankingTableProps {
  employees?: RankedEmployee[];
  onEmployeeClick: (employee: RankedEmployee) => void;
}

export default function EmployeeRankingTable({ employees = [], onEmployeeClick }: EmployeeRankingTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof RankedEmployee; direction: 'asc' | 'desc' }>({
    key: 'score',
    direction: 'desc',
  });

  const handleSort = (key: keyof RankedEmployee) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const filteredEmployees = employees
    .filter(
      (emp) =>
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.department.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      const aValue = a[sortConfig.key] ?? '';
      const bValue = b[sortConfig.key] ?? '';
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortConfig.direction === 'asc' ? aValue - bValue : bValue - aValue;
      }
      return sortConfig.direction === 'asc'
        ? String(aValue).localeCompare(String(bValue))
        : String(bValue).localeCompare(String(aValue));
    });

  const handleExportCSV = () => {
    const headers = ['Rank', 'Employee', 'Department', 'Attendance', 'Tasks Completed', 'Sales', 'Score'];
    const csv = [
      headers.join(','),
      ...filteredEmployees.map((e) =>
        [e.rank, e.name, e.department, e.attendance, e.tasksCompleted, e.sales, `${e.score}%`]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'employee-performance-ranking.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Employee Ranking</h2>
        <div className="flex gap-2 mt-2 sm:mt-0">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            CSV
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            PDF
          </button>
        </div>
      </div>

      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Search employees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-700">
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Rank</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer" onClick={() => handleSort('name')}>
                <div className="flex items-center gap-1">Employee <ArrowUpDown className="h-3 w-3" /></div>
              </th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer" onClick={() => handleSort('department')}>
                <div className="flex items-center gap-1">Department <ArrowUpDown className="h-3 w-3" /></div>
              </th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer" onClick={() => handleSort('attendance')}>
                <div className="flex items-center gap-1">Attendance <ArrowUpDown className="h-3 w-3" /></div>
              </th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer" onClick={() => handleSort('tasksCompleted')}>
                <div className="flex items-center gap-1">Tasks Completed <ArrowUpDown className="h-3 w-3" /></div>
              </th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer" onClick={() => handleSort('sales')}>
                <div className="flex items-center gap-1">Sales <ArrowUpDown className="h-3 w-3" /></div>
              </th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer" onClick={() => handleSort('score')}>
                <div className="flex items-center gap-1">Score <ArrowUpDown className="h-3 w-3" /></div>
              </th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredEmployees.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-sm text-zinc-400">
                  No employee performance records found.
                </td>
              </tr>
            ) : (
              filteredEmployees.map((employee) => (
                <tr key={employee.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                        employee.rank === 1
                          ? 'bg-amber-100 text-amber-700'
                          : employee.rank === 2
                          ? 'bg-zinc-200 text-zinc-700'
                          : employee.rank === 3
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      {employee.rank}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-zinc-900 dark:text-zinc-100 font-medium">{employee.name}</td>
                  <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400">{employee.department}</td>
                  <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400">{employee.attendance}</td>
                  <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400">{employee.tasksCompleted}</td>
                  <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400 font-medium">{employee.sales}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
                        employee.score >= 90
                          ? 'bg-green-100 text-green-700'
                          : employee.score >= 80
                          ? 'bg-blue-100 text-blue-700'
                          : employee.score >= 70
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {employee.score}%
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => onEmployeeClick(employee)}
                      className="flex items-center gap-1 text-[#94cb3d] hover:text-[#7ab32e] text-sm font-medium"
                    >
                      <Eye className="h-4 w-4" />
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
