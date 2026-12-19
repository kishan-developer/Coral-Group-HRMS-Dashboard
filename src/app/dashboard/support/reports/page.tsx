'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Download,
  FileText,
  Clock,
  Bug,
  BookOpen,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface AggregateItem {
  _id: string;
  count: number;
}

interface ReportsResponse {
  ticketsByStatus: AggregateItem[];
  ticketsByPriority: AggregateItem[];
  requestsByType: AggregateItem[];
  requestsByStatus: AggregateItem[];
  issuesBySeverity: AggregateItem[];
  knowledgeByCategory: AggregateItem[];
  chatActivity: AggregateItem[];
}

export default function SupportReportsPage() {
  const [activeTab, setActiveTab] = useState<string>('tickets');
  const [reportsData, setReportsData] = useState<ReportsResponse | null>(null);
  const [ticketsList, setTicketsList] = useState<any[]>([]);
  const [kbList, setKbList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const [reportsRes, ticketsRes, kbRes] = await Promise.allSettled([
        axiosInstance.get('/support/reports'),
        axiosInstance.get('/support/tickets'),
        axiosInstance.get('/support/knowledge-base'),
      ]);

      if (reportsRes.status === 'fulfilled' && reportsRes.value.data?.success && reportsRes.value.data?.data) {
        setReportsData(reportsRes.value.data.data);
      } else {
        setReportsData(null);
      }

      if (ticketsRes.status === 'fulfilled' && ticketsRes.value.data?.success && Array.isArray(ticketsRes.value.data.data)) {
        setTicketsList(ticketsRes.value.data.data);
      } else {
        setTicketsList([]);
      }

      if (kbRes.status === 'fulfilled' && kbRes.value.data?.success && Array.isArray(kbRes.value.data.data)) {
        setKbList(kbRes.value.data.data);
      } else {
        setKbList([]);
      }
    } catch (error) {
      console.error('Failed to fetch support reports:', error);
      setReportsData(null);
      setTicketsList([]);
      setKbList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const countBy = (arr: AggregateItem[] | undefined, keys: string[]): number => {
    if (!Array.isArray(arr)) return 0;
    return arr
      .filter((item) => keys.includes(item._id))
      .reduce((sum, item) => sum + (Number(item.count) || 0), 0);
  };

  const totalTickets =
    reportsData?.ticketsByStatus?.reduce((sum, i) => sum + (Number(i.count) || 0), 0) ?? 0;
  const resolvedTickets = countBy(reportsData?.ticketsByStatus, ['Resolved', 'Closed']);
  const activeTickets = countBy(reportsData?.ticketsByStatus, ['Open', 'In Progress']);
  const resolutionRate =
    totalTickets > 0 ? `${((resolvedTickets / totalTickets) * 100).toFixed(1)}%` : '0%';

  const resolvedWithDates = ticketsList.filter((t) => t.resolvedAt && t.createdAt);
  const avgResolutionHrs =
    resolvedWithDates.length > 0
      ? `${(
          resolvedWithDates.reduce((sum, t) => {
            const diff = new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime();
            return sum + Math.max(0, diff / (1000 * 60 * 60));
          }, 0) / resolvedWithDates.length
        ).toFixed(1)} Hrs`
      : '—';

  const totalRequests =
    reportsData?.requestsByStatus?.reduce((sum, i) => sum + (Number(i.count) || 0), 0) ?? 0;
  const completedRequests = countBy(reportsData?.requestsByStatus, ['Completed']);
  const pendingRequests = countBy(reportsData?.requestsByStatus, ['Pending', 'In Review']);
  const urgentTickets = countBy(reportsData?.ticketsByPriority, ['Urgent', 'High']);

  const criticalAndHighIssues = countBy(reportsData?.issuesBySeverity, ['Critical', 'High']);
  const mediumAndLowIssues = countBy(reportsData?.issuesBySeverity, ['Medium', 'Low']);

  const totalKbViews = kbList.reduce((sum, a) => sum + Number(a.views ?? 0), 0);
  const totalKbHelpful = kbList.reduce((sum, a) => sum + Number(a.helpfulCount ?? 0), 0);
  const publishedKb = kbList.filter((a) => a.isPublished !== false).length;

  const handleExport = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      tickets: { total: totalTickets, resolved: resolvedTickets, active: activeTickets, avgResolutionHrs },
      requests: { total: totalRequests, completed: completedRequests, pending: pendingRequests },
      technicalIssues: reportsData?.issuesBySeverity || [],
      knowledgeBase: { totalArticles: kbList.length, publishedArticles: publishedKb, totalViews: totalKbViews, totalHelpful: totalKbHelpful },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `support-report-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#94cb3d]" />
              Support Helpdesk Reports & SLA Analytics
            </h1>
            <Badge variant="brand">Real-Time Data Engine</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Executive insights into ticket volumes, resolution SLA compliance, technical bug metrics, and knowledge base coverage.
          </p>
        </div>

        <Button
          onClick={handleExport}
          className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium cursor-pointer"
        >
          <Download className="h-4 w-4 mr-1.5" />
          Export Report Summary
        </Button>
      </div>

      {/* Tab-Isolated Navigation Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {[
          { id: 'tickets', label: 'Tickets Analytics', icon: FileText },
          { id: 'sla', label: 'Requests & Resolution', icon: Clock },
          { id: 'bugs', label: 'Technical Bug Metrics', icon: Bug },
          { id: 'kb', label: 'Knowledge Base Coverage', icon: BookOpen },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all border cursor-pointer ${
                isActive
                  ? 'bg-[#94cb3d] text-white border-[#94cb3d] shadow-sm'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-12 text-center text-xs font-medium text-zinc-500">
            Loading live report analytics from backend...
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Tickets Tab */}
          {activeTab === 'tickets' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
                  <CardContent className="p-5">
                    <p className="text-xs font-medium text-zinc-500">Total Support Tickets</p>
                    <p className="text-xl font-semibold text-zinc-900 dark:text-zinc-50 mt-1">{totalTickets}</p>
                    <span className="text-[10px] text-zinc-400">{urgentTickets} High / Urgent</span>
                  </CardContent>
                </Card>
                <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
                  <CardContent className="p-5">
                    <p className="text-xs font-medium text-zinc-500">Resolved & Closed</p>
                    <p className="text-xl font-semibold text-emerald-600 mt-1">{resolvedTickets}</p>
                    <span className="text-[10px] text-zinc-400">{resolutionRate} Resolution Rate</span>
                  </CardContent>
                </Card>
                <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
                  <CardContent className="p-5">
                    <p className="text-xs font-medium text-zinc-500">Open & In Progress</p>
                    <p className="text-xl font-semibold text-amber-500 mt-1">{activeTickets}</p>
                    <span className="text-[10px] text-zinc-400">Active in Queue</span>
                  </CardContent>
                </Card>
                <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
                  <CardContent className="p-5">
                    <p className="text-xs font-medium text-zinc-500">Avg Resolution Time</p>
                    <p className="text-xl font-semibold text-zinc-900 dark:text-zinc-50 mt-1">{avgResolutionHrs}</p>
                    <span className="text-[10px] text-zinc-400">
                      {resolvedWithDates.length} timed resolution(s)
                    </span>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Requests & SLA Tab */}
          {activeTab === 'sla' && (
            <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800 p-6 space-y-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#94cb3d]" />
                Requests & Resolution Summary
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 space-y-1">
                  <p className="text-xs text-zinc-500 font-medium">Ticket Resolution Rate</p>
                  <p className="text-xl font-bold text-emerald-600">{resolutionRate}</p>
                  <p className="text-[10px] text-zinc-400">Avg Resolution: {avgResolutionHrs}</p>
                </div>
                <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 space-y-1">
                  <p className="text-xs text-zinc-500 font-medium">Completed Requests</p>
                  <p className="text-xl font-bold text-emerald-600">{completedRequests}</p>
                  <p className="text-[10px] text-zinc-400">Of {totalRequests} total requests</p>
                </div>
                <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 space-y-1">
                  <p className="text-xs text-zinc-500 font-medium">Pending / In Review</p>
                  <p className="text-xl font-bold text-amber-600">{pendingRequests}</p>
                  <p className="text-[10px] text-zinc-400">Awaiting resolution</p>
                </div>
              </div>
            </Card>
          )}

          {/* Technical Bugs Tab */}
          {activeTab === 'bugs' && (
            <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800 p-6 space-y-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                <Bug className="h-4 w-4 text-amber-500" />
                Technical Incidents & Bug Severity Breakdown
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 space-y-1">
                  <p className="text-xs font-bold text-red-600">Critical & High Severity</p>
                  <p className="text-xl font-bold text-red-600">{criticalAndHighIssues} Incidents</p>
                  <p className="text-[10px] text-red-500">Tracked in technical issues queue</p>
                </div>
                <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20 space-y-1">
                  <p className="text-xs font-bold text-blue-600">Medium & Low Severity</p>
                  <p className="text-xl font-bold text-blue-600">{mediumAndLowIssues} Incidents</p>
                  <p className="text-[10px] text-blue-500">Tracked in technical issues queue</p>
                </div>
              </div>
            </Card>
          )}

          {/* KB Coverage Tab */}
          {activeTab === 'kb' && (
            <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800 p-6 space-y-4">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#94cb3d]" />
                Knowledge Base Self-Service Impact
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 space-y-1">
                  <p className="text-xs text-zinc-500 font-medium">Total Article Views</p>
                  <p className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                    {totalKbViews.toLocaleString()} Views
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 space-y-1">
                  <p className="text-xs text-zinc-500 font-medium">Published Articles</p>
                  <p className="text-xl font-bold text-emerald-600">
                    {publishedKb} / {kbList.length}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 space-y-1">
                  <p className="text-xs text-zinc-500 font-medium">Helpful Upvotes</p>
                  <p className="text-xl font-bold text-[#94cb3d]">{totalKbHelpful}</p>
                </div>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
