'use client';

import { Fragment, useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  Square,
  MapPin,
  RefreshCw,
  ArrowRightLeft,
  Plus,
  Trash2,
  Settings2,
  ExternalLink,
  Navigation,
  X,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';
import LocationMapPreview from '@/components/attendance/LocationMapPreview';

interface GeoPoint {
  latitude?: number;
  longitude?: number;
  address?: string;
}

interface AttendanceSession {
  _id?: string;
  sessionNumber: number;
  checkInTime: string;
  checkInTimestamp?: string;
  checkInSiteId?: string;
  checkInSiteName?: string;
  checkInLocation?: GeoPoint;
  checkOutTime?: string;
  checkOutTimestamp?: string;
  checkOutSiteId?: string;
  checkOutSiteName?: string;
  checkOutLocation?: GeoPoint;
  durationMinutes?: number;
  isCrossSite?: boolean;
  notes?: string;
}

interface WorkLocationOption {
  id: string;
  name: string;
  code?: string;
  address: string;
  latitude: number;
  longitude: number;
  radius: number;
  slotHint?: 'any' | 'morning' | 'afternoon' | 'evening';
}

interface LiveAttendanceRecord {
  _id?: string;
  date?: string;
  punchInTime?: string;
  punchOutTime?: string;
  totalHours?: number;
  status: string;
  punchInLocation?: GeoPoint;
  punchOutLocation?: GeoPoint;
  sessions?: AttendanceSession[];
  sessionsCount?: number;
  crossSiteCount?: number;
  sitesVisited?: string[];
  activeSession?: AttendanceSession | null;
  completedSessions?: number;
  remainingSessions?: number;
  maxSessions?: number;
  officeHours?: {
    start: string;
    end: string;
    startHour: number;
    endHour: number;
    isWithinWindow: boolean;
  };
}

const formatTime = (isoOrClock?: string) => {
  if (!isoOrClock) return '—';
  if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(isoOrClock.trim())) return isoOrClock;
  const d = new Date(isoOrClock);
  if (isNaN(d.getTime())) return isoOrClock;
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

const formatHours = (hours?: number) => {
  if (typeof hours !== 'number' || isNaN(hours) || hours <= 0) return '—';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m.toString().padStart(2, '0')}m`;
};

const formatMins = (mins?: number) => {
  if (!mins || mins <= 0) return 'Active';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
};

const getMapsUrl = (loc?: GeoPoint) => {
  if (
    loc?.latitude != null &&
    loc?.longitude != null &&
    (loc.latitude !== 0 || loc.longitude !== 0)
  ) {
    return `https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`;
  }
  return null;
};

const getBrowserCoords = (): Promise<{
  latitude: number;
  longitude: number;
  gpsCaptured: boolean;
  error?: string;
}> =>
  new Promise((resolve) => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            gpsCaptured: true,
          });
        },
        (err) => {
          resolve({
            latitude: 0,
            longitude: 0,
            gpsCaptured: false,
            error:
              err.code === 1
                ? 'Location permission denied. Please allow GPS access in your browser.'
                : 'Unable to fetch GPS location. Check device location settings.',
          });
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    } else {
      resolve({
        latitude: 0,
        longitude: 0,
        gpsCaptured: false,
        error: 'Geolocation is not supported by this browser.',
      });
    }
  });

const formatCoordsText = (loc?: GeoPoint) => {
  if (
    loc?.latitude != null &&
    loc?.longitude != null &&
    (loc.latitude !== 0 || loc.longitude !== 0)
  ) {
    return `${Number(loc.latitude).toFixed(6)}, ${Number(loc.longitude).toFixed(6)}`;
  }
  return null;
};

export default function EmployeeAttendancePage() {
  const params = useParams();
  const userId = params.userId as string;

  const [attendance, setAttendance] = useState<LiveAttendanceRecord[]>([]);
  const [todayRecord, setTodayRecord] = useState<LiveAttendanceRecord | null>(null);
  const [locations, setLocations] = useState<WorkLocationOption[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('');
  const [customSiteName, setCustomSiteName] = useState('');
  const [punchNote, setPunchNote] = useState('');

  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Live GPS Map + Reverse-Geocoded Address state
  const [liveGps, setLiveGps] = useState<{
    latitude: number | null;
    longitude: number | null;
    address: string;
    captured: boolean;
  }>({
    latitude: null,
    longitude: null,
    address: '',
    captured: false,
  });
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Map Preview Modal for Check-In / Check-Out History & Sessions
  const [mapModalData, setMapModalData] = useState<{
    title: string;
    checkIn?: { time?: string; siteName?: string; location?: GeoPoint };
    checkOut?: { time?: string; siteName?: string; location?: GeoPoint };
  } | null>(null);

  // Manage Locations Modal state
  const [manageLocationsOpen, setManageLocationsOpen] = useState(false);
  const [locForm, setLocForm] = useState({
    name: '',
    code: '',
    address: '',
    latitude: '',
    longitude: '',
    radius: '250',
    slotHint: 'any' as 'any' | 'morning' | 'afternoon' | 'evening',
  });
  const [savingLoc, setSavingLoc] = useState(false);
  const [capturingGps, setCapturingGps] = useState(false);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const reverseGeocodeAddress = useCallback(async (lat: number, lng: number): Promise<string> => {
    try {
      const res = await axiosInstance.get('/mobile/reverse-geocode', {
        params: { lat, lng },
      });
      if (res.data?.success && res.data?.data?.address) {
        return res.data.data.address;
      }
    } catch {
      // Fallback to coordinates text if geocoder is unavailable
    }
    return `Lat ${lat.toFixed(6)}, Lng ${lng.toFixed(6)}`;
  }, []);

  const fetchLiveGps = useCallback(async () => {
    setGpsLoading(true);
    setGpsError(null);
    const gps = await getBrowserCoords();
    if (gps.gpsCaptured) {
      setLiveGps((prev) => ({
        ...prev,
        latitude: gps.latitude,
        longitude: gps.longitude,
        captured: true,
      }));
      const addr = await reverseGeocodeAddress(gps.latitude, gps.longitude);
      setLiveGps({
        latitude: gps.latitude,
        longitude: gps.longitude,
        address: addr,
        captured: true,
      });
    } else {
      setGpsError(gps.error || 'Unable to capture live GPS location.');
    }
    setGpsLoading(false);
  }, [reverseGeocodeAddress]);

  useEffect(() => {
    fetchLiveGps();
  }, [fetchLiveGps]);

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const ts = Date.now();
      const [todayRes, recordsRes, locRes] = await Promise.allSettled([
        axiosInstance.get(`/mobile/attendance/today-status/${userId}`, { params: { _t: ts } }),
        axiosInstance.get(`/mobile/attendance/records/${userId}`, { params: { _t: ts } }),
        axiosInstance.get('/mobile/allowed-locations', { params: { _t: ts } }),
      ]);

      if (todayRes.status === 'fulfilled' && todayRes.value.data?.success) {
        setTodayRecord(todayRes.value.data.data || null);
      }

      if (recordsRes.status === 'fulfilled' && recordsRes.value.data?.success) {
        const list = recordsRes.value.data.data;
        setAttendance(Array.isArray(list) ? list : []);
      }

      if (locRes.status === 'fulfilled' && locRes.value.data?.success) {
        const list: WorkLocationOption[] = Array.isArray(locRes.value.data.data)
          ? locRes.value.data.data
          : [];
        setLocations(list);
        setSelectedSiteId((prev) => prev || list[0]?.id || 'custom');
      }
    } catch (error) {
      console.error('Error fetching live attendance:', error);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchAll(false);
    const id = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchAll(true);
      }
    }, 5000);
    const onFocus = () => fetchAll(true);
    const onVis = () => {
      if (document.visibilityState === 'visible') fetchAll(true);
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [fetchAll]);

  const todaySessions = todayRecord?.sessions || [];
  const activeSession =
    todayRecord?.activeSession ||
    [...todaySessions].reverse().find((s) => !s.checkOutTime) ||
    null;
  const maxSessions = todayRecord?.maxSessions || 5;
  const sessionsUsed = todaySessions.length;
  const remainingSessions = Math.max(0, maxSessions - sessionsUsed);
  const isCheckedIn = Boolean(activeSession);
  const maxReached = !isCheckedIn && sessionsUsed >= maxSessions;

  // Office hours 09:00 AM - 08:00 PM
  const nowHour = new Date().getHours();
  const isWithinOfficeHours =
    todayRecord?.officeHours?.isWithinWindow ?? (nowHour >= 9 && nowHour < 20);

  const selectedSiteObj = locations.find((l) => l.id === selectedSiteId);
  const effectiveSiteName =
    selectedSiteId === 'custom'
      ? customSiteName.trim() || 'Custom Field Site'
      : selectedSiteObj?.name || 'Primary Office';

  const isCrossSitePending =
    isCheckedIn &&
    Boolean(activeSession?.checkInSiteName) &&
    activeSession!.checkInSiteName!.trim().toLowerCase() !==
      effectiveSiteName.trim().toLowerCase();

  const buildPunchPayload = async (switchSite = false) => {
    const gps = await getBrowserCoords();
    const hasFreshGps = gps.gpsCaptured;
    const lat = hasFreshGps
      ? gps.latitude
      : liveGps.captured && liveGps.latitude !== null
      ? liveGps.latitude
      : selectedSiteObj?.latitude || 0;
    const lng = hasFreshGps
      ? gps.longitude
      : liveGps.captured && liveGps.longitude !== null
      ? liveGps.longitude
      : selectedSiteObj?.longitude || 0;

    let resolvedAddress = '';
    if (hasFreshGps) {
      resolvedAddress = await reverseGeocodeAddress(gps.latitude, gps.longitude);
      setLiveGps({
        latitude: gps.latitude,
        longitude: gps.longitude,
        address: resolvedAddress,
        captured: true,
      });
    } else if (liveGps.captured && liveGps.address) {
      resolvedAddress = liveGps.address;
    }

    const address =
      resolvedAddress ||
      (selectedSiteId === 'custom'
        ? customSiteName.trim() ||
          (lat !== 0 || lng !== 0
            ? `Lat ${lat.toFixed(6)}, Lng ${lng.toFixed(6)}`
            : 'Custom Field Location')
        : selectedSiteObj
        ? `${selectedSiteObj.name} — ${selectedSiteObj.address}`
        : `Lat ${lat.toFixed(6)}, Lng ${lng.toFixed(6)}`);

    return {
      latitude: lat,
      longitude: lng,
      address,
      siteId: selectedSiteId !== 'custom' ? selectedSiteId : undefined,
      siteName: effectiveSiteName,
      notes: punchNote.trim() || undefined,
      switchSite,
    };
  };

  const handlePunchIn = async (switchSite = false) => {
    if (selectedSiteId === 'custom' && !customSiteName.trim()) {
      showToast('Please enter a custom site name or select a saved location.', 'error');
      return;
    }

    setPunching(true);
    try {
      const payload = await buildPunchPayload(switchSite);
      const res = await axiosInstance.post('/mobile/check-in-with-location', payload);
      if (res.data?.success) {
        showToast(res.data.message || 'Checked in successfully!', 'success');
        setPunchNote('');
        await fetchAll();
      } else {
        showToast(res.data?.message || 'Check-in failed', 'error');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Punch-in request failed';
      showToast(msg, 'error');
    } finally {
      setPunching(false);
    }
  };

  const handlePunchOut = async () => {
    if (selectedSiteId === 'custom' && !customSiteName.trim()) {
      showToast('Please enter a custom punch-out site name or pick a saved location.', 'error');
      return;
    }

    setPunching(true);
    try {
      const payload = await buildPunchPayload(false);
      const res = await axiosInstance.post('/mobile/check-out-with-location', payload);
      if (res.data?.success) {
        showToast(res.data.message || 'Checked out successfully!', 'success');
        setPunchNote('');
        await fetchAll();
      } else {
        showToast(res.data?.message || 'Check-out failed', 'error');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Punch-out request failed';
      showToast(msg, 'error');
    } finally {
      setPunching(false);
    }
  };

  const handleCaptureCurrentGpsForForm = async () => {
    setCapturingGps(true);
    const gps = await getBrowserCoords();
    if (gps.gpsCaptured) {
      const addr = await reverseGeocodeAddress(gps.latitude, gps.longitude);
      setLocForm((prev) => ({
        ...prev,
        latitude: gps.latitude.toFixed(6),
        longitude: gps.longitude.toFixed(6),
        address: prev.address.trim() ? prev.address : addr,
      }));
      showToast('Current GPS coordinates & address captured!', 'success');
    } else {
      showToast('Could not access browser GPS. You can enter coordinates manually.', 'error');
    }
    setCapturingGps(false);
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locForm.name.trim()) return;
    setSavingLoc(true);
    try {
      const res = await axiosInstance.post('/mobile/allowed-locations', {
        name: locForm.name.trim(),
        code: locForm.code.trim() || undefined,
        address: locForm.address.trim() || locForm.name.trim(),
        latitude: Number(locForm.latitude) || 0,
        longitude: Number(locForm.longitude) || 0,
        radius: Number(locForm.radius) || 250,
        slotHint: locForm.slotHint,
      });
      if (res.data?.success) {
        showToast(res.data.message || 'Work location added!', 'success');
        setLocForm({
          name: '',
          code: '',
          address: '',
          latitude: '',
          longitude: '',
          radius: '250',
          slotHint: 'any',
        });
        await fetchAll();
        if (res.data.data?.id) {
          setSelectedSiteId(res.data.data.id);
        }
      }
    } catch (err: any) {
      showToast(
        err?.response?.data?.error?.message || err?.response?.data?.message || 'Failed to add location',
        'error'
      );
    } finally {
      setSavingLoc(false);
    }
  };

  const handleDeleteLocation = async (id: string) => {
    try {
      const res = await axiosInstance.delete(`/mobile/allowed-locations/${id}`);
      if (res.data?.success) {
        showToast(res.data.message || 'Location removed', 'success');
        if (selectedSiteId === id) {
          setSelectedSiteId(locations.find((l) => l.id !== id)?.id || 'custom');
        }
        await fetchAll();
      }
    } catch (err: any) {
      showToast(
        err?.response?.data?.error?.message || 'Failed to remove location',
        'error'
      );
    }
  };

  const filteredAttendance = attendance.filter((a) => {
    if (statusFilter === 'all') return true;
    return (a.status || '').toLowerCase() === statusFilter;
  });

  const totalPresent = attendance.filter(
    (a) => (a.status || '').toLowerCase() === 'present' || (a.status || '').toLowerCase() === 'late'
  ).length;
  const totalHalfDay = attendance.filter(
    (a) => (a.status || '').toLowerCase() === 'half-day' || (a.status || '').toLowerCase() === 'half day'
  ).length;

  return (
    <div className="p-4 sm:p-6 space-y-6 font-sans">
      {/* Toast Notification */}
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

      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-sm border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#94cb3d]" />
              Multi-Site Attendance &amp; Live Punch Clock
            </h1>
            <Badge variant="brand">09:00 AM – 08:00 PM</Badge>
            <Badge variant={isWithinOfficeHours ? 'success' : 'destructive'}>
              {isWithinOfficeHours ? 'Office Hours Open' : 'Outside Office Hours'}
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Up to <strong>{maxSessions} site punch-in / punch-out sessions per day</strong> between
            09:00 AM and 08:00 PM — supports punching in at one site and punching out at another site.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setManageLocationsOpen(true)}
            variant="secondary"
            size="sm"
            className="text-xs"
          >
            <Settings2 className="h-3.5 w-3.5 mr-1" />
            Manage Locations ({locations.length})
          </Button>
          <Button onClick={() => fetchAll(false)} variant="outline" size="sm" className="text-xs">
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Multi-Site Punch Controls Card */}
      <Card className="rounded-sm border-zinc-200/80 dark:border-zinc-800">
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
            <div>
              <h2 className="text-sm text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#94cb3d]" />
                <span>
                  {isCheckedIn
                    ? `Active Session #${activeSession?.sessionNumber} of ${maxSessions}`
                    : maxReached
                    ? `All ${maxSessions} Daily Site Sessions Completed`
                    : `Start Location Session #${sessionsUsed + 1} of ${maxSessions}`}
                </span>
              </h2>
              {isCheckedIn && activeSession ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                  Currently punched in at <strong>{activeSession.checkInSiteName}</strong> since{' '}
                  <span className="font-mono">{activeSession.checkInTime}</span>
                </p>
              ) : (
                <p className="text-xs text-zinc-500 mt-1">
                  {remainingSessions} of {maxSessions} location sessions remaining today.
                </p>
              )}
            </div>

            {/* 5-Session Visual Stepper */}
            <div className="flex items-center gap-1.5">
              {Array.from({ length: maxSessions }).map((_, idx) => {
                const s = todaySessions[idx];
                const isDone = Boolean(s?.checkOutTime);
                const isOpen = Boolean(s && !s.checkOutTime);
                return (
                  <div
                    key={idx}
                    title={
                      s
                        ? `Session ${idx + 1}: ${s.checkInSiteName}${
                            s.checkOutSiteName ? ` → ${s.checkOutSiteName}` : ' (Active)'
                          }`
                        : `Session ${idx + 1}: Available`
                    }
                    className={`h-7 w-9 rounded-sm border text-[11px] flex items-center justify-center tabular-nums ${
                      isOpen
                        ? 'bg-[#94cb3d] text-white border-[#94cb3d]'
                        : isDone
                        ? 'bg-[#94cb3d]/15 text-[#94cb3d] border-[#94cb3d]/40'
                        : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-400 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    #{idx + 1}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Site Picker + Note + Action Buttons */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5">
              <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                {isCheckedIn
                  ? 'Select Punch-Out Site (Same Site or Different Site)'
                  : 'Select Punch-In Site / Location'}
              </label>
              <select
                value={selectedSiteId}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} {loc.code ? `(${loc.code})` : ''} — {loc.address}
                  </option>
                ))}
                <option value="custom">+ Custom / Other Site Location</option>
              </select>
            </div>

            {selectedSiteId === 'custom' && (
              <div className="lg:col-span-3">
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Custom Site Name / Address
                </label>
                <input
                  type="text"
                  value={customSiteName}
                  onChange={(e) => setCustomSiteName(e.target.value)}
                  placeholder="e.g. Client Site - Sector 18"
                  className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>
            )}

            <div className={selectedSiteId === 'custom' ? 'lg:col-span-4' : 'lg:col-span-3'}>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                Site Note / Visit Purpose (optional)
              </label>
              <input
                type="text"
                value={punchNote}
                onChange={(e) => setPunchNote(e.target.value)}
                placeholder="e.g. Morning inspection / Client meeting"
                className="w-full px-3 py-2.5 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
              />
            </div>

            <div
              className={`${
                selectedSiteId === 'custom' ? 'lg:col-span-12' : 'lg:col-span-4'
              } flex flex-wrap items-center justify-end gap-2`}
            >
              {!isCheckedIn ? (
                <Button
                  onClick={() => handlePunchIn(false)}
                  disabled={punching || maxReached || !isWithinOfficeHours}
                  className="bg-[#94cb3d] hover:bg-[#82b632] text-white text-xs w-full sm:w-auto"
                >
                  <Play className="h-3.5 w-3.5 mr-1.5 fill-current" />
                  {punching
                    ? 'Syncing...'
                    : maxReached
                    ? `Limit Reached (${maxSessions}/${maxSessions})`
                    : `Punch In (Session #${sessionsUsed + 1})`}
                </Button>
              ) : (
                <>
                  <Button
                    onClick={handlePunchOut}
                    disabled={punching}
                    className="bg-red-600 hover:bg-red-700 text-white text-xs"
                  >
                    <Square className="h-3.5 w-3.5 mr-1.5 fill-current" />
                    {punching
                      ? 'Syncing...'
                      : isCrossSitePending
                      ? 'Cross-Site Punch Out'
                      : 'Punch Out'}
                  </Button>

                  {isCrossSitePending && remainingSessions > 0 && isWithinOfficeHours && (
                    <Button
                      onClick={() => handlePunchIn(true)}
                      disabled={punching}
                      className="bg-[#94cb3d] hover:bg-[#82b632] text-white text-xs"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5 mr-1.5" />
                      Switch to This Site (#{sessionsUsed + 1})
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Live GPS Map + Lat/Lng + Text Address Preview */}
          <LocationMapPreview
            title={
              liveGps.captured
                ? isCheckedIn
                  ? 'Live Check-Out Location (GPS)'
                  : 'Live Check-In Location (GPS)'
                : selectedSiteObj
                ? `Selected Site: ${selectedSiteObj.name}`
                : 'Live Check-In / Check-Out Map'
            }
            badgeText={liveGps.captured ? 'Live GPS' : selectedSiteObj ? 'Saved Site' : undefined}
            latitude={liveGps.captured ? liveGps.latitude : selectedSiteObj?.latitude ?? null}
            longitude={liveGps.captured ? liveGps.longitude : selectedSiteObj?.longitude ?? null}
            address={
              liveGps.captured
                ? liveGps.address
                : selectedSiteObj
                ? `${selectedSiteObj.name} — ${selectedSiteObj.address}`
                : null
            }
            loading={gpsLoading}
            error={gpsError}
            height={210}
            onRefresh={fetchLiveGps}
          />

          {/* Cross-site indicator banner */}
          {isCrossSitePending && activeSession && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-sm bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="h-4 w-4 shrink-0" />
                <span>
                  <strong>Cross-Site Movement Detected:</strong> Punched in at{' '}
                  <strong>{activeSession.checkInSiteName}</strong> → Selected punch-out site is{' '}
                  <strong>{effectiveSiteName}</strong>. Both locations will be saved automatically.
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-sm border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Today&apos;s Status</p>
            <p className="text-lg text-zinc-900 dark:text-zinc-50 mt-1">
              {isCheckedIn
                ? 'Active On-Site'
                : sessionsUsed > 0
                ? `${sessionsUsed}/${maxSessions} Sessions Logged`
                : 'Not Checked In'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              First In: {formatTime(todayRecord?.punchInTime)} · Last Out:{' '}
              {formatTime(todayRecord?.punchOutTime)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-sm border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Location Changes Today</p>
            <p className="text-lg text-[#94cb3d] mt-1 tabular-nums">
              {sessionsUsed} / {maxSessions} Sessions
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              {todayRecord?.crossSiteCount || 0} cross-site punch-out(s)
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-sm border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Total Work Hours Today</p>
            <p className="text-lg text-emerald-600 mt-1 tabular-nums">
              {formatHours(todayRecord?.totalHours)}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              Present this month: {totalPresent} days · Half days: {totalHalfDay}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-sm border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Office Window</p>
            <p className="text-lg text-zinc-900 dark:text-zinc-50 mt-1">09:00 AM – 08:00 PM</p>
            <p className="text-[11px] text-zinc-500 mt-1">
              {locations.length} active work site(s) configured
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Today's Multi-Site Session Timeline */}
      <Card className="rounded-sm border-zinc-200/80 dark:border-zinc-800">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
            <div>
              <h2 className="text-sm text-zinc-900 dark:text-zinc-50">
                Today&apos;s Multi-Site Punch Timeline ({sessionsUsed}/{maxSessions})
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Every punch-in site, punch-out site, and cross-site movement recorded today
              </p>
            </div>
            {(todayRecord?.sitesVisited?.length || 0) > 0 && (
              <Badge variant="brand">{todayRecord?.sitesVisited?.length} Unique Site(s)</Badge>
            )}
          </div>

          {todaySessions.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-400">
              No site punches logged yet today. Select a site above and click &ldquo;Punch In&rdquo;
              during office hours (09:00 AM – 08:00 PM).
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {todaySessions.map((s) => {
                const inMap = getMapsUrl(s.checkInLocation);
                const outMap = getMapsUrl(s.checkOutLocation);
                const isOpen = !s.checkOutTime;
                return (
                  <div
                    key={s._id || s.sessionNumber}
                    className={`p-4 rounded-sm border space-y-2.5 text-xs ${
                      isOpen
                        ? 'border-[#94cb3d] bg-[#94cb3d]/5'
                        : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-zinc-900 dark:text-zinc-100">
                        Session #{s.sessionNumber}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {s.isCrossSite && (
                          <Badge variant="warning" className="text-[10px]">
                            Cross-Site
                          </Badge>
                        )}
                        <Badge variant={isOpen ? 'brand' : 'success'} className="text-[10px]">
                          {isOpen ? 'Active' : formatMins(s.durationMinutes)}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1.5 border-t border-zinc-200/70 dark:border-zinc-800">
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-emerald-600 dark:text-emerald-400 shrink-0 font-mono">
                            IN {s.checkInTime}
                          </span>
                          <span className="text-zinc-800 dark:text-zinc-200 truncate font-medium">
                            {s.checkInSiteName || 'Check-In Site'}
                          </span>
                        </div>
                        {s.checkInLocation?.address && (
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug break-words">
                            {s.checkInLocation.address}
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-500 font-mono">
                          <span>{formatCoordsText(s.checkInLocation) || 'No GPS coords'}</span>
                          {inMap && (
                            <a
                              href={inMap}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#94cb3d] hover:underline font-sans"
                            >
                              <span>Google Maps</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="space-y-0.5 pt-1.5 border-t border-zinc-200/50 dark:border-zinc-800/70">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-zinc-500 shrink-0 font-mono">
                            OUT {s.checkOutTime || 'In Progress'}
                          </span>
                          <span className="text-zinc-700 dark:text-zinc-300 truncate font-medium">
                            {s.checkOutTime ? s.checkOutSiteName || 'Check-Out Site' : '—'}
                          </span>
                        </div>
                        {s.checkOutTime && s.checkOutLocation?.address && (
                          <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug break-words">
                            {s.checkOutLocation.address}
                          </p>
                        )}
                        {s.checkOutTime && (
                          <div className="flex items-center justify-between gap-2 text-[10px] text-zinc-500 font-mono">
                            <span>{formatCoordsText(s.checkOutLocation) || 'No GPS coords'}</span>
                            {outMap && (
                              <a
                                href={outMap}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-0.5 text-[#94cb3d] hover:underline font-sans"
                              >
                                <span>Google Maps</span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>

                      {(inMap || outMap) && (
                        <div className="pt-1.5 border-t border-zinc-200/50 dark:border-zinc-800/70 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setMapModalData({
                                title: `Today — Session #${s.sessionNumber}`,
                                checkIn: {
                                  time: s.checkInTime,
                                  siteName: s.checkInSiteName,
                                  location: s.checkInLocation,
                                },
                                checkOut: s.checkOutTime
                                  ? {
                                      time: s.checkOutTime,
                                      siteName: s.checkOutSiteName,
                                      location: s.checkOutLocation,
                                    }
                                  : undefined,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94cb3d] hover:underline cursor-pointer"
                          >
                            <MapPin className="h-3 w-3" />
                            <span>View Check-In / Out Map</span>
                          </button>
                        </div>
                      )}

                      {s.notes && (
                        <p className="text-[11px] text-zinc-500 pt-1 border-t border-zinc-200/50 dark:border-zinc-800/70">
                          Note: {s.notes}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: 'All Logs' },
          { id: 'present', label: 'Present' },
          { id: 'late', label: 'Late' },
          { id: 'half-day', label: 'Half Day' },
          { id: 'absent', label: 'Absent' },
        ].map((st) => {
          const isActive = statusFilter === st.id;
          const count =
            st.id === 'all'
              ? attendance.length
              : attendance.filter((a) => (a.status || '').toLowerCase() === st.id).length;
          return (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-sm text-xs whitespace-nowrap transition-all border cursor-pointer ${
                isActive
                  ? 'bg-[#94cb3d] text-white border-[#94cb3d] shadow-sm'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50'
              }`}
            >
              <span>{st.label}</span>
              <span
                className={`px-1.5 text-[10px] rounded-full ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Monthly Attendance History Table */}
      <Card className="rounded-sm">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-zinc-500">
              Loading live attendance records from database...
            </div>
          ) : filteredAttendance.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
              <p className="text-sm text-zinc-500">No attendance logs recorded yet this month</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Date</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">First In</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Punch In Location</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Last Out</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Punch Out Location</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Sites</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Total Hours</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Status</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase text-right">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredAttendance.map((a) => {
                    const rowId = a._id || String(a.date);
                    const rowSessions = a.sessions || [];
                    const isExpanded = expandedRowId === rowId;
                    return (
                      <Fragment key={rowId}>
                        <tr
                          onClick={() =>
                            rowSessions.length > 0 &&
                            setExpandedRowId(isExpanded ? null : rowId)
                          }
                          className={`hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors ${
                            rowSessions.length > 0 ? 'cursor-pointer' : ''
                          }`}
                        >
                          <td className="px-4 py-3.5 text-xs text-zinc-900 dark:text-zinc-50 whitespace-nowrap">
                            {a.date ? new Date(a.date).toLocaleDateString('en-IN') : '—'}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-emerald-600 dark:text-emerald-400 font-mono whitespace-nowrap">
                            {formatTime(a.punchInTime)}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-zinc-600 dark:text-zinc-400 max-w-[220px]">
                            <div className="space-y-0.5">
                              <span className="flex items-center gap-1 truncate" title={a.punchInLocation?.address || ''}>
                                <MapPin className="h-3 w-3 text-emerald-500 shrink-0" />
                                <span className="truncate">
                                  {a.punchInLocation?.address || '—'}
                                </span>
                              </span>
                              {formatCoordsText(a.punchInLocation) && (
                                <p className="text-[10px] font-mono text-zinc-400 pl-4">
                                  {formatCoordsText(a.punchInLocation)}
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300 font-mono whitespace-nowrap">
                            {a.punchOutTime ? formatTime(a.punchOutTime) : 'Active'}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-zinc-600 dark:text-zinc-400 max-w-[220px]">
                            <div className="space-y-0.5">
                              <span className="flex items-center gap-1 truncate" title={a.punchOutLocation?.address || ''}>
                                <MapPin className="h-3 w-3 text-purple-500 shrink-0" />
                                <span className="truncate">
                                  {a.punchOutLocation?.address || '—'}
                                </span>
                              </span>
                              {formatCoordsText(a.punchOutLocation) && (
                                <p className="text-[10px] font-mono text-zinc-400 pl-4">
                                  {formatCoordsText(a.punchOutLocation)}
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline" className="text-[10px]">
                                {rowSessions.length || 1}/{maxSessions}
                              </Badge>
                              {(a.crossSiteCount || 0) > 0 && (
                                <Badge variant="warning" className="text-[10px]">
                                  Cross-Site
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-zinc-900 dark:text-zinc-50 font-mono whitespace-nowrap">
                            {formatHours(a.totalHours)}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge
                              variant={
                                (a.status || '').toLowerCase() === 'present'
                                  ? 'success'
                                  : (a.status || '').toLowerCase() === 'late'
                                  ? 'warning'
                                  : 'destructive'
                              }
                              className="text-[10px] uppercase"
                            >
                              {a.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            {getMapsUrl(a.punchInLocation) || getMapsUrl(a.punchOutLocation) ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMapModalData({
                                    title: `Attendance Map — ${
                                      a.date ? new Date(a.date).toLocaleDateString('en-IN') : ''
                                    }`,
                                    checkIn: {
                                      time: formatTime(a.punchInTime),
                                      location: a.punchInLocation,
                                    },
                                    checkOut: a.punchOutTime
                                      ? {
                                          time: formatTime(a.punchOutTime),
                                          location: a.punchOutLocation,
                                        }
                                      : undefined,
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] text-[#94cb3d] border border-[#94cb3d]/40 hover:bg-[#94cb3d]/10 cursor-pointer"
                              >
                                <MapPin className="h-3 w-3" />
                                <span>Map</span>
                              </button>
                            ) : (
                              <span className="text-xs text-zinc-400">—</span>
                            )}
                          </td>
                        </tr>
                        {isExpanded && rowSessions.length > 0 && (
                          <tr className="bg-zinc-50/70 dark:bg-zinc-950/60">
                            <td colSpan={9} className="px-6 py-4">
                              <div className="space-y-2">
                                <p className="text-[11px] uppercase text-zinc-500">
                                  Site Sessions Breakdown ({rowSessions.length})
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                                  {rowSessions.map((s) => (
                                    <div
                                      key={s._id || s.sessionNumber}
                                      className="p-3 rounded-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs space-y-1"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span>Session #{s.sessionNumber}</span>
                                        <span className="text-zinc-500">
                                          {s.isCrossSite ? 'Cross-Site · ' : ''}
                                          {formatMins(s.durationMinutes)}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                                        In ({s.checkInTime}): {s.checkInSiteName || s.checkInLocation?.address}
                                      </p>
                                      <p className="text-[11px] text-zinc-500">
                                        Out ({s.checkOutTime || 'Active'}):{' '}
                                        {s.checkOutSiteName || s.checkOutLocation?.address || '—'}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Check-In / Check-Out Map Detail Modal */}
      {mapModalData && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
              <div>
                <h2 className="text-base text-zinc-900 dark:text-zinc-50">{mapModalData.title}</h2>
                <p className="text-[11px] text-zinc-500">
                  Recorded Check-In &amp; Check-Out map coordinates and text addresses
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMapModalData(null)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <LocationMapPreview
                title={`Check-In${mapModalData.checkIn?.time ? ` (${mapModalData.checkIn.time})` : ''}`}
                badgeText={mapModalData.checkIn?.siteName}
                latitude={mapModalData.checkIn?.location?.latitude ?? null}
                longitude={mapModalData.checkIn?.location?.longitude ?? null}
                address={mapModalData.checkIn?.location?.address ?? null}
                height={200}
                compact
              />
              <LocationMapPreview
                title={`Check-Out${mapModalData.checkOut?.time ? ` (${mapModalData.checkOut.time})` : ''}`}
                badgeText={mapModalData.checkOut?.siteName}
                latitude={mapModalData.checkOut?.location?.latitude ?? null}
                longitude={mapModalData.checkOut?.location?.longitude ?? null}
                address={mapModalData.checkOut?.location?.address ?? null}
                error={!mapModalData.checkOut ? 'Not checked out yet.' : null}
                height={200}
                compact
              />
            </div>
          </div>
        </div>
      )}

      {/* Manage Work Locations Modal */}
      {manageLocationsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
              <div>
                <h2 className="text-base text-zinc-900 dark:text-zinc-50">
                  Manage Work Locations &amp; Sites
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Add or remove work sites used for multi-site punch-in and punch-out
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManageLocationsOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Add Location Form */}
              <form
                onSubmit={handleAddLocation}
                className="p-4 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs text-zinc-900 dark:text-zinc-100">Add New Site Location</p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCaptureCurrentGpsForForm}
                    disabled={capturingGps}
                    className="text-xs"
                  >
                    <Navigation className="h-3.5 w-3.5 mr-1" />
                    {capturingGps ? 'Capturing GPS...' : 'Use Current GPS'}
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={locForm.name}
                    onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
                    placeholder="Site Name * (e.g. Site F - Noida)"
                    className="sm:col-span-2 px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                  />
                  <input
                    type="text"
                    value={locForm.code}
                    onChange={(e) => setLocForm({ ...locForm, code: e.target.value })}
                    placeholder="Code (e.g. SITE-6)"
                    className="px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                  />
                </div>

                <input
                  type="text"
                  value={locForm.address}
                  onChange={(e) => setLocForm({ ...locForm, address: e.target.value })}
                  placeholder="Full Address / Landmark"
                  className="w-full px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                />

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <input
                    type="number"
                    step="any"
                    value={locForm.latitude}
                    onChange={(e) => setLocForm({ ...locForm, latitude: e.target.value })}
                    placeholder="Latitude"
                    className="px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                  />
                  <input
                    type="number"
                    step="any"
                    value={locForm.longitude}
                    onChange={(e) => setLocForm({ ...locForm, longitude: e.target.value })}
                    placeholder="Longitude"
                    className="px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                  />
                  <input
                    type="number"
                    min={50}
                    value={locForm.radius}
                    onChange={(e) => setLocForm({ ...locForm, radius: e.target.value })}
                    placeholder="Radius (m)"
                    className="px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                  />
                  <select
                    value={locForm.slotHint}
                    onChange={(e) =>
                      setLocForm({
                        ...locForm,
                        slotHint: e.target.value as 'any' | 'morning' | 'afternoon' | 'evening',
                      })
                    }
                    className="px-3 py-2 text-xs rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
                  >
                    <option value="any">Any Slot</option>
                    <option value="morning">Morning</option>
                    <option value="afternoon">Afternoon</option>
                    <option value="evening">Evening</option>
                  </select>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" size="sm" isLoading={savingLoc} className="text-xs">
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Add Location
                  </Button>
                </div>
              </form>

              {/* Saved Locations List */}
              <div className="space-y-2.5">
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  Saved Work Locations ({locations.length})
                </p>
                {locations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <MapPin className="h-3.5 w-3.5 text-[#94cb3d] shrink-0" />
                        <span className="text-zinc-900 dark:text-zinc-100">{loc.name}</span>
                        {loc.code && (
                          <Badge variant="outline" className="text-[10px]">
                            {loc.code}
                          </Badge>
                        )}
                        {loc.slotHint && loc.slotHint !== 'any' && (
                          <Badge variant="secondary" className="text-[10px] capitalize">
                            {loc.slotHint}
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500 mt-0.5 truncate">{loc.address}</p>
                      <p className="text-[10px] text-zinc-400 font-mono mt-0.5">
                        GPS: {Number(loc.latitude).toFixed(4)}, {Number(loc.longitude).toFixed(4)} ·
                        Radius: {loc.radius}m
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLocation(loc.id)}
                      title="Remove location"
                      className="p-2 rounded-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
