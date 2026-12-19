'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  Navigation,
  ShieldCheck,
  Camera,
  ArrowRightLeft,
  Clock,
  Phone,
  User,
  Copy,
  CheckCircle2,
  AlertCircle,
  Download,
  LayoutGrid,
  List,
  RefreshCw,
  X,
  Link2,
} from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type WorkSiteType = 'head_office' | 'branch' | 'client_site' | 'warehouse' | 'factory' | 'field';
type SlotHint = 'any' | 'morning' | 'afternoon' | 'evening';

interface WorkLocationItem {
  id: string;
  name: string;
  code: string;
  siteType: WorkSiteType;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  radius: number;
  officeStartTime: string;
  officeEndTime: string;
  slotHint: SlotHint;
  geofenceStrict: boolean;
  requireSelfie: boolean;
  allowCrossSiteCheckout: boolean;
  managerName: string;
  contactPhone: string;
  notes: string;
  isActive: boolean;
}

const SITE_TYPE_META: Record<WorkSiteType, { label: string }> = {
  head_office: { label: 'Head Office' },
  branch: { label: 'Branch Office' },
  client_site: { label: 'Client Site' },
  warehouse: { label: 'Warehouse / Hub' },
  factory: { label: 'Factory / Plant' },
  field: { label: 'Field / Remote' },
};

const RADIUS_PRESETS = [100, 250, 500, 1000, 2000];

const EMPTY_FORM = {
  name: '',
  code: '',
  siteType: 'branch' as WorkSiteType,
  address: '',
  city: '',
  state: '',
  pincode: '',
  latitude: '',
  longitude: '',
  radius: '250',
  officeStartTime: '09:00',
  officeEndTime: '20:00',
  slotHint: 'any' as SlotHint,
  geofenceStrict: false,
  requireSelfie: true,
  allowCrossSiteCheckout: true,
  managerName: '',
  contactPhone: '',
  notes: '',
  isActive: true,
};

const extractCoordsFromMapsLink = (input: string): { lat: number; lng: number } | null => {
  const clean = input.trim();
  // Matches @lat,lng | ?q=lat,lng | ll=lat,lng | raw "lat, lng"
  const patterns = [
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&](?:q|ll|center)=(-?\d+\.\d+),(-?\d+\.\d+)/,
    /^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/,
  ];
  for (const regex of patterns) {
    const match = clean.match(regex);
    if (match) {
      const lat = parseFloat(match[1]);
      const lng = parseFloat(match[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat, lng };
      }
    }
  }
  return null;
};

