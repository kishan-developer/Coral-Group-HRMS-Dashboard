'use client';

import { FileText, Clock, AlertTriangle, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface DocumentSummaryWidgetsProps {
  total?: number;
  missing?: number;
  expiringSoon?: number;
  expired?: number;
  verified?: number;
  notVerified?: number;
}

export default function DocumentSummaryWidgets({
  total = 0,
  missing = 0,
  expiringSoon = 0,
  expired = 0,
  verified = 0,
  notVerified = 0,
}: DocumentSummaryWidgetsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
            <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total Docs</span>
        </div>
        <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{total}</div>
        <div className="text-xs text-zinc-500 mt-1">All documents</div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
            <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
          </div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Pending</span>
        </div>
        <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{missing}</div>
        <div className="text-xs text-zinc-500 mt-1">Missing docs</div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
            <AlertTriangle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
          </div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Expiring Soon</span>
        </div>
        <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">{expiringSoon}</div>
        <div className="text-xs text-zinc-500 mt-1">Within 30 days</div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
            <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
          </div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Expired</span>
        </div>
        <div className="text-2xl font-bold text-red-600 dark:text-red-400">{expired}</div>
        <div className="text-xs text-zinc-500 mt-1">Need renewal</div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
            <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
          </div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Verified</span>
        </div>
        <div className="text-2xl font-bold text-green-600 dark:text-green-400">{verified}</div>
        <div className="text-xs text-zinc-500 mt-1">Approved</div>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
        <div className="flex items-center gap-2 mb-2">
          <div className="h-8 w-8 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
            <AlertCircle className="h-4 w-4 text-purple-600 dark:text-purple-400" />
          </div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Not Verified</span>
        </div>
        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{notVerified}</div>
        <div className="text-xs text-zinc-500 mt-1">Awaiting review</div>
      </div>
    </div>
  );
}
