'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import axiosInstance from '@/lib/axiosInstance';
import DailyHeader from './components/DailyHeader';
import DailyFilters, { DailyFilterState, DEFAULT_DAILY_FILTERS } from './components/DailyFilters';
import DailyMetricCards from './components/DailyMetricCards';
import LiveStatusStrip from './components/LiveStatusStrip';
import DailyAttendanceTable from './components/DailyAttendanceTable';
import RegularizationModal from './components/RegularizationModal';
import EmployeeLogsModal from './components/EmployeeLogsModal';
import EditAttendanceModal from './components/EditAttendanceModal';
import MarkAttendanceModal from '../components/MarkAttendanceModal';
import { AttendanceStatus, DailyAttendanceRow } from './components/dailyData';

const URL_TO_STATUS: Record<string, AttendanceStatus | 'All'> = {
  present: 'Present',
  absent: 'Absent',
  leave: 'Leave',
  late: 'Late',
  'early-out': 'Early Out',
  'not-marked': 'Not Marked',
};

const normalizeStatus = (raw?: string): AttendanceStatus => {
  const s = String(raw || '').toLowerCase();
  if (s === 'present') return 'Present';
  if (s === 'late') return 'Late';
  if (s === 'leave' || s === 'on leave') return 'Leave';
  if (s === 'absent') return 'Absent';
  if (s === 'early out' || s === 'early-out') return 'Early Out';
  if (s === 'offline') return 'Present';
  return 'Not Marked';
};

const getTodayLocalIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function DailyAttendancePageInner() {
  const searchParams = useSearchParams();
  const urlStatus = searchParams.get('status');
  const initialStatus = urlStatus && URL_TO_STATUS[urlStatus] ? URL_TO_STATUS[urlStatus] : 'All';

  const [date, setDate] = useState<string>(getTodayLocalIso);
  const [draftFilters, setDraftFilters] = useState<DailyFilterState>({ ...DEFAULT_DAILY_FILTERS, status: initialStatus });
  const [appliedFilters, setAppliedFilters] = useState<DailyFilterState>({ ...DEFAULT_DAILY_FILTERS, status: initialStatus });

  const [rows, setRows] = useState<DailyAttendanceRow[]>([]);
  const [selectedRow, setSelectedRow] = useState<DailyAttendanceRow | null>(null);
  const [regOpen, setRegOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [markOpen, setMarkOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const fetchDailyAttendance = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/attendance/live-overview', {
        params: { date, _t: Date.now() },
      });
      const records = Array.isArray(res.data?.data?.records) ? res.data.data.records : [];
      const mapped: DailyAttendanceRow[] = records.map((r: any, idx: number) => ({
        id: String(r.id || r.userId || idx),
        userId: r.userId ? String(r.userId) : undefined,
        empId: r.employeeId || String(r.id || idx),
        name: r.name || 'Employee',
        avatar:
          r.avatar ||
          String(r.name || 'EM')
            .split(' ')
            .map((p: string) => p[0])
            .join('')
            .slice(0, 2)
            .toUpperCase(),
        department: r.department || 'General',
        shift: r.shift || 'General',
        shiftStart: r.shiftStart || '09:00',
        shiftEnd: r.shiftEnd || '18:00',
        inTime: r.punchIn && r.punchIn !== '—' && r.punchIn !== '-' ? r.punchIn : null,
        outTime: r.punchOut && r.punchOut !== '—' && r.punchOut !== '-' ? r.punchOut : null,
        totalHours: r.workingHours || '0h 00m',
        status: normalizeStatus(r.status),
        employmentType: r.employmentType || 'Full-Time',
        needsRegularization: Boolean(r.needsRegularization),
        regularizationReason: r.regularizationReason,
        location: r.punchInLocationLabel || r.location || '',
      }));
      setRows(mapped);
    } catch (err) {
      console.error('Failed to load daily attendance:', err);
      setRows([]);
    }
  }, [date]);

  useEffect(() => {
    fetchDailyAttendance();
    const id = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchDailyAttendance();
      }
    }, 5000);
    const onFocus = () => fetchDailyAttendance();
    const onVis = () => {
      if (document.visibilityState === 'visible') fetchDailyAttendance();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [fetchDailyAttendance]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const departments = useMemo(
    () => Array.from(new Set(rows.map((r) => r.department).filter(Boolean))).sort(),
    [rows]
  );
  const employees = useMemo(
    () => Array.from(new Set(rows.map((r) => r.name).filter(Boolean))).sort(),
    [rows]
  );
  const shifts = useMemo(
    () => Array.from(new Set(rows.map((r) => r.shift).filter(Boolean))).sort(),
    [rows]
  );
  const employeeChoices = useMemo(
    () =>
      rows
        .filter((r) => Boolean(r.userId))
        .map((r) => ({ userId: String(r.userId), employeeId: r.empId, name: r.name })),
    [rows]
  );

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const f = appliedFilters;
      if (f.department !== 'All Departments' && r.department !== f.department) return false;
      if (f.employee !== 'All Employees' && r.name !== f.employee) return false;
      if (f.shift !== 'All Shifts' && r.shift !== f.shift) return false;
      if (f.status !== 'All' && r.status !== f.status) return false;
      if (f.employmentType !== 'All Types' && r.employmentType !== f.employmentType) return false;
      return true;
    });
  }, [rows, appliedFilters]);

  const handleApply = () => setAppliedFilters(draftFilters);
  const handleReset = () => {
    setDraftFilters(DEFAULT_DAILY_FILTERS);
    setAppliedFilters(DEFAULT_DAILY_FILTERS);
  };

  const handleStatusClick = (status: AttendanceStatus | 'All') => {
    const next = { ...appliedFilters, status };
    setAppliedFilters(next);
    setDraftFilters(next);
  };

  const handleRegularization = (row: DailyAttendanceRow) => {
    setSelectedRow(row);
    setRegOpen(true);
  };

  const handleViewLogs = (row: DailyAttendanceRow) => {
    setSelectedRow(row);
    setLogsOpen(true);
  };

  const handleEdit = (row: DailyAttendanceRow) => {
    setSelectedRow(row);
    setEditOpen(true);
  };

  const handleSaveEdit = async (id: string, patch: Partial<DailyAttendanceRow>) => {
    const target = rows.find((r) => r.id === id);
    if (target?.userId) {
      try {
        await axiosInstance.post('/attendance/mark-manual', {
          userId: target.userId,
          date,
          punchIn: patch.inTime || undefined,
          punchOut: patch.outTime || undefined,
          status: patch.status || target.status,
        });
        await fetchDailyAttendance();
        setToast('Attendance updated');
        return;
      } catch (err) {
        console.error('Failed to update attendance:', err);
      }
    }
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setToast('Attendance updated');
  };

  const handleRegDecision = (rowId: string, decision: 'approved' | 'rejected') => {
    setRows((rs) => rs.map((r) => (r.id === rowId ? { ...r, needsRegularization: false } : r)));
    setToast(`Regularization ${decision}`);
  };

  return (
    <div className="space-y-6">
      <DailyHeader date={date} onDateChange={setDate} />

      <DailyMetricCards rows={filtered} activeStatus={appliedFilters.status} onStatusClick={handleStatusClick} />

      <LiveStatusStrip rows={filtered} />

      <DailyFilters
        draft={draftFilters}
        onDraftChange={setDraftFilters}
        onApply={handleApply}
        onReset={handleReset}
        departments={departments}
        employees={employees}
        shifts={shifts}
      />

      <DailyAttendanceTable
        rows={filtered}
        onViewLogs={handleViewLogs}
        onEdit={handleEdit}
        onApproveRegularization={handleRegularization}
        onMarkAttendance={() => setMarkOpen(true)}
      />

      <RegularizationModal row={selectedRow} isOpen={regOpen} onClose={() => setRegOpen(false)} onDecision={handleRegDecision} />
      <EmployeeLogsModal row={selectedRow} isOpen={logsOpen} onClose={() => setLogsOpen(false)} />
      <EditAttendanceModal row={selectedRow} isOpen={editOpen} onClose={() => setEditOpen(false)} onSave={handleSaveEdit} />
      <MarkAttendanceModal
        isOpen={markOpen}
        onClose={() => setMarkOpen(false)}
        employees={employeeChoices}
        defaultDate={date}
        onSaved={fetchDailyAttendance}
      />

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 text-sm font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function DailyAttendancePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-zinc-500">Loading...</div>}>
      <DailyAttendancePageInner />
    </Suspense>
  );
}
