'use client';

import { useState } from 'react';
import { X, Check, XCircle, MessageSquare, FileText, Calendar, User } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface LeaveApprovalPanelProps {
  leaveRequest: any;
  isOpen: boolean;
  onClose: () => void;
  onActionComplete?: () => void;
}

export default function LeaveApprovalPanel({
  leaveRequest,
  isOpen,
  onClose,
  onActionComplete,
}: LeaveApprovalPanelProps) {
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !leaveRequest) return null;

  const targetId = leaveRequest.rawId || leaveRequest.id;

  const handleApprove = async () => {
    setSubmitting(true);
    try {
      await axiosInstance.put(`/leaves/${targetId}/approve`, {
        managerNotes: remarks || 'Approved by HR Manager',
      });
      onActionComplete?.();
      onClose();
    } catch (err) {
      console.error('Failed to approve leave:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    setSubmitting(true);
    try {
      await axiosInstance.put(`/leaves/${targetId}/reject`, {
        rejectionReason: remarks || 'Rejected by HR Manager',
        managerNotes: remarks || 'Rejected by HR Manager',
      });
      onActionComplete?.();
      onClose();
    } catch (err) {
      console.error('Failed to reject leave:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white dark:bg-zinc-900 shadow-2xl h-full overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-700 p-4 flex items-center justify-between z-10">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Leave Request Details</h2>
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
              <User className="h-5 w-5 text-[#94cb3d]" />
              Employee Details
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Employee ID</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{leaveRequest.employeeId || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Name</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{leaveRequest.employee || leaveRequest.name || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Department</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{leaveRequest.department || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Designation</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{leaveRequest.designation || '—'}</p>
              </div>
            </div>
          </div>

          <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-500" />
              Leave Information
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Leave Type</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{leaveRequest.leaveType || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Days</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{leaveRequest.days ?? 0} day(s)</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Start Date</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{leaveRequest.from || leaveRequest.startDate || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">End Date</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{leaveRequest.to || leaveRequest.endDate || '—'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Reason</p>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{leaveRequest.reason || '—'}</p>
              </div>
            </div>
          </div>

          {leaveRequest.attachment && (
            <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5 text-purple-500" />
                Attachment
              </h3>
              <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-3 rounded-lg">
                <span className="text-sm text-zinc-900 dark:text-zinc-100 truncate">{leaveRequest.attachment}</span>
                <a href={leaveRequest.attachment} target="_blank" rel="noreferrer" className="text-sm text-[#94cb3d] hover:text-[#7ab32e]">
                  View
                </a>
              </div>
            </div>
          )}

          <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-5">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-amber-500" />
              Remarks
            </h3>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add remarks for this leave request..."
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-[#94cb3d] focus:border-transparent min-h-[100px]"
            />
          </div>

          {leaveRequest.status === 'pending' && (
            <div className="flex gap-3">
              <button
                onClick={handleApprove}
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors disabled:opacity-50"
              >
                <Check className="h-5 w-5" />
                Approve
              </button>
              <button
                onClick={handleReject}
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                <XCircle className="h-5 w-5" />
                Reject
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
