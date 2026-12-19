'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  KeyRound,
  Save,
  Settings,
  ShieldCheck,
  UserCircle,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';
import { validatePassword } from '@/lib/passwordRules';
import PasswordRulesChecklist from '@/components/common/PasswordRulesChecklist';

export default function EmployeeSettingsPage() {
  const params = useParams();
  const userId = params.userId as string;

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [prefs, setPrefs] = useState({
    emailNotifications: true,
    attendanceReminders: true,
    leaveUpdates: true,
    payslipAlerts: true,
  });
  const [loadingPrefs, setLoadingPrefs] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    let active = true;
    const loadPrefs = async () => {
      if (!userId) return;
      setLoadingPrefs(true);
      try {
        const res = await axiosInstance.get(`/users/${userId}/notification-preferences`);
        if (active && res.data?.success && res.data?.data) {
          setPrefs({
            emailNotifications: Boolean(res.data.data.emailNotifications),
            attendanceReminders: Boolean(res.data.data.attendanceReminders),
            leaveUpdates: Boolean(res.data.data.leaveUpdates),
            payslipAlerts: Boolean(res.data.data.payslipAlerts),
          });
        }
      } catch (err) {
        console.error('Failed to load notification preferences:', err);
      } finally {
        if (active) setLoadingPrefs(false);
      }
    };
    loadPrefs();
    return () => {
      active = false;
    };
  }, [userId]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwords.currentPassword || !passwords.newPassword) {
      showToast('Please fill in your current and new password.', 'error');
      return;
    }
    const pwCheck = validatePassword(passwords.newPassword, passwords.confirmPassword);
    if (!pwCheck.isValid) {
      showToast(pwCheck.errors[0], 'error');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await axiosInstance.post('/auth/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      if (res.data?.success) {
        showToast(res.data.message || 'Password updated successfully!', 'success');
        setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        showToast(res.data?.message || 'Failed to update password', 'error');
      }
    } catch (err: any) {
      showToast(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Failed to change password',
        'error'
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSavePreferences = async () => {
    setSavingPrefs(true);
    try {
      const res = await axiosInstance.put(`/users/${userId}/notification-preferences`, prefs);
      if (res.data?.success && res.data?.data) {
        setPrefs({
          emailNotifications: Boolean(res.data.data.emailNotifications),
          attendanceReminders: Boolean(res.data.data.attendanceReminders),
          leaveUpdates: Boolean(res.data.data.leaveUpdates),
          payslipAlerts: Boolean(res.data.data.payslipAlerts),
        });
        showToast(res.data.message || 'Notification preferences saved!', 'success');
      } else {
        showToast(res.data?.message || 'Failed to save notification preferences', 'error');
      }
    } catch (err: any) {
      showToast(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Failed to save notification preferences',
        'error'
      );
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 font-sans">
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-sm shadow-lg text-white text-xs flex items-center gap-2 max-w-md ${
            toast.type === 'success' ? 'bg-[#94cb3d]' : 'bg-red-600'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-sm border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <Settings className="h-5 w-5 text-[#94cb3d]" />
            Account Settings
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Manage your account security, password, and notification preferences
          </p>
        </div>
        <Link href={`/dashboard/employee/${userId}/profile`}>
          <Button variant="outline" size="sm" className="text-xs">
            <UserCircle className="h-4 w-4 mr-1.5" />
            View My Profile
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Security / Change Password */}
        <Card className="rounded-sm border-zinc-200 dark:border-zinc-800">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <ShieldCheck className="h-4 w-4 text-[#94cb3d]" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Change Password
              </h2>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-3.5">
              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={passwords.currentPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, currentPassword: e.target.value })
                  }
                  placeholder="Enter current password"
                  className="w-full px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={passwords.newPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, newPassword: e.target.value })
                  }
                  placeholder="Enter new strong password"
                  className="w-full px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={passwords.confirmPassword}
                  onChange={(e) =>
                    setPasswords({ ...passwords, confirmPassword: e.target.value })
                  }
                  placeholder="Re-enter new password"
                  className="w-full px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <PasswordRulesChecklist
                password={passwords.newPassword}
                confirmPassword={passwords.confirmPassword}
                compact
              />

              <div className="pt-2 flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingPassword}
                  className="bg-[#94cb3d] hover:bg-[#82b632] text-white text-xs"
                >
                  <KeyRound className="h-3.5 w-3.5 mr-1.5" />
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Notification Preferences */}
        <Card className="rounded-sm border-zinc-200 dark:border-zinc-800">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <Bell className="h-4 w-4 text-[#94cb3d]" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                Notification Preferences
              </h2>
            </div>

            <div className="space-y-3">
              {loadingPrefs ? (
                <div className="py-8 text-center text-xs text-zinc-500">
                  Loading notification preferences...
                </div>
              ) : (
                [
                  {
                    key: 'emailNotifications' as const,
                    label: 'Email Notifications',
                    desc: 'Receive important HR announcements and updates via email',
                  },
                  {
                    key: 'attendanceReminders' as const,
                    label: 'Attendance Punch Reminders',
                    desc: 'Daily check-in and check-out reminders during office hours',
                  },
                  {
                    key: 'leaveUpdates' as const,
                    label: 'Leave Approval Updates',
                    desc: 'Get notified when your leave requests are approved or updated',
                  },
                  {
                    key: 'payslipAlerts' as const,
                    label: 'Payslip Release Alerts',
                    desc: 'Receive alerts when monthly payslips are generated',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-start justify-between gap-3 p-3 rounded-sm border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/50 cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={prefs[item.key]}
                      onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                      className="mt-1 h-4 w-4 accent-[#94cb3d] cursor-pointer"
                    />
                  </label>
                ))
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                type="button"
                size="sm"
                onClick={handleSavePreferences}
                disabled={savingPrefs || loadingPrefs}
                className="bg-[#94cb3d] hover:bg-[#82b632] text-white text-xs"
              >
                <Save className="h-3.5 w-3.5 mr-1.5" />
                {savingPrefs ? 'Saving...' : 'Save Preferences'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
