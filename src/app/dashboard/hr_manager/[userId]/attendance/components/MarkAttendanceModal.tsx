'use client';

import { useEffect, useState } from 'react';
import Modal from '@/components/ui/Modal/Modal';
import Button from '@/components/ui/Button/Button';
import axiosInstance from '@/lib/axiosInstance';
import { Check } from 'lucide-react';

interface EmployeeChoice {
  userId: string;
  employeeId?: string;
  name: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  employees?: EmployeeChoice[];
  defaultDate?: string;
  defaultUserId?: string;
  onSaved?: () => void;
}

export default function MarkAttendanceModal({
  isOpen,
  onClose,
  employees,
  defaultDate,
  defaultUserId,
  onSaved,
}: Props) {
  const [loadedEmployees, setLoadedEmployees] = useState<EmployeeChoice[]>([]);
  const employeeList = employees && employees.length > 0 ? employees : loadedEmployees;

  const [selectedUserId, setSelectedUserId] = useState(defaultUserId || '');
  const [date, setDate] = useState(defaultDate || new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (isOpen) {
      if (defaultUserId !== undefined) setSelectedUserId(defaultUserId);
      if (defaultDate) setDate(defaultDate);
    }
  }, [isOpen, defaultUserId, defaultDate]);

  useEffect(() => {
    if (!isOpen || (employees && employees.length > 0)) return;
    axiosInstance
      .get('/attendance/live-overview')
      .then((res) => {
        const recs = res.data?.data?.records || [];
        setLoadedEmployees(
          recs
            .filter((r: any) => Boolean(r.userId))
            .map((r: any) => ({
              userId: String(r.userId),
              employeeId: r.employeeId,
              name: r.name,
            }))
        );
      })
      .catch(() => {});
  }, [isOpen, employees]);
  const [punchIn, setPunchIn] = useState('09:00');
  const [punchOut, setPunchOut] = useState('18:00');
  const [status, setStatus] = useState<'Present' | 'Late' | 'Half Day' | 'Absent' | 'Leave'>('Present');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const baseInput =
    'w-full rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]/50';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) {
      setError('Please select an employee.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await axiosInstance.post('/attendance/mark-manual', {
        userId: selectedUserId,
        date,
        punchIn,
        punchOut,
        status,
        notes: note,
      });
      setSaved(true);
      onSaved?.();
      setTimeout(() => {
        setSaved(false);
        setNote('');
        onClose();
      }, 900);
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Failed to save attendance'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Mark Attendance">
      {saved ? (
        <div className="py-8 flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
            <Check className="h-6 w-6 text-green-600 dark:text-green-400" />
          </div>
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
            Attendance saved to database
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="px-3 py-2 rounded-sm bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Employee
            </label>
            <select
              required
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className={baseInput}
            >
              <option value="">Select employee...</option>
              {employeeList.map((emp) => (
                <option key={emp.userId} value={emp.userId}>
                  {emp.name} ({emp.employeeId || emp.userId.slice(-4)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={baseInput}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
                className={baseInput}
              >
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Half Day">Half Day</option>
                <option value="Leave">Leave</option>
                <option value="Absent">Absent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Punch In
              </label>
              <input
                type="time"
                value={punchIn}
                onChange={(e) => setPunchIn(e.target.value)}
                className={baseInput}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Punch Out
              </label>
              <input
                type="time"
                value={punchOut}
                onChange={(e) => setPunchOut(e.target.value)}
                className={baseInput}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              Note (optional)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={baseInput}
              placeholder="Reason / remark"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              {saving ? 'Saving...' : 'Save Attendance'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
