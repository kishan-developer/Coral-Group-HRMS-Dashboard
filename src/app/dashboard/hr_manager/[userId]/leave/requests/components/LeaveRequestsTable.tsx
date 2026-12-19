'use client';

import { Check, X, Eye } from 'lucide-react';

export interface LeaveRequestRow {
  id: string;
  requestId: string;
  employee: string;
  department: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  appliedOn: string;
  appliedIso?: string;
  status: string;
  reason?: string;
}

interface LeaveRequestsTableProps {
  requests: LeaveRequestRow[];
  loading?: boolean;
  selectedRequests: string[];
  onSelectionChange: (selected: string[]) => void;
  onRequestClick: (request: LeaveRequestRow) => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
}

export default function LeaveRequestsTable({
  requests,
  loading = false,
  selectedRequests,
  onSelectionChange,
  onRequestClick,
  onApprove,
  onReject,
}: LeaveRequestsTableProps) {
  const toggleSelect = (id: string) => {
    if (selectedRequests.includes(id)) {
      onSelectionChange(selectedRequests.filter((x) => x !== id));
    } else {
      onSelectionChange([...selectedRequests, id]);
    }
  };

  const toggleAll = () => {
    if (selectedRequests.length === requests.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(requests.map((r) => r.id));
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'approved') return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    if (status === 'rejected') return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    if (status === 'cancelled') return 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400';
    return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
  };

  if (loading) {
    return <div className="py-10 text-center text-xs text-zinc-500">Loading leave requests...</div>;
  }

  if (requests.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-zinc-500">
        No leave requests found for the selected filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-[11px] uppercase text-zinc-500">
          <tr>
            <th className="px-3 py-3 w-10">
              <input
                type="checkbox"
                checked={requests.length > 0 && selectedRequests.length === requests.length}
                onChange={toggleAll}
              />
            </th>
            <th className="px-3 py-3">Request ID</th>
            <th className="px-3 py-3">Employee</th>
            <th className="px-3 py-3">Leave Type</th>
            <th className="px-3 py-3">Dates</th>
            <th className="px-3 py-3">Days</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {requests.map((r) => (
            <tr key={r.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-950/50">
              <td className="px-3 py-3">
                <input
                  type="checkbox"
                  checked={selectedRequests.includes(r.id)}
                  onChange={() => toggleSelect(r.id)}
                />
              </td>
              <td className="px-3 py-3 font-mono text-zinc-600 dark:text-zinc-400">{r.requestId}</td>
              <td className="px-3 py-3">
                <p className="text-zinc-900 dark:text-zinc-100">{r.employee}</p>
                <p className="text-[11px] text-zinc-500">{r.department}</p>
              </td>
              <td className="px-3 py-3 text-zinc-700 dark:text-zinc-300">{r.leaveType}</td>
              <td className="px-3 py-3 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                {r.startDate} – {r.endDate}
              </td>
              <td className="px-3 py-3 tabular-nums">{r.days}</td>
              <td className="px-3 py-3">
                <span className={`px-2 py-0.5 rounded-full text-[10px] capitalize ${statusBadge(r.status)}`}>
                  {r.status}
                </span>
              </td>
              <td className="px-3 py-3 text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onRequestClick(r)}
                    className="p-1.5 rounded-sm bg-zinc-100 dark:bg-zinc-800 hover:bg-[#94cb3d] hover:text-white cursor-pointer"
                    title="View Details"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  {r.status === 'pending' && onApprove && (
                    <button
                      type="button"
                      onClick={() => onApprove(r.id)}
                      className="p-1.5 rounded-sm bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500 hover:text-white cursor-pointer"
                      title="Approve"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {r.status === 'pending' && onReject && (
                    <button
                      type="button"
                      onClick={() => onReject(r.id)}
                      className="p-1.5 rounded-sm bg-red-500/15 text-red-600 hover:bg-red-500 hover:text-white cursor-pointer"
                      title="Reject"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
