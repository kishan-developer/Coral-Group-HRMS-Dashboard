'use client';

import { Users, UserCheck, CalendarOff, UserX, UserPlus } from 'lucide-react';
import StatsCard from '@/components/ui/Card/StatsCard';

interface EmployeeStatusInsightsProps {
  total?: number;
  active?: number;
  onLeave?: number;
  inactive?: number;
  newThisMonth?: number;
}

export default function EmployeeStatusInsights({
  total = 0,
  active = 0,
  onLeave = 0,
  inactive = 0,
  newThisMonth = 0,
}: EmployeeStatusInsightsProps) {
  const activePct = total > 0 ? `${Math.round((active / total) * 100)}%` : '0%';
  const inactivePct = total > 0 ? `${Math.round((inactive / total) * 100)}%` : '0%';

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      <StatsCard
        title="Total Employees"
        value={String(total)}
        icon={Users}
        trend={`${newThisMonth} new`}
        trendUp
      />
      <StatsCard
        title="Active"
        value={String(active)}
        icon={UserCheck}
        trend={activePct}
        trendUp
      />
      <StatsCard
        title="On Leave Today"
        value={String(onLeave)}
        icon={CalendarOff}
      />
      <StatsCard
        title="Inactive"
        value={String(inactive)}
        icon={UserX}
        trend={inactivePct}
        trendUp={false}
      />
      <StatsCard
        title="New This Month"
        value={String(newThisMonth)}
        icon={UserPlus}
        trend="Active"
        trendUp
      />
    </div>
  );
}
