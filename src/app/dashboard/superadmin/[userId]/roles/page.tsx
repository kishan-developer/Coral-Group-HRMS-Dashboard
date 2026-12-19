'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Plus,
  Users,
  Search,
  X,
  Sliders,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import axiosInstance from '@/lib/axiosInstance';

export interface ModulePermission {
  module: string;
  key: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
  canExport: boolean;
}

export interface SystemRole {
  id: string;
  name: string;
  code: string;
  description: string;
  userCount: number;
  isSystem: boolean;
  rawPermissions: string[];
  permissions: ModulePermission[];
}

const MODULE_DEFINITIONS = [
  { key: 'employee', label: 'Employees Directory' },
  { key: 'leave', label: 'Leave Management' },
  { key: 'attendance', label: 'Attendance & Shifts' },
  { key: 'payroll', label: 'Indian Payroll & Taxes' },
  { key: 'approval', label: 'Approvals Command Center' },
  { key: 'asset', label: 'Asset Inventory' },
  { key: 'settings', label: 'Company Settings' },
  { key: 'report', label: 'Workforce Analytics & Reports' },
];

const ACTION_MAP = {
  canView: 'read',
  canCreate: 'create',
  canEdit: 'update',
  canDelete: 'delete',
  canApprove: 'approve',
  canExport: 'export',
} as const;

function buildModulePermissions(rawPerms: string[]): ModulePermission[] {
  const set = new Set(rawPerms.map((p) => String(p).toLowerCase()));
  const hasWildcard = set.has('*') || set.has('all');

  return MODULE_DEFINITIONS.map((m) => ({
    module: m.label,
    key: m.key,
    canView: hasWildcard || set.has(`${m.key}:read`) || set.has(`view_${m.key}`) || set.has(`read_${m.key}`),
    canCreate: hasWildcard || set.has(`${m.key}:create`) || set.has(`${m.key}:write`) || set.has(`create_${m.key}`),
    canEdit: hasWildcard || set.has(`${m.key}:update`) || set.has(`${m.key}:write`) || set.has(`update_${m.key}`),
    canDelete: hasWildcard || set.has(`${m.key}:delete`) || set.has(`delete_${m.key}`),
    canApprove: hasWildcard || set.has(`${m.key}:approve`) || set.has(`approve_${m.key}`),
    canExport: hasWildcard || set.has(`${m.key}:export`) || set.has(`export_${m.key}`),
  }));
}

function serializeModulePermissions(perms: ModulePermission[]): string[] {
  const out: string[] = [];
  perms.forEach((p) => {
    (Object.keys(ACTION_MAP) as (keyof typeof ACTION_MAP)[]).forEach((field) => {
      if (p[field]) {
        out.push(`${p.key}:${ACTION_MAP[field]}`);
      }
    });
  });
  return out;
}

