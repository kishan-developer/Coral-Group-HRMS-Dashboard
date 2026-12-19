'use client';

import { useEffect, useMemo, useState } from 'react';
import axiosInstance from '@/lib/axiosInstance';
import PerformanceFilters from './components/PerformanceFilters';
import PerformanceStatsCards, { PerformanceStats } from './components/PerformanceStatsCards';
import PerformanceOverviewChart, { TrendPoint } from './components/PerformanceOverviewChart';
import EmployeeRankingTable, { RankedEmployee } from './components/EmployeeRankingTable';
import DepartmentPerformanceChart, { DeptPerfPoint } from './components/DepartmentPerformanceChart';
import EmployeeKPISection, { KpiSummaryData } from './components/EmployeeKPISection';
import TopPerformers from './components/TopPerformers';
import UnderperformingEmployees from './components/UnderperformingEmployees';
import EmployeeDetailDrawer from './components/EmployeeDetailDrawer';
import ExportReports from './components/ExportReports';

export default function Page() {
  const [dateRange, setDateRange] = useState('month');
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedEmployeeDetail, setSelectedEmployeeDetail] = useState<any>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [rankings, setRankings] = useState<RankedEmployee[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [kpisList, setKpisList] = useState<any[]>([]);
  const [liveSummary, setLiveSummary] = useState<any>(null);

  useEffect(() => {
    let mounted = true;
    const loadPerformance = async () => {
      try {
        const [perfRes, kpiRes, usersRes, liveRes] = await Promise.allSettled([
          axiosInstance.get('/performance'),
          axiosInstance.get('/kpis'),
          axiosInstance.get('/users', { params: { limit: 100 } }),
          axiosInstance.get('/attendance/live-overview'),
        ]);

        if (!mounted) return;

        const usersRaw =
          usersRes.status === 'fulfilled'
            ? usersRes.value.data?.data?.users ||
              usersRes.value.data?.data?.items ||
              (Array.isArray(usersRes.value.data?.data) ? usersRes.value.data.data : [])
            : [];
        setUsersList(usersRaw);

        const userMap: Record<string, any> = {};
        usersRaw.forEach((u: any) => {
          userMap[String(u._id || u.id)] = u;
        });

        const perfRaw =
          perfRes.status === 'fulfilled'
            ? perfRes.value.data?.data?.performances ||
              perfRes.value.data?.data?.items ||
              (Array.isArray(perfRes.value.data?.data) ? perfRes.value.data.data : [])
            : [];

        const mappedRankings: RankedEmployee[] = perfRaw
          .map((p: any, idx: number) => {
            const emp =
              typeof p.employeeId === 'object' && p.employeeId
                ? p.employeeId
                : userMap[String(p.employeeId)] || {};
            const name =
              `${emp.firstName || ''} ${emp.lastName || ''}`.trim() ||
              emp.name ||
              p.employeeName ||
              'Employee';
            return {
              id: String(p._id || p.id || idx),
              rank: idx + 1,
              employeeId: emp.employeeId || String(p.employeeId?._id || p.employeeId || ''),
              name,
              department: emp.department || p.department || 'General',
              branch: emp.branch || emp.workLocation || '',
              role: emp.designation || emp.role || 'Employee',
              joiningDate: emp.createdAt ? new Date(emp.createdAt).toLocaleDateString() : '—',
              attendance: `${Number(p.attendanceScore ?? 0)}%`,
              tasksCompleted: Number(p.tasksCompleted ?? p.goalsCompleted ?? 0),
              sales: p.sales ? `₹${Number(p.sales).toLocaleString('en-IN')}` : '—',
              score: Number(p.overallScore ?? p.score ?? 0),
              productivity: Number(p.productivityScore ?? p.overallScore ?? 0),
              achievement: Number(p.targetAchievement ?? p.overallScore ?? 0),
              status: p.status || '',
              remarks: p.comments || p.managerRemarks || '',
            };
          })
          .sort((a: RankedEmployee, b: RankedEmployee) => b.score - a.score)
          .map((r: RankedEmployee, i: number) => ({ ...r, rank: i + 1 }));

        setRankings(mappedRankings);

        const kpisRaw =
          kpiRes.status === 'fulfilled'
            ? kpiRes.value.data?.data?.kpis ||
              kpiRes.value.data?.data?.items ||
              (Array.isArray(kpiRes.value.data?.data) ? kpiRes.value.data.data : [])
            : [];
        setKpisList(kpisRaw);

        if (liveRes.status === 'fulfilled') {
          setLiveSummary(liveRes.value.data?.data?.summary || null);
        }
      } catch (err) {
        console.error('Failed to load performance data:', err);
        if (mounted) {
          setRankings([]);
          setKpisList([]);
        }
      }
    };
    loadPerformance();
    return () => {
      mounted = false;
    };
  }, [dateRange]);

  const filteredRankings = useMemo(() => {
    return rankings.filter((r) => {
      if (selectedEmployee && r.name !== selectedEmployee && r.id !== selectedEmployee) return false;
      if (selectedDepartment && r.department.toLowerCase() !== selectedDepartment.toLowerCase()) return false;
      if (selectedBranch && (r.branch || '').toLowerCase() !== selectedBranch.toLowerCase()) return false;
      if (selectedRole && !(r.role || '').toLowerCase().includes(selectedRole.toLowerCase())) return false;
      return true;
    });
  }, [rankings, selectedEmployee, selectedDepartment, selectedBranch, selectedRole]);

  const stats: PerformanceStats = useMemo(() => {
    const totalEmployees = usersList.length;
    const activeEmployees = usersList.filter((u: any) => u.isActive !== false).length;
    const avgScore =
      filteredRankings.length > 0
        ? Math.round(filteredRankings.reduce((s, r) => s + r.score, 0) / filteredRankings.length)
        : 0;
    const avgProd =
      filteredRankings.length > 0
        ? Math.round(filteredRankings.reduce((s, r) => s + (r.productivity || 0), 0) / filteredRankings.length)
        : 0;
    const avgAch =
      filteredRankings.length > 0
        ? Math.round(filteredRankings.reduce((s, r) => s + (r.achievement || 0), 0) / filteredRankings.length)
        : 0;
    const top = filteredRankings[0];
    const attRate =
      liveSummary && liveSummary.totalEmployees > 0
        ? Math.round((liveSummary.totalPresent / liveSummary.totalEmployees) * 100)
        : 0;

    return {
      totalEmployees,
      activeEmployees,
      avgScore,
      topPerformerName: top?.name || '—',
      topPerformerScore: top?.score || 0,
      targetAchievement: avgAch,
      attendanceRate: attRate,
      productivityScore: avgProd,
      onLeave: liveSummary?.totalLeave || 0,
    };
  }, [usersList, filteredRankings, liveSummary]);

  const deptChartData: DeptPerfPoint[] = useMemo(() => {
    const byDept: Record<string, { score: number; ach: number; att: number; count: number }> = {};
    filteredRankings.forEach((r) => {
      if (!byDept[r.department]) byDept[r.department] = { score: 0, ach: 0, att: 0, count: 0 };
      byDept[r.department].score += r.score;
      byDept[r.department].ach += r.achievement || 0;
      byDept[r.department].att += parseFloat(r.attendance) || 0;
      byDept[r.department].count += 1;
    });
    return Object.entries(byDept).map(([dept, v]) => ({
      department: dept,
      performance: Math.round(v.score / v.count),
      achievement: Math.round(v.ach / v.count),
      attendance: Math.round(v.att / v.count),
    }));
  }, [filteredRankings]);

  const trendData: TrendPoint[] = useMemo(() => {
    return filteredRankings.slice(0, 8).map((r) => ({
      name: r.name.split(' ')[0],
      performance: r.score,
      productivity: r.productivity || 0,
      attendance: parseFloat(r.attendance) || 0,
    }));
  }, [filteredRankings]);

  const kpiSummary: KpiSummaryData = useMemo(() => {
    const totalTasks = kpisList.length;
    const completed = kpisList.filter((k: any) => Number(k.currentAchievement || 0) >= Number(k.target || 1)).length;
    const pending = Math.max(0, totalTasks - completed);
    const completionRate = totalTasks > 0 ? Math.round((completed / totalTasks) * 1000) / 10 : 0;
    const totalTarget = kpisList.reduce((s: number, k: any) => s + Number(k.target || 0), 0);
    const totalAchieved = kpisList.reduce((s: number, k: any) => s + Number(k.currentAchievement || 0), 0);
    const achPct = totalTarget > 0 ? Math.round((totalAchieved / totalTarget) * 100) : 0;

    return {
      presentDays: liveSummary?.totalPresent || 0,
      absentDays: liveSummary?.totalAbsent || 0,
      lateEntries: liveSummary?.lateComers || 0,
      leaveTaken: liveSummary?.totalLeave || 0,
      tasksAssigned: totalTasks,
      tasksCompleted: completed,
      pendingTasks: pending,
      completionRate,
      monthlyTarget: totalTarget,
      achievedAmount: totalAchieved,
      achievementPct: achPct,
      conversionRate: 0,
    };
  }, [kpisList, liveSummary]);

  const topPerformers = useMemo(
    () =>
      filteredRankings
        .filter((r) => r.score >= 80)
        .slice(0, 4)
        .map((r, i) => ({
          id: r.id,
          name: r.name,
          department: r.department,
          score: r.score,
          achievement: r.achievement || r.score,
          badge: i === 0 ? 'Top Performer' : 'High Performer',
          badgeIcon: i === 0 ? 'trophy' : i === 1 ? 'star' : i === 2 ? 'medal' : 'award',
          badgeColor: i === 0 ? 'amber' : i === 1 ? 'blue' : i === 2 ? 'green' : 'purple',
        })),
    [filteredRankings]
  );

  const underperformers = useMemo(
    () =>
      filteredRankings
        .filter((r) => r.score < 60)
        .map((r) => ({
          id: r.id,
          name: r.name,
          department: r.department,
          score: r.score,
          issue: r.status || 'Needs Improvement',
        })),
    [filteredRankings]
  );

  const employeeOptions = useMemo(
    () =>
      usersList.map((u: any) => ({
        id: String(u._id || u.id),
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.name || u.email || 'Employee',
      })),
    [usersList]
  );
  const departmentOptions = useMemo(
    () => Array.from(new Set(usersList.map((u: any) => u.department).filter(Boolean))).sort() as string[],
    [usersList]
  );
  const branchOptions = useMemo(
    () => Array.from(new Set(usersList.map((u: any) => u.branch || u.workLocation).filter(Boolean))).sort() as string[],
    [usersList]
  );

  const handleEmployeeClick = (employee: any) => {
    setSelectedEmployeeDetail(employee);
    setIsDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Employee Performance</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Track employee productivity, attendance, sales, targets, and overall performance
          </p>
        </div>
        <ExportReports />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        <PerformanceFilters
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          selectedEmployee={selectedEmployee}
          onEmployeeChange={setSelectedEmployee}
          selectedDepartment={selectedDepartment}
          onDepartmentChange={setSelectedDepartment}
          selectedBranch={selectedBranch}
          onBranchChange={setSelectedBranch}
          selectedRole={selectedRole}
          onRoleChange={setSelectedRole}
          employees={employeeOptions}
          departments={departmentOptions}
          branches={branchOptions}
        />
      </div>

      <PerformanceStatsCards stats={stats} />

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        <PerformanceOverviewChart data={trendData} />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        <EmployeeRankingTable employees={filteredRankings} onEmployeeClick={handleEmployeeClick} />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        <DepartmentPerformanceChart data={deptChartData} />
      </div>

      <EmployeeKPISection kpi={kpiSummary} />

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        <TopPerformers performers={topPerformers} onEmployeeClick={handleEmployeeClick} />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6">
        <UnderperformingEmployees underperformers={underperformers} onEmployeeClick={handleEmployeeClick} />
      </div>

      <EmployeeDetailDrawer
        employee={selectedEmployeeDetail}
        isOpen={isDrawerOpen}
        onClose={() => { setIsDrawerOpen(false); setSelectedEmployeeDetail(null); }}
      />
    </div>
  );
}
