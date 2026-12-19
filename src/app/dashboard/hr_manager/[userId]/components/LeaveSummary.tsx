'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, Clock, Sun, Users, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import axiosInstance from '@/lib/axiosInstance';

interface HolidayItem {
  id: string;
  date: string;
  name: string;
  type: string;
}

export default function LeaveSummary() {
  const [appliedToday, setAppliedToday] = useState(0);
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [onApprovedLeave, setOnApprovedLeave] = useState(0);
  const [approvedTotal, setApprovedTotal] = useState(0);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadLeaveSummary = async () => {
      try {
        const [leavesRes, holidaysRes] = await Promise.allSettled([
          axiosInstance.get('/leaves'),
          axiosInstance.get('/leaves/holidays'),
        ]);

        if (!mounted) return;

        const leavesRaw =
          leavesRes.status === 'fulfilled'
            ? leavesRes.value.data?.data?.leaves ||
              leavesRes.value.data?.data?.items ||
              (Array.isArray(leavesRes.value.data?.data) ? leavesRes.value.data.data : [])
            : [];

        const todayIso = new Date().toISOString().split('T')[0];
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        let todayApplied = 0;
        let pending = 0;
        let onLeaveNow = 0;
        let approved = 0;

        leavesRaw.forEach((l: any) => {
          const status = String(l.status || '').toLowerCase();
          const created = l.createdAt ? new Date(l.createdAt).toISOString().split('T')[0] : '';
          if (created === todayIso) todayApplied += 1;
          if (status === 'pending') pending += 1;
          if (status === 'approved') {
            approved += 1;
            const from = l.fromDate ? new Date(l.fromDate) : null;
            const to = l.toDate ? new Date(l.toDate) : null;
            if (from && to && from <= todayEnd && to >= todayStart) {
              onLeaveNow += 1;
            }
          }
        });

        setAppliedToday(todayApplied);
        setPendingApprovals(pending);
        setOnApprovedLeave(onLeaveNow);
        setApprovedTotal(approved);

        const holidaysRaw =
          holidaysRes.status === 'fulfilled'
            ? holidaysRes.value.data?.data?.holidays ||
              (Array.isArray(holidaysRes.value.data?.data) ? holidaysRes.value.data.data : [])
            : [];

        setHolidays(
          holidaysRaw.slice(0, 5).map((h: any, idx: number) => ({
            id: String(h._id || h.id || idx),
            name: h.name || h.title || 'Holiday',
            type: h.type || 'Company Holiday',
            date: h.date
              ? new Date(h.date).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : '—',
          }))
        );
      } catch {
        if (mounted) {
          setAppliedToday(0);
          setPendingApprovals(0);
          setOnApprovedLeave(0);
          setApprovedTotal(0);
          setHolidays([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadLeaveSummary();
    return () => {
      mounted = false;
    };
  }, []);

  const leaveStats = [
    { label: 'Applied Today', value: `${appliedToday} Applications`, icon: CalendarDays, color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50' },
    { label: 'Pending Approvals', value: `${pendingApprovals} Pending`, icon: Clock, color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50' },
    { label: 'On Approved Leave', value: `${onApprovedLeave} Staff`, icon: Sun, color: 'bg-purple-50 text-purple-600 dark:bg-purple-950/50' },
    { label: 'Total Approved', value: `${approvedTotal} Requests`, icon: Users, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50' },
  ];

  return (
    <div className="space-y-4 font-sans">
      {/* 6-Month Probation & Priority Consumption Rule Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900/90 via-zinc-900 to-indigo-950 text-white border border-blue-800/80 shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/20 border border-blue-400/30 text-blue-400 shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-extrabold text-white">
              CL & PL Rules Engine • 6-Month Probation Gate
            </h4>
            <p className="text-xs text-blue-200 mt-0.5">
              0-6 Months: CL Only (+1.0/mo) | 6+ Months: CL (+1.0/mo) & PL (+1.25/mo) | Priority: 1st CL ➔ 2nd PL ➔ 3rd LWP
            </p>
          </div>
        </div>
        <Badge variant="brand" className="text-[10px] whitespace-nowrap self-start md:self-auto">
          Rule Active & Enforced
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: 4 Stat Cards */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-4">
          {leaveStats.map((s) => (
            <div
              key={s.label}
              className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">{s.label}</span>
                <div className={`p-2.5 rounded-xl ${s.color}`}>
                  <s.icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50">{s.value}</h3>
              </div>
            </div>
          ))}
        </div>

        {/* Right Column: Upcoming Holidays from DB */}
        <Card className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm overflow-hidden">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
              <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-50 uppercase tracking-wider">
                Upcoming Holidays
              </h4>
              <Badge variant="outline" className="text-[10px]">{new Date().getFullYear()} Calendar</Badge>
            </div>

            {loading ? (
              <p className="text-xs text-zinc-400 py-4 text-center">Loading holidays...</p>
            ) : holidays.length === 0 ? (
              <p className="text-xs text-zinc-400 py-4 text-center">No holidays configured yet.</p>
            ) : (
              <div className="space-y-2.5">
                {holidays.map((h) => (
                  <div key={h.id} className="flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-zinc-900 dark:text-zinc-100">{h.name}</p>
                      <p className="text-[10px] text-zinc-500">{h.type}</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#94cb3d] bg-[#94cb3d]/10 px-2.5 py-1 rounded-lg border border-[#94cb3d]/20">
                      {h.date}
                    </span>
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
