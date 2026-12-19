'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import axiosInstance from '@/lib/axiosInstance';
import ShiftsHeader from './components/ShiftsHeader';
import ShiftsFilters, { DEFAULT_SHIFTS_FILTERS, ShiftsFilterState } from './components/ShiftsFilters';
import ShiftsSummaryWidgets from './components/ShiftsSummaryWidgets';
import ShiftsTable from './components/ShiftsTable';
import ShiftFormModal from './components/ShiftFormModal';
import AssignShiftModal from './components/AssignShiftModal';
import AssignedEmployeesModal from './components/AssignedEmployeesModal';
import ShiftCalendarView from './components/ShiftCalendarView';
import ShiftAlerts from './components/ShiftAlerts';
import ShiftAuditLogs from './components/ShiftAuditLogs';
import {
  Shift,
  ShiftAssignment,
  AuditLog,
  ShiftEmployeeOption,
  calcWorkingHours,
} from './components/shiftsData';

const parseHM = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};

export default function ShiftsManagementPage() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [assignments, setAssignments] = useState<ShiftAssignment[]>([]);
  const [employees, setEmployees] = useState<ShiftEmployeeOption[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);

  const [draft, setDraft] = useState<ShiftsFilterState>(DEFAULT_SHIFTS_FILTERS);
  const [applied, setApplied] = useState<ShiftsFilterState>(DEFAULT_SHIFTS_FILTERS);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Shift | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignedOpen, setAssignedOpen] = useState(false);
  const [viewingShift, setViewingShift] = useState<Shift | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchShiftsAndUsers = useCallback(async () => {
    try {
      const [shiftsRes, usersRes] = await Promise.allSettled([
        axiosInstance.get('/shifts'),
        axiosInstance.get('/users', { params: { limit: 100 } }),
      ]);

      const shiftsRaw =
        shiftsRes.status === 'fulfilled' && Array.isArray(shiftsRes.value.data?.data)
          ? shiftsRes.value.data.data
          : [];

      const usersRaw =
        usersRes.status === 'fulfilled'
          ? usersRes.value.data?.data?.users ||
            usersRes.value.data?.data?.items ||
            (Array.isArray(usersRes.value.data?.data) ? usersRes.value.data.data : [])
          : [];

      const mappedShifts: Shift[] = shiftsRaw.map((s: any) => {
        const start = s.startTime || '09:00';
        const end = s.endTime || '18:00';
        const brk = Number(s.breakDuration ?? s.breakMinutes ?? 60);
        return {
          id: String(s._id || s.id),
          name: s.name || 'Shift',
          code: s.code || String(s.name || 'SH').slice(0, 5).toUpperCase(),
          startTime: start,
          endTime: end,
          breakMinutes: brk,
          workingHours: s.workingHours || calcWorkingHours(start, end, brk),
          type: (s.type || 'General') as Shift['type'],
          assignedCount: Number(s.employeeCount ?? s.assignedCount ?? 0),
          status: s.isActive === false || s.status === 'Inactive' ? 'Inactive' : 'Active',
          allowedLateMinutes: Number(s.allowedLateMinutes ?? s.graceMinutes ?? 15),
          allowedEarlyOutMinutes: Number(s.allowedEarlyOutMinutes ?? 10),
          weeklyOff: Array.isArray(s.weeklyOff) ? s.weeklyOff : ['Sun'],
          notes: s.notes || s.description || '',
          createdBy: s.createdBy || 'HR',
          createdAt: s.createdAt || new Date().toISOString(),
          updatedBy: s.updatedBy,
          updatedAt: s.updatedAt,
        };
      });

      const mappedEmployees: ShiftEmployeeOption[] = usersRaw.map((u: any) => ({
        id: u.employeeId || String(u._id || u.id),
        userId: String(u._id || u.id),
        name:
          u.name ||
          `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
          u.email ||
          'Employee',
        department: u.department || u.company || 'General',
      }));

      const mappedAssignments: ShiftAssignment[] = usersRaw
        .filter((u: any) => Boolean(u.shiftId))
        .map((u: any) => ({
          id: `assign-${u._id || u.id}`,
          shiftId: typeof u.shiftId === 'object' ? String(u.shiftId._id || u.shiftId.id) : String(u.shiftId),
          empId: u.employeeId || String(u._id || u.id),
          empName:
            u.name ||
            `${u.firstName || ''} ${u.lastName || ''}`.trim() ||
            u.email ||
            'Employee',
          department: u.department || 'General',
          effectiveFrom: u.createdAt ? new Date(u.createdAt).toISOString().slice(0, 10) : '',
        }));

      setShifts(mappedShifts);
      setEmployees(mappedEmployees);
      setAssignments(mappedAssignments);
    } catch (err) {
      console.error('Failed to load shifts:', err);
      setShifts([]);
      setEmployees([]);
      setAssignments([]);
    }
  }, []);

  useEffect(() => {
    fetchShiftsAndUsers();
  }, [fetchShiftsAndUsers]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(id);
  }, [toast]);

  const departments = useMemo(
    () => Array.from(new Set(employees.map((e) => e.department).filter(Boolean))).sort(),
    [employees]
  );

  const filtered = useMemo(() => {
    return shifts.filter((s) => {
      if (applied.type !== 'All Types' && s.type !== applied.type) return false;
      if (applied.status !== 'All' && s.status !== applied.status) return false;
      if (applied.fromTime && parseHM(s.startTime) < parseHM(applied.fromTime)) return false;
      if (applied.toTime && parseHM(s.endTime) > parseHM(applied.toTime)) return false;
      if (applied.department !== 'All Departments') {
        const hasDept = assignments.some((a) => a.shiftId === s.id && a.department === applied.department);
        if (!hasDept) return false;
      }
      return true;
    });
  }, [shifts, applied, assignments]);

  const pushLog = (log: Omit<AuditLog, 'id' | 'timestamp'>) => {
    setLogs((ls) => [
      { ...log, id: `lg-${Date.now()}`, timestamp: new Date().toISOString() },
      ...ls,
    ]);
  };

  const handleAdd = () => { setEditing(null); setFormOpen(true); };
  const handleEdit = (s: Shift) => { setEditing(s); setFormOpen(true); };

  const handleSave = async (data: Omit<Shift, 'id' | 'assignedCount' | 'createdBy' | 'createdAt' | 'updatedBy' | 'updatedAt'>) => {
    try {
      const payload = {
        name: data.name,
        startTime: data.startTime,
        endTime: data.endTime,
        breakDuration: data.breakMinutes,
      };
      if (editing) {
        await axiosInstance.put(`/shifts/${editing.id}`, payload);
        pushLog({ shiftId: editing.id, shiftName: data.name, action: 'edited', actor: 'HR', detail: 'Shift details updated' });
        setToast('Shift updated');
      } else {
        const res = await axiosInstance.post('/shifts', payload);
        const createdId = String(res.data?.data?._id || Date.now());
        pushLog({ shiftId: createdId, shiftName: data.name, action: 'created', actor: 'HR', detail: 'New shift created' });
        setToast('Shift created');
      }
      await fetchShiftsAndUsers();
    } catch (err: any) {
      setToast(err?.response?.data?.message || 'Failed to save shift');
    }
  };

  const handleDuplicate = async (s: Shift) => {
    try {
      const res = await axiosInstance.post('/shifts', {
        name: `${s.name} (Copy)`,
        startTime: s.startTime,
        endTime: s.endTime,
        breakDuration: s.breakMinutes,
      });
      const createdId = String(res.data?.data?._id || Date.now());
      pushLog({ shiftId: createdId, shiftName: `${s.name} (Copy)`, action: 'duplicated', actor: 'HR', detail: `Duplicated from ${s.name}` });
      setToast('Shift duplicated');
      await fetchShiftsAndUsers();
    } catch (err: any) {
      setToast(err?.response?.data?.message || 'Failed to duplicate shift');
    }
  };

  const handleDelete = async (ids: string[]) => {
    const targets = shifts.filter((s) => ids.includes(s.id));
    if (!window.confirm(`Delete ${targets.length} shift(s)? This cannot be undone.`)) return;
    try {
      await Promise.all(ids.map((id) => axiosInstance.delete(`/shifts/${id}`)));
      targets.forEach((t) => pushLog({ shiftId: t.id, shiftName: t.name, action: 'deleted', actor: 'HR' }));
      setToast(`${targets.length} shift(s) deleted`);
      await fetchShiftsAndUsers();
    } catch (err: any) {
      setToast(err?.response?.data?.message || 'Cannot delete shift with assigned employees');
    }
  };

  const handleToggleStatus = async (ids: string[]) => {
    try {
      await Promise.all(
        ids.map((id) => {
          const s = shifts.find((x) => x.id === id);
          const next = s?.status === 'Active' ? 'Inactive' : 'Active';
          return axiosInstance.put(`/shifts/${id}`, { isActive: next === 'Active' });
        })
      );
      setToast('Status updated');
      await fetchShiftsAndUsers();
    } catch (err: any) {
      setToast(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleViewAssigned = (s: Shift) => { setViewingShift(s); setAssignedOpen(true); };

  const handleAssign = async ({ shiftId, empIds, effectiveFrom, effectiveTo }: { shiftId: string; empIds: string[]; effectiveFrom: string; effectiveTo: string }) => {
    const target = shifts.find((s) => s.id === shiftId);
    if (!target) return;
    try {
      await Promise.all(
        empIds.map((empId) => {
          const emp = employees.find((x) => x.id === empId);
          if (!emp?.userId) return Promise.resolve();
          return axiosInstance.put(`/users/${emp.userId}`, { shiftId });
        })
      );
      void effectiveFrom;
      void effectiveTo;
      pushLog({ shiftId, shiftName: target.name, action: 'assigned', actor: 'HR', detail: `${empIds.length} employee(s) assigned` });
      setToast(`Assigned ${empIds.length} employee(s)`);
      await fetchShiftsAndUsers();
    } catch (err: any) {
      setToast(err?.response?.data?.message || 'Failed to assign shift');
    }
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    const a = assignments.find((x) => x.id === assignmentId);
    if (!a) return;
    if (!window.confirm(`Remove ${a.empName} from this shift?`)) return;
    const emp = employees.find((e) => e.id === a.empId);
    try {
      if (emp?.userId) {
        await axiosInstance.put(`/users/${emp.userId}`, { shiftId: null });
      }
      setToast('Assignment removed');
      await fetchShiftsAndUsers();
    } catch (err: any) {
      setToast(err?.response?.data?.message || 'Failed to remove assignment');
    }
  };

  const handleChangeShiftAssignment = () => {
    setAssignedOpen(false);
    setAssignOpen(true);
  };

  const exportCSV = () => {
    const headers = ['Name', 'Code', 'Start', 'End', 'Break (m)', 'Hours', 'Type', 'Assigned', 'Status'];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = [
      headers.join(','),
      ...filtered.map((s) => [s.name, s.code, s.startTime, s.endTime, String(s.breakMinutes), s.workingHours, s.type, String(s.assignedCount), s.status].map(escape).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shifts-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    const html = `<!doctype html><html><head><title>Shifts</title>
<style>body{font-family:sans-serif;padding:20px}h1{font-size:18px;margin:0 0 12px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #ddd;padding:6px;text-align:left}th{background:#f5f5f5}</style>
</head><body><h1>Shift Management Report — ${new Date().toLocaleDateString()}</h1>
<table><thead><tr><th>Name</th><th>Code</th><th>Start</th><th>End</th><th>Break</th><th>Hours</th><th>Type</th><th>Assigned</th><th>Status</th></tr></thead>
<tbody>${filtered.map((s) => `<tr><td>${s.name}</td><td>${s.code}</td><td>${s.startTime}</td><td>${s.endTime}</td><td>${s.breakMinutes}m</td><td>${s.workingHours}</td><td>${s.type}</td><td>${s.assignedCount}</td><td>${s.status}</td></tr>`).join('')}</tbody></table>
<script>window.onload=()=>window.print()</script></body></html>`;
    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) return;
    w.document.write(html);
    w.document.close();
  };

  return (
    <div className="space-y-6">
      <ShiftsHeader
        onAdd={handleAdd}
        onAssign={() => setAssignOpen(true)}
        onExportCSV={exportCSV}
        onExportXLS={exportCSV}
        onExportPDF={exportPDF}
      />

      <ShiftsSummaryWidgets shifts={shifts} />

      <ShiftsFilters
        draft={draft}
        onDraftChange={setDraft}
        onApply={() => setApplied(draft)}
        onReset={() => { setDraft(DEFAULT_SHIFTS_FILTERS); setApplied(DEFAULT_SHIFTS_FILTERS); }}
        departments={departments}
      />

      <ShiftsTable
        shifts={filtered}
        onEdit={handleEdit}
        onDuplicate={handleDuplicate}
        onDelete={handleDelete}
        onToggleStatus={handleToggleStatus}
        onViewAssigned={handleViewAssigned}
      />

      <ShiftCalendarView shifts={shifts} assignments={assignments} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ShiftAlerts shifts={shifts} />
        <ShiftAuditLogs logs={logs} />
      </div>

      <ShiftFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} editing={editing} onSave={handleSave} />
      <AssignShiftModal
        isOpen={assignOpen}
        onClose={() => setAssignOpen(false)}
        shifts={shifts}
        employees={employees}
        departments={departments}
        onAssign={handleAssign}
      />
      <AssignedEmployeesModal
        isOpen={assignedOpen}
        onClose={() => setAssignedOpen(false)}
        shift={viewingShift}
        assignments={assignments}
        onRemove={handleRemoveAssignment}
        onChangeShift={handleChangeShiftAssignment}
      />

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 text-sm font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
