'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ClipboardCheck,
  Download,
  Eye,
  FileSpreadsheet,
  MapPin,
  Pencil,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import Button from '@/components/ui/Button/Button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import axiosInstance from '@/lib/axiosInstance';
import LocationMapPreview from '@/components/attendance/LocationMapPreview';
import AttendanceFilters, {
  AttendanceFilterState,
} from '@/app/dashboard/hr_manager/[userId]/attendance/components/AttendanceFilters';
import AttendanceSummaryWidgets, {
  AttendanceSummaryData,
} from '@/app/dashboard/hr_manager/[userId]/attendance/components/AttendanceSummaryWidgets';
import {
  LiveRecord,
  LiveStatus,
} from '@/app/dashboard/hr_manager/[userId]/attendance/components/LiveAttendanceStatus';
import QuickActionsPanel from '@/app/dashboard/hr_manager/[userId]/attendance/components/QuickActionsPanel';
import DepartmentBreakdownChart, {
  DepartmentStat,
} from '@/app/dashboard/hr_manager/[userId]/attendance/components/DepartmentBreakdownChart';
import MarkAttendanceModal from '@/app/dashboard/hr_manager/[userId]/attendance/components/MarkAttendanceModal';
import CsvUploadModal from '@/app/dashboard/hr_manager/[userId]/attendance/components/CsvUploadModal';
import {
  downloadCSV,
  exportToPDF,
} from '@/app/dashboard/hr_manager/[userId]/attendance/components/exportUtils';

const getTodayLocalIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

const defaultFilters: AttendanceFilterState = {
  date: getTodayLocalIso(),
  department: 'All Departments',
  employee: 'All Employees',
  shift: 'All Shifts',
};

const EMPTY_SUMMARY: AttendanceSummaryData = {
  totalEmployees: 0,
  totalPresent: 0,
  totalAbsent: 0,
  totalLeave: 0,
  lateComers: 0,
  earlyOuts: 0,
  activeNow: 0,
};

const STATUS_BADGE_MAP: Record<LiveStatus, 'success' | 'warning' | 'destructive' | 'secondary'> = {
  Present: 'success',
  Late: 'warning',
  'On Break': 'secondary',
  Absent: 'destructive',
  Offline: 'secondary',
  Leave: 'secondary',
};

