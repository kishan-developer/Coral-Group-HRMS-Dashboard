'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Calendar,
  Clock,
  CheckCircle,
  BadgeCheck,
  FileText,
  User,
  ArrowUpRight,
  Smartphone,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

export default function EmployeeDashboard() {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;

  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [todayStatus, setTodayStatus] = useState<any>(null);
  const [attendanceCount, setAttendanceCount] = useState<number>(0);
  const [leaveBalance, setLeaveBalance] = useState({
    CL: 0,
    SL: 0,
    PL: 0,
    total: 0,
  });

  useEffect(() => {
    fetchDashboardData(false);
    const id = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchDashboardData(true);
      }
    }, 10000);
    const onFocus = () => fetchDashboardData(true);
    const onVis = () => {
      if (document.visibilityState === 'visible') fetchDashboardData(true);
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [userId]);

  const fetchDashboardData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const ts = Date.now();
      const [userRes, todayRes, recordsRes, leaveRes] = await Promise.allSettled([
        axiosInstance.get(`/users/${userId}`, { params: { _t: ts } }),
        axiosInstance.get(`/mobile/attendance/today-status/${userId}`, { params: { _t: ts } }),
        axiosInstance.get(`/mobile/attendance/records/${userId}`, { params: { _t: ts } }),
        axiosInstance.get(`/mobile/leave/balance/${userId}`, { params: { _t: ts } }),
      ]);

      if (userRes.status === 'fulfilled' && userRes.value.data?.success) {
        setUserProfile(userRes.value.data.data);
      } else {
        setUserProfile(null);
      }

      if (todayRes.status === 'fulfilled' && todayRes.value.data?.success) {
        setTodayStatus(todayRes.value.data.data);
      } else {
        setTodayStatus(null);
      }

      if (recordsRes.status === 'fulfilled' && recordsRes.value.data?.success) {
        const list = recordsRes.value.data.data;
        setAttendanceCount(Array.isArray(list) ? list.length : 0);
      } else {
        setAttendanceCount(0);
      }

      if (leaveRes.status === 'fulfilled' && leaveRes.value.data?.success) {
        const bal = leaveRes.value.data.data;
        const cl = Number(bal?.casualLeave ?? 0);
        const sl = Number(bal?.sickLeave ?? 0);
        const pl = Number(bal?.earnedLeave ?? 0);
        setLeaveBalance({ CL: cl, SL: sl, PL: pl, total: cl + sl + pl });
      } else {
        setLeaveBalance({ CL: 0, SL: 0, PL: 0, total: 0 });
      }
    } catch (error) {
      console.error('Error fetching employee overview:', error);
      setUserProfile(null);
      setTodayStatus(null);
      setAttendanceCount(0);
      setLeaveBalance({ CL: 0, SL: 0, PL: 0, total: 0 });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 text-zinc-500">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#94cb3d] border-t-transparent" />
          <p className="text-xs font-medium">Loading live employee portal data...</p>
        </div>
      </div>
    );
  }

  const fullName =
    `${userProfile?.firstName || ''} ${userProfile?.lastName || ''}`.trim() ||
    userProfile?.email?.split('@')[0] ||
    'Employee Portal';

  const punchedIn = Boolean(todayStatus?.punchInTime && !todayStatus?.punchOutTime);
  const punchedOut = Boolean(todayStatus?.punchInTime && todayStatus?.punchOutTime);

  return (
    <div className="p-4 sm:p-6 space-y-6 font-sans">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl text-zinc-900 dark:text-zinc-50 tracking-tight">
              Welcome back, {fullName}!
            </h1>
            <Badge variant="brand">{userProfile?.role || 'employee'}</Badge>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Smartphone className="h-3 w-3" />
              Mobile + Web Synced
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Live attendance, leave balances, and INR payslips synced in real time with your Mobile Attendance App.
          </p>
        </div>
        <Button
          onClick={() => router.push(`/dashboard/employee/${userId}/attendance`)}
          variant="primary"
          size="md"
          className="shrink-0 shadow-md bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-xl text-xs"
        >
          <Clock className="h-4 w-4 mr-1.5" />
          <span>{punchedIn ? 'View Shift / Punch Out' : 'Quick Check-In'}</span>
        </Button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-[#94cb3d]/50 transition-all rounded-xl">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">Today&apos;s Status</p>
                <div className="mt-2">
                  <span className="text-lg text-zinc-900 dark:text-zinc-50">
                    {punchedIn ? 'Checked In' : punchedOut ? 'Completed' : 'Not Punched'}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  {todayStatus?.punchInTime
                    ? `In: ${new Date(todayStatus.punchInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
                    : `${attendanceCount} logs this month`}
                </p>
              </div>
              <div className="h-11 w-11 rounded-full bg-[#94cb3d]/15 border border-[#94cb3d]/30 flex items-center justify-center text-[#94cb3d]">
                <CheckCircle className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-blue-500/50 transition-all rounded-xl">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">Leave Balance</p>
                <div className="mt-2">
                  <span className="text-lg text-zinc-900 dark:text-zinc-50">{leaveBalance.total} Days</span>
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  CL: {leaveBalance.CL} | SL: {leaveBalance.SL} | PL: {leaveBalance.PL}
                </p>
              </div>
              <div className="h-11 w-11 rounded-full bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-500">
                <Calendar className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-amber-500/50 transition-all rounded-xl">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">Employee ID</p>
                <div className="mt-2">
                  <span className="text-lg font-mono text-zinc-900 dark:text-zinc-50">
                    {userProfile?.employeeId || userProfile?.employeeCode || '-'}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  {userProfile?.designation || userProfile?.department || '—'}
                </p>
              </div>
              <div className="h-11 w-11 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500">
                <BadgeCheck className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:border-purple-500/50 transition-all rounded-xl">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500 uppercase tracking-wider">Base Salary</p>
                <div className="mt-2">
                  <span className="text-lg text-zinc-900 dark:text-zinc-50">
                    {userProfile?.salary
                      ? `₹${Number(userProfile.salary).toLocaleString('en-IN')}`
                      : '—'}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  Work Mode: {userProfile?.workType || '—'}
                </p>
              </div>
              <div className="h-11 w-11 rounded-full bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-500">
                <FileText className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Action Shortcuts */}
      <Card className="rounded-xl">
        <CardHeader>
          <CardTitle className="text-sm">Quick Employee Actions</CardTitle>
          <CardDescription className="text-xs">Direct access to live portal operations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => router.push(`/dashboard/employee/${userId}/attendance`)}
              className="flex items-center justify-between p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 hover:bg-[#94cb3d]/10 hover:border-[#94cb3d]/40 transition-all group text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#94cb3d]/15 text-[#94cb3d] flex items-center justify-center">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-zinc-900 dark:text-zinc-100 group-hover:text-[#94cb3d]">
                    Attendance & Punch
                  </p>
                  <p className="text-[11px] text-zinc-500">Check-in & history</p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-[#94cb3d] transition-colors" />
            </button>

            <button
              onClick={() => router.push(`/dashboard/employee/${userId}/leave`)}
              className="flex items-center justify-between p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 hover:bg-blue-500/10 hover:border-blue-500/40 transition-all group text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-blue-500/15 text-blue-500 flex items-center justify-center">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-zinc-900 dark:text-zinc-100 group-hover:text-blue-500">
                    Apply Leave
                  </p>
                  <p className="text-[11px] text-zinc-500">Request time off</p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-blue-500 transition-colors" />
            </button>

            <button
              onClick={() => router.push(`/dashboard/employee/${userId}/payslips`)}
              className="flex items-center justify-between p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 hover:bg-purple-500/10 hover:border-purple-500/40 transition-all group text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-purple-500/15 text-purple-500 flex items-center justify-center">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-zinc-900 dark:text-zinc-100 group-hover:text-purple-500">
                    My Payslips
                  </p>
                  <p className="text-[11px] text-zinc-500">Monthly INR slips</p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-purple-500 transition-colors" />
            </button>

            <button
              onClick={() => router.push(`/dashboard/employee/${userId}/profile`)}
              className="flex items-center justify-between p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 hover:bg-amber-500/10 hover:border-amber-500/40 transition-all group text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  <User className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-zinc-900 dark:text-zinc-100 group-hover:text-amber-500">
                    My Profile
                  </p>
                  <p className="text-[11px] text-zinc-500">Personal details</p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-amber-500 transition-colors" />
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
