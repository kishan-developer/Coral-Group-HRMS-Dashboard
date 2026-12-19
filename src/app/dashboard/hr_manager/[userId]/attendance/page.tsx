'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, RefreshCw, Upload } from 'lucide-react';
import Button from '@/components/ui/Button/Button';
import axiosInstance from '@/lib/axiosInstance';
import AttendanceFilters, { AttendanceFilterState } from './components/AttendanceFilters';
import AttendanceSummaryWidgets, { AttendanceSummaryData } from './components/AttendanceSummaryWidgets';
import LiveAttendanceStatus, { LiveRecord } from './components/LiveAttendanceStatus';
import QuickActionsPanel from './components/QuickActionsPanel';
import WeeklyTrendChart, { WeeklyDayPoint } from './components/WeeklyTrendChart';
import HourlyPunchChart, { HourlyPunchData } from './components/HourlyPunchChart';
import DepartmentBreakdownChart, { DepartmentStat } from './components/DepartmentBreakdownChart';
import MarkAttendanceModal from './components/MarkAttendanceModal';
import CsvUploadModal from './components/CsvUploadModal';
import { downloadCSV, exportToPDF } from './components/exportUtils';

const getTodayLocalIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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

const EMPTY_HOURLY: HourlyPunchData = {
  hours: ['7AM', '8AM', '9AM', '10AM', '11AM', '12PM', '1PM', '2PM', '3PM', '4PM', '5PM', '6PM'],
  punchIn: new Array(12).fill(0),
  punchOut: new Array(12).fill(0),
};

export default function AttendanceDashboardPage() {
  const [filters, setFilters] = useState<AttendanceFilterState>(defaultFilters);
  const [markOpen, setMarkOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const [records, setRecords] = useState<LiveRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummaryData>(EMPTY_SUMMARY);
  const [hourly, setHourly] = useState<HourlyPunchData>(EMPTY_HOURLY);
  const [weeklyTrend, setWeeklyTrend] = useState<WeeklyDayPoint[]>([]);
  const [departmentBreakdown, setDepartmentBreakdown] = useState<DepartmentStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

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
          setHourly(data.hourly || EMPTY_HOURLY);
          setWeeklyTrend(Array.isArray(data.weeklyTrend) ? data.weeklyTrend : []);
          setDepartmentBreakdown(
            Array.isArray(data.departmentBreakdown) ? data.departmentBreakdown : []
          );
          setLastSyncedAt(new Date());
        }
      } catch (err) {
        console.error('Failed to load live attendance overview:', err);
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [filters.date]
  );

  // Initial fetch + automatic 5-second live polling + instant sync on tab focus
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
      return true;
    });
  }, [records, filters.department, filters.employee, filters.shift]);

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

  const handleExportExcel = () => downloadCSV(exportRows, `attendance-${filters.date}.csv`);
  const handleExportPDF = () => exportToPDF(exportRows, `Attendance Report — ${filters.date}`);
  const handleDownloadReport = () => {
    const choice = window.confirm('Click OK for Excel (CSV), Cancel for PDF.');
    if (choice) handleExportExcel();
    else handleExportPDF();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            Attendance Dashboard
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Real-time workforce tracking across all verticals (auto-syncing every 5s)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => fetchLiveOverview(true)}>
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportExcel}>
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportPDF}>
            <Download className="h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Live Attendance & Punch Status Stream Shown First */}
      <div>
        <LiveAttendanceStatus
          records={filteredRecords}
          loading={loading}
          syncing={syncing}
          lastSyncedAt={lastSyncedAt}
          onRefresh={() => fetchLiveOverview(true)}
        />
      </div>

      <AttendanceFilters
        value={filters}
        onChange={setFilters}
        onClear={() => setFilters({ ...defaultFilters, date: getTodayLocalIso() })}
        departments={departmentList}
        employees={employeeNameList}
      />

      <AttendanceSummaryWidgets summary={summary} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <WeeklyTrendChart data={weeklyTrend} />
          <HourlyPunchChart data={hourly} />
        </div>
        <div className="space-y-6">
          <DepartmentBreakdownChart departments={departmentBreakdown} />
          <QuickActionsPanel
            onMarkAttendance={() => setMarkOpen(true)}
            onImportCsv={() => setImportOpen(true)}
            onDownloadReport={handleDownloadReport}
          />
        </div>
      </div>

      <MarkAttendanceModal
        isOpen={markOpen}
        onClose={() => setMarkOpen(false)}
        employees={employeeChoices}
        defaultDate={filters.date}
        onSaved={() => fetchLiveOverview(true)}
      />
      <CsvUploadModal isOpen={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