export default function RolesManagementPage() {
  const [roles, setRoles] = useState<SystemRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'cards' | 'matrix'>('cards');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editRoleModalOpen, setEditRoleModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<SystemRole | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleCode, setNewRoleCode] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesWithCountsRes, rolesListRes] = await Promise.allSettled([
        axiosInstance.get('/access-control/ui/roles-with-counts'),
        axiosInstance.get('/roles', { params: { limit: 100 } }),
      ]);

      let rawRoles: any[] = [];
      if (
        rolesWithCountsRes.status === 'fulfilled' &&
        rolesWithCountsRes.value.data?.success &&
        Array.isArray(rolesWithCountsRes.value.data?.data)
      ) {
        rawRoles = rolesWithCountsRes.value.data.data;
      } else if (
        rolesListRes.status === 'fulfilled' &&
        rolesListRes.value.data?.success &&
        Array.isArray(rolesListRes.value.data?.data?.roles)
      ) {
        rawRoles = rolesListRes.value.data.data.roles;
      }

      const mapped: SystemRole[] = rawRoles.map((r: any) => {
        const rawPerms = Array.isArray(r.permissions) ? r.permissions : [];
        return {
          id: String(r._id || r.id),
          name: r.name || r.code || 'Unnamed Role',
          code: r.code || '',
          description: r.description || '',
          userCount: Number(r.userCount || 0),
          isSystem: Boolean(r.isSystemRole ?? r.isSystem),
          rawPermissions: rawPerms,
          permissions: buildModulePermissions(rawPerms),
        };
      });

      setRoles(mapped);
    } catch (error) {
      console.error('Error fetching roles:', error);
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim() || !newRoleCode.trim()) return;
    setSaving(true);
    try {
      const defaultPermissions = MODULE_DEFINITIONS.map((m) => `${m.key}:read`);
      const res = await axiosInstance.post('/roles', {
        name: newRoleName.trim(),
        code: newRoleCode.trim().toLowerCase().replace(/\s+/g, '_'),
        description: newRoleDesc.trim() || undefined,
        permissions: defaultPermissions,
      });

      if (res.data?.success) {
        setCreateModalOpen(false);
        setNewRoleName('');
        setNewRoleCode('');
        setNewRoleDesc('');
        showToast('Custom Role created successfully!', 'success');
        await fetchRoles();
      } else {
        showToast(res.data?.error?.message || 'Failed to create role', 'error');
      }
    } catch (error: any) {
      showToast(
        error?.response?.data?.error?.message ||
          error?.response?.data?.message ||
          'Failed to create role',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePermission = async (
    roleId: string,
    moduleName: string,
    field: 'canView' | 'canCreate' | 'canEdit' | 'canDelete' | 'canApprove' | 'canExport'
  ) => {
    const targetRole = roles.find((r) => r.id === roleId);
    if (!targetRole) return;
    if (targetRole.isSystem && targetRole.code === 'superadmin') return;

    const updatedPermissions = targetRole.permissions.map((p) => {
      if (p.module !== moduleName) return p;
      return { ...p, [field]: !p[field] };
    });

    const serialized = serializeModulePermissions(updatedPermissions);

    try {
      await axiosInstance.patch(`/roles/${roleId}/permissions`, {
        permissions: serialized,
      });

      const updatedRole: SystemRole = {
        ...targetRole,
        rawPermissions: serialized,
        permissions: updatedPermissions,
      };

      setRoles((prev) => prev.map((r) => (r.id === roleId ? updatedRole : r)));
      if (selectedRole?.id === roleId) {
        setSelectedRole(updatedRole);
      }
      showToast('Permission matrix updated!', 'success');
    } catch (error: any) {
      showToast(
        error?.response?.data?.error?.message || 'Failed to update role permissions',
        'error'
      );
    }
  };

  const filteredRoles = roles.filter(
    (r) =>
      r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-[#94cb3d]' : 'bg-red-600'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight">
              Roles & Granular Permissions Command Center
            </h1>
            <Badge variant="brand">{roles.length} System & Custom Roles</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Configure system roles, custom enterprise designations, and granular View/Create/Edit/Delete/Approve rights per module.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchRoles}
            disabled={loading}
            className="rounded-lg text-xs font-medium"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            onClick={() => setCreateModalOpen(true)}
            className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Create Custom Role
          </Button>
        </div>
      </div>

      {/* View Switcher & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <Input
            type="text"
            placeholder="Search role name, code, or description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 rounded-lg text-xs font-medium"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={() => setActiveTab('cards')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'cards'
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            Role Cards View
          </button>
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === 'matrix'
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            Permission Matrix Grid
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs font-medium text-zinc-500">
          Loading roles from database...
        </div>
      ) : filteredRoles.length === 0 ? (
        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="py-16 text-center">
            <ShieldCheck className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
            <p className="text-sm font-medium text-zinc-500">No roles found</p>
          </CardContent>
        </Card>
      ) : activeTab === 'cards' ? (
        /* Role Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRoles.map((role) => (
            <Card key={role.id} className="rounded-xl hover:shadow-md transition-all border-zinc-200/80 dark:border-zinc-800">
              <CardHeader className="pb-3 border-b border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-lg bg-[#94cb3d]/15 border border-[#94cb3d]/30 text-[#94cb3d] flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <CardTitle className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {role.name}
                      </CardTitle>
                      <span className="text-[10px] font-mono text-zinc-500">code: {role.code}</span>
                    </div>
                  </div>

                  {role.isSystem ? (
                    <Badge variant="secondary" className="text-[10px] uppercase font-bold">
                      System Locked
                    </Badge>
                  ) : (
                    <Badge variant="brand" className="text-[10px] uppercase font-bold">
                      Custom Role
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-3 space-y-4">
                <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                  {role.description || 'No description provided'}
                </p>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <span className="flex items-center gap-1.5 text-zinc-500">
                    <Users className="h-3.5 w-3.5 text-[#94cb3d]" />
                    <strong className="text-zinc-900 dark:text-zinc-100">{role.userCount}</strong> Assigned Users
                  </span>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedRole(role);
                      setEditRoleModalOpen(true);
                    }}
                    className="h-8 rounded-lg text-xs font-medium border-zinc-200 dark:border-zinc-800"
                  >
                    <Sliders className="h-3.5 w-3.5 mr-1 text-[#94cb3d]" />
                    Edit Rights
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* Permission Matrix Grid View */
        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left font-medium">
                <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5 text-xs font-medium text-zinc-500 uppercase">HRMS Module</th>
                    {filteredRoles.map((r) => (
                      <th key={r.id} className="px-4 py-3.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 uppercase text-center">
                        {r.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {MODULE_DEFINITIONS.map((mod) => (
                    <tr key={mod.key} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                      <td className="px-4 py-3.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {mod.label}
                      </td>
                      {filteredRoles.map((role) => {
                        const perm = role.permissions.find((p) => p.module === mod.label);
                        return (
                          <td key={role.id} className="px-4 py-3.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => togglePermission(role.id, mod.label, 'canView')}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  perm?.canView ? 'bg-emerald-500/15 text-emerald-600' : 'bg-zinc-100 text-zinc-400'
                                }`}
                                title="View Right"
                              >
                                View
                              </button>
                              <button
                                onClick={() => togglePermission(role.id, mod.label, 'canCreate')}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  perm?.canCreate ? 'bg-blue-500/15 text-blue-600' : 'bg-zinc-100 text-zinc-400'
                                }`}
                                title="Create Right"
                              >
                                Create
                              </button>
                              <button
                                onClick={() => togglePermission(role.id, mod.label, 'canEdit')}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  perm?.canEdit ? 'bg-amber-500/15 text-amber-600' : 'bg-zinc-100 text-zinc-400'
                                }`}
                                title="Edit Right"
                              >
                                Edit
                              </button>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Create Custom Role Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Create New Custom Role</h2>
              <button onClick={() => setCreateModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateRole} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Role Title Name *
                </label>
                <Input
                  required
                  placeholder="e.g. Regional HR Manager, Payroll Officer"
                  value={newRoleName}
                  onChange={(e) => setNewRoleName(e.target.value)}
                  className="rounded-lg text-xs font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  System Code Identifier *
                </label>
                <Input
                  required
                  placeholder="e.g. regional_hr_lead"
                  value={newRoleCode}
                  onChange={(e) => setNewRoleCode(e.target.value)}
                  className="rounded-lg text-xs font-medium font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Role Description & Scope
                </label>
                <Input
                  placeholder="Operational scope for this custom role..."
                  value={newRoleDesc}
                  onChange={(e) => setNewRoleDesc(e.target.value)}
                  className="rounded-lg text-xs font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setCreateModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={saving} className="bg-[#94cb3d] text-white hover:bg-[#82b632]">
                  {saving ? 'Creating...' : 'Create Role'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Granular Rights Modal */}
      {editRoleModalOpen && selectedRole && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 max-w-2xl w-full shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div>
                <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  Edit Rights: {selectedRole.name} ({selectedRole.code})
                </h2>
                <p className="text-[11px] text-zinc-500">Configure View, Create, Edit, Delete, Approve, Export permissions per module.</p>
              </div>
              <button onClick={() => setEditRoleModalOpen(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {selectedRole.permissions.map((p) => (
                <div key={p.module} className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-lg border border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{p.module}</span>
                  <div className="flex items-center gap-1.5">
                    {(['canView', 'canCreate', 'canEdit', 'canDelete', 'canApprove', 'canExport'] as const).map((field) => {
                      const labels = {
                        canView: 'View',
                        canCreate: 'Create',
                        canEdit: 'Edit',
                        canDelete: 'Delete',
                        canApprove: 'Approve',
                        canExport: 'Export',
                      };
                      return (
                        <button
                          key={field}
                          onClick={() => togglePermission(selectedRole.id, p.module, field)}
                          className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                            p[field]
                              ? 'bg-[#94cb3d] text-white shadow-xs'
                              : 'bg-white dark:bg-zinc-900 text-zinc-400 border border-zinc-200 dark:border-zinc-700'
                          }`}
                        >
                          {labels[field]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <Button size="sm" className="bg-[#94cb3d] text-white" onClick={() => setEditRoleModalOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
