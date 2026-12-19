'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Building2,
  Users,
  UserCheck,
  Clock,
  Ticket,
  FileText,
  Activity,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface DashboardStats {
  totalCompanies: number;
  totalEmployees: number;
  activeUsers: number;
  presentToday: number;
  activeNow: number;
  pendingApprovals: number;
  supportTickets: number;
  payrollProcessed: number;
  systemHealth: string;
  activeCompanies: number;
}

interface RecentActivity {
  id: string;
  title: string;
  action: string;
  time: string;
}

export default function SuperAdminDashboard() {
  const params = useParams();
  const router = useRouter();
  const userId = params.userId as string;

  const [stats, setStats] = useState<DashboardStats>({
    totalCompanies: 0,
    totalEmployees: 0,
    activeUsers: 0,
    presentToday: 0,
    activeNow: 0,
    pendingApprovals: 0,
    supportTickets: 0,
    payrollProcessed: 0,
    systemHealth: 'Operational',
    activeCompanies: 0,
  });

  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async (silent = false) => {
      try {
        const ts = Date.now();
        const [
          companyStatsRes,
          usersRes,
          leaveApprovalsRes,
          ticketsRes,
          payrollRes,
          logsRes,
          attendanceRes,
        ] = await Promise.allSettled([
          axiosInstance.get('/companies/stats', { params: { _t: ts } }),
          axiosInstance.get('/users', { params: { limit: 100, _t: ts } }),
          axiosInstance.get('/leaves/approvals', { params: { _t: ts } }),
          axiosInstance.get('/support/tickets', { params: { _t: ts } }),
          axiosInstance.get('/payroll/summary', { params: { _t: ts } }),
          axiosInstance.get('/access-control/logs', { params: { limit: 6, _t: ts } }),
          axiosInstance.get('/attendance/live-overview', { params: { _t: ts } }),
        ]);

        let totalCompanies = 0;
        let activeCompanies = 0;
        if (companyStatsRes.status === 'fulfilled' && companyStatsRes.value.data?.success) {
          const d = companyStatsRes.value.data.data || {};
          totalCompanies = Number(d.totalCompanies || 0);
          activeCompanies = Number(d.activeCompanies || 0);
        }

        let totalEmployees = 0;
        let activeUsers = 0;
        if (usersRes.status === 'fulfilled') {
          const payload = usersRes.value.data;
          const userList = Array.isArray(payload?.data?.users)
            ? payload.data.users
            : Array.isArray(payload?.data)
            ? payload.data
            : [];
          totalEmployees = Number(payload?.data?.pagination?.total ?? userList.length);
          activeUsers = userList.filter((u: any) => u.isActive !== false).length;
        }

        let pendingApprovals = 0;
        if (leaveApprovalsRes.status === 'fulfilled') {
          const list = Array.isArray(leaveApprovalsRes.value.data?.data)
            ? leaveApprovalsRes.value.data.data
            : [];
          pendingApprovals = list.filter(
            (l: any) => !l.status || String(l.status).toLowerCase() === 'pending'
          ).length;
        }

        let supportTickets = 0;
        if (ticketsRes.status === 'fulfilled') {
          const list = Array.isArray(ticketsRes.value.data?.data)
            ? ticketsRes.value.data.data
            : Array.isArray(ticketsRes.value.data?.data?.tickets)
            ? ticketsRes.value.data.data.tickets
            : [];
          supportTickets = list.filter(
            (t: any) => String(t.status || '').toLowerCase() !== 'closed' && String(t.status || '').toLowerCase() !== 'resolved'
          ).length;
        }

        let payrollProcessed = 0;
        if (payrollRes.status === 'fulfilled' && payrollRes.value.data?.data) {
          const pd = payrollRes.value.data.data;
          payrollProcessed = Number(pd.processedPayroll ?? pd.processedCount ?? pd.paidCount ?? 0);
        }

        let presentToday = 0;
        let activeNow = 0;
        if (attendanceRes.status === 'fulfilled' && attendanceRes.value.data?.data?.summary) {
          presentToday = Number(attendanceRes.value.data.data.summary.totalPresent || 0);
          activeNow = Number(attendanceRes.value.data.data.summary.activeNow || 0);
        }

        const anySuccess = [
          companyStatsRes,
          usersRes,
          leaveApprovalsRes,
          ticketsRes,
          payrollRes,
          logsRes,
          attendanceRes,
        ].some((r) => r.status === 'fulfilled');

        setStats({
          totalCompanies,
          totalEmployees,
          activeUsers,
          presentToday,
          activeNow,
          pendingApprovals,
          supportTickets,
          payrollProcessed,
          systemHealth: anySuccess ? 'Healthy' : 'Unavailable',
          activeCompanies,
        });

        if (logsRes.status === 'fulfilled' && Array.isArray(logsRes.value.data?.data)) {
          setRecentActivities(
            logsRes.value.data.data.map((log: any) => ({
              id: String(log._id || log.id),
              title: log.entityType || log.module || 'System Event',
              action: log.description || `${log.action || 'Activity'} on ${log.module || 'platform'}`,
              time: log.createdAt ? new Date(log.createdAt).toLocaleString() : '—',
            }))
          );
        } else {
          setRecentActivities([]);
        }
      } catch {
        if (!silent) {
          setStats({
            totalCompanies: 0,
            totalEmployees: 0,
            activeUsers: 0,
            presentToday: 0,
            activeNow: 0,
            pendingApprovals: 0,
            supportTickets: 0,
            payrollProcessed: 0,
            systemHealth: 'Unavailable',
            activeCompanies: 0,
          });
          setRecentActivities([]);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    };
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
  }, []);

  const widgets = [
    { title: 'Total Companies', value: stats.totalCompanies, icon: Building2, trend: `${stats.activeCompanies} active` },
    { title: 'Total Employees', value: stats.totalEmployees.toLocaleString('en-IN'), icon: Users, trend: `${stats.activeUsers} verified` },
    { title: 'Present Today (Live)', value: stats.presentToday.toLocaleString('en-IN'), icon: UserCheck, trend: `${stats.activeNow} active on-site` },
    { title: 'Pending Approvals', value: stats.pendingApprovals, icon: Clock, trend: 'Needs attention' },
    { title: 'Support Tickets', value: stats.supportTickets, icon: Ticket, trend: 'Open requests' },
    { title: 'Payroll Processed', value: stats.payrollProcessed.toLocaleString('en-IN'), icon: FileText, trend: 'This month' },
    { title: 'System Health', value: stats.systemHealth, icon: Activity, trend: 'Live API status' },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 text-zinc-500 dark:text-zinc-400">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#94cb3d] border-t-transparent" />
          <p className="text-sm font-medium">Loading SuperAdmin portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6 font-sans">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
              SuperAdmin Command Center
            </h1>
            <Badge variant="brand">Platform Governance</Badge>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Centralized management of organizations, workforce access, and system permissions.
          </p>
        </div>
        <Button
          onClick={() => router.push(`/dashboard/superadmin/${userId}/audit-logs`)}
          variant="primary"
          size="md"
          className="shrink-0 shadow-md shadow-[#94cb3d]/20"
        >
          <ShieldAlert className="h-4 w-4" />
          <span>Security Audit Logs</span>
        </Button>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {widgets.map((widget) => (
          <Card key={widget.title} className="hover:border-[#94cb3d]/40 transition-all">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    {widget.title}
                  </p>
                  <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mt-1">
                    {widget.value}
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">{widget.trend}</p>
                </div>
                <div className="h-12 w-12 rounded-full bg-[#94cb3d]/15 border border-[#94cb3d]/30 flex items-center justify-center text-[#94cb3d]">
                  <widget.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Administrative Queue & Platform Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Administrative Queue
            </CardTitle>
            <CardDescription>Items requiring SuperAdmin approval</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Pending Approvals</span>
                <Badge variant="warning">{stats.pendingApprovals} Pending</Badge>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Support Tickets</span>
                <Badge variant="destructive">{stats.supportTickets} Open</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Platform Activity</CardTitle>
            <CardDescription>Latest organization, role, and workforce updates</CardDescription>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <div className="py-10 text-center">
                <Activity className="h-8 w-8 text-zinc-300 dark:text-zinc-700 mx-auto mb-2" />
                <p className="text-sm font-medium text-zinc-500">No recent platform activity yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentActivities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-zinc-100 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-950/40 gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="h-2 w-2 rounded-full bg-[#94cb3d] ring-4 ring-[#94cb3d]/20 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {activity.title}
                        </p>
                        <p className="text-xs text-zinc-500 truncate">{activity.action}</p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-zinc-500 whitespace-nowrap">{activity.time}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
