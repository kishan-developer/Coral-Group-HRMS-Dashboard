'use client';

import { Calendar, Building2, FileText, Search } from 'lucide-react';

interface ReportsFiltersProps {
  departments?: string[];
  employees?: Array<{ id: string; name: string }>;
  selectedDepartment?: string;
  onDepartmentChange?: (val: string) => void;
  selectedEmployee?: string;
  onEmployeeChange?: (val: string) => void;
  selectedType?: string;
  onTypeChange?: (val: string) => void;
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
}

export default function ReportsFilters({
  departments = [],
  employees = [],
  selectedDepartment = '',
  onDepartmentChange,
  selectedEmployee = '',
  onEmployeeChange,
  selectedType = '',
  onTypeChange,
  searchQuery = '',
  onSearchChange,
}: ReportsFiltersProps) {
  return (
    <div className="flex flex-wrap gap-4">
      {/* Date Range */}
      <div className="flex-1 min-w-[180px]">
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Date
          </div>
        </label>
        <input
          type="month"
          className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
        />
      </div>

      {/* Department */}
      <div className="flex-1 min-w-[160px]">
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Department
          </div>
        </label>
        <select
          value={selectedDepartment}
          onChange={(e) => onDepartmentChange?.(e.target.value)}
          className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {/* Employee */}
      <div className="flex-1 min-w-[160px]">
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Employee</label>
        <select
          value={selectedEmployee}
          onChange={(e) => onEmployeeChange?.(e.target.value)}
          className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
        >
          <option value="">All Employees</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>
      </div>

      {/* Report Type */}
      <div className="flex-1 min-w-[160px]">
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Report Type
          </div>
        </label>
        <select
          value={selectedType}
          onChange={(e) => onTypeChange?.(e.target.value)}
          className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
        >
          <option value="">All Types</option>
          <option value="hr">HR Reports</option>
          <option value="attendance">Attendance Reports</option>
          <option value="payroll">Payroll Reports</option>
          <option value="leave">Leave Reports</option>
          <option value="performance">Performance Reports</option>
        </select>
      </div>

      {/* Search */}
      <div className="flex-1 min-w-[220px]">
        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4" />
            Search
          </div>
        </label>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder="Report Name, ID..."
          className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent"
        />
      </div>
    </div>
  );
}
