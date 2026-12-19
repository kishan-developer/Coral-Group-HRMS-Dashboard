'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, UserCheck, Save } from 'lucide-react';
import {
  type Permission,
  type ManagerPermissionConfig,
  getAllPermissions,
  getPermissionLabel,
} from '@/lib/permissions';
import Button from '@/components/ui/Button/Button';
import Card from '@/components/ui/Card/Card';
import Alert from '@/components/ui/Alerts/Alert';
import axiosInstance from '@/lib/axiosInstance';

interface Manager {
  id: string;
  name: string;
  email: string;
  department: string;
  role?: string;
}

const allPermissions = getAllPermissions();

export default function PermissionsPage() {
  const [managers, setManagers] = useState<Manager[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedManager, setSelectedManager] = useState<string>('');
  const [configs, setConfigs] = useState<ManagerPermissionConfig[]>([]);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchManagers = async () => {
      try {
        setLoading(true);
        const { data } = await axiosInstance.get('/users', { params: { limit: 100 } });
        const users = Array.isArray(data?.data?.users)
          ? data.data.users
          : Array.isArray(data?.data)
            ? data.data
            : [];
        const mapped: Manager[] = users
          .filter((u: any) => u.role === 'hr_manager' || u.role === 'superadmin' || u.role === 'accounts')
          .map((u: any) => ({
            id: u._id || u.id || '',
            name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.displayName || u.email || 'Unknown',
            email: u.email || '',
            department: typeof u.department === 'object' ? u.department?.name || 'Unassigned' : u.department || u.role || 'Unassigned',
            role: u.role,
          }));
        setManagers(mapped);
      } catch (err) {
        console.error('Error fetching managers:', err);
        setManagers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchManagers();
  }, []);

  const loadUserPermissions = async (userId: string) => {
    try {
      const { data } = await axiosInstance.get(`/access-control/user-permissions/${userId}`);
      const permIds: string[] = Array.isArray(data?.data?.permissionIds) ? data.data.permissionIds : [];
      const validPerms = permIds.filter((p): p is Permission => allPermissions.includes(p as Permission));
      setConfigs((prev) => {
        const next = [...prev];
        const idx = next.findIndex((c) => c.managerId === userId);
        const permsToSet = validPerms.length > 0 ? validPerms : [...allPermissions];
        if (idx >= 0) {
          next[idx] = { managerId: userId, permissions: permsToSet };
        } else {
          next.push({ managerId: userId, permissions: permsToSet });
        }
        return next;
      });
    } catch (err) {
      console.error('Error fetching user permissions:', err);
    }
  };

  const handleSelectManager = (managerId: string) => {
    setSelectedManager(managerId);
    setSaved(false);
    setError(null);
    loadUserPermissions(managerId);
  };

  const activeConfig = configs.find((c) => c.managerId === selectedManager);

  const isAllowed = (permission: Permission) => {
    if (!activeConfig) return true;
    return activeConfig.permissions.includes(permission);
  };

  const togglePermission = (permission: Permission) => {
    if (!selectedManager) return;
    setConfigs((prev) => {
      const next = [...prev];
      const idx = next.findIndex((c) => c.managerId === selectedManager);
      if (idx >= 0) {
        const perms = next[idx].permissions.includes(permission)
          ? next[idx].permissions.filter((p) => p !== permission)
          : [...next[idx].permissions, permission];
        next[idx] = { managerId: selectedManager, permissions: perms };
      } else {
        const perms = allPermissions.filter((p) => p !== permission);
        next.push({ managerId: selectedManager, permissions: perms });
      }
      return next;
    });
    setSaved(false);
  };

  const handleSave = async () => {
    if (!selectedManager) return;
    const cfg = configs.find((c) => c.managerId === selectedManager);
    const granted = cfg ? cfg.permissions : allPermissions;
    const revoked = allPermissions.filter((p) => !granted.includes(p));

    try {
      setSaving(true);
      setError(null);
      await axiosInstance.post('/access-control/user-permissions', {
        userId: selectedManager,
        grantedPermissionIds: granted,
        revokedPermissionIds: revoked,
        grantedPageIds: granted.map((p) => `/dashboard/manager/${p}`),
        revokedPageIds: revoked.map((p) => `/dashboard/manager/${p}`),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('Error saving permissions:', err);
      setError('Failed to save permissions. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const allowAll = () => {
    if (!selectedManager) return;
    setConfigs((prev) => {
      const next = [...prev];
      const idx = next.findIndex((c) => c.managerId === selectedManager);
      if (idx >= 0) {
        next[idx] = { managerId: selectedManager, permissions: [...allPermissions] };
      } else {
        next.push({ managerId: selectedManager, permissions: [...allPermissions] });
      }
      return next;
    });
    setSaved(false);
  };

  const denyAll = () => {
    if (!selectedManager) return;
    setConfigs((prev) => {
      const next = [...prev];
      const idx = next.findIndex((c) => c.managerId === selectedManager);
      if (idx >= 0) {
        next[idx] = { managerId: selectedManager, permissions: [] };
      } else {
        next.push({ managerId: selectedManager, permissions: [] });
      }
      return next;
    });
    setSaved(false);
  };

  const activeManager = managers.find((m) => m.id === selectedManager);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Manager Permissions</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          Control which pages and features each manager can access.
        </p>
      </div>

      {saved && (
        <Alert type="success" message="Permissions saved successfully. The manager will see only allowed modules on next login." dismissible />
      )}
      {error && (
        <Alert type="error" message={error} dismissible />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Manager List */}
        <Card className="lg:col-span-1 p-5">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#94cb3d]" />
            Select Manager
          </h2>
          {loading ? (
            <div className="py-8 text-center text-sm text-zinc-500">Loading managers...</div>
          ) : managers.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-500">No managers found.</div>
          ) : (
            <div className="space-y-2">
              {managers.map((m) => {
                const cfg = configs.find((c) => c.managerId === m.id);
                const allowedCount = cfg ? cfg.permissions.length : allPermissions.length;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectManager(m.id)}
                    className={`w-full text-left rounded-lg border px-4 py-3 transition-colors ${
                      selectedManager === m.id
                        ? 'border-[#94cb3d] bg-[#94cb3d]/5 dark:bg-[#94cb3d]/10'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{m.name}</p>
                      <span className="text-[10px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-500 px-1.5 py-0.5 rounded">
                        {allowedCount}/{allPermissions.length}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">{m.email}</p>
                    <p className="text-xs text-zinc-400 mt-0.5">{m.department}</p>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Permission Toggles */}
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#94cb3d]" />
              Module Access
            </h2>
            {selectedManager && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={allowAll}
                  className="text-xs font-medium text-[#94cb3d] hover:underline"
                >
                  Allow All
                </button>
                <span className="text-zinc-300">|</span>
                <button
                  type="button"
                  onClick={denyAll}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Deny All
                </button>
              </div>
            )}
          </div>

          {!selectedManager ? (
            <div className="text-center py-12 text-sm text-zinc-500">
              Select a manager from the left panel to configure permissions.
            </div>
          ) : (
            <>
              <div className="mb-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                  {activeManager?.name}
                </p>
                <p className="text-xs text-zinc-500">
                  {activeManager?.department}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {allPermissions.map((perm) => (
                  <label
                    key={perm}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 cursor-pointer transition-colors ${
                      isAllowed(perm)
                        ? 'border-[#94cb3d]/30 bg-[#94cb3d]/5 dark:bg-[#94cb3d]/10'
                        : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                        {getPermissionLabel(perm)}
                      </p>
                      <p className="text-xs text-zinc-500">/dashboard/manager/{perm}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isAllowed(perm)}
                      onChange={() => togglePermission(perm)}
                      className="h-5 w-5 rounded border-zinc-300 text-[#94cb3d] focus:ring-[#94cb3d]/50 cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              <div className="mt-6 flex justify-end">
                <Button variant="primary" size="md" onClick={handleSave} disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Permissions'}
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
