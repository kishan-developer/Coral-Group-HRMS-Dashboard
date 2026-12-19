'use client';

import { useState, useEffect, useCallback } from 'react';
import { Settings, Save, Shield, Clock, Bell, Users, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface DashboardSummary {
  tickets?: { total: number; open: number; inProgress: number; resolved: number };
  requests?: { total: number; pending: number; completed: number };
  knowledgeBase?: { total: number; published: number; draft: number };
  announcements?: { total: number; active: number };
  technicalIssues?: { total: number; critical: number };
  liveChat?: { active: number };
}

export default function SupportSettingsPage() {
  const [activeTab, setActiveTab] = useState('categories');
  const [toast, setToast] = useState<{ message: string; type: 'success' } | null>(null);
  const [stats, setStats] = useState<DashboardSummary | null>(null);
  const [priorityCounts, setPriorityCounts] = useState<Record<string, number>>({});

  const tabs = [
    { id: 'categories', name: 'Ticket Categories', icon: Settings },
    { id: 'priorities', name: 'Priority Levels', icon: Shield },
    { id: 'sla', name: 'SLA Response Rules', icon: Clock },
    { id: 'notifications', name: 'Notification Triggers', icon: Bell },
    { id: 'permissions', name: 'Support Rights & Matrix', icon: Users },
  ];

  // Backend schema-supported ticket categories (BackEnd/src/models/support.model.ts)
  const categories = [
    { id: 'Technical', name: 'Technical', description: 'System bugs, outages, and API errors' },
    { id: 'HR', name: 'HR', description: 'Leave balances, policies, and onboarding queries' },
    { id: 'Payroll', name: 'Payroll', description: 'Salary slips, reimbursements, and tax calculations' },
    { id: 'IT', name: 'IT', description: 'Hardware, biometrics, and network connectivity' },
    { id: 'General', name: 'General', description: 'General employee helpdesk inquiries' },
  ];

  const fetchLiveStats = useCallback(async () => {
    try {
      const [dashRes, repRes] = await Promise.allSettled([
        axiosInstance.get('/support/dashboard'),
        axiosInstance.get('/support/reports'),
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value.data?.success) {
        setStats(dashRes.value.data.data || null);
      } else {
        setStats(null);
      }

      if (
        repRes.status === 'fulfilled' &&
        repRes.value.data?.success &&
        Array.isArray(repRes.value.data.data?.ticketsByPriority)
      ) {
        const counts: Record<string, number> = {};
        for (const row of repRes.value.data.data.ticketsByPriority) {
          counts[row._id] = Number(row.count) || 0;
        }
        setPriorityCounts(counts);
      } else {
        setPriorityCounts({});
      }
    } catch (error) {
      console.error('Failed to fetch support settings metadata:', error);
      setStats(null);
      setPriorityCounts({});
    }
  }, []);

  useEffect(() => {
    fetchLiveStats();
  }, [fetchLiveStats]);

  const showToast = (message: string) => {
    setToast({ message, type: 'success' });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSave = () => {
    showToast('Support preferences saved.');
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 bg-[#94cb3d]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <Settings className="h-5 w-5 text-[#94cb3d]" />
              Support Helpdesk System Settings & SLAs
            </h1>
            <Badge variant="brand">Configuration Engine</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Review supported ticket categories, priority levels, and live queue status.
          </p>
        </div>

        <Button onClick={handleSave} className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium">
          <Save className="h-4 w-4 mr-1.5" />
          Save Changes
        </Button>
      </div>

      {/* Layout Grid */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Navigation Sidebar */}
        <div className="lg:w-64 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-medium transition-all border cursor-pointer ${
                  isActive
                    ? 'bg-[#94cb3d] text-white border-[#94cb3d] shadow-sm font-bold'
                    : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <Card className="flex-1 rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-6 space-y-4">
            {activeTab === 'categories' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Configured Ticket Categories</h3>
                <div className="space-y-2">
                  {categories.map((c) => (
                    <div key={c.id} className="flex items-center justify-between p-3.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40">
                      <div>
                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{c.name}</p>
                        <p className="text-[11px] text-zinc-500">{c.description}</p>
                      </div>
                      <Badge variant="success" className="text-[10px]">Active</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'priorities' && (
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Priority Levels (Live Queue Counts)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(['Urgent', 'High', 'Medium', 'Low'] as const).map((level) => (
                    <div key={level} className="p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{level} Priority</span>
                      <Badge variant="secondary" className="text-[10px]">
                        {priorityCounts[level] ?? 0} tickets
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab !== 'categories' && activeTab !== 'priorities' && (
              <div className="p-6 space-y-3 text-xs text-zinc-500">
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Live Helpdesk Summary</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
                    <p className="text-[11px] text-zinc-500">Total Tickets</p>
                    <p className="text-base font-bold text-zinc-900 dark:text-zinc-50">{stats?.tickets?.total ?? 0}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
                    <p className="text-[11px] text-zinc-500">Pending Requests</p>
                    <p className="text-base font-bold text-zinc-900 dark:text-zinc-50">{stats?.requests?.pending ?? 0}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
                    <p className="text-[11px] text-zinc-500">Active Chats</p>
                    <p className="text-base font-bold text-zinc-900 dark:text-zinc-50">{stats?.liveChat?.active ?? 0}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
