'use client';

import { X, Briefcase, TrendingUp, MessageSquare, DollarSign } from 'lucide-react';

interface EmployeeDetailDrawerProps {
  employee: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function EmployeeDetailDrawer({ employee, isOpen, onClose }: EmployeeDetailDrawerProps) {
  if (!isOpen || !employee) return null;

  const score = Number(employee?.score ?? 0);
  const productivity = Number(employee?.productivity ?? score);
  const achievement = Number(employee?.achievement ?? score);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white dark:bg-zinc-900 shadow-2xl h-full overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-700 p-4 flex items-center justify-between z-10">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Employee Details</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="h-5 w-5 text-zinc-600 dark:text-zinc-400" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <Briefcase className="h-5 w-5 text-[#94cb3d]" />
              Personal Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Employee ID</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{employee.employeeId || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Name</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{employee.name || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Role</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{employee.role || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Department</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{employee.department || '—'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Joining Date</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{employee.joiningDate || '—'}</p>
              </div>
            </div>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-500" />
              Performance Metrics
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white dark:bg-zinc-900 p-3 rounded-lg">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Attendance</p>
                <p className="text-2xl font-bold text-[#94cb3d]">{employee.attendance || '0%'}</p>
              </div>
              <div className="bg-white dark:bg-zinc-900 p-3 rounded-lg">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Productivity</p>
                <p className="text-2xl font-bold text-blue-600">{productivity}%</p>
              </div>
              <div className="bg-white dark:bg-zinc-900 p-3 rounded-lg">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Overall Score</p>
                <p className="text-2xl font-bold text-purple-600">{score}%</p>
              </div>
              <div className="bg-white dark:bg-zinc-900 p-3 rounded-lg">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Target Achievement</p>
                <p className="text-2xl font-bold text-amber-600">{achievement}%</p>
              </div>
            </div>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-500" />
              Manager Remarks
            </h3>
            <div className="bg-white dark:bg-zinc-900 p-3 rounded-lg">
              <p className="text-sm text-zinc-900 dark:text-zinc-100">
                {employee.remarks || 'No manager remarks recorded.'}
              </p>
            </div>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-500" />
              Incentive & Bonus Tracking
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-700">
                    <th className="text-left py-2 px-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300">Employee</th>
                    <th className="text-left py-2 px-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300">Target %</th>
                    <th className="text-left py-2 px-3 text-xs font-semibold text-zinc-700 dark:text-zinc-300">Bonus Eligible</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="py-2 px-3 text-sm text-zinc-900 dark:text-zinc-100">{employee.name}</td>
                    <td className="py-2 px-3 text-sm text-zinc-900 dark:text-zinc-100">{achievement}%</td>
                    <td className="py-2 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
                          achievement >= 85 ? 'bg-green-100 text-green-700' : 'bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        {achievement >= 85 ? 'Yes' : 'No'}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
