'use client';

import { Search, X } from 'lucide-react';

export interface LeaveRequestFilterState {
  search: string;
  department: string;
  leaveType: string;
}

interface Props {
  value: LeaveRequestFilterState;
  onChange: (next: LeaveRequestFilterState) => void;
  onClear: () => void;
  departments: string[];
  leaveTypes: string[];
}

export default function LeaveRequestsFilters({
  value,
  onChange,
  onClear,
  departments,
  leaveTypes,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
        <input
          type="text"
          value={value.search}
          onChange={(e) => onChange({ ...value, search: e.target.value })}
          placeholder="Search employee or request ID..."
          className="w-full pl-9 pr-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
        />
      </div>

      <select
        value={value.department}
        onChange={(e) => onChange({ ...value, department: e.target.value })}
        className="px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
      >
        <option value="">All Departments</option>
        {departments.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>

      <select
        value={value.leaveType}
        onChange={(e) => onChange({ ...value, leaveType: e.target.value })}
        className="px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
      >
        <option value="">All Leave Types</option>
        {leaveTypes.map((lt) => (
          <option key={lt} value={lt}>
            {lt}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={onClear}
        className="inline-flex items-center gap-1 px-3 py-2 text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
        Clear
      </button>
    </div>
  );
}
