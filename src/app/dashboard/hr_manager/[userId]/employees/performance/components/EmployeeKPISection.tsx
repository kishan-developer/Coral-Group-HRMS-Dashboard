'use client';

import { Calendar, CheckCircle2, Target } from 'lucide-react';

export interface KpiSummaryData {
  presentDays: number;
  absentDays: number;
  lateEntries: number;
  leaveTaken: number;
  tasksAssigned: number;
  tasksCompleted: number;
  pendingTasks: number;
  completionRate: number;
  monthlyTarget: number;
  achievedAmount: number;
  achievementPct: number;
  conversionRate: number;
}

const DEFAULT_KPI: KpiSummaryData = {
  presentDays: 0,
  absentDays: 0,
  lateEntries: 0,
  leaveTaken: 0,
  tasksAssigned: 0,
  tasksCompleted: 0,
  pendingTasks: 0,
  completionRate: 0,
  monthlyTarget: 0,
  achievedAmount: 0,
  achievementPct: 0,
  conversionRate: 0,
};

export default function EmployeeKPISection({ kpi = DEFAULT_KPI }: { kpi?: KpiSummaryData }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <Calendar className="h-5 w-5 text-[#94cb3d]" />
          Attendance KPI
        </h3>
        <div className="space-y-4">
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Present</span>
            <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{kpi.presentDays}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Absent</span>
            <span className="text-lg font-semibold text-red-600">{kpi.absentDays}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Late Entries</span>
            <span className="text-lg font-semibold text-amber-600">{kpi.lateEntries}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">On Leave</span>
            <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{kpi.leaveTaken}</span>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-blue-500" />
          Productivity KPI
        </h3>
        <div className="space-y-4">
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">KPIs Assigned</span>
            <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{kpi.tasksAssigned}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">KPIs Achieved</span>
            <span className="text-lg font-semibold text-green-600">{kpi.tasksCompleted}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Pending KPIs</span>
            <span className="text-lg font-semibold text-amber-600">{kpi.pendingTasks}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Completion Rate</span>
            <span className="text-lg font-semibold text-[#94cb3d]">{kpi.completionRate}%</span>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <Target className="h-5 w-5 text-purple-500" />
          Target KPI
        </h3>
        <div className="space-y-4">
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Total Target</span>
            <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">{kpi.monthlyTarget.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Achieved</span>
            <span className="text-lg font-semibold text-green-600">{kpi.achievedAmount.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Achievement %</span>
            <span className="text-lg font-semibold text-blue-600">{kpi.achievementPct}%</span>
          </div>
          <div className="flex justify-between items-center p-3 bg-zinc-50 dark:bg-zinc-800 rounded-lg">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">Conversion Rate</span>
            <span className="text-lg font-semibold text-[#94cb3d]">{kpi.conversionRate}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
