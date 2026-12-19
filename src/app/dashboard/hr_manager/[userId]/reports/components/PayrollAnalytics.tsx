'use client';

import { DollarSign } from 'lucide-react';

interface PayrollAnalyticsProps {
  grossPct?: number;
  netPct?: number;
  totalDeductions?: number;
  departmentCosts?: Array<{ name: string; amount: number; pct: number }>;
}

const formatAmount = (amount: number) => {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  return `₹${amount.toLocaleString('en-IN')}`;
};

export default function PayrollAnalytics({
  grossPct = 0,
  netPct = 0,
  totalDeductions = 0,
  departmentCosts = [],
}: PayrollAnalyticsProps) {
  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
        <DollarSign className="h-5 w-5 text-purple-500" />
        Payroll Analytics
      </h2>

      <div className="space-y-4">
        <div>
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Gross Salary vs Net Salary</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-zinc-200 dark:bg-zinc-700 rounded-full h-3">
              <div className="bg-purple-500 h-3 rounded-full" style={{ width: `${grossPct}%` }} />
            </div>
            <span className="text-xs text-zinc-600 dark:text-zinc-400">Gross: {grossPct}%</span>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <div className="flex-1 bg-zinc-200 dark:bg-zinc-700 rounded-full h-3">
              <div className="bg-green-500 h-3 rounded-full" style={{ width: `${netPct}%` }} />
            </div>
            <span className="text-xs text-zinc-600 dark:text-zinc-400">Net: {netPct}%</span>
          </div>
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-4">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Department Payroll Cost</p>
          {departmentCosts.length === 0 ? (
            <p className="text-xs text-zinc-500 py-4">No department payroll data available.</p>
          ) : (
            <div className="space-y-2">
              {departmentCosts.map((dept) => (
                <div key={dept.name} className="flex items-center gap-2">
                  <span className="text-xs text-zinc-600 dark:text-zinc-400 w-24 truncate">{dept.name}</span>
                  <div className="flex-1 bg-zinc-200 dark:bg-zinc-700 rounded-full h-2">
                    <div className="bg-[#94cb3d] h-2 rounded-full" style={{ width: `${dept.pct}%` }} />
                  </div>
                  <span className="text-xs text-zinc-600 dark:text-zinc-400">{formatAmount(dept.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-zinc-200 dark:border-zinc-700 pt-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Deductions</span>
            <span className="text-sm font-bold text-red-600">{formatAmount(totalDeductions)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
