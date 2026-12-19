'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Lock,
  Smartphone,
  Globe,
  FileText,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Key,
  Plus,
  Trash2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import axiosInstance from '@/lib/axiosInstance';

interface SecurityEvent {
  id: string;
  type: 'login' | 'failed_attempt' | 'password_change' | 'suspicious_activity';
  rawAction: string;
  user: string;
  module: string;
  ip: string;
  userAgent: string;
  timestamp: string;
  description: string;
  status: 'success' | 'failed' | 'warning';
}

interface IpRule {
  id: string;
  ipRange: string;
  description: string;
  status: 'Active' | 'Disabled';
  addedBy: string;
  addedAt: string;
}

export default function SecurityCenter() {
  const [activeTab, setActiveTab] = useState('overview');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [totalRolesCount, setTotalRolesCount] = useState(0);
  const [primaryCompanyId, setPrimaryCompanyId] = useState<string | null>(null);
  const [ipRules, setIpRules] = useState<IpRule[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);

  // IP Whitelist Form State
  const [newIpRange, setNewIpRange] = useState('');
  const [newIpLabel, setNewIpLabel] = useState('');

  const showToast = (message: string, type: 'success' | 'info' | 'warning') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchSecurityData = useCallback(async () => {
    setLoading(true);
    try {
      const [logsRes, usersRes, statsRes, companiesRes] = await Promise.allSettled([
        axiosInstance.get('/access-control/logs', { params: { page: 1, limit: 100 } }),
        axiosInstance.get('/users', { params: { limit: 100 } }),
        axiosInstance.get('/access-control/stats'),
        axiosInstance.get('/companies', { params: { limit: 10 } }),
      ]);

      if (logsRes.status === 'fulfilled' && Array.isArray(logsRes.value.data?.data)) {
        const mapped: SecurityEvent[] = logsRes.value.data.data.map((log: any) => {
          const action = String(log.action || '').toLowerCase();
          const failed = log.status === 'failure';
          const type: SecurityEvent['type'] = failed
            ? 'failed_attempt'
            : action === 'password_change'
            ? 'password_change'
            : action === 'login' || action === 'logout'
            ? 'login'
            : 'suspicious_activity';

          return {
            id: String(log._id || log.id),
            type,
            rawAction: String(log.action || 'event').toUpperCase(),
            user: log.userId || 'System',
            module: log.module || 'Platform',
            ip: log.ipAddress || '—',
            userAgent: log.userAgent || '—',
            timestamp: log.createdAt || new Date().toISOString(),
            description: log.description || `${log.action || 'Activity'} recorded`,
            status: failed ? 'failed' : type === 'suspicious_activity' ? 'warning' : 'success',
          };
        });
        setSecurityEvents(mapped);
      } else {
        setSecurityEvents([]);
      }

      if (usersRes.status === 'fulfilled') {
        const payload = usersRes.value.data;
        const list = Array.isArray(payload?.data?.users)
          ? payload.data.users
          : Array.isArray(payload?.data)
          ? payload.data
          : [];
        setActiveUsersCount(list.filter((u: any) => u.isActive !== false).length);
      } else {
        setActiveUsersCount(0);
      }

      if (statsRes.status === 'fulfilled' && statsRes.value.data?.data) {
        setTotalRolesCount(Number(statsRes.value.data.data.totalRoles || 0));
      } else {
        setTotalRolesCount(0);
      }

      if (
        companiesRes.status === 'fulfilled' &&
        Array.isArray(companiesRes.value.data?.data?.companies) &&
        companiesRes.value.data.data.companies.length > 0
      ) {
        const firstComp = companiesRes.value.data.data.companies[0];
        const compId = String(firstComp._id || firstComp.id);
        setPrimaryCompanyId(compId);
        const savedRules = firstComp.settings?.ipWhitelist;
        setIpRules(Array.isArray(savedRules) ? savedRules : []);
      } else {
        setPrimaryCompanyId(null);
        setIpRules([]);
      }
    } catch (error) {
      console.error('Error fetching security center data:', error);
      setSecurityEvents([]);
      setActiveUsersCount(0);
      setTotalRolesCount(0);
      setIpRules([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSecurityData();
  }, [fetchSecurityData]);

  const persistIpRules = async (updated: IpRule[]) => {
    if (!primaryCompanyId) {
      showToast('No company profile found to save IP whitelist rules', 'warning');
      return false;
    }
    try {
      await axiosInstance.put(`/companies/${primaryCompanyId}/settings`, {
        settings: { ipWhitelist: updated },
      });
      setIpRules(updated);
      return true;
    } catch {
      showToast('Failed to save IP whitelist rules to server', 'warning');
      return false;
    }
  };

  const handleAddIpRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newIpRange.trim()) return;

    const newRule: IpRule = {
      id: String(Date.now()),
      ipRange: newIpRange.trim(),
      description: newIpLabel.trim() || 'Whitelisted IP Range',
      status: 'Active',
      addedBy: 'SuperAdmin',
      addedAt: new Date().toISOString().split('T')[0],
    };

    const ok = await persistIpRules([newRule, ...ipRules]);
    if (ok) {
      setNewIpRange('');
      setNewIpLabel('');
      showToast(`IP Range ${newRule.ipRange} saved to Firewall Whitelist`, 'success');
    }
  };

  const handleDeleteIpRule = async (id: string) => {
    const updated = ipRules.filter((r) => r.id !== id);
    const ok = await persistIpRules(updated);
    if (ok) {
      showToast('IP Whitelist Rule removed.', 'warning');
    }
  };

  const filteredEvents = securityEvents.filter(
    (ev) =>
      ev.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.ip.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const loginEvents = securityEvents.filter((ev) => ev.type === 'login' || ev.type === 'failed_attempt');
  const failedAttemptsCount = securityEvents.filter((ev) => ev.status === 'failed').length;
  const securityScore =
    securityEvents.length === 0
      ? '—'
      : `${Math.max(0, Math.round(((securityEvents.length - failedAttemptsCount) / securityEvents.length) * 100))}%`;

  return (
    <div className="space-y-6 font-sans text-zinc-900 dark:text-zinc-100 pb-12">
      {/* Toast Alert Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl text-white font-medium flex items-center gap-3 transition-all duration-300 backdrop-blur-md border ${
            toast.type === 'success'
              ? 'bg-emerald-600/95 border-emerald-500 shadow-emerald-900/20'
              : toast.type === 'warning'
              ? 'bg-amber-600/95 border-amber-500 shadow-amber-900/20'
              : 'bg-blue-600/95 border-blue-500 shadow-blue-900/20'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-white animate-pulse" />
          <span className="text-xs font-semibold tracking-wide">{toast.message}</span>
        </div>
      )}

      {/* Hero Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-zinc-900 via-zinc-850 to-zinc-900 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 p-6 md:p-8 rounded-2xl border border-zinc-800 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-red-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-16 w-48 h-48 bg-[#94cb3d]/15 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-bold tracking-wide uppercase">
                <ShieldAlert className="h-3.5 w-3.5" />
                <span>Zero-Trust Security Engine</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Live Audit Monitoring
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              SuperAdmin Security & Threat Prevention Center
            </h1>
            <p className="text-xs md:text-sm text-zinc-300 font-normal leading-relaxed">
              Real-time monitoring of authentication attempts, IP whitelisting firewall rules, authorized device management, and security audit trails.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={fetchSecurityData}
              disabled={loading}
              className="bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs px-4 py-2.5 shadow-lg shadow-[#94cb3d]/20 transition-all flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Security Feed
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Event Success Rate</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">{securityScore}</h3>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1 block">
              {securityEvents.length} Logged Events
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Active Accounts</span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
              <Lock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {activeUsersCount.toLocaleString('en-IN')}
            </h3>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-1 block">
              Active Platform Accounts
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Failed Attempts</span>
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {failedAttemptsCount}
            </h3>
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-1 block">
              Failed Auth / Events
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">RBAC Roles Active</span>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform">
              <Smartphone className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {totalRolesCount}
            </h3>
            <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 mt-1 block">
              {ipRules.length} IP Whitelist Rules
            </span>
          </div>
        </div>
      </div>

      {/* Main Section with Sidebar Tabs */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Navigation Sidebar Tabs */}
        <div className="w-full lg:w-64 shrink-0">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-2 shadow-sm space-y-1">
            {[
              { id: 'overview', label: 'Security Overview', icon: ShieldCheck },
              { id: 'login-history', label: 'Login History', icon: Lock },
              { id: 'devices', label: 'Trusted Devices', icon: Smartphone },
              { id: 'ip-whitelist', label: 'IP Whitelist Rules', icon: Globe },
              { id: 'audit-logs', label: 'Security Audit Trail', icon: FileText },
            ].map((tab) => {
              const IconComponent = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold tracking-wide transition-all ${
                    isActive
                      ? 'bg-[#94cb3d] text-zinc-950 shadow-md shadow-[#94cb3d]/20 font-extrabold'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <IconComponent className={`h-4 w-4 ${isActive ? 'text-zinc-950' : 'text-zinc-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content Panel */}
        <div className="flex-1 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm">
          {/* Tab 1: Security Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#94cb3d]" />
                    Live Security Events & Authentication Activity
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">Real-time event feed recorded in the platform audit log.</p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <Input
                    type="text"
                    placeholder="Search by user, IP, or detail..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 text-xs rounded-xl font-medium"
                  />
                </div>
              </div>

              {loading ? (
                <div className="py-12 text-center text-xs text-zinc-500">Loading security events...</div>
              ) : filteredEvents.length === 0 ? (
                <div className="py-12 text-center">
                  <ShieldCheck className="h-9 w-9 text-zinc-300 dark:text-zinc-700 mx-auto mb-2" />
                  <p className="text-sm font-medium text-zinc-500">No security events found</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-zinc-50/70 dark:bg-zinc-950/60 rounded-2xl border border-zinc-200/60 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all gap-3"
                    >
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`p-2.5 rounded-xl ${
                            event.status === 'success'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : event.status === 'failed'
                              ? 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {event.type === 'login' && <Lock className="h-4 w-4" />}
                          {event.type === 'failed_attempt' && <AlertTriangle className="h-4 w-4" />}
                          {event.type === 'password_change' && <Key className="h-4 w-4" />}
                          {event.type === 'suspicious_activity' && <ShieldAlert className="h-4 w-4" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{event.user}</p>
                            <Badge
                              variant={event.status === 'success' ? 'success' : event.status === 'failed' ? 'destructive' : 'warning'}
                              className="text-[10px] px-2 py-0.5"
                            >
                              {event.rawAction}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-zinc-500 font-medium">
                            {event.description} • <span className="font-mono text-zinc-700 dark:text-zinc-300">{event.ip}</span>
                          </p>
                        </div>
                      </div>

                      <div className="text-left sm:text-right border-t sm:border-0 pt-2 sm:pt-0 border-zinc-200 dark:border-zinc-800">
                        <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{event.module}</p>
                        <p className="text-[10px] text-zinc-400 font-mono">{new Date(event.timestamp).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Login History */}
          {activeTab === 'login-history' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <Lock className="h-4 w-4 text-blue-500" />
                  Detailed Platform Authentication Log
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">Recorded sign-in events from the audit log.</p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left font-medium text-xs">
                  <thead className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">User ID</th>
                      <th className="px-4 py-3">IP Address</th>
                      <th className="px-4 py-3">User Agent</th>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {loginEvents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-12 text-center text-zinc-500">
                          No login history records found
                        </td>
                      </tr>
                    ) : (
                      loginEvents.map((item) => (
                        <tr key={item.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-950/40">
                          <td className="px-4 py-3 font-bold text-zinc-900 dark:text-zinc-100">{item.user}</td>
                          <td className="px-4 py-3 font-mono text-zinc-700 dark:text-zinc-300">{item.ip}</td>
                          <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 max-w-xs truncate">{item.userAgent}</td>
                          <td className="px-4 py-3 text-zinc-500 font-mono text-[11px]">
                            {new Date(item.timestamp).toLocaleString()}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={item.status === 'success' ? 'success' : 'destructive'} className="text-[10px]">
                              {item.status === 'success' ? 'Success' : 'Failed'}
                            </Badge>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: Registered Devices */}
          {activeTab === 'devices' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-purple-500" />
                  Trusted Hardware & Registered Devices
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">Manage employee mobile devices and laptops authorized for platform access.</p>
              </div>

              <div className="py-12 text-center rounded-xl border border-zinc-200 dark:border-zinc-800">
                <Smartphone className="h-9 w-9 text-zinc-300 dark:text-zinc-700 mx-auto mb-2" />
                <p className="text-sm font-medium text-zinc-500">No registered devices found</p>
              </div>
            </div>
          )}

          {/* Tab 4: IP Whitelist */}
          {activeTab === 'ip-whitelist' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-emerald-500" />
                  Firewall IP Whitelist Rules
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">Restrict admin access to specific office subnets or static IP addresses.</p>
              </div>

              {/* Add IP Form */}
              <form onSubmit={handleAddIpRule} className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    IP Address or Subnet (CIDR)
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. 192.168.1.0/24"
                    value={newIpRange}
                    onChange={(e) => setNewIpRange(e.target.value)}
                    required
                    className="rounded-xl font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Rule Label / Description
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g. Office Gateway"
                    value={newIpLabel}
                    onChange={(e) => setNewIpLabel(e.target.value)}
                    className="rounded-xl text-xs"
                  />
                </div>
                <div className="flex items-end">
                  <Button type="submit" className="w-full bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs py-2.5">
                    <Plus className="h-4 w-4 mr-1" />
                    Add Whitelist Rule
                  </Button>
                </div>
              </form>

              {/* IP Rules Table */}
              <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left font-medium text-xs">
                  <thead className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">IP Range (CIDR)</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3">Added By</th>
                      <th className="px-4 py-3">Date Added</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {ipRules.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-12 text-center text-zinc-500">
                          No IP whitelist rules configured
                        </td>
                      </tr>
                    ) : (
                      ipRules.map((rule) => (
                        <tr key={rule.id} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-950/40">
                          <td className="px-4 py-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">{rule.ipRange}</td>
                          <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{rule.description}</td>
                          <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{rule.addedBy}</td>
                          <td className="px-4 py-3 text-zinc-500 font-mono text-[11px]">{rule.addedAt}</td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleDeleteIpRule(rule.id)}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 5: Audit Trail */}
          {activeTab === 'audit-logs' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#94cb3d]" />
                  Security Event Audit Trail
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">Audit record of all recorded system and security events.</p>
              </div>

              {securityEvents.length === 0 ? (
                <div className="py-12 text-center text-sm text-zinc-500">No security audit logs found</div>
              ) : (
                <div className="space-y-2.5">
                  {securityEvents.map((audit) => (
                    <div
                      key={audit.id}
                      className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="brand" className="text-[10px] font-mono">{audit.rawAction}</Badge>
                          <span className="font-bold text-zinc-900 dark:text-zinc-100">{audit.description}</span>
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          Performed by {audit.user} • Module: {audit.module}
                        </p>
                      </div>
                      <span className="text-[11px] text-zinc-400 font-mono whitespace-nowrap">
                        {new Date(audit.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
