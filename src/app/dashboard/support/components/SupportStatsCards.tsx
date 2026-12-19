'use client';

import { Ticket, Clock, CheckCircle, AlertTriangle, BookOpen, MessageSquare, Megaphone, Layers } from 'lucide-react';
import StatsCard from '@/components/ui/Card/StatsCard';

interface SupportStatsCardsProps {
  stats?: {
    tickets?: {
      total: number;
      open: number;
      inProgress: number;
      resolved: number;
    };
    requests?: {
      total: number;
      pending: number;
      completed: number;
    };
    knowledgeBase?: {
      total: number;
      published: number;
      draft?: number;
    };
    announcements?: {
      total: number;
      active: number;
    };
    technicalIssues?: {
      total: number;
      critical: number;
    };
    liveChat?: {
      active: number;
    };
  };
}

export default function SupportStatsCards({ stats }: SupportStatsCardsProps) {
  const ticketStats = stats?.tickets || { total: 0, open: 0, inProgress: 0, resolved: 0 };
  const requestStats = stats?.requests || { total: 0, pending: 0, completed: 0 };
  const kbStats = stats?.knowledgeBase || { total: 0, published: 0, draft: 0 };
  const annStats = stats?.announcements || { total: 0, active: 0 };
  const techStats = stats?.technicalIssues || { total: 0, critical: 0 };
  const chatStats = stats?.liveChat || { active: 0 };

  const resolutionRate =
    ticketStats.total > 0 ? Math.round((ticketStats.resolved / ticketStats.total) * 100) : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatsCard
        title="Total Open Tickets"
        value={ticketStats.open.toString()}
        icon={Ticket}
        trend={`${ticketStats.inProgress} in progress`}
        trendUp
      />
      <StatsCard
        title="Pending Requests"
        value={requestStats.pending.toString()}
        icon={Clock}
        trend={`${requestStats.completed} completed`}
        trendUp
      />
      <StatsCard
        title="Resolved Tickets"
        value={ticketStats.resolved.toString()}
        icon={CheckCircle}
        trend={`${resolutionRate}% of ${ticketStats.total}`}
        trendUp
      />
      <StatsCard
        title="Critical Issues"
        value={techStats.critical.toString()}
        icon={AlertTriangle}
        trend={`${techStats.total} total issues`}
        trendUp={techStats.critical === 0}
      />
      <StatsCard
        title="Total Tickets"
        value={ticketStats.total.toString()}
        icon={Layers}
        trend={`${ticketStats.inProgress} active`}
        trendUp
      />
      <StatsCard
        title="Knowledge Base"
        value={kbStats.published.toString()}
        icon={BookOpen}
        trend={`${kbStats.total} total articles`}
        trendUp
      />
      <StatsCard
        title="Active Chats"
        value={chatStats.active.toString()}
        icon={MessageSquare}
        trend="Live sessions"
        trendUp
      />
      <StatsCard
        title="Active Announcements"
        value={annStats.active.toString()}
        icon={Megaphone}
        trend={`${annStats.total} total bulletins`}
        trendUp
      />
    </div>
  );
}
