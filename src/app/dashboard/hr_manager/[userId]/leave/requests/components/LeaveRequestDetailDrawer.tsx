'use client';

import { X, Check } from 'lucide-react';
import ApprovalTimeline from './ApprovalTimeline';
import CommentsSection from './CommentsSection';
import { LeaveRequestRow } from './LeaveRequestsTable';

interface LeaveRequestDetailDrawerProps {
  request: LeaveRequestRow | null;
  isOpen: boolean;
  onClose: () => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
}

export default function LeaveRequestDetailDrawer({
  request,
  isOpen,
  onClose,
  onApprove,
  onReject,
}: LeaveRequestDetailDrawerProps) {
  if (!isOpen || !request) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-zinc-900 h-full border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col">
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="text-base text-zinc-900 dark:text-zinc-50">Leave Request Details</h3>
            <p className="text-xs text-zinc-500 font-mono">{request.requestId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          <div className="p-4 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2">
            <div className="flex justify-between">
              <span className="text-zinc-500">Employee:</span>
              <span className="text-zinc-900 dark:text-zinc-100">{request.employee}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Department:</span>
              <span className="text-zinc-900 dark:text-zinc-100">{request.department}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Leave Type:</span>
              <span className="text-zinc-900 dark:text-zinc-100">{request.leaveType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Duration:</span>
              <span className="text-zinc-900 dark:text-zinc-100">
                {request.startDate} – {request.endDate} ({request.days} day(s))
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Status:</span>
              <span className="capitalize text-zinc-900 dark:text-zinc-100">{request.status}</span>
            </div>
            {request.reason && (
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <p className="text-zinc-500 mb-1">Reason:</p>
                <p className="text-zinc-800 dark:text-zinc-200">{request.reason}</p>
              </div>
            )}
          </div>

          <ApprovalTimeline
            events={[
              {
                id: '1',
                title: 'Request Submitted',
                status: 'completed',
                date: request.appliedOn,
                actor: request.employee,
              },
              {
                id: '2',
                title:
                  request.status === 'approved'
                    ? 'Approved'
                    : request.status === 'rejected'
                    ? 'Rejected'
                    : 'Pending Review',
                status: request.status === 'pending' ? 'pending' : 'completed',
                date: request.status === 'pending' ? 'Awaiting action' : 'Updated',
                actor: 'HR Manager',
              },
            ]}
          />

          <CommentsSection comments={[]} />
        </div>

        {request.status === 'pending' && (
          <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 flex gap-2">
            {onReject && (
              <button
                type="button"
                onClick={() => onReject(request.id)}
                className="flex-1 py-2 rounded-sm bg-red-600 text-white text-xs hover:bg-red-700 cursor-pointer flex items-center justify-center gap-1"
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </button>
            )}
            {onApprove && (
              <button
                type="button"
                onClick={() => onApprove(request.id)}
                className="flex-1 py-2 rounded-sm bg-[#94cb3d] text-white text-xs hover:bg-[#82b632] cursor-pointer flex items-center justify-center gap-1"
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
