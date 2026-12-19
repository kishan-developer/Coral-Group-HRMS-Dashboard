'use client';

import { FileText, Clock, CheckCircle, XCircle, Ban, Calendar } from 'lucide-react';

interface LeaveCounts {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  cancelled: number;
  today: number;
}

export default function LeaveRequestsSummaryCards({
  counts = { total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0, today: 0 },
}: {
  counts?: LeaveCounts;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-sm p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 text-xs">Total Requests</p>
            <p className="text-xl mt-2 tabular-nums">{counts.total}</p>
          </div>
          <div className="bg-white/20 p-2.5 rounded-sm">
            <FileText className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-sm p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-amber-100 text-xs">Pending</p>
            <p className="text-xl mt-2 tabular-nums">{counts.pending}</p>
          </div>
          <div className="bg-white/20 p-2.5 rounded-sm">
            <Clock className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-sm p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-green-100 text-xs">Approved</p>
            <p className="text-xl mt-2 tabular-nums">{counts.approved}</p>
          </div>
          <div className="bg-white/20 p-2.5 rounded-sm">
            <CheckCircle className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-sm p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-red-100 text-xs">Rejected</p>
            <p className="text-xl mt-2 tabular-nums">{counts.rejected}</p>
          </div>
          <div className="bg-white/20 p-2.5 rounded-sm">
            <XCircle className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-sm p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-purple-100 text-xs">Cancelled</p>
            <p className="text-xl mt-2 tabular-nums">{counts.cancelled}</p>
          </div>
          <div className="bg-white/20 p-2.5 rounded-sm">
            <Ban className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-sm p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-teal-100 text-xs">Today&apos;s Requests</p>
            <p className="text-xl mt-2 tabular-nums">{counts.today}</p>
          </div>
          <div className="bg-white/20 p-2.5 rounded-sm">
            <Calendar className="h-5 w-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
