'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import axiosInstance from '@/lib/axiosInstance';
import {
  superadminNavigation,
  hrManagerNavigation,
  accountsNavigation,
  supportNavigation,
  employeeNavigation,
  type NavItem,
} from '@/components/layout/Sidebar/sidebar.config';

interface User {
  _id: string;
  email: string;
  role: string;
  isActive: boolean;
  employeeDetails?: {
    firstName?: string;
    lastName?: string;
    department?: string;
  };
}

interface Page {
  _id: string;
  pageName: string;
  route: string;
  category?: string;
}

interface PermissionRecord {
  _id: string;
  module: string;
  action: string;
  category?: string;
  description?: string;
}

// Extract all pages from navigation
const getAllPagesFromNavigation = (navItems: NavItem[]): Page[] => {
  const pages: Page[] = [];

  const extractPages = (items: NavItem[]) => {
    items.forEach((item) => {
      if (item.children) {
        extractPages(item.children);
      } else {
        pages.push({
          _id: item.href.replace(/:userId/g, ''),
          pageName: item.name,
          route: item.href.replace(/:userId/g, ''),
          category: item.name,
        });
      }
    });
  };

  extractPages(navItems);
  return pages;
};

// Group pages by role
const pagesByRole = {
  superadmin: getAllPagesFromNavigation(superadminNavigation),
  hr_manager: getAllPagesFromNavigation(hrManagerNavigation),
  accounts: getAllPagesFromNavigation(accountsNavigation),
  support: getAllPagesFromNavigation(supportNavigation),
  employee: getAllPagesFromNavigation(employeeNavigation),
};

