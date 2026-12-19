'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Award,
  Target,
  Users,
  BarChart3,
  Calendar,
  CheckCircle2,
  Plus,
  Search,
  Eye,
  Star,
  UserCheck,
  Grid,
  Download,
  Send,
  X,
  Flame,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import axiosInstance from '@/lib/axiosInstance';

export interface PerformanceRecord {
  id: string;
  employeeId: string;
  employeeMongoId?: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  avatar: string;
  rating: number;
  overallScore: number;
  okrProgress: number;
  status: 'Top Performer' | 'On Track' | 'Needs Improvement' | 'Under Review';
  reviewStage: 'Self Review' | 'Manager Review' | 'HR Calibration' | 'Completed';
  reviewCycle: string;
  potentialScore: 'High' | 'Medium' | 'Low';
  performanceScore: 'High' | 'Medium' | 'Low';
  selfScore: number;
  managerScore: number;
  peerScore: number;
}

export interface OKRGoal {
  id: string;
  title: string;
  category: 'Company' | 'Department' | 'Individual';
  department: string;
  assignee: string;
  assigneeEmail: string;
  progress: number;
  targetMetric: string;
  currentValue: string;
  dueDate: string;
  status: 'On Track' | 'At Risk' | 'Behind Schedule' | 'Completed';
  weightage: number;
}

export interface AppraisalCycle {
  id: string;
  title: string;
  period: string;
  startDate: string;
  endDate: string;
  completionRate: number;
  status: 'Active' | 'Upcoming' | 'Closed';
  totalParticipants: number;
}

interface EmployeeRef {
  id: string;
  name: string;
  email: string;
  employeeId: string;
  department: string;
}

export type PerformanceTab = 'overview' | 'goals' | 'appraisal' | 'ninebox' | 'reports';

const getInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'NA';