export default function SupportAttendanceManagePage() {
  const params = useParams();
  const userId = params.userId as string;

  const [filters, setFilters] = useState<AttendanceFilterState>(defaultFilters);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<LiveStatus | 'All'>('All');

  const [records, setRecords] = useState<LiveRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummaryData>(EMPTY_SUMMARY);
  const [departmentBreakdown, setDepartmentBreakdown] = useState<DepartmentStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const [markOpen, setMarkOpen] = useState(false);
  const [selectedUserIdForMark, setSelectedUserIdForMark] = useState<string>('');
  const [importOpen, setImportOpen] = useState(false);
  const [auditRecord, setAuditRecord] = useState<LiveRecord | null>(null);

  const fetchLiveOverview = useCallback(
    async (silent = false) => {
      try {
        if (silent) setSyncing(true);
        else setLoading(true);

        const res = await axiosInstance.get('/attendance/live-overview', {
          params: { date: filters.date, _t: Date.now() },
        });
        const data = res.data?.data;
        if (data) {
          setRecords(Array.isArray(data.records) ? data.records : []);
          setSummary(data.summary || EMPTY_SUMMARY);
          setDepartmentBreakdown(
            Array.isArray(data.departmentBreakdown) ? data.departmentBreakdown : []
          );
          setLastSyncedAt(new Date());
        }
      } catch (err) {
        console.error('Failed to load attendance management data:', err);
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [filters.date]
  );

  useEffect(() => {
    fetchLiveOverview(false);

    const intervalId = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchLiveOverview(true);
      }
    }, 5000);

    const handleFocus = () => fetchLiveOverview(true);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') fetchLiveOverview(true);
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchLiveOverview]);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return records.filter((r) => {
      if (filters.department !== 'All Departments' && r.department !== filters.department) {
        return false;
      }
      if (filters.employee !== 'All Employees' && r.name !== filters.employee) {
        return false;
      }
      if (filters.shift !== 'All Shifts' && r.shift !== filters.shift) {
        return false;
      }
      if (statusFilter !== 'All' && r.status !== statusFilter) {
        return false;
      }
      if (q) {
        const matchName = r.name.toLowerCase().includes(q);
        const matchEmpId = (r.employeeId || '').toLowerCase().includes(q);
        const matchDept = r.department.toLowerCase().includes(q);
        const matchInLoc = (r.punchInLocationLabel || r.punchInLocation?.address || '')
          .toLowerCase()
          .includes(q);
        const matchOutLoc = (r.punchOutLocationLabel || r.punchOutLocation?.address || '')
          .toLowerCase()
          .includes(q);
        if (!matchName && !matchEmpId && !matchDept && !matchInLoc && !matchOutLoc) {
          return false;
        }
      }
      return true;
    });
  }, [records, filters.department, filters.employee, filters.shift, statusFilter, searchTerm]);

  const departmentList = useMemo(
    () => Array.from(new Set(records.map((r) => r.department).filter(Boolean))).sort(),
    [records]
  );

  const employeeNameList = useMemo(
    () => Array.from(new Set(records.map((r) => r.name).filter(Boolean))).sort(),
    [records]
  );

  const employeeChoices = useMemo(
    () =>
      records
        .filter((r) => Boolean(r.userId))
        .map((r) => ({
          userId: String(r.userId),
          employeeId: r.employeeId,
          name: r.name,
        })),
    [records]
  );

  const exportRows = useMemo(
    () =>
      filteredRecords.map((r) => ({
        name: r.name,
        department: r.department,
        shift: r.shift,
        status: r.status,
        punchIn: r.punchIn,
        punchInLocation: r.punchInLocationLabel || r.punchInLocation?.address || '—',
        punchOut: r.punchOut,
        punchOutLocation: r.punchOutLocationLabel || r.punchOutLocation?.address || '—',
        workingHours: r.workingHours,
      })),
    [filteredRecords]
  );

  const openMarkForEmployee = (empUserId?: string) => {
    setSelectedUserIdForMark(empUserId || '');
    setMarkOpen(true);
  };

  const handleExportExcel = () =>
    downloadCSV(exportRows, `support-attendance-manage-${filters.date}.csv`);
  const handleExportPDF = () =>
    exportToPDF(exportRows, `Attendance Management Report — ${filters.date}`);
  const handleDownloadReport = () => {
    const choice = window.confirm('Click OK for Excel (CSV), Cancel for PDF.');
    if (choice) handleExportExcel();
    else handleExportPDF();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              Attendance Management
            </h1>
            <Badge variant="brand" className="text-[11px]">
              Support Manage
            </Badge>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Mark or update employee attendance, import CSV logs, and audit GPS check-in/out records
            {lastSyncedAt ? ` · Synced ${lastSyncedAt.toLocaleTimeString()}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => fetchLiveOverview(true)}>
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href={`/dashboard/support/${userId}/attendance`}>
            <Button variant="secondary" size="sm">
              <Eye className="h-4 w-4" />
              View Only Mode
            </Button>
          </Link>
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportExcel}>
            <FileSpreadsheet className="h-4 w-4" />
            Excel
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportPDF}>
            <Download className="h-4 w-4" />
            PDF
          </Button>
          <Button variant="primary" size="sm" onClick={() => openMarkForEmployee('')}>
            <ClipboardCheck className="h-4 w-4" />
            Mark Attendance
          </Button>
        </div>
      </div>

      <AttendanceSummaryWidgets summary={summary} />

      <AttendanceFilters
        value={filters}
        onChange={setFilters}
        onClear={() => {
          setFilters({ ...defaultFilters, date: getTodayLocalIso() });
          setSearchTerm('');
          setStatusFilter('All');
        }}
        departments={departmentList}
        employees={employeeNameList}
      />

      {/* Manageable Attendance Table */}
      <Card className="rounded-sm border-zinc-200 dark:border-zinc-800">
        <CardContent className="p-0">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                Employee Attendance Records ({filteredRecords.length})
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Click Edit to manually mark/update any employee&apos;s attendance or Eye to inspect GPS maps
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name, ID, dept, location..."
                  className="pl-8 h-9 text-xs"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as LiveStatus | 'All')}
                className="h-9 px-3 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
              >
                <option value="All">All Statuses</option>
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Absent">Absent</option>
                <option value="Leave">Leave</option>
                <option value="On Break">On Break</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-xs text-zinc-500">
              Loading live attendance records from API...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-12 text-center text-xs text-zinc-500">
              No attendance records match your current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3 text-zinc-500 uppercase">Employee</th>
                    <th className="px-4 py-3 text-zinc-500 uppercase">Department</th>
                    <th className="px-4 py-3 text-zinc-500 uppercase">Check In</th>
                    <th className="px-4 py-3 text-zinc-500 uppercase">Check Out</th>
                    <th className="px-4 py-3 text-zinc-500 uppercase">Hours</th>
                    <th className="px-4 py-3 text-zinc-500 uppercase">Status</th>
                    <th className="px-4 py-3 text-zinc-500 uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredRecords.map((r) => {
                    const inLocText =
                      r.punchInLocationLabel || r.punchInLocation?.address || '—';
                    const outLocText =
                      r.punchOutLocationLabel || r.punchOutLocation?.address || '—';
                    return (
                      <tr
                        key={String(r.id)}
                        className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-full bg-[#94cb3d]/15 text-[#94cb3d] flex items-center justify-center text-xs font-semibold shrink-0">
                              {r.avatar}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                {r.name}
                              </p>
                              <p className="text-[11px] font-mono text-zinc-500">
                                {r.employeeId || String(r.id).slice(-6)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                          <p>{r.department}</p>
                          <p className="text-[10px] text-zinc-500">{r.shift}</p>
                        </td>
                        <td className="px-4 py-3 max-w-[200px]">
                          <p className="font-mono text-emerald-600 dark:text-emerald-400">
                            {r.punchIn}
                          </p>
                          <p
                            className="text-[11px] text-zinc-500 truncate flex items-center gap-1"
                            title={inLocText}
                          >
                            <MapPin className="h-3 w-3 text-emerald-500 shrink-0" />
                            <span className="truncate">{inLocText}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3 max-w-[200px]">
                          <p className="font-mono text-zinc-700 dark:text-zinc-300">
                            {r.punchOut}
                          </p>
                          <p
                            className="text-[11px] text-zinc-500 truncate flex items-center gap-1"
                            title={outLocText}
                          >
                            <MapPin className="h-3 w-3 text-purple-500 shrink-0" />
                            <span className="truncate">{outLocText}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                          {r.workingHours}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={STATUS_BADGE_MAP[r.status] || 'secondary'}
                            className="text-[10px] uppercase"
                          >
                            {r.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              title="View Audit & GPS Map"
                              onClick={() => setAuditRecord(r)}
                              className="p-1.5 rounded-sm border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:border-[#94cb3d] hover:text-[#94cb3d] cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Mark / Update Attendance"
                              onClick={() => openMarkForEmployee(r.userId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-[#94cb3d] hover:bg-[#82b632] text-white text-[11px] font-medium cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <DepartmentBreakdownChart departments={departmentBreakdown} />
        </div>
        <div>
          <QuickActionsPanel
            onMarkAttendance={() => openMarkForEmployee('')}
            onImportCsv={() => setImportOpen(true)}
            onDownloadReport={handleDownloadReport}
          />
        </div>
      </div>

      {/* Audit & GPS Map Modal */}
      {auditRecord && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-sm max-w-3xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                  Attendance Audit: {auditRecord.name}
                </h3>
                <p className="text-xs text-zinc-500">
                  {auditRecord.employeeId || auditRecord.id} · {auditRecord.department} ·{' '}
                  {auditRecord.shift}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuditRecord(null)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <LocationMapPreview
                title={`Check-In (${auditRecord.punchIn})`}
                latitude={auditRecord.punchInLocation?.latitude ?? null}
                longitude={auditRecord.punchInLocation?.longitude ?? null}
                address={
                  auditRecord.punchInLocationLabel || auditRecord.punchInLocation?.address || null
                }
                height={180}
                compact
              />
              <LocationMapPreview
                title={`Check-Out (${auditRecord.punchOut})`}
                latitude={auditRecord.punchOutLocation?.latitude ?? null}
                longitude={auditRecord.punchOutLocation?.longitude ?? null}
                address={
                  auditRecord.punchOutLocationLabel || auditRecord.punchOutLocation?.address || null
                }
                error={auditRecord.punchOut === '—' ? 'Not checked out yet.' : null}
                height={180}
                compact
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const targetUserId = auditRecord.userId;
                  setAuditRecord(null);
                  openMarkForEmployee(targetUserId);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit This Record
              </Button>
              <Button variant="primary" size="sm" onClick={() => setAuditRecord(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Mark / Update Attendance Modal (POST /attendance/mark-manual) */}
      <MarkAttendanceModal
        isOpen={markOpen}
        onClose={() => setMarkOpen(false)}
        employees={employeeChoices}
        defaultDate={filters.date}
        defaultUserId={selectedUserIdForMark}
        onSaved={() => fetchLiveOverview(true)}
      />

      {/* Bulk CSV Import Modal (POST /attendance/import) */}
      <CsvUploadModal isOpen={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