export default function ManageRolePagesActions() {
  const params = useParams();
  const router = useRouter();
  const targetUserId = params.targetUserId as string;

  const [activeTab, setActiveTab] = useState<'pages' | 'actions' | 'api' | 'special'>('pages');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [allPermissions, setAllPermissions] = useState<PermissionRecord[]>([]);
  const [selectedPages, setSelectedPages] = useState<Set<string>>(new Set());
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [userRes, userPermsRes, allPermsRes] = await Promise.allSettled([
          axiosInstance.get(`/users/${targetUserId}`),
          axiosInstance.get(`/access-control/user-permissions/${targetUserId}`),
          axiosInstance.get('/access-control/permissions/all'),
        ]);

        if (userRes.status === 'fulfilled' && userRes.value.data?.success && userRes.value.data?.data) {
          setUser(userRes.value.data.data);
        } else {
          setUser(null);
        }

        if (userPermsRes.status === 'fulfilled' && userPermsRes.value.data?.success) {
          const pd = userPermsRes.value.data.data || {};
          const routes = Array.isArray(pd.grantedRoutes) ? pd.grantedRoutes : [];
          const permIds = Array.isArray(pd.grantedPermissionIds) ? pd.grantedPermissionIds : [];
          setSelectedPages(new Set(routes));
          setSelectedPermissions(new Set(permIds));
        }

        if (allPermsRes.status === 'fulfilled' && allPermsRes.value.data?.success && Array.isArray(allPermsRes.value.data?.data)) {
          setAllPermissions(allPermsRes.value.data.data);
        } else {
          setAllPermissions([]);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        setUser(null);
        setAllPermissions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [targetUserId]);

  const togglePermissionId = (permId: string, checked: boolean) => {
    const next = new Set(selectedPermissions);
    if (checked) next.add(permId);
    else next.delete(permId);
    setSelectedPermissions(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await axiosInstance.post('/access-control/user-permissions', {
        userId: targetUserId,
        grantedPageIds: Array.from(selectedPages),
        revokedPageIds: [],
        grantedPermissionIds: Array.from(selectedPermissions),
        revokedPermissionIds: [],
      });

      if (response.data?.success) {
        alert('Permissions saved successfully');
        router.back();
      } else {
        alert('Failed to save permissions');
      }
    } catch (error) {
      console.error('Error saving permissions:', error);
      alert('Failed to save permissions');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await axiosInstance.post('/access-control/user-permissions', {
        userId: targetUserId,
        grantedPageIds: [],
        revokedPageIds: [],
        grantedPermissionIds: [],
        revokedPermissionIds: [],
      });
      setSelectedPages(new Set());
      setSelectedPermissions(new Set());
      alert('Permissions reset to role defaults');
    } catch (error) {
      console.error('Error resetting permissions:', error);
      alert('Failed to reset permissions');
    } finally {
      setSaving(false);
    }
  };

  const actionPermissions = allPermissions.filter((p) => !p.category || p.category === 'action');
  const apiPermissions = allPermissions.filter((p) => p.category === 'api');
  const specialPermissions = allPermissions.filter((p) => p.category === 'special');

  const actionsByModule = actionPermissions.reduce<Record<string, PermissionRecord[]>>((acc, perm) => {
    const mod = perm.module || 'General';
    if (!acc[mod]) acc[mod] = [];
    acc[mod].push(perm);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="p-8">
        <div className="flex items-center justify-center h-full">
          <div className="animate-pulse text-zinc-500 dark:text-zinc-400">Loading permissions...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <button
          onClick={() => router.back()}
          className="text-[#94cb3d] hover:text-[#7ab52f] mb-4 inline-flex items-center gap-2"
        >
          ← Back to Access Control
        </button>
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          Manage Role Pages & Actions
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Manage pages, actions, and permissions for{' '}
          {user?.employeeDetails?.firstName && user?.employeeDetails?.lastName
            ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName}`
            : user?.email || 'this user'}
        </p>
      </div>

      {/* User Info */}
      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6 mb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-zinc-600 dark:text-zinc-400">Name:</span>
            <span className="ml-2 text-zinc-900 dark:text-zinc-50 font-medium">
              {user?.employeeDetails?.firstName && user?.employeeDetails?.lastName
                ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName}`
                : 'N/A'}
            </span>
          </div>
          <div>
            <span className="text-zinc-600 dark:text-zinc-400">Role:</span>
            <span className="ml-2 text-zinc-900 dark:text-zinc-50 font-medium">{user?.role || 'N/A'}</span>
          </div>
          <div>
            <span className="text-zinc-600 dark:text-zinc-400">Department:</span>
            <span className="ml-2 text-zinc-900 dark:text-zinc-50 font-medium">
              {user?.employeeDetails?.department || 'N/A'}
            </span>
          </div>
          <div>
            <span className="text-zinc-600 dark:text-zinc-400">Email:</span>
            <span className="ml-2 text-zinc-900 dark:text-zinc-50 font-medium">{user?.email || 'N/A'}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <div className="border-b border-zinc-200 dark:border-zinc-700">
          <nav className="flex gap-4 px-6">
            {[
              { id: 'pages' as const, label: 'Pages' },
              { id: 'actions' as const, label: 'Actions' },
              { id: 'api' as const, label: 'API Access' },
              { id: 'special' as const, label: 'Special Permissions' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-[#94cb3d] text-[#94cb3d]'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'pages' && (
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Page Access</h3>
              <div className="space-y-6">
                {Object.entries(pagesByRole).map(([role, pages]) => (
                  <div key={role}>
                    <h4 className="text-sm font-medium text-zinc-900 dark:text-zinc-50 mb-3 capitalize">
                      {role.replace('_', ' ')}
                    </h4>
                    <div className="space-y-2 pl-4">
                      {pages.map((page) => (
                        <label
                          key={page._id}
                          className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-900 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={selectedPages.has(page._id)}
                            onChange={(e) => {
                              const newSelected = new Set(selectedPages);
                              if (e.target.checked) {
                                newSelected.add(page._id);
                              } else {
                                newSelected.delete(page._id);
                              }
                              setSelectedPages(newSelected);
                            }}
                            className="w-4 h-4 text-[#94cb3d] border-zinc-300 rounded focus:ring-[#94cb3d]"
                          />
                          <div>
                            <p className="font-medium text-zinc-900 dark:text-zinc-50">{page.pageName}</p>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">{page.route}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'actions' && (
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Actions Access</h3>
              {Object.keys(actionsByModule).length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400 py-8 text-center">
                  No action permissions configured in database
                </p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(actionsByModule).map(([module, perms]) => (
                    <div key={module} className="border border-zinc-200 dark:border-zinc-700 rounded-lg p-4">
                      <h4 className="font-medium text-zinc-900 dark:text-zinc-50 mb-3">{module}</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 text-sm">
                        {perms.map((perm) => (
                          <label key={perm._id} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedPermissions.has(perm._id)}
                              onChange={(e) => togglePermissionId(perm._id, e.target.checked)}
                              className="w-4 h-4 text-[#94cb3d] border-zinc-300 rounded focus:ring-[#94cb3d]"
                            />
                            <span className="text-zinc-700 dark:text-zinc-300">{perm.action}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'api' && (
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">API Access</h3>
              {apiPermissions.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400 py-8 text-center">
                  No API permissions configured in database
                </p>
              ) : (
                <div className="space-y-2">
                  {apiPermissions.map((perm) => (
                    <label
                      key={perm._id}
                      className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-900 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPermissions.has(perm._id)}
                        onChange={(e) => togglePermissionId(perm._id, e.target.checked)}
                        className="w-4 h-4 text-[#94cb3d] border-zinc-300 rounded focus:ring-[#94cb3d]"
                      />
                      <code className="text-sm text-zinc-900 dark:text-zinc-50">
                        {perm.module} {perm.action}
                      </code>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'special' && (
            <div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Special Permissions</h3>
              {specialPermissions.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400 py-8 text-center">
                  No special permissions configured in database
                </p>
              ) : (
                <div className="space-y-2">
                  {specialPermissions.map((perm) => (
                    <label
                      key={perm._id}
                      className="flex items-center gap-3 p-3 bg-zinc-50 dark:bg-zinc-900 rounded-lg cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPermissions.has(perm._id)}
                        onChange={(e) => togglePermissionId(perm._id, e.target.checked)}
                        className="w-4 h-4 text-[#94cb3d] border-zinc-300 rounded focus:ring-[#94cb3d]"
                      />
                      <span className="text-sm text-zinc-900 dark:text-zinc-50">
                        {perm.description || `${perm.module}: ${perm.action}`}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-zinc-200 dark:border-zinc-700 p-6 flex gap-3 justify-end">
          <button
            onClick={handleReset}
            disabled={saving}
            className="px-4 py-2 bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-md hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors disabled:opacity-50"
          >
            Reset to Role Default
          </button>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-md hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
