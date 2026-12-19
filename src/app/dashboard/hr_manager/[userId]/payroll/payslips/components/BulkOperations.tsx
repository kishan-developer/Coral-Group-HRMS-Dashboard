'use client';

import { Layers, Send, Download, Lock } from 'lucide-react';
import { useState } from 'react';

interface BulkOperationsProps {
  onGenerate?: (monthYear: string) => void;
  onSendAll?: () => void;
  onDownloadAll?: () => void;
  onLockPayroll?: () => void;
}

export default function BulkOperations({
  onGenerate,
  onSendAll,
  onDownloadAll,
  onLockPayroll,
}: BulkOperationsProps) {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
        <Layers className="h-5 w-5 text-blue-500" />
        Bulk Operations
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Generate Payslips</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1">Select Month</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <button
              onClick={() => onGenerate?.(selectedMonth)}
              className="w-full px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
            >
              Generate
            </button>
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3 flex items-center gap-2">
            <Send className="h-4 w-4 text-blue-500" />
            Bulk Send
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-3">Send all payslips via email</p>
          <button
            onClick={() => onSendAll?.()}
            className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors"
          >
            Send All Payslips
          </button>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3 flex items-center gap-2">
            <Download className="h-4 w-4 text-green-500" />
            Bulk Download
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-3">Export payroll data</p>
          <button
            onClick={() => onDownloadAll?.()}
            className="w-full px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition-colors"
          >
            Download All
          </button>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3 flex items-center gap-2">
            <Lock className="h-4 w-4 text-red-500" />
            Bulk Approve
          </h3>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-3">Approve payroll records</p>
          <button
            onClick={() => onLockPayroll?.()}
            className="w-full px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors"
          >
            Approve Payroll
          </button>
        </div>
      </div>
    </div>
  );
}
