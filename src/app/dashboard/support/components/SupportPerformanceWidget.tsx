'use client';

import { useEffect, useState } from 'react';
import { Award, Target } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface PerformanceMetric {
  label: string;
  value: string;
}

interface TopPerformer {
  name: string;
  tickets: number;
  resolved: number;
}

interface SupportPerformanceWidgetProps {
  metrics?: PerformanceMetric[];
  topPerformers?: TopPerformer[];
}

export default function SupportPerformanceWidget({
  metrics: initialMetrics,
  topPerformers: initialPerformers,
}: SupportPerformanceWidgetProps) {
  const [metrics, setMetrics] = useState<PerformanceMetric[]>(initialMetrics || []);
  const [topPerformers, setTopPerformers] = useState<TopPerformer[]>(initialPerformers || []);

  useEffect(() => {
    if (initialMetrics || initialPerformers) {
      if (initialMetrics) setMetrics(initialMetrics);
      if (initialPerformers) setTopPerformers(initialPerformers);
      return;
    }

    const fetchPerformance = async () => {
      try {
        const [dashRes, ticketsRes] = await Promise.allSettled([
          axiosInstance.get('/support/dashboard'),
          axiosInstance.get('/support/tickets'),
        ]);

        const dash = dashRes.status === 'fulfilled' && dashRes.value.data?.success ? dashRes.value.data.data : null;
        const ticketList: any[] =
          ticketsRes.status === 'fulfilled' && ticketsRes.value.data?.success && Array.isArray(ticketsRes.value.data.data)
            ? ticketsRes.value.data.data
            : [];

        const totalTickets = dash?.tickets?.total ?? ticketList.length;
        const resolvedTickets = dash?.tickets?.resolved ?? ticketList.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length;
        const resolutionRate = totalTickets > 0 ? `${Math.round((resolvedTickets / totalTickets) * 100)}%` : '0%';
        const openTickets = dash?.tickets?.open ?? ticketList.filter((t) => t.status === 'Open').length;

        const resolvedWithDates = ticketList.filter((t) => t.resolvedAt && t.createdAt);
        let avgResolution = '—';
        if (resolvedWithDates.length > 0) {
          const avgHours =
            resolvedWithDates.reduce((sum, t) => {
              const diff = new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime();
              return sum + Math.max(0, diff / (1000 * 60 * 60));
            }, 0) / resolvedWithDates.length;
          avgResolution = `${avgHours.toFixed(1)}h`;
        }

        setMetrics([
          { label: 'Tickets Resolved', value: String(resolvedTickets) },
          { label: 'Avg Resolution Time', value: avgResolution },
          { label: 'Resolution Rate', value: resolutionRate },
          { label: 'Open Queue', value: String(openTickets) },
        ]);

        const agentMap = new Map<string, { tickets: number; resolved: number }>();
        for (const t of ticketList) {
          const agentName = t.assignedTo?.firstName
            ? `${t.assignedTo.firstName} ${t.assignedTo.lastName || ''}`.trim()
            : typeof t.assignedTo === 'string' && t.assignedTo
            ? t.assignedTo
            : '';
          if (!agentName) continue;
          const prev = agentMap.get(agentName) || { tickets: 0, resolved: 0 };
          prev.tickets += 1;
          if (t.status === 'Resolved' || t.status === 'Closed') prev.resolved += 1;
          agentMap.set(agentName, prev);
        }

        const ranked = Array.from(agentMap.entries())
          .map(([name, counts]) => ({ name, ...counts }))
          .sort((a, b) => b.resolved - a.resolved || b.tickets - a.tickets)
          .slice(0, 5);
        setTopPerformers(ranked);
      } catch (err) {
        console.error('Failed to fetch support performance:', err);
        setMetrics([]);
        setTopPerformers([]);
      }
    };

    fetchPerformance();
  }, [initialMetrics, initialPerformers]);

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
          <Award className="h-5 w-5 text-blue-500" />
          Support Performance
        </h3>
      </div>

      {metrics.length === 0 ? (
        <div className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No performance metrics available.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 mb-6">
          {metrics.map((metric) => (
            <div key={metric.label} className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900/50">
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">{metric.label}</p>
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold text-zinc-900 dark:text-zinc-50">{metric.value}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div>
        <h4 className="text-sm font-medium text-zinc-900 dark:text-zinc-50 mb-3 flex items-center gap-2">
          <Target className="h-4 w-4" />
          Top Performers
        </h4>
        {topPerformers.length === 0 ? (
          <div className="py-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No assigned support agent activity recorded yet.
          </div>
        ) : (
          <div className="space-y-2">
            {topPerformers.map((performer, index) => (
              <div key={performer.name} className="flex items-center justify-between p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900/50">
                <div className="flex items-center gap-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    index === 0 ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400' :
                    index === 1 ? 'bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-400' :
                    'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400'
                  }`}>
                    {index + 1}
                  </div>
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{performer.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">{performer.tickets} tickets</span>
                  <span className="text-xs font-medium text-zinc-900 dark:text-zinc-50">{performer.resolved} resolved</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
