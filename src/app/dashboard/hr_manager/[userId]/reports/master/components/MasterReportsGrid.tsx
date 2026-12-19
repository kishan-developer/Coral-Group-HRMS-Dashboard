'use client';

import { Eye } from 'lucide-react';

export interface MasterGridItem {
  id: string;
  name: string;
  module: string;
  records: number;
  lastUpdated: string;
}

interface MasterReportsGridProps {
  reports?: MasterGridItem[];
  onView?: (report: MasterGridItem) => void;
}

export default function MasterReportsGrid({ reports = [], onView }: MasterReportsGridProps) {
  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4">Master Reports Grid</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-700">
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Report Name</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Module</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Records</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Last Updated</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Action</th>
            </tr>
          </thead>
          <tbody>
            {reports.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 px-4 text-center text-sm text-zinc-500 dark:text-zinc-400">
                  No master report summaries available.
                </td>
              </tr>
            ) : (
              reports.map((report) => (
                <tr key={report.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <td className="py-3 px-4 text-sm font-medium text-zinc-900 dark:text-zinc-100">{report.name}</td>
                  <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400">{report.module}</td>
                  <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400">{report.records}</td>
                  <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400">{report.lastUpdated}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => onView?.(report)}
                      className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                      title="View"
                    >
                      <Eye className="h-4 w-4" />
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