export default function SuperadminLocationsPage() {
  const [locations, setLocations] = useState<WorkLocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | WorkSiteType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [slotFilter, setSlotFilter] = useState<'all' | SlotHint>('all');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WorkLocationItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [mapsLinkInput, setMapsLinkInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [capturingGps, setCapturingGps] = useState(false);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchLocations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/mobile/allowed-locations', {
        params: { includeInactive: 'true' },
      });
      if (res.data?.success && Array.isArray(res.data.data)) {
        setLocations(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load work locations:', err);
      showToast('Failed to load site locations', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return locations.filter((loc) => {
      if (typeFilter !== 'all' && loc.siteType !== typeFilter) return false;
      if (statusFilter === 'active' && !loc.isActive) return false;
      if (statusFilter === 'inactive' && loc.isActive) return false;
      if (slotFilter !== 'all' && loc.slotHint !== slotFilter) return false;
      if (!q) return true;
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.code.toLowerCase().includes(q) ||
        loc.address.toLowerCase().includes(q) ||
        (loc.city || '').toLowerCase().includes(q) ||
        (loc.managerName || '').toLowerCase().includes(q)
      );
    });
  }, [locations, search, typeFilter, statusFilter, slotFilter]);

  const stats = useMemo(
    () => ({
      total: locations.length,
      active: locations.filter((l) => l.isActive).length,
      strict: locations.filter((l) => l.geofenceStrict).length,
      selfie: locations.filter((l) => l.requireSelfie).length,
    }),
    [locations]
  );

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({
      ...EMPTY_FORM,
      code: `SITE-${locations.length + 1}`,
    });
    setMapsLinkInput('');
    setModalOpen(true);
  };

  const openEditModal = (loc: WorkLocationItem) => {
    setEditingItem(loc);
    setForm({
      name: loc.name || '',
      code: loc.code || '',
      siteType: loc.siteType || 'branch',
      address: loc.address || '',
      city: loc.city || '',
      state: loc.state || '',
      pincode: loc.pincode || '',
      latitude: loc.latitude != null ? String(loc.latitude) : '',
      longitude: loc.longitude != null ? String(loc.longitude) : '',
      radius: String(loc.radius ?? 250),
      officeStartTime: loc.officeStartTime || '09:00',
      officeEndTime: loc.officeEndTime || '20:00',
      slotHint: loc.slotHint || 'any',
      geofenceStrict: Boolean(loc.geofenceStrict),
      requireSelfie: loc.requireSelfie !== false,
      allowCrossSiteCheckout: loc.allowCrossSiteCheckout !== false,
      managerName: loc.managerName || '',
      contactPhone: loc.contactPhone || '',
      notes: loc.notes || '',
      isActive: loc.isActive !== false,
    });
    setMapsLinkInput('');
    setModalOpen(true);
  };

  const handleCaptureGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      showToast('Browser geolocation is not supported on this device.', 'error');
      return;
    }
    setCapturingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCapturingGps(false);
        setForm((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        showToast('Current GPS latitude & longitude captured!', 'success');
      },
      () => {
        setCapturingGps(false);
        showToast('Could not read GPS. Check browser location permission or enter manually.', 'error');
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const handleParseMapsLink = () => {
    const parsed = extractCoordsFromMapsLink(mapsLinkInput);
    if (!parsed) {
      showToast('Could not find lat/lng in that link. Paste a Google Maps URL or "lat, lng".', 'error');
      return;
    }
    setForm((prev) => ({
      ...prev,
      latitude: parsed.lat.toFixed(6),
      longitude: parsed.lng.toFixed(6),
    }));
    showToast(`Extracted coordinates: ${parsed.lat.toFixed(5)}, ${parsed.lng.toFixed(5)}`, 'success');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Site name is required', 'error');
      return;
    }
    if (form.latitude === '' || form.longitude === '') {
      showToast('Latitude and Longitude are required', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        siteType: form.siteType,
        address: form.address.trim() || form.name.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        radius: Math.max(25, Number(form.radius) || 250),
        officeStartTime: form.officeStartTime,
        officeEndTime: form.officeEndTime,
        slotHint: form.slotHint,
        geofenceStrict: form.geofenceStrict,
        requireSelfie: form.requireSelfie,
        allowCrossSiteCheckout: form.allowCrossSiteCheckout,
        managerName: form.managerName.trim(),
        contactPhone: form.contactPhone.trim(),
        notes: form.notes.trim(),
        isActive: form.isActive,
      };

      if (editingItem) {
        const res = await axiosInstance.put(`/mobile/allowed-locations/${editingItem.id}`, payload);
        showToast(res.data?.message || 'Site updated successfully', 'success');
      } else {
        const res = await axiosInstance.post('/mobile/allowed-locations', payload);
        showToast(res.data?.message || 'New site created successfully', 'success');
      }

      setModalOpen(false);
      await fetchLocations();
    } catch (err: any) {
      showToast(
        err?.response?.data?.error?.message ||
          err?.response?.data?.message ||
          'Failed to save site location',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (loc: WorkLocationItem) => {
    try {
      const res = await axiosInstance.put(`/mobile/allowed-locations/${loc.id}`, {
        isActive: !loc.isActive,
      });
      showToast(
        res.data?.message || `Site ${!loc.isActive ? 'activated' : 'deactivated'}`,
        'success'
      );
      await fetchLocations();
    } catch {
      showToast('Failed to update site status', 'error');
    }
  };

  const handleDelete = async (loc: WorkLocationItem) => {
    const confirmed = window.confirm(
      `Permanently delete site "${loc.name}" (${loc.code})? Employees will no longer see this site for check-in.`
    );
    if (!confirmed) return;

    try {
      const res = await axiosInstance.delete(`/mobile/allowed-locations/${loc.id}?hard=true`);
      showToast(res.data?.message || 'Site deleted', 'success');
      await fetchLocations();
    } catch {
      showToast('Failed to delete site', 'error');
    }
  };

  const handleCopyCoords = (loc: WorkLocationItem) => {
    const text = `${loc.latitude}, ${loc.longitude}`;
    navigator.clipboard?.writeText(text);
    showToast(`Copied coordinates: ${text}`, 'success');
  };

  const handleExportCsv = () => {
    const headers = [
      'Code',
      'Site Name',
      'Type',
      'Address',
      'City',
      'State',
      'Pincode',
      'Latitude',
      'Longitude',
      'Radius (m)',
      'Office Hours',
      'Slot Hint',
      'Strict Geofence',
      'Require Selfie',
      'Cross-Site Checkout',
      'Manager',
      'Phone',
      'Status',
    ];
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map((l) => [
      l.code,
      l.name,
      SITE_TYPE_META[l.siteType]?.label || l.siteType,
      l.address,
      l.city,
      l.state,
      l.pincode,
      l.latitude,
      l.longitude,
      l.radius,
      `${l.officeStartTime} - ${l.officeEndTime}`,
      l.slotHint,
      l.geofenceStrict ? 'Yes' : 'No',
      l.requireSelfie ? 'Yes' : 'No',
      l.allowCrossSiteCheckout ? 'Yes' : 'No',
      l.managerName,
      l.contactPhone,
      l.isActive ? 'Active' : 'Inactive',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `work-sites-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-sm shadow-xl text-white text-xs flex items-center gap-2 max-w-md ${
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
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-sm border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#94cb3d]" />
              Sites &amp; Work Locations Master
            </h1>
            <Badge variant="brand">{stats.active} Active Sites</Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Configure all company offices, client sites, warehouses, GPS coordinates (lat/lng),
            geofence radius, office hours, and attendance rules — synced live with Employee &amp; Mobile Attendance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchLocations} className="text-xs">
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Refresh
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportCsv} className="text-xs">
            <Download className="h-3.5 w-3.5 mr-1" />
            Export CSV
          </Button>
          <Button size="sm" onClick={openCreateModal} className="text-xs">
            <Plus className="h-4 w-4 mr-1" />
            Add New Site
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase text-zinc-500">Total Sites</p>
              <p className="text-xl text-zinc-900 dark:text-zinc-50 mt-1 tabular-nums">
                {stats.total}
              </p>
            </div>
            <div className="h-10 w-10 rounded-sm bg-[#94cb3d]/15 text-[#94cb3d] flex items-center justify-center">
              <MapPin className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase text-zinc-500">Active Locations</p>
              <p className="text-xl text-emerald-600 mt-1 tabular-nums">{stats.active}</p>
            </div>
            <div className="h-10 w-10 rounded-sm bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase text-zinc-500">Strict Geofence</p>
              <p className="text-xl text-amber-600 mt-1 tabular-nums">{stats.strict}</p>
            </div>
            <div className="h-10 w-10 rounded-sm bg-amber-500/15 text-amber-600 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-sm">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase text-zinc-500">Selfie Enforced</p>
              <p className="text-xl text-blue-600 mt-1 tabular-nums">{stats.selfie}</p>
            </div>
            <div className="h-10 w-10 rounded-sm bg-blue-500/15 text-blue-600 flex items-center justify-center">
              <Camera className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters & View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-4 rounded-sm border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search site, code, city, manager..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | WorkSiteType)}
            className="px-3 py-2 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
          >
            <option value="all">All Site Types</option>
            {Object.entries(SITE_TYPE_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>

          <select
            value={slotFilter}
            onChange={(e) => setSlotFilter(e.target.value as 'all' | SlotHint)}
            className="px-3 py-2 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
          >
            <option value="all">All Time Slots</option>
            <option value="any">Any Time</option>
            <option value="morning">Morning Slot</option>
            <option value="afternoon">Afternoon Slot</option>
            <option value="evening">Evening Slot</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            className="px-3 py-2 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        <div className="inline-flex rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-1 shrink-0 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs cursor-pointer ${
              viewMode === 'table'
                ? 'bg-[#94cb3d] text-white'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#94cb3d] text-white'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
        </div>
      </div>

      {/* Content: Table or Card Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-zinc-500">
          Loading site locations from database...
        </div>
      ) : filtered.length === 0 ? (
        <Card className="rounded-sm">
          <CardContent className="py-14 text-center space-y-3">
            <MapPin className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mx-auto" />
            <p className="text-sm text-zinc-500">No work sites match your filters</p>
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4 mr-1" />
              Add First Site
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === 'table' ? (
        <Card className="rounded-sm overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-[11px] uppercase text-zinc-500">
                  <tr>
                    <th className="px-4 py-3.5">Site &amp; Code</th>
                    <th className="px-4 py-3.5">Type &amp; Address</th>
                    <th className="px-4 py-3.5">Lat / Lng (GPS)</th>
                    <th className="px-4 py-3.5">Radius &amp; Hours</th>
                    <th className="px-4 py-3.5">Attendance Rules</th>
                    <th className="px-4 py-3.5">Site Manager</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filtered.map((loc) => {
                    const mapsUrl = `https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`;
                    return (
                      <tr
                        key={loc.id}
                        className="hover:bg-zinc-50/70 dark:hover:bg-zinc-950/50 transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <p className="text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                            {loc.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-[10px] text-zinc-500">{loc.code}</span>
                            {loc.slotHint !== 'any' && (
                              <Badge variant="outline" className="text-[10px] capitalize">
                                {loc.slotHint}
                              </Badge>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 max-w-[220px]">
                          <Badge variant="secondary" className="text-[10px] mb-1">
                            {SITE_TYPE_META[loc.siteType]?.label || loc.siteType}
                          </Badge>
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 truncate">
                            {loc.address}
                          </p>
                          {(loc.city || loc.state) && (
                            <p className="text-[10px] text-zinc-400 truncate">
                              {[loc.city, loc.state, loc.pincode].filter(Boolean).join(', ')}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-[11px] text-zinc-800 dark:text-zinc-200">
                            {Number(loc.latitude).toFixed(5)}, {Number(loc.longitude).toFixed(5)}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] text-[#94cb3d] hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Maps
                            </a>
                            <button
                              type="button"
                              onClick={() => handleCopyCoords(loc)}
                              className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                            >
                              <Copy className="h-3 w-3" />
                              Copy
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="text-zinc-900 dark:text-zinc-100 tabular-nums">
                            {loc.radius}m radius
                          </p>
                          <p className="text-[11px] text-zinc-500 inline-flex items-center gap-1 mt-0.5 font-mono">
                            <Clock className="h-3 w-3" />
                            {loc.officeStartTime} – {loc.officeEndTime}
                          </p>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1 max-w-[170px]">
                            {loc.geofenceStrict && (
                              <Badge variant="warning" className="text-[10px]">
                                Strict GPS
                              </Badge>
                            )}
                            {loc.requireSelfie && (
                              <Badge variant="outline" className="text-[10px]">
                                Selfie
                              </Badge>
                            )}
                            {loc.allowCrossSiteCheckout && (
                              <Badge variant="brand" className="text-[10px]">
                                Cross-Site OK
                              </Badge>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {loc.managerName || loc.contactPhone ? (
                            <div className="space-y-0.5 text-[11px]">
                              {loc.managerName && (
                                <p className="text-zinc-800 dark:text-zinc-200 flex items-center gap-1">
                                  <User className="h-3 w-3 text-zinc-400" />
                                  {loc.managerName}
                                </p>
                              )}
                              {loc.contactPhone && (
                                <p className="text-zinc-500 flex items-center gap-1 font-mono">
                                  <Phone className="h-3 w-3 text-zinc-400" />
                                  {loc.contactPhone}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-zinc-400">—</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(loc)}
                            className="cursor-pointer"
                            title="Click to toggle Active / Inactive"
                          >
                            <Badge variant={loc.isActive ? 'success' : 'destructive'} className="text-[10px]">
                              {loc.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </button>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => openEditModal(loc)}
                              title="Edit site"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => handleDelete(loc)}
                              title="Delete site"
                              className="text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((loc) => {
            const mapsUrl = `https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`;
            return (
              <Card key={loc.id} className="rounded-sm">
                <CardContent className="p-5 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-zinc-900 dark:text-zinc-50">{loc.name}</span>
                      </div>
                      <p className="text-[11px] text-zinc-500 font-mono mt-0.5">
                        {loc.code} · {SITE_TYPE_META[loc.siteType]?.label || loc.siteType}
                      </p>
                    </div>
                    <Badge variant={loc.isActive ? 'success' : 'destructive'} className="text-[10px]">
                      {loc.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <p className="text-zinc-600 dark:text-zinc-400">
                    {loc.address}
                    {loc.city ? `, ${loc.city}` : ''}
                    {loc.state ? `, ${loc.state}` : ''}
                  </p>

                  <div className="p-3 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Lat / Lng</span>
                      <span className="font-mono text-zinc-900 dark:text-zinc-100">
                        {Number(loc.latitude).toFixed(5)}, {Number(loc.longitude).toFixed(5)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Geofence Radius</span>
                      <span className="text-zinc-900 dark:text-zinc-100">{loc.radius}m</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Office Hours</span>
                      <span className="font-mono text-zinc-900 dark:text-zinc-100">
                        {loc.officeStartTime} – {loc.officeEndTime}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {loc.geofenceStrict && <Badge variant="warning">Strict GPS</Badge>}
                    {loc.requireSelfie && <Badge variant="outline">Selfie Required</Badge>}
                    {loc.allowCrossSiteCheckout && <Badge variant="brand">Cross-Site OK</Badge>}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#94cb3d] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open in Maps
                    </a>
                    <div className="flex items-center gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => openEditModal(loc)}>
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDelete(loc)}
                        className="text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Site Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
              <div>
                <h2 className="text-base text-zinc-900 dark:text-zinc-50">
                  {editingItem ? `Edit Site: ${editingItem.name}` : 'Add New Work Site / Location'}
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Set exact GPS latitude &amp; longitude, geofence radius, office hours, and punch policies
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
              {/* Basic Site Info */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                    Site / Location Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Site A — Coral Head Office"
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>

                <div>
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">Site Code</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="SITE-1"
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 font-mono focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>

                <div>
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">Site Type</label>
                  <select
                    value={form.siteType}
                    onChange={(e) =>
                      setForm({ ...form, siteType: e.target.value as WorkSiteType })
                    }
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  >
                    {Object.entries(SITE_TYPE_META).map(([k, m]) => (
                      <option key={k} value={k}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Address Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                <div className="sm:col-span-6">
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                    Full Street Address / Landmark *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Plot / Building, Area, Landmark"
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Varanasi"
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    placeholder="Uttar Pradesh"
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">Pincode</label>
                  <input
                    type="text"
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    placeholder="221001"
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
              </div>

              {/* GPS Coordinates + Google Maps Link Extractor */}
              <div className="p-4 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#94cb3d]" />
                    <span>GPS Coordinates &amp; Geofence Radius</span>
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCaptureGps}
                    disabled={capturingGps}
                    className="text-xs"
                  >
                    <Navigation className="h-3.5 w-3.5 mr-1" />
                    {capturingGps ? 'Capturing GPS...' : 'Capture My Current GPS'}
                  </Button>
                </div>

                {/* Paste Google Maps URL Helper */}
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
                    <input
                      type="text"
                      value={mapsLinkInput}
                      onChange={(e) => setMapsLinkInput(e.target.value)}
                      placeholder='Paste Google Maps URL or "25.3176, 82.9739" to auto-fill lat/lng'
                      className="w-full pl-9 pr-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                    />
                  </div>
                  <Button type="button" variant="secondary" size="sm" onClick={handleParseMapsLink}>
                    Extract Lat/Lng
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                      Latitude *
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={form.latitude}
                      onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                      placeholder="25.317600"
                      className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 font-mono focus:outline-none focus:border-[#94cb3d]"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                      Longitude *
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={form.longitude}
                      onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                      placeholder="82.973900"
                      className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 font-mono focus:outline-none focus:border-[#94cb3d]"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                      Geofence Radius (meters)
                    </label>
                    <input
                      type="number"
                      min={25}
                      max={10000}
                      value={form.radius}
                      onChange={(e) => setForm({ ...form, radius: e.target.value })}
                      className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 font-mono focus:outline-none focus:border-[#94cb3d]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-zinc-500">Quick Radius:</span>
                    {RADIUS_PRESETS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setForm({ ...form, radius: String(r) })}
                        className={`px-2 py-0.5 rounded-sm border text-[11px] cursor-pointer ${
                          form.radius === String(r)
                            ? 'bg-[#94cb3d] text-white border-[#94cb3d]'
                            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                        }`}
                      >
                        {r}m
                      </button>
                    ))}
                  </div>

                  {form.latitude && form.longitude && (
                    <a
                      href={`https://www.google.com/maps?q=${form.latitude},${form.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#94cb3d] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Verify Pin on Google Maps
                    </a>
                  )}
                </div>
              </div>

              {/* Timings, Slot Hint & Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                    Office Start Time
                  </label>
                  <input
                    type="time"
                    value={form.officeStartTime}
                    onChange={(e) => setForm({ ...form, officeStartTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                    Office End Time
                  </label>
                  <input
                    type="time"
                    value={form.officeEndTime}
                    onChange={(e) => setForm({ ...form, officeEndTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                    Primary Shift Slot
                  </label>
                  <select
                    value={form.slotHint}
                    onChange={(e) => setForm({ ...form, slotHint: e.target.value as SlotHint })}
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  >
                    <option value="any">Any Time (09:00 – 20:00)</option>
                    <option value="morning">Morning Site</option>
                    <option value="afternoon">Afternoon Site</option>
                    <option value="evening">Evening Site</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                    Site In-Charge / Manager Name
                  </label>
                  <input
                    type="text"
                    value={form.managerName}
                    onChange={(e) => setForm({ ...form, managerName: e.target.value })}
                    placeholder="e.g. Rajesh Verma"
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
                <div>
                  <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                    Site Contact Phone
                  </label>
                  <input
                    type="text"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
              </div>

              {/* Attendance Policy Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.geofenceStrict}
                    onChange={(e) => setForm({ ...form, geofenceStrict: e.target.checked })}
                    className="mt-0.5 accent-[#94cb3d]"
                  />
                  <span>
                    <span className="text-zinc-900 dark:text-zinc-100 block">Strict Geofence Mode</span>
                    <span className="text-[11px] text-zinc-500">
                      Only allow punch when inside the site radius
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.requireSelfie}
                    onChange={(e) => setForm({ ...form, requireSelfie: e.target.checked })}
                    className="mt-0.5 accent-[#94cb3d]"
                  />
                  <span>
                    <span className="text-zinc-900 dark:text-zinc-100 block">Require Selfie</span>
                    <span className="text-[11px] text-zinc-500">
                      Capture live photo on mobile punch-in &amp; punch-out
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allowCrossSiteCheckout}
                    onChange={(e) =>
                      setForm({ ...form, allowCrossSiteCheckout: e.target.checked })
                    }
                    className="mt-0.5 accent-[#94cb3d]"
                  />
                  <span>
                    <span className="text-zinc-900 dark:text-zinc-100 block flex items-center gap-1">
                      <ArrowRightLeft className="h-3 w-3 text-[#94cb3d]" />
                      Allow Cross-Site Punch Out
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      Employees can punch in elsewhere and punch out here
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="mt-0.5 accent-[#94cb3d]"
                  />
                  <span>
                    <span className="text-zinc-900 dark:text-zinc-100 block">Site Active</span>
                    <span className="text-[11px] text-zinc-500">
                      Visible to employees for daily attendance check-ins
                    </span>
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-zinc-600 dark:text-zinc-400 mb-1">
                  Internal Notes / Instructions
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional site instructions, gate entry details, Wi-Fi info..."
                  className="w-full px-3 py-2 rounded-sm border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-white/75 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" isLoading={saving}>
                  {editingItem ? 'Save Site Changes' : 'Create Work Site'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
