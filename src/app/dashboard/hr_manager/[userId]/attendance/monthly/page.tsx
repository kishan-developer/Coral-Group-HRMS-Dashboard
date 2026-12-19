'use client';

import { useEffect, useMemo, useState } from 'react';
import axiosInstance from '@/lib/axiosInstance';
import MonthlyHeader from './components/MonthlyHeader';
import MonthlyFilters, { MonthlyFilterState } from './components/MonthlyFilters';
import MonthlySummaryWidgets, { MonthlySummaryStats } from './components/MonthlySummaryWidgets';
import AttendanceCalendarGrid, { CalendarDaySummary } from './components/AttendanceCalendarGrid';
import EmployeeMonthlyTable, { EmployeeMonthlyData } from './components/EmployeeMonthlyTable';
import MonthlyTrendCharts, { TrendData, StatusData } from './components/MonthlyTrendCharts';
import DayDetailModal, { EmployeeDayRecord } from './components/DayDetailModal';
import AlertsInsights, { MonthlyInsight } from './components/AlertsInsights';

const defaultFilters: MonthlyFilterState = {
  month: new Date().getMonth(),
  year: new Date().getFullYear(),
  department: 'All Departments',
  employee: 'All Employees',
  shift: 'All Shifts',
  status: 'All Status',
  employmentType: 'All Types',
};

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function Page() {
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [filters, setFilters] = useState<MonthlyFilterState>(defaultFilters);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [dayModalOpen, setDayModalOpen] = useState(false);

  const [employeeRows, setEmployeeRows] = useState<EmployeeMonthlyData[]>([]);
  const [summaryStats, setSummaryStats] = useState<MonthlySummaryStats>({
    workingDays: 0,
    totalEmployees: 0,
    avgPresentPct: 0,
    avgAbsentPct: 0,
    avgLatePct: 0,
    avgEarlyOutPct: 0,
    casualLeaveCount: 0,
    sickLeaveCount: 0,
  });
  const [calendarDays, setCalendarDays] = useState<CalendarDaySummary[]>([]);
  const [trendData, setTrendData] = useState<TrendData[]>([]);
  const [statusBreakdown, setStatusBreakdown] = useState<StatusData[]>([]);
  const [dayDetailRecords, setDayDetailRecords] = useState<EmployeeDayRecord[]>([]);
  const [dayLoading, setDayLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const year = selectedMonth.getFullYear();
    const month = selectedMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

    const loadMonthlyData = async () => {
      try {
        const [liveRes, summaryRes, leavesRes, holidaysRes] = await Promise.allSettled([
          axiosInstance.get('/attendance/live-overview', { params: { date: endDate } }),
          axiosInstance.get('/attendance/summary', { params: { startDate, endDate } }),
          axiosInstance.get('/leaves'),
          axiosInstance.get('/leaves/holidays'),
        ]);

        if (!mounted) return;

        const liveRecords =
          liveRes.status === 'fulfilled' && Array.isArray(liveRes.value.data?.data?.records)
            ? liveRes.value.data.data.records
            : [];

        const summaryArr =
          summaryRes.status === 'fulfilled' && Array.isArray(summaryRes.value.data?.data)
            ? summaryRes.value.data.data
            : [];

        const leavesArr =
          leavesRes.status === 'fulfilled'
            ? leavesRes.value.data?.data?.leaves ||
              leavesRes.value.data?.data?.items ||
              (Array.isArray(leavesRes.value.data?.data) ? leavesRes.value.data.data : [])
            : [];

        const holidaysArr =
          holidaysRes.status === 'fulfilled'
            ? holidaysRes.value.data?.data?.holidays ||
              (Array.isArray(holidaysRes.value.data?.data) ? holidaysRes.value.data.data : [])
            : [];

        const holidayDays = new Set<number>();
        holidaysArr.forEach((h: any) => {
          if (!h.date) return;
          const d = new Date(h.date);
          if (d.getFullYear() === year && d.getMonth() === month) {
            holidayDays.add(d.getDate());
          }
        });

        let workingDays = 0;
        const calDays: CalendarDaySummary[] = [];
        for (let day = 1; day <= daysInMonth; day++) {
          const dObj = new Date(year, month, day);
          const isSunday = dObj.getDay() === 0;
          const isHoliday = holidayDays.has(day);
          if (!isSunday && !isHoliday) workingDays += 1;
          calDays.push({
            date: day,
            status: isHoliday ? 'holiday' : isSunday ? 'weekly-off' : 'none',
          });
        }
        setCalendarDays(calDays);

        const countByStatus: Record<string, number> = {};
        summaryArr.forEach((item: any) => {
          const key = String(item._id || '').toLowerCase();
          countByStatus[key] = Number(item.count || 0);
        });

        const presentCount = (countByStatus['present'] || 0) + (countByStatus['late'] || 0);
        const absentCount = countByStatus['absent'] || 0;
        const lateCount = countByStatus['late'] || 0;
        const earlyOutCount = countByStatus['early out'] || countByStatus['early-out'] || 0;
        const leaveCount = countByStatus['leave'] || countByStatus['on leave'] || 0;
        const totalMarked = presentCount + absentCount + leaveCount;

        const casualLeaveCount = leavesArr.filter((l: any) =>
          String(l.leaveType || '').toLowerCase().includes('casual')
        ).length;
        const sickLeaveCount = leavesArr.filter((l: any) =>
          String(l.leaveType || '').toLowerCase().includes('sick')
        ).length;

        setSummaryStats({
          workingDays,
          totalEmployees: liveRecords.length,
          avgPresentPct: totalMarked > 0 ? Math.round((presentCount / totalMarked) * 1000) / 10 : 0,
          avgAbsentPct: totalMarked > 0 ? Math.round((absentCount / totalMarked) * 1000) / 10 : 0,
          avgLatePct: totalMarked > 0 ? Math.round((lateCount / totalMarked) * 1000) / 10 : 0,
          avgEarlyOutPct: totalMarked > 0 ? Math.round((earlyOutCount / totalMarked) * 1000) / 10 : 0,
          casualLeaveCount,
          sickLeaveCount,
        });

        setStatusBreakdown([
          { label: 'Present', value: countByStatus['present'] || 0, color: '#22c55e', dotClass: 'bg-green-500' },
          { label: 'Absent', value: absentCount, color: '#ef4444', dotClass: 'bg-red-500' },
          { label: 'Leave', value: leaveCount, color: '#3b82f6', dotClass: 'bg-blue-500' },
          { label: 'Late', value: lateCount, color: '#f59e0b', dotClass: 'bg-amber-500' },
          { label: 'Early Out', value: earlyOutCount, color: '#f97316', dotClass: 'bg-orange-500' },
        ]);

        const weeklyTrend =
          liveRes.status === 'fulfilled' && Array.isArray(liveRes.value.data?.data?.weeklyTrend)
            ? liveRes.value.data.data.weeklyTrend
            : [];
        setTrendData(
          weeklyTrend.map((w: any, idx: number) => ({
            label: w.day || String(idx + 1),
            present: Number(w.present || 0),
            absent: Number(w.absent || 0),
          }))
        );

        const empRows: EmployeeMonthlyData[] = liveRecords.map((r: any, idx: number) => {
          const isPresent = r.status === 'Present' || r.status === 'Late' || r.status === 'On Break';
          const isLate = r.status === 'Late';
          const isAbsent = r.status === 'Absent';
          const isLeave = r.status === 'Leave';
          return {
            id: String(r.id || r.userId || idx),
            name: r.name || 'Employee',
            employeeId: r.employeeId || String(r.id || idx),
            department: r.department || 'General',
            shift: r.shift || 'General',
            days: Array.from({ length: daysInMonth }, (_, dIdx) => {
              const dObj = new Date(year, month, dIdx + 1);
              const isSunday = dObj.getDay() === 0;
              const isHoliday = holidayDays.has(dIdx + 1);
              return {
                day: dIdx + 1,
                status: isHoliday ? 'holiday' : isSunday ? 'weekly-off' : 'none',
              };
            }),
            totalPresent: isPresent ? 1 : 0,
            totalAbsent: isAbsent ? 1 : 0,
            totalLeave: isLeave ? 1 : 0,
            totalLate: isLate ? 1 : 0,
            totalEarlyOut: 0,
            totalHours: r.workingHours || '0h 00m',
            attendancePercentage: isPresent ? 100 : 0,
          };
        });
        setEmployeeRows(empRows);
      } catch (err) {
        console.error('Failed to load monthly attendance:', err);
        if (mounted) {
          setEmployeeRows([]);
          setTrendData([]);
          setStatusBreakdown([]);
        }
      }
    };

    loadMonthlyData();
    return () => {
      mounted = false;
    };
  }, [selectedMonth]);

  const handleMonthChange = (date: Date) => {
    setSelectedMonth(date);
    setFilters((prev) => ({
      ...prev,
      month: date.getMonth(),
      year: date.getFullYear(),
    }));
  };

  const handleDayClick = async (day: number) => {
    setSelectedDay(day);
    setDayModalOpen(true);
    setDayLoading(true);
    try {
      const year = selectedMonth.getFullYear();
      const month = selectedMonth.getMonth();
      const isoDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const res = await axiosInstance.get('/attendance/live-overview', { params: { date: isoDate } });
      const recs = Array.isArray(res.data?.data?.records) ? res.data.data.records : [];
      setDayDetailRecords(
        recs.map((r: any, idx: number) => {
          const st = String(r.status || 'absent').toLowerCase();
          const mappedStatus =
            st === 'present' || st === 'late' || st === 'leave' || st === 'absent'
              ? (st as EmployeeDayRecord['status'])
              : 'absent';
          return {
            id: String(r.id || r.userId || idx),
            name: r.name || 'Employee',
            employeeId: r.employeeId || String(r.id || idx),
            department: r.department || 'General',
            inTime: r.punchIn && r.punchIn !== '—' ? r.punchIn : undefined,
            outTime: r.punchOut && r.punchOut !== '—' ? r.punchOut : undefined,
            hours: r.workingHours && r.workingHours !== '0h 00m' ? r.workingHours : undefined,
            status: mappedStatus,
            notes: r.notes || undefined,
          };
        })
      );
    } catch {
      setDayDetailRecords([]);
    } finally {
      setDayLoading(false);
    }
  };

  const departments = useMemo(
    () => Array.from(new Set(employeeRows.map((e) => e.department).filter(Boolean))).sort(),
    [employeeRows]
  );
  const employees = useMemo(
    () => Array.from(new Set(employeeRows.map((e) => e.name).filter(Boolean))).sort(),
    [employeeRows]
  );
  const shifts = useMemo(
    () => Array.from(new Set(employeeRows.map((e) => e.shift).filter(Boolean))).sort(),
    [employeeRows]
  );

  const filteredEmployees = useMemo(() => {
    return employeeRows.filter((e) => {
      if (filters.department !== 'All Departments' && e.department !== filters.department) return false;
      if (filters.employee !== 'All Employees' && e.name !== filters.employee) return false;
      if (filters.shift !== 'All Shifts' && e.shift !== filters.shift) return false;
      return true;
    });
  }, [employeeRows, filters]);

  const insights: MonthlyInsight[] = useMemo(() => {
    const items: MonthlyInsight[] = [];
    const lateCount = employeeRows.filter((e) => e.totalLate > 0).length;
    const lowAttendance = employeeRows.filter((e) => e.attendancePercentage < 75).length;
    if (lateCount > 0) {
      items.push({
        type: 'warning',
        title: 'Late Arrivals Recorded',
        description: `${lateCount} employee(s) recorded late check-ins this period`,
        count: lateCount,
      });
    }
    if (lowAttendance > 0) {
      items.push({
        type: 'alert',
        title: 'Low Attendance Alert',
        description: `${lowAttendance} employee(s) currently below 75% attendance`,
        count: lowAttendance,
      });
    }
    return items;
  }, [employeeRows]);

  const handleExportCSV = () => {
    const headers = ['Employee ID', 'Name', 'Department', 'Shift', 'Present', 'Absent', 'Leave', 'Late', 'Hours', 'Attendance %'];
    const csv = [
      headers.join(','),
      ...filteredEmployees.map((e) =>
        [e.employeeId, e.name, e.department, e.shift, e.totalPresent, e.totalAbsent, e.totalLeave, e.totalLate, e.totalHours, `${e.attendancePercentage}%`]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monthly-attendance-${selectedMonth.getFullYear()}-${selectedMonth.getMonth() + 1}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <MonthlyHeader
        selectedMonth={selectedMonth}
        onMonthChange={handleMonthChange}
        onExportCSV={handleExportCSV}
        onExportXLS={handleExportCSV}
        onExportPDF={() => window.print()}
      />

      <MonthlyFilters
        value={filters}
        onChange={(next) => {
          setFilters(next);
          if (next.month !== selectedMonth.getMonth() || next.year !== selectedMonth.getFullYear()) {
            setSelectedMonth(new Date(next.year, next.month, 1));
          }
        }}
        onClear={() => setFilters(defaultFilters)}
        departments={departments}
        employees={employees}
        shifts={shifts}
      />

      <MonthlySummaryWidgets stats={summaryStats} />

      <AttendanceCalendarGrid
        selectedMonth={selectedMonth}
        days={calendarDays}
        onDayClick={handleDayClick}
      />

      <div className="grid grid-cols-1 xl:grid-cols-1 gap-6">
        <div className="xl:col-span-2">
          <EmployeeMonthlyTable
            employees={filteredEmployees}
            daysInMonth={new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0).getDate()}
          />
        </div>
      </div>

      <MonthlyTrendCharts trendData={trendData} statusData={statusBreakdown} />

      <AlertsInsights insights={insights} />

      <DayDetailModal
        isOpen={dayModalOpen}
        onClose={() => setDayModalOpen(false)}
        date={selectedDay || 1}
        month={monthNames[selectedMonth.getMonth()]}
        year={selectedMonth.getFullYear()}
        records={dayDetailRecords}
        loading={dayLoading}
      />
    </div>
  );
}