export default function PerformanceDashboard() {
  const [activeTab, setActiveTab] = useState<PerformanceTab>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [createCycleModal, setCreateCycleModal] = useState(false);
  const [createGoalModal, setCreateGoalModal] = useState(false);
  const [selectedEmpProfile, setSelectedEmpProfile] = useState<PerformanceRecord | null>(null);

  // New Cycle / Review Form
  const [newCycleTitle, setNewCycleTitle] = useState('');
  const [newCycleEmployeeId, setNewCycleEmployeeId] = useState('');
  const [newCycleYear, setNewCycleYear] = useState(String(new Date().getFullYear()));
  const [newCycleScore, setNewCycleScore] = useState('80');

  // New Goal Form
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalEmployeeId, setNewGoalEmployeeId] = useState('');
  const [newGoalCategory, setNewGoalCategory] = useState<OKRGoal['category']>('Individual');
  const [newGoalTarget, setNewGoalTarget] = useState('100');
  const [newGoalDueDate, setNewGoalDueDate] = useState('');

  const [employees, setEmployees] = useState<PerformanceRecord[]>([]);
  const [goals, setGoals] = useState<OKRGoal[]>([]);
  const [allStaff, setAllStaff] = useState<EmployeeRef[]>([]);
  const [departmentsList, setDepartmentsList] = useState<string[]>([]);

  const fetchPerformanceData = async () => {
    try {
      setLoading(true);
      const [perfRes, kpiRes, empRes, deptRes] = await Promise.allSettled([
        axiosInstance.get('/performance', { params: { pageSize: 100 } }),
        axiosInstance.get('/kpis', { params: { pageSize: 100 } }),
        axiosInstance.get('/employees'),
        axiosInstance.get('/departments'),
      ]);

      if (perfRes.status === 'fulfilled') {
        const rawPerf = Array.isArray(perfRes.value.data?.data?.items)
          ? perfRes.value.data.data.items
          : Array.isArray(perfRes.value.data?.data)
            ? perfRes.value.data.data
            : [];
        const mappedPerf: PerformanceRecord[] = rawPerf.map((p: any) => {
          const emp = typeof p.employeeId === 'object' && p.employeeId ? p.employeeId : {};
          const name = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Unknown Employee';
          const score = Number(p.overallScore ?? 0);
          const rating = score > 5 ? Number((score / 20).toFixed(1)) : Number(score.toFixed(1));
          const okrProgress = Math.min(100, Math.max(0, Math.round(Number(p.kpiAchievement ?? score))));
          const mappedStatus: PerformanceRecord['status'] =
            p.status === 'High Performer'
              ? 'Top Performer'
              : p.status === 'On Track'
                ? 'On Track'
                : p.status === 'Needs Improvement' || p.status === 'Low Performer'
                  ? 'Needs Improvement'
                  : 'Under Review';

          const perfLevel: 'High' | 'Medium' | 'Low' = score >= 80 ? 'High' : score >= 50 ? 'Medium' : 'Low';
          const potLevel: 'High' | 'Medium' | 'Low' =
            Number(p.productivityScore ?? score) >= 80
              ? 'High'
              : Number(p.productivityScore ?? score) >= 50
                ? 'Medium'
                : 'Low';

          return {
            id: p._id || p.id || '',
            employeeId: emp.employeeId || String(p.employeeId || ''),
            employeeMongoId: emp._id || (typeof p.employeeId === 'string' ? p.employeeId : ''),
            name,
            email: emp.email || '',
            department: typeof emp.department === 'object' ? emp.department?.name || 'Unassigned' : emp.department || 'Unassigned',
            designation: typeof emp.designation === 'object' ? emp.designation?.name || 'N/A' : emp.designation || 'N/A',
            avatar: getInitials(name),
            rating,
            overallScore: score,
            okrProgress,
            status: mappedStatus,
            reviewStage: score > 0 ? 'Completed' : 'Self Review',
            reviewCycle: p.cycle ? `${p.cycle} ${p.year || ''}`.trim() : String(p.year || ''),
            potentialScore: potLevel,
            performanceScore: perfLevel,
            selfScore: Number(((Number(p.attendanceScore ?? score)) / 20).toFixed(1)),
            managerScore: rating,
            peerScore: Number(((Number(p.productivityScore ?? score)) / 20).toFixed(1)),
          };
        });
        setEmployees(mappedPerf);
      } else {
        setEmployees([]);
      }

      if (kpiRes.status === 'fulfilled') {
        const rawKpis = Array.isArray(kpiRes.value.data?.data?.items)
          ? kpiRes.value.data.data.items
          : Array.isArray(kpiRes.value.data?.data)
            ? kpiRes.value.data.data
            : [];
        const mappedGoals: OKRGoal[] = rawKpis.map((k: any) => {
          const emp = typeof k.employeeId === 'object' && k.employeeId ? k.employeeId : {};
          const assignee = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Unassigned';
          const progress = Math.min(100, Math.max(0, Math.round(Number(k.achievementPercent ?? 0))));
          const status: OKRGoal['status'] =
            k.status === 'Completed' || progress >= 100
              ? 'Completed'
              : k.status === 'At Risk'
                ? 'At Risk'
                : k.status === 'Behind Schedule' || k.status === 'Overdue'
                  ? 'Behind Schedule'
                  : 'On Track';
          return {
            id: k._id || k.id || '',
            title: k.title || '',
            category: k.category === 'Company' || k.category === 'Department' ? k.category : 'Individual',
            department: typeof emp.department === 'object' ? emp.department?.name || 'General' : emp.department || 'General',
            assignee,
            assigneeEmail: emp.email || '',
            progress,
            targetMetric: `${k.target ?? 0}${k.targetUnit ? ` ${k.targetUnit}` : ''}`,
            currentValue: `${k.currentAchievement ?? 0}${k.targetUnit ? ` ${k.targetUnit}` : ''}`,
            dueDate: k.dueDate ? String(k.dueDate).split('T')[0] : '-',
            status,
            weightage: Number(k.weightage ?? 0),
          };
        });
        setGoals(mappedGoals);
      } else {
        setGoals([]);
      }

      if (empRes.status === 'fulfilled') {
        const rawStaff = Array.isArray(empRes.value.data?.data)
          ? empRes.value.data.data
          : Array.isArray(empRes.value.data?.data?.employees)
            ? empRes.value.data.data.employees
            : [];
        const staff: EmployeeRef[] = rawStaff.map((e: any) => ({
          id: e._id || e.id || '',
          name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.email || 'Unknown',
          email: e.email || '',
          employeeId: e.employeeId || '',
          department: typeof e.department === 'object' ? e.department?.name || '' : e.department || '',
        }));
        setAllStaff(staff);
        if (staff.length > 0) {
          setNewGoalEmployeeId((prev) => prev || staff[0].id);
          setNewCycleEmployeeId((prev) => prev || staff[0].id);
        }
      } else {
        setAllStaff([]);
      }

      if (deptRes.status === 'fulfilled') {
        const rawDepts = Array.isArray(deptRes.value.data?.data) ? deptRes.value.data.data : [];
        setDepartmentsList(rawDepts.map((d: any) => d.name).filter(Boolean));
      } else {
        setDepartmentsList([]);
      }
    } catch (error) {
      console.error('Error fetching performance data:', error);
      setEmployees([]);
      setGoals([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerformanceData();
  }, []);

  const appraisalCycles = useMemo<AppraisalCycle[]>(() => {
    const map = new Map<string, PerformanceRecord[]>();
    employees.forEach((emp) => {
      const key = emp.reviewCycle || 'Unassigned Cycle';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(emp);
    });
    return Array.from(map.entries()).map(([title, list], idx) => {
      const completed = list.filter((e) => e.reviewStage === 'Completed').length;
      const rate = list.length > 0 ? Math.round((completed / list.length) * 100) : 0;
      return {
        id: `cycle-${idx}`,
        title,
        period: title,
        startDate: '-',
        endDate: '-',
        completionRate: rate,
        status: rate === 100 ? 'Closed' : 'Active',
        totalParticipants: list.length,
      };
    });
  }, [employees]);

  const departments = useMemo(() => {
    const fromRecords = employees.map((e) => e.department).filter(Boolean);
    const fromGoals = goals.map((g) => g.department).filter(Boolean);
    return Array.from(new Set([...departmentsList, ...fromRecords, ...fromGoals]));
  }, [departmentsList, employees, goals]);

  const showNotification = (message: string, type: 'success' | 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCycleTitle || !newCycleEmployeeId) return;

    const score = Math.min(100, Math.max(0, Number(newCycleScore) || 0));
    const status =
      score >= 85 ? 'High Performer' : score >= 65 ? 'On Track' : 'Needs Improvement';

    try {
      await axiosInstance.post('/performance', {
        employeeId: newCycleEmployeeId,
        cycle: newCycleTitle,
        year: Number(newCycleYear) || new Date().getFullYear(),
        overallScore: score,
        kpiAchievement: score,
        productivityScore: score,
        attendanceScore: score,
        status,
      });
      setCreateCycleModal(false);
      setNewCycleTitle('');
      showNotification('Performance review record created successfully!', 'success');
      fetchPerformanceData();
    } catch (error) {
      console.error('Error creating performance review:', error);
      showNotification('Failed to create performance review.', 'info');
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle || !newGoalEmployeeId) return;

    try {
      await axiosInstance.post('/kpis', {
        employeeId: newGoalEmployeeId,
        title: newGoalTitle,
        category: newGoalCategory,
        target: Number(newGoalTarget) || 100,
        dueDate: newGoalDueDate || new Date().toISOString().split('T')[0],
        cycle: `Q${Math.floor(new Date().getMonth() / 3) + 1}`,
        year: new Date().getFullYear(),
      });
      setCreateGoalModal(false);
      setNewGoalTitle('');
      setNewGoalTarget('100');
      setNewGoalDueDate('');
      showNotification('New OKR Goal assigned successfully!', 'success');
      fetchPerformanceData();
    } catch (error) {
      console.error('Error creating KPI:', error);
      showNotification('Failed to create OKR goal.', 'info');
    }
  };

  const handleSaveCalibration = async () => {
    if (!selectedEmpProfile) return;
    try {
      await axiosInstance.put(`/performance/${selectedEmpProfile.id}`, {
        overallScore: selectedEmpProfile.overallScore,
      });
      showNotification(`Performance record updated for ${selectedEmpProfile.name}`, 'success');
      setSelectedEmpProfile(null);
      fetchPerformanceData();
    } catch (error) {
      console.error('Error saving calibration:', error);
      showNotification('Failed to save calibration.', 'info');
    }
  };

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const matchesSearch =
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.designation.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesDept = departmentFilter === 'All' || emp.department === departmentFilter;
      return matchesSearch && matchesDept;
    });
  }, [employees, searchTerm, departmentFilter]);

  const filteredGoals = useMemo(() => {
    return goals.filter((g) => {
      const matchesSearch =
        g.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        g.assignee.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDept = departmentFilter === 'All' || g.department === departmentFilter;
      return matchesSearch && matchesDept;
    });
  }, [goals, searchTerm, departmentFilter]);

  // Overall Statistics
  const avgRating = employees.length > 0
    ? (employees.reduce((acc, curr) => acc + curr.rating, 0) / employees.length).toFixed(1)
    : '0.0';
  const avgOkr = goals.length > 0
    ? Math.round(goals.reduce((acc, curr) => acc + curr.progress, 0) / goals.length)
    : employees.length > 0
      ? Math.round(employees.reduce((acc, curr) => acc + curr.okrProgress, 0) / employees.length)
      : 0;
  const topPerformersCount = employees.filter((e) => e.status === 'Top Performer').length;
  const topPerformersPct = employees.length > 0 ? Math.round((topPerformersCount / employees.length) * 100) : 0;
  const completedReviews = employees.filter((e) => e.reviewStage === 'Completed').length;
  const reviewCompletionPct = employees.length > 0 ? Math.round((completedReviews / employees.length) * 100) : 0;

  // Dynamic 9-box helper
  const getBoxMembers = (pot: 'High' | 'Medium' | 'Low', perf: 'High' | 'Medium' | 'Low') =>
    employees.filter((e) => e.potentialScore === pot && e.performanceScore === perf);

  // Dynamic Rating Distribution
  const ratingDistribution = useMemo(() => {
    const total = employees.length;
    const buckets = [
      { star: '5 Stars (Outstanding)', min: 4.5, max: 5.1, color: 'bg-emerald-500' },
      { star: '4 Stars (Exceeds)', min: 3.5, max: 4.5, color: 'bg-[#94cb3d]' },
      { star: '3 Stars (Meets)', min: 2.5, max: 3.5, color: 'bg-blue-500' },
      { star: '2 Stars (Below)', min: 1.5, max: 2.5, color: 'bg-amber-500' },
      { star: '1 Star (Unsatisfactory)', min: 0, max: 1.5, color: 'bg-red-500' },
    ];
    return buckets.map((b) => {
      const count = employees.filter((e) => e.rating >= b.min && e.rating < b.max).length;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return { ...b, count, pct };
    });
  }, [employees]);

  // Dynamic Department Benchmarks
  const departmentBenchmarks = useMemo(() => {
    const map = new Map<string, number[]>();
    employees.forEach((e) => {
      const dept = e.department || 'Unassigned';
      if (!map.has(dept)) map.set(dept, []);
      map.get(dept)!.push(e.rating);
    });
    return Array.from(map.entries()).map(([dept, ratings]) => {
      const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
      return {
        dept,
        score: `${avg.toFixed(1)} / 5.0`,
        pct: Math.round((avg / 5) * 100),
      };
    });
  }, [employees]);

  const nineBoxCells: Array<{
    title: string;
    subtitle?: string;
    pot: 'High' | 'Medium' | 'Low';
    perf: 'High' | 'Medium' | 'Low';
    boxClass: string;
    titleClass: string;
    badgeVariant: 'secondary' | 'brand' | 'destructive';
    avatarBg: string;
  }> = [
    {
      title: 'Enigma (Low Perf / High Pot)',
      subtitle: 'Needs skill coaching',
      pot: 'High',
      perf: 'Low',
      boxClass: 'bg-purple-500/10 border border-purple-500/30',
      titleClass: 'text-purple-600',
      badgeVariant: 'secondary',
      avatarBg: 'bg-purple-500',
    },
    {
      title: 'High Potential',
      pot: 'High',
      perf: 'Medium',
      boxClass: 'bg-blue-500/10 border border-blue-500/30',
      titleClass: 'text-blue-600',
      badgeVariant: 'secondary',
      avatarBg: 'bg-blue-500',
    },
    {
      title: 'Star Talent',
      pot: 'High',
      perf: 'High',
      boxClass: 'bg-emerald-500/15 border-2 border-emerald-500/50',
      titleClass: 'text-emerald-600',
      badgeVariant: 'brand',
      avatarBg: 'bg-emerald-600',
    },
    {
      title: 'Dilemma',
      pot: 'Medium',
      perf: 'Low',
      boxClass: 'bg-zinc-100 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700',
      titleClass: 'text-zinc-600 dark:text-zinc-400',
      badgeVariant: 'secondary',
      avatarBg: 'bg-zinc-500',
    },
    {
      title: 'Core Performer',
      pot: 'Medium',
      perf: 'Medium',
      boxClass: 'bg-blue-500/10 border border-blue-500/30',
      titleClass: 'text-blue-600',
      badgeVariant: 'secondary',
      avatarBg: 'bg-blue-600',
    },
    {
      title: 'High Performer',
      pot: 'Medium',
      perf: 'High',
      boxClass: 'bg-emerald-500/10 border border-emerald-500/30',
      titleClass: 'text-emerald-600',
      badgeVariant: 'secondary',
      avatarBg: 'bg-emerald-500',
    },
    {
      title: 'Underperformer',
      pot: 'Low',
      perf: 'Low',
      boxClass: 'bg-red-500/10 border border-red-500/30',
      titleClass: 'text-red-600',
      badgeVariant: 'destructive',
      avatarBg: 'bg-red-500',
    },
    {
      title: 'Effective Contributor',
      pot: 'Low',
      perf: 'Medium',
      boxClass: 'bg-zinc-100 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700',
      titleClass: 'text-zinc-600 dark:text-zinc-400',
      badgeVariant: 'secondary',
      avatarBg: 'bg-zinc-500',
    },
    {
      title: 'Solid Professional',
      pot: 'Low',
      perf: 'High',
      boxClass: 'bg-zinc-100 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700',
      titleClass: 'text-zinc-600 dark:text-zinc-400',
      badgeVariant: 'secondary',
      avatarBg: 'bg-zinc-600',
    },
  ];

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-xl text-white font-medium flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-300 ${
            toast.type === 'success' ? 'bg-[#94cb3d]' : 'bg-zinc-800'
          }`}
        >
          <CheckCircle2 className="h-5 w-5" />
          <span className="text-sm">{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
              Performance & Appraisal Management
            </h1>
            {appraisalCycles[0] && (
              <Badge variant="brand" className="text-[11px] px-2.5 py-0.5">
                {appraisalCycles[0].title}
              </Badge>
            )}
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Track company OKRs, conduct 360° appraisals, analyze 9-box talent matrix, and calibrate employee ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Department Filter */}
          <div className="relative">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <Button
            onClick={() => setCreateGoalModal(true)}
            variant="outline"
            className="rounded-xl text-xs font-semibold"
          >
            <Target className="h-4 w-4 mr-1.5 text-[#94cb3d]" />
            New OKR Goal
          </Button>

          <Button
            onClick={() => setCreateCycleModal(true)}
            className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-xl text-xs font-semibold shadow-md shadow-[#94cb3d]/20"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            New Appraisal Review
          </Button>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Average Rating</span>
            <div className="p-2 bg-amber-500/10 text-amber-500 rounded-xl">
              <Star className="h-5 w-5 fill-amber-500" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">{avgRating}</span>
            <span className="text-xs text-zinc-400 font-medium">/ 5.0</span>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-zinc-500">
            Across {employees.length} review records
          </p>
        </Card>

        <Card className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Review Completion</span>
            <div className="p-2 bg-blue-500/10 text-blue-500 rounded-xl">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">{reviewCompletionPct}%</span>
            <span className="text-xs text-zinc-400 font-medium">{completedReviews}/{employees.length} Done</span>
          </div>
          <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-blue-500 h-full" style={{ width: `${reviewCompletionPct}%` }} />
          </div>
        </Card>

        <Card className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Top Performers</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl">
              <Flame className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">{topPerformersCount}</span>
            <span className="text-xs text-zinc-400 font-medium">Star Performers</span>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-emerald-600">
            {topPerformersPct}% of reviewed workforce
          </p>
        </Card>

        <Card className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Avg OKR Completion</span>
            <div className="p-2 bg-purple-500/10 text-purple-600 rounded-xl">
              <Target className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">{avgOkr}%</span>
            <span className="text-xs text-zinc-400 font-medium">{goals.length} Active Goals</span>
          </div>
          <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-[#94cb3d] h-full" style={{ width: `${avgOkr}%` }} />
          </div>
        </Card>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none border-b border-zinc-200 dark:border-zinc-800">
        {[
          { id: 'overview', label: 'Employee Overview & Ratings', icon: Users, count: filteredEmployees.length },
          { id: 'goals', label: 'OKR & Goal Tracker', icon: Target, count: filteredGoals.length },
          { id: 'appraisal', label: '360° Appraisals', icon: Award, count: appraisalCycles.length },
          { id: 'ninebox', label: '9-Box Talent Matrix', icon: Grid, count: employees.length },
          { id: 'reports', label: 'Analytics & Reports', icon: BarChart3, count: 0 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as PerformanceTab)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                isActive
                  ? 'border-[#94cb3d] text-[#94cb3d]'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span
                  className={`px-2 py-0.5 text-[10px] rounded-full font-extrabold ${
                    isActive ? 'bg-[#94cb3d]/20 text-[#94cb3d]' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* SEARCH BAR */}
      {(activeTab === 'overview' || activeTab === 'goals') && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              type="text"
              placeholder={activeTab === 'goals' ? 'Search OKRs & goals...' : 'Search employee name, ID, or email...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 rounded-xl text-xs font-medium"
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span>Showing {activeTab === 'goals' ? filteredGoals.length : filteredEmployees.length} items</span>
          </div>
        </div>
      )}

      {/* TAB 1: OVERVIEW & EMPLOYEE RATINGS TABLE */}
      {activeTab === 'overview' && (
        <Card className="rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
              Employee Performance Calibration Directory
            </h3>
            <Badge variant="brand" className="text-[10px]">
              {employees.length} Records
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-medium">
              <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Employee</th>
                  <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Department & Role</th>
                  <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Performance Rating</th>
                  <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">OKR Progress</th>
                  <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Status</th>
                  <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Review Stage</th>
                  <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-zinc-500">
                      Loading performance records...
                    </td>
                  </tr>
                ) : filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-xs text-zinc-500">
                      No performance records found.
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#94cb3d] to-[#7ab52f] text-white font-bold text-xs flex items-center justify-center shadow-xs">
                            {emp.avatar}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{emp.name}</p>
                            <p className="text-[10px] text-zinc-400 font-mono">{emp.employeeId}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">{emp.department}</p>
                        <p className="text-[10px] text-zinc-500">{emp.designation}</p>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center text-amber-500">
                            <Star className="h-3.5 w-3.5 fill-amber-500" />
                          </div>
                          <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">{emp.rating}</span>
                          <span className="text-[10px] text-zinc-400">/ 5.0</span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="w-28 space-y-1">
                          <div className="flex justify-between text-[10px] font-semibold">
                            <span className="text-zinc-500">OKR Goal</span>
                            <span className="text-zinc-800 dark:text-zinc-200">{emp.okrProgress}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${
                                emp.okrProgress >= 80 ? 'bg-[#94cb3d]' : emp.okrProgress >= 60 ? 'bg-blue-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${emp.okrProgress}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            emp.status === 'Top Performer'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : emp.status === 'On Track'
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {emp.status}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge variant="secondary" className="text-[10px]">
                          {emp.reviewStage}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedEmpProfile(emp)}
                          className="px-3 py-1.5 bg-[#94cb3d]/10 text-[#94cb3d] hover:bg-[#94cb3d] hover:text-white rounded-lg text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-1"
                        >
                          <Eye className="h-3.5 w-3.5" /> Performance Card
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: OKR & GOAL TRACKER */}
      {activeTab === 'goals' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-[#94cb3d]" />
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  Strategic OKR Goals & Key Results
                </h3>
                <p className="text-xs text-zinc-500">Track quarterly company, departmental, and personal objectives.</p>
              </div>
            </div>

            <Button
              onClick={() => setCreateGoalModal(true)}
              className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-xl text-xs font-semibold"
            >
              <Plus className="h-4 w-4 mr-1.5" /> Add Goal
            </Button>
          </div>

          {filteredGoals.length === 0 ? (
            <Card className="p-10 text-center text-xs text-zinc-500 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
              No OKR goals found.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGoals.map((goal) => (
                <Card key={goal.id} className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-4 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <Badge variant={goal.category === 'Company' ? 'brand' : 'secondary'} className="text-[10px]">
                        {goal.category} OKR • {goal.department}
                      </Badge>
                      <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{goal.title}</h4>
                    </div>

                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        goal.status === 'On Track' || goal.status === 'Completed'
                          ? 'bg-emerald-500/15 text-emerald-600'
                          : goal.status === 'At Risk'
                          ? 'bg-amber-500/15 text-amber-600'
                          : 'bg-red-500/15 text-red-600'
                      }`}
                    >
                      {goal.status}
                    </span>
                  </div>

                  <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl space-y-2 text-xs border border-zinc-100 dark:border-zinc-800">
                    <div className="flex justify-between font-semibold">
                      <span className="text-zinc-500">Target Metric</span>
                      <span className="text-zinc-900 dark:text-zinc-100">{goal.targetMetric}</span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span className="text-zinc-500">Current Progress</span>
                      <span className="text-[#94cb3d]">{goal.currentValue} ({goal.progress}%)</span>
                    </div>
                    <div className="w-full bg-zinc-200 dark:bg-zinc-700 h-2 rounded-full overflow-hidden">
                      <div className="bg-[#94cb3d] h-full" style={{ width: `${goal.progress}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-zinc-400 pt-1">
                    <span className="flex items-center gap-1">
                      <UserCheck className="h-3.5 w-3.5 text-zinc-400" /> {goal.assignee}
                    </span>
                    <span className="flex items-center gap-1 font-mono">
                      <Calendar className="h-3.5 w-3.5" /> Due: {goal.dueDate}
                    </span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 360° APPRAISALS & FEEDBACK */}
      {activeTab === 'appraisal' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  360° Appraisal Review Cycles
                </h3>
                <p className="text-xs text-zinc-500">Manage review deadlines, self-evaluations, and manager calibration.</p>
              </div>
            </div>

            <Button
              onClick={() => setCreateCycleModal(true)}
              className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-xl text-xs font-semibold"
            >
              <Plus className="h-4 w-4 mr-1.5" /> Add Review Record
            </Button>
          </div>

          {appraisalCycles.length === 0 ? (
            <Card className="p-10 text-center text-xs text-zinc-500 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
              No appraisal cycles recorded yet.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {appraisalCycles.map((cycle) => (
                <Card key={cycle.id} className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <Badge variant={cycle.status === 'Active' ? 'brand' : 'secondary'} className="text-[10px]">
                      {cycle.status} Cycle
                    </Badge>
                    <span className="text-xs font-mono text-zinc-400">{cycle.period}</span>
                  </div>

                  <div>
                    <h4 className="text-base font-bold text-zinc-900 dark:text-zinc-100">{cycle.title}</h4>
                    <p className="text-xs text-zinc-500 mt-0.5">{cycle.totalParticipants} Employees Enrolled</p>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span className="text-zinc-500">Overall Completion</span>
                      <span className="text-[#94cb3d]">{cycle.completionRate}%</span>
                    </div>
                    <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                      <div className="bg-[#94cb3d] h-full" style={{ width: `${cycle.completionRate}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800 text-xs">
                    <span className="text-zinc-400">Period: {cycle.period}</span>
                    <Button
                      onClick={() => showNotification(`Reminders triggered for ${cycle.title}`, 'info')}
                      variant="outline"
                      className="text-xs px-3 py-1.5 rounded-lg"
                    >
                      Send Reminders <Send className="h-3 w-3 ml-1 text-[#94cb3d]" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: 9-BOX TALENT MATRIX */}
      {activeTab === 'ninebox' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Grid className="h-5 w-5 text-purple-500" />
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  9-Box Performance vs Potential Matrix Grid
                </h3>
                <p className="text-xs text-zinc-500">Talent mapping matrix categorizing employees for leadership development.</p>
              </div>
            </div>
            <Badge variant="brand" className="text-[10px]">
              {employees.length} Mapped
            </Badge>
          </div>

          <Card className="p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {nineBoxCells.map((cell) => {
                const members = getBoxMembers(cell.pot, cell.perf);
                return (
                  <div key={cell.title} className={`p-4 rounded-xl space-y-2 min-h-[110px] ${cell.boxClass}`}>
                    <div className={`flex justify-between items-center text-xs font-bold ${cell.titleClass}`}>
                      <span>{cell.title}</span>
                      <Badge variant={cell.badgeVariant}>{members.length}</Badge>
                    </div>
                    {cell.subtitle && <p className="text-[10px] text-zinc-500">{cell.subtitle}</p>}
                    {members.length > 0 && (
                      <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                        {members.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-white dark:bg-zinc-800 shadow-xs"
                          >
                            <div className={`w-5 h-5 rounded-full ${cell.avatarBg} text-white font-bold text-[9px] flex items-center justify-center`}>
                              {m.avatar}
                            </div>
                            <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">{m.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* TAB 5: REPORTS & ANALYTICS */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-indigo-500" />
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  Performance & Competency Analytics
                </h3>
                <p className="text-xs text-zinc-500">Departmental rating distribution and skill development reports.</p>
              </div>
            </div>

            <Button
              onClick={() => showNotification('Exporting Performance Analytics report...', 'success')}
              className="bg-[#94cb3d] text-white hover:bg-[#82b632] text-xs font-semibold rounded-xl"
            >
              Export PDF Report <Download className="h-3.5 w-3.5 ml-1.5" />
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-4">
              <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Rating Distribution (5-Star Scale)</h4>
              <div className="space-y-3">
                {ratingDistribution.map((item) => (
                  <div key={item.star} className="space-y-1 text-xs">
                    <div className="flex justify-between font-semibold">
                      <span>{item.star}</span>
                      <span>{item.count} staff ({item.pct}%)</span>
                    </div>
                    <div className="w-full h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div className={`h-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-4">
              <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Departmental Score Benchmarks</h4>
              {departmentBenchmarks.length === 0 ? (
                <div className="py-8 text-center text-xs text-zinc-500">
                  No departmental performance data available yet.
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  {departmentBenchmarks.map((d) => (
                    <div key={d.dept} className="space-y-1">
                      <div className="flex justify-between font-semibold">
                        <span>{d.dept}</span>
                        <span className="text-[#94cb3d]">{d.score}</span>
                      </div>
                      <div className="w-full h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div className="bg-[#94cb3d] h-full" style={{ width: `${d.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* Employee Profile Modal */}
      {selectedEmpProfile && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#94cb3d] to-[#7ab52f] text-white font-bold text-sm flex items-center justify-center">
                  {selectedEmpProfile.avatar}
                </div>
                <div>
                  <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">{selectedEmpProfile.name}</h3>
                  <p className="text-xs text-zinc-500">{selectedEmpProfile.designation} • {selectedEmpProfile.department}</p>
                </div>
              </div>
              <button onClick={() => setSelectedEmpProfile(null)} className="text-zinc-400 hover:text-zinc-600 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl">
                <span className="block text-[10px] text-zinc-400 uppercase font-semibold">Self Rating</span>
                <span className="font-bold text-sm text-zinc-800 dark:text-zinc-200">{selectedEmpProfile.selfScore} / 5.0</span>
              </div>
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl">
                <span className="block text-[10px] text-zinc-400 uppercase font-semibold">Manager Rating</span>
                <span className="font-bold text-sm text-[#94cb3d]">{selectedEmpProfile.managerScore} / 5.0</span>
              </div>
              <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl">
                <span className="block text-[10px] text-zinc-400 uppercase font-semibold">Peer Rating</span>
                <span className="font-bold text-sm text-blue-500">{selectedEmpProfile.peerScore} / 5.0</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800/30">
                <span className="text-zinc-500">OKR Progress:</span>
                <span className="font-bold text-zinc-800 dark:text-zinc-200">{selectedEmpProfile.okrProgress}% Completed</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-zinc-50 dark:bg-zinc-800/30">
                <span className="text-zinc-500">Talent Box Classification:</span>
                <span className="font-bold text-purple-600">{selectedEmpProfile.potentialScore} Potential / {selectedEmpProfile.performanceScore} Performance</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <Button size="sm" variant="outline" onClick={() => setSelectedEmpProfile(null)}>
                Close
              </Button>
              <Button size="sm" className="bg-[#94cb3d] text-white" onClick={handleSaveCalibration}>
                Save Calibration
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* New Appraisal Review Modal */}
      {createCycleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Add Performance Appraisal Review</h3>
              <button onClick={() => setCreateCycleModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCycle} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Employee *</label>
                <select
                  required
                  value={newCycleEmployeeId}
                  onChange={(e) => setNewCycleEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                >
                  {allStaff.length === 0 ? (
                    <option value="">No employees available</option>
                  ) : (
                    allStaff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.employeeId ? `(${s.employeeId})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Cycle Title *</label>
                <Input
                  required
                  placeholder="Enter cycle title (e.g. Q4)"
                  value={newCycleTitle}
                  onChange={(e) => setNewCycleTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Year *</label>
                  <Input
                    type="number"
                    required
                    value={newCycleYear}
                    onChange={(e) => setNewCycleYear(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Overall Score (0-100) *</label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={newCycleScore}
                    onChange={(e) => setNewCycleScore(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setCreateCycleModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-[#94cb3d] text-white" disabled={!newCycleEmployeeId}>
                  Save Review
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Goal Modal */}
      {createGoalModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Add Strategic OKR Goal</h3>
              <button onClick={() => setCreateGoalModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Goal Objective Title *</label>
                <Input
                  required
                  placeholder="Enter goal objective"
                  value={newGoalTitle}
                  onChange={(e) => setNewGoalTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">OKR Category</label>
                <select
                  value={newGoalCategory}
                  onChange={(e) => setNewGoalCategory(e.target.value as OKRGoal['category'])}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                >
                  <option value="Company">Company OKR</option>
                  <option value="Department">Department Goal</option>
                  <option value="Individual">Individual Objective</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Assignee *</label>
                <select
                  required
                  value={newGoalEmployeeId}
                  onChange={(e) => setNewGoalEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                >
                  {allStaff.length === 0 ? (
                    <option value="">No employees available</option>
                  ) : (
                    allStaff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.employeeId ? `(${s.employeeId})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Target Value *</label>
                  <Input
                    type="number"
                    required
                    min={0}
                    value={newGoalTarget}
                    onChange={(e) => setNewGoalTarget(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={newGoalDueDate}
                    onChange={(e) => setNewGoalDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setCreateGoalModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-[#94cb3d] text-white" disabled={!newGoalEmployeeId}>
                  Assign OKR
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
