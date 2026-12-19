'use client';

import { useState, useEffect, useCallback } from 'react';
import { Building2, User, MapPin, Clock, Calendar, FileText, Plus, RefreshCw, X } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface DepartmentItem {
  _id: string;
  name: string;
  code?: string;
  description?: string;
}

interface LocationItem {
  id: string;
  name: string;
  address: string;
  siteType?: string;
}

interface ShiftItem {
  _id: string;
  name: string;
  startTime: string;
  endTime: string;
}

interface LeaveTypeItem {
  _id: string;
  name: string;
  code?: string;
  maxDays?: number;
  description?: string;
}

interface HolidayItem {
  _id: string;
  name: string;
  date: string;
  type?: string;
}

export default function MasterDataPage() {
  const [activeTab, setActiveTab] = useState('departments');
  const [loading, setLoading] = useState(true);

  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [designations, setDesignations] = useState<string[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [shifts, setShifts] = useState<ShiftItem[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeItem[]>([]);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);

  // Quick Add Department modal
  const [showAddDept, setShowAddDept] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptDesc, setNewDeptDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const tabs = [
    { id: 'departments', name: 'Departments', icon: Building2 },
    { id: 'designations', name: 'Designations', icon: User },
    { id: 'locations', name: 'Locations', icon: MapPin },
    { id: 'shift-types', name: 'Shift Types', icon: Clock },
    { id: 'leave-types', name: 'Leave Types', icon: Calendar },
    { id: 'holiday-calendar', name: 'Holiday Calendar', icon: FileText },
  ];

  const fetchAllMasterData = useCallback(async () => {
    setLoading(true);
    try {
      const [deptRes, empRes, locRes, shiftRes, leaveTypeRes, holidayRes] = await Promise.allSettled([
        axiosInstance.get('/departments'),
        axiosInstance.get('/employees'),
        axiosInstance.get('/mobile/allowed-locations', { params: { includeInactive: 'true' } }),
        axiosInstance.get('/shifts'),
        axiosInstance.get('/leaves/types'),
        axiosInstance.get('/leaves/holidays'),
      ]);

      if (deptRes.status === 'fulfilled' && Array.isArray(deptRes.value.data?.data)) {
        setDepartments(deptRes.value.data.data);
      } else {
        setDepartments([]);
      }

      if (empRes.status === 'fulfilled' && Array.isArray(empRes.value.data?.data)) {
        const uniqueDesigs = Array.from(
          new Set<string>(
            empRes.value.data.data
              .map((e: any) => (e.designation ? String(e.designation).trim() : ''))
              .filter(Boolean)
          )
        );
        setDesignations(uniqueDesigs);
      } else {
        setDesignations([]);
      }

      if (locRes.status === 'fulfilled' && Array.isArray(locRes.value.data?.data)) {
        setLocations(locRes.value.data.data);
      } else {
        setLocations([]);
      }

      if (shiftRes.status === 'fulfilled' && Array.isArray(shiftRes.value.data?.data)) {
        setShifts(shiftRes.value.data.data);
      } else {
        setShifts([]);
      }

      if (leaveTypeRes.status === 'fulfilled' && Array.isArray(leaveTypeRes.value.data?.data)) {
        setLeaveTypes(leaveTypeRes.value.data.data);
      } else {
        setLeaveTypes([]);
      }

      if (holidayRes.status === 'fulfilled' && Array.isArray(holidayRes.value.data?.data)) {
        setHolidays(holidayRes.value.data.data);
      } else {
        setHolidays([]);
      }
    } catch (error) {
      console.error('Error loading master data:', error);
      setDepartments([]);
      setDesignations([]);
      setLocations([]);
      setShifts([]);
      setLeaveTypes([]);
      setHolidays([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllMasterData();
  }, [fetchAllMasterData]);

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setSaving(true);
    try {
      await axiosInstance.post('/departments', {
        name: newDeptName.trim(),
        description: newDeptDesc.trim() || undefined,
      });
      setNewDeptName('');
      setNewDeptDesc('');
      setShowAddDept(false);
      await fetchAllMasterData();
    } catch (err) {
      console.error('Error creating department:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Master Data</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">Configure global master data across the platform</p>
        </div>
        <button
          onClick={fetchAllMasterData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-64 bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="text-sm font-medium">{tab.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex-1 bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
          {loading ? (
            <div className="py-16 text-center text-sm text-zinc-500">Loading master data...</div>
          ) : (
            <>
              {activeTab === 'departments' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Departments</h2>
                    <button
                      onClick={() => setShowAddDept(true)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 transition-colors"
                    >
                      <Plus className="h-3 w-3" />
                      Add Department
                    </button>
                  </div>
                  {departments.length === 0 ? (
                    <div className="py-12 text-center text-sm text-zinc-500">No departments found</div>
                  ) : (
                    <div className="space-y-3">
                      {departments.map((dept) => (
                        <div key={dept._id} className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg">
                          <div>
                            <div className="flex items-center gap-3">
                              <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{dept.name}</h3>
                              {dept.code && (
                                <span className="text-xs px-2 py-0.5 bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-400 rounded-full">
                                  {dept.code}
                                </span>
                              )}
                            </div>
                            {dept.description && (
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{dept.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'designations' && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Designations</h2>
                  {designations.length === 0 ? (
                    <div className="py-12 text-center text-sm text-zinc-500">No designations found</div>
                  ) : (
                    <div className="space-y-3">
                      {designations.map((desig) => (
                        <div key={desig} className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg">
                          <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{desig}</h3>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'locations' && (
                <div className="space-y-6">
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Locations</h2>
                  {locations.length === 0 ? (
                    <div className="py-12 text-center text-sm text-zinc-500">No locations found</div>
                  ) : (
                    <div className="space-y-3">
                      {locations.map((loc) => (
                        <div key={loc.id} className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg">
                          <div>
                            <div className="flex items-center gap-3">
                              <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{loc.name}</h3>
                              {loc.siteType && (
                                <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full">
                                  {loc.siteType}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{loc.address}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'shift-types' && (
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Shift Types</h2>
                  {shifts.length === 0 ? (
                    <div className="py-12 text-center text-sm text-zinc-500">No shifts configured</div>
                  ) : (
                    <div className="space-y-3">
                      {shifts.map((shift) => (
                        <div key={shift._id} className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg">
                          <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{shift.name}</h3>
                          <span className="text-xs font-mono text-zinc-500">
                            {shift.startTime} – {shift.endTime}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'leave-types' && (
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Leave Types</h2>
                  {leaveTypes.length === 0 ? (
                    <div className="py-12 text-center text-sm text-zinc-500">No leave types configured</div>
                  ) : (
                    <div className="space-y-3">
                      {leaveTypes.map((lt) => (
                        <div key={lt._id} className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg">
                          <div>
                            <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{lt.name}</h3>
                            {lt.description && (
                              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{lt.description}</p>
                            )}
                          </div>
                          {lt.maxDays != null && (
                            <span className="text-xs font-medium text-zinc-500">{lt.maxDays} days</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'holiday-calendar' && (
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Holiday Calendar</h2>
                  {holidays.length === 0 ? (
                    <div className="py-12 text-center text-sm text-zinc-500">No holidays configured</div>
                  ) : (
                    <div className="space-y-3">
                      {holidays.map((h) => (
                        <div key={h._id} className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg">
                          <div>
                            <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{h.name}</h3>
                            {h.type && <p className="text-xs text-zinc-500 capitalize">{h.type}</p>}
                          </div>
                          <span className="text-xs font-mono text-zinc-500">
                            {h.date ? new Date(h.date).toISOString().split('T')[0] : '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Add Department Modal */}
      {showAddDept && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Add Department</h3>
              <button onClick={() => setShowAddDept(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDepartment} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Department Name *
                </label>
                <input
                  type="text"
                  required
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newDeptDesc}
                  onChange={(e) => setNewDeptDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDept(false)}
                  className="px-4 py-2 text-xs rounded-md border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs rounded-md bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
