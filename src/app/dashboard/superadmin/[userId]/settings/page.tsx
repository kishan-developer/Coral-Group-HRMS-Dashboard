'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Settings,
  ShieldCheck,
  Bell,
  Sliders,
  Database,
  Save,
  CheckCircle2,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  Globe,
  Server,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

export default function SystemSettings() {
  const [activeTab, setActiveTab] = useState('general');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [companyId, setCompanyId] = useState<string | null>(null);
  const [modulesCount, setModulesCount] = useState(0);

  // General State
  const [systemName, setSystemName] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [dateFormat, setDateFormat] = useState('DD/MM/YYYY');
  const [currencySymbol, setCurrencySymbol] = useState('INR (₹)');
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  // Security State
  const [sessionTimeout, setSessionTimeout] = useState(30);
  const [reqUppercase, setReqUppercase] = useState(true);
  const [reqNumber, setReqNumber] = useState(true);
  const [reqSpecialChar, setReqSpecialChar] = useState(true);
  const [twoFactorAuth, setTwoFactorAuth] = useState('optional');

  // Notifications State
  const [notifyLeave, setNotifyLeave] = useState(true);
  const [notifyAttendance, setNotifyAttendance] = useState(true);
  const [notifyPayroll, setNotifyPayroll] = useState(true);
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('');

  const showToast = (message: string, type: 'success' | 'info' | 'warning') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [companiesRes, statsRes] = await Promise.allSettled([
        axiosInstance.get('/companies', { params: { limit: 10 } }),
        axiosInstance.get('/access-control/stats'),
      ]);

      if (statsRes.status === 'fulfilled' && statsRes.value.data?.data) {
        setModulesCount(Number(statsRes.value.data.data.totalModules || 0));
      } else {
        setModulesCount(0);
      }

      if (
        companiesRes.status === 'fulfilled' &&
        Array.isArray(companiesRes.value.data?.data?.companies) &&
        companiesRes.value.data.data.companies.length > 0
      ) {
        const comp = companiesRes.value.data.data.companies[0];
        const cid = String(comp._id || comp.id);
        setCompanyId(cid);

        const settingsRes = await axiosInstance.get(`/companies/${cid}/settings`);
        const s = settingsRes.data?.data || {};
        setSystemName(s.systemName ?? comp.name ?? '');
        setTimezone(s.timezone ?? 'Asia/Kolkata');
        setDateFormat(s.dateFormat ?? 'DD/MM/YYYY');
        setCurrencySymbol(s.currencySymbol ?? 'INR (₹)');
        setMaintenanceMode(Boolean(s.maintenanceMode));
        setSessionTimeout(Number(s.sessionTimeout ?? 30));
        setReqUppercase(s.reqUppercase !== false);
        setReqNumber(s.reqNumber !== false);
        setReqSpecialChar(s.reqSpecialChar !== false);
        setTwoFactorAuth(s.twoFactorAuth ?? 'optional');
        setNotifyLeave(s.notifyLeave !== false);
        setNotifyAttendance(s.notifyAttendance !== false);
        setNotifyPayroll(s.notifyPayroll !== false);
        setSmtpHost(s.smtpHost ?? '');
        setSmtpPort(s.smtpPort ?? '');
      } else {
        setCompanyId(null);
      }
    } catch (error) {
      console.error('Error loading system settings:', error);
      setCompanyId(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) {
      showToast('No company record found. Please create a company first.', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const response = await axiosInstance.put(`/companies/${companyId}/settings`, {
        settings: {
          systemName,
          timezone,
          dateFormat,
          currencySymbol,
          maintenanceMode,
          sessionTimeout,
          reqUppercase,
          reqNumber,
          reqSpecialChar,
          twoFactorAuth,
          notifyLeave,
          notifyAttendance,
          notifyPayroll,
          smtpHost,
          smtpPort,
        },
      });

      if (response.data?.success) {
        showToast('System configuration settings saved to database!', 'success');
      } else {
        showToast(response.data?.message || 'Failed to save settings', 'warning');
      }
    } catch (error: any) {
      showToast(error?.response?.data?.message || 'Failed to save settings', 'warning');
    } finally {
      setIsSaving(false);
    }
  };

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
              : 'bg-[#94cb3d] text-zinc-950 border-[#94cb3d] shadow-[#94cb3d]/20'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-white animate-pulse" />
          <span className="text-xs font-semibold tracking-wide">{toast.message}</span>
        </div>
      )}

      {/* Hero Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-zinc-900 via-zinc-850 to-zinc-900 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 p-6 md:p-8 rounded-2xl border border-zinc-800 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-[#94cb3d]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/4 -bottom-16 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#94cb3d]/20 border border-[#94cb3d]/40 text-[#94cb3d] text-xs font-bold tracking-wide uppercase">
                <Settings className="h-3.5 w-3.5" />
                <span>SuperAdmin Master Config</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                {companyId ? 'Company Config Connected' : 'No Company Selected'}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              System-Wide Enterprise Settings
            </h1>
            <p className="text-xs md:text-sm text-zinc-300 font-normal leading-relaxed">
              Global administration panel for system parameters, security policies, SMTP gateways, and integrations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={handleSaveChanges}
              disabled={isSaving || loading}
              className="bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs px-4 py-2.5 shadow-lg shadow-[#94cb3d]/20 transition-all flex items-center gap-2"
            >
              <Save className={`h-4 w-4 ${isSaving ? 'animate-spin' : ''}`} />
              Save All Changes
            </Button>
          </div>
        </div>
      </div>

      {/* Quick Settings Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Active System Modules
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform">
              <Sliders className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {modulesCount} Modules
            </h3>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1 block">
              RBAC Permissions Tracked
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Security Protocol
            </span>
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight capitalize">
              {twoFactorAuth}
            </h3>
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 mt-1 block">
              {sessionTimeout}m Idle Timeout
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              SMTP Email Gateway
            </span>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform">
              <Mail className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {smtpHost ? 'Configured' : 'Not Set'}
            </h3>
            <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 mt-1 block">
              {smtpHost || 'Configure in Notifications tab'}
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Maintenance Mode
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
              <Database className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              {maintenanceMode ? 'Enabled' : 'Disabled'}
            </h3>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1 block">
              {timezone}
            </span>
          </div>
        </div>
      </div>

      {/* Main Settings Section Layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Navigation Sidebar Tabs */}
        <div className="w-full lg:w-64 shrink-0">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-2 shadow-sm space-y-1">
            {[
              { id: 'general', label: 'General & Locale', icon: Globe },
              { id: 'security', label: 'Security & Access', icon: Lock },
              { id: 'notifications', label: 'Notifications & SMTP', icon: Bell },
              { id: 'integrations', label: '3rd-Party Integrations', icon: Server },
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
        <div className="flex-1">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 p-6 shadow-sm">
            {loading ? (
              <div className="py-12 text-center text-xs text-zinc-500">Loading settings from database...</div>
            ) : (
              <>
                {/* Tab 1: General & Locale */}
                {activeTab === 'general' && (
                  <form onSubmit={handleSaveChanges} className="space-y-6 text-xs font-medium">
                    <div>
                      <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                        <Globe className="h-4 w-4 text-[#94cb3d]" />
                        General System & Localization Settings
                      </h2>
                      <p className="text-xs text-zinc-500 mt-0.5">Configure global HRMS parameters and branding.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                          System Name
                        </label>
                        <input
                          type="text"
                          value={systemName}
                          onChange={(e) => setSystemName(e.target.value)}
                          placeholder="Enter organization / system name"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold focus:ring-2 focus:ring-[#94cb3d] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                          Default Currency
                        </label>
                        <select
                          value={currencySymbol}
                          onChange={(e) => setCurrencySymbol(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold focus:ring-2 focus:ring-[#94cb3d] focus:outline-none"
                        >
                          <option value="INR (₹)">Indian Rupee (₹ INR)</option>
                          <option value="USD ($)">US Dollar ($ USD)</option>
                          <option value="EUR (€)">Euro (€ EUR)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                          Default Timezone
                        </label>
                        <select
                          value={timezone}
                          onChange={(e) => setTimezone(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold focus:ring-2 focus:ring-[#94cb3d] focus:outline-none"
                        >
                          <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
                          <option value="UTC">UTC (Coordinated Universal Time)</option>
                          <option value="America/New_York">America/New_York (EST)</option>
                          <option value="Europe/London">Europe/London (GMT)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                          Default Date Format
                        </label>
                        <select
                          value={dateFormat}
                          onChange={(e) => setDateFormat(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold focus:ring-2 focus:ring-[#94cb3d] focus:outline-none"
                        >
                          <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                          <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                          <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        </select>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-amber-700 dark:text-amber-400">System Maintenance Mode</p>
                        <p className="text-[11px] text-zinc-500">Prevents non-admin employees from logging into the portal</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={maintenanceMode}
                        onChange={(e) => setMaintenanceMode(e.target.checked)}
                        className="h-5 w-5 rounded accent-[#94cb3d]"
                      />
                    </div>

                    <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
                      <Button
                        type="submit"
                        isLoading={isSaving}
                        className="bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs px-5 shadow-md shadow-[#94cb3d]/20"
                      >
                        <Save className="h-4 w-4 mr-1.5" />
                        Save General Settings
                      </Button>
                    </div>
                  </form>
                )}

                {/* Tab 2: Security & Access Control */}
                {activeTab === 'security' && (
                  <form onSubmit={handleSaveChanges} className="space-y-6 text-xs font-medium">
                    <div>
                      <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                        <Lock className="h-4 w-4 text-blue-500" />
                        Security & Session Policies
                      </h2>
                      <p className="text-xs text-zinc-500 mt-0.5">Enforce login authentication and password complexity.</p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                          Session Idle Timeout (Minutes)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={1440}
                          value={sessionTimeout}
                          onChange={(e) => setSessionTimeout(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold focus:ring-2 focus:ring-[#94cb3d] focus:outline-none"
                        />
                      </div>

                      <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2.5">
                        <p className="font-bold text-zinc-900 dark:text-zinc-100">Password Complexity Policy</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={reqUppercase}
                              onChange={(e) => setReqUppercase(e.target.checked)}
                              className="h-4 w-4 rounded accent-[#94cb3d]"
                            />
                            <span className="text-xs font-semibold">Require Uppercase</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={reqNumber}
                              onChange={(e) => setReqNumber(e.target.checked)}
                              className="h-4 w-4 rounded accent-[#94cb3d]"
                            />
                            <span className="text-xs font-semibold">Require Numbers</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={reqSpecialChar}
                              onChange={(e) => setReqSpecialChar(e.target.checked)}
                              className="h-4 w-4 rounded accent-[#94cb3d]"
                            />
                            <span className="text-xs font-semibold">Require Special Chars</span>
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                          Two-Factor Authentication (2FA) Enforcement
                        </label>
                        <select
                          value={twoFactorAuth}
                          onChange={(e) => setTwoFactorAuth(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold focus:ring-2 focus:ring-[#94cb3d] focus:outline-none"
                        >
                          <option value="disabled">Disabled</option>
                          <option value="optional">Optional for All Users</option>
                          <option value="required">Required for Administrators & HR</option>
                          <option value="all">Mandatory for All Employees</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
                      <Button
                        type="submit"
                        isLoading={isSaving}
                        className="bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs px-5 shadow-md shadow-[#94cb3d]/20"
                      >
                        <Save className="h-4 w-4 mr-1.5" />
                        Save Security Policies
                      </Button>
                    </div>
                  </form>
                )}

                {/* Tab 3: Notifications & SMTP */}
                {activeTab === 'notifications' && (
                  <form onSubmit={handleSaveChanges} className="space-y-6 text-xs font-medium">
                    <div>
                      <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                        <Bell className="h-4 w-4 text-purple-500" />
                        Email & Gateway Notification Settings
                      </h2>
                      <p className="text-xs text-zinc-500 mt-0.5">Configure system alert events and SMTP server credentials.</p>
                    </div>

                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3">
                        <p className="font-bold text-zinc-900 dark:text-zinc-100">Automated Notification Triggers</p>
                        <div className="space-y-2">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notifyLeave}
                              onChange={(e) => setNotifyLeave(e.target.checked)}
                              className="h-4 w-4 rounded accent-[#94cb3d]"
                            />
                            <span>Send email notifications on Leave Requests & Approvals</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notifyAttendance}
                              onChange={(e) => setNotifyAttendance(e.target.checked)}
                              className="h-4 w-4 rounded accent-[#94cb3d]"
                            />
                            <span>Send email notifications on Late Attendance & GPS Punch Alerts</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notifyPayroll}
                              onChange={(e) => setNotifyPayroll(e.target.checked)}
                              className="h-4 w-4 rounded accent-[#94cb3d]"
                            />
                            <span>Send email notifications on Monthly Payslip Disbursal</span>
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                            SMTP Host Server
                          </label>
                          <input
                            type="text"
                            value={smtpHost}
                            onChange={(e) => setSmtpHost(e.target.value)}
                            placeholder="Enter SMTP host"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono focus:ring-2 focus:ring-[#94cb3d] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                            SMTP Server Port
                          </label>
                          <input
                            type="text"
                            value={smtpPort}
                            onChange={(e) => setSmtpPort(e.target.value)}
                            placeholder="e.g. 587"
                            className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono focus:ring-2 focus:ring-[#94cb3d] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
                      <Button
                        type="submit"
                        isLoading={isSaving}
                        className="bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs px-5 shadow-md shadow-[#94cb3d]/20"
                      >
                        <Save className="h-4 w-4 mr-1.5" />
                        Save Notification Config
                      </Button>
                    </div>
                  </form>
                )}

                {/* Tab 4: 3rd-Party Integrations */}
                {activeTab === 'integrations' && (
                  <div className="space-y-6 text-xs font-medium">
                    <div>
                      <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                        <Server className="h-4 w-4 text-teal-500" />
                        Third-Party API & Webhook Integrations
                      </h2>
                      <p className="text-xs text-zinc-500 mt-0.5">Connect external platforms and biometric attendance machines.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MessageCircle className="h-5 w-5 text-emerald-500" />
                            <h3 className="font-bold text-zinc-900 dark:text-zinc-100">Slack Webhook</h3>
                          </div>
                          <Badge variant="outline">Not Configured</Badge>
                        </div>
                        <p className="text-[11px] text-zinc-500">Post leave requests and check-in announcements directly to Slack channels.</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MessageSquare className="h-5 w-5 text-blue-500" />
                            <h3 className="font-bold text-zinc-900 dark:text-zinc-100">WhatsApp Business API</h3>
                          </div>
                          <Badge variant="outline">Not Configured</Badge>
                        </div>
                        <p className="text-[11px] text-zinc-500">Send WhatsApp payslip alerts and daily biometric attendance updates.</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
