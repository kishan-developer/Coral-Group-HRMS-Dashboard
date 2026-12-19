'use client';

interface LeaveRequestsStatusTabsProps {
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  counts?: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
  };
}

export default function LeaveRequestsStatusTabs({
  selectedStatus,
  onStatusChange,
  counts = { total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 },
}: LeaveRequestsStatusTabsProps) {
  const tabs = [
    { id: 'all', label: 'All Requests', count: counts.total },
    { id: 'pending', label: 'Pending', count: counts.pending },
    { id: 'approved', label: 'Approved', count: counts.approved },
    { id: 'rejected', label: 'Rejected', count: counts.rejected },
    { id: 'cancelled', label: 'Cancelled', count: counts.cancelled },
  ];

  return (
    <div className="flex gap-2 border-b border-zinc-200 dark:border-zinc-700 overflow-x-auto">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onStatusChange(tab.id)}
          className={`px-4 py-3 text-xs border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
            selectedStatus === tab.id
              ? 'border-[#94cb3d] text-[#94cb3d]'
              : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
        >
          {tab.label}
          <span className="ml-2 px-2 py-0.5 rounded-full text-[11px] bg-zinc-100 dark:bg-zinc-800 tabular-nums">
            {tab.count}
          </span>
        </button>
      ))}
    </div>
  );
}
