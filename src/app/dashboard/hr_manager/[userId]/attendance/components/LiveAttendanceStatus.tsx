'use client';

import { useMemo, useState } from 'react';
import { Search, LogIn, LogOut, RefreshCw, Eye, MapPin, ExternalLink } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import LocationMapPreview from '@/components/attendance/LocationMapPreview';

export type LiveStatus = 'Present' | 'Late' | 'On Break' | 'Absent' | 'Offline' | 'Leave';

export interface GeoLocation {
  latitude?: number;
  longitude?: number;
  address?: string;
}

export interface AttendanceSessionItem {
  _id?: string;
  sessionNumber: number;
  checkInTime: string;
  checkInSiteName?: string;
  checkInLocation?: GeoLocation | null;
  checkOutTime?: string;
  checkOutSiteName?: string;
  checkOutLocation?: GeoLocation | null;
  durationMinutes?: number;
  isCrossSite?: boolean;
  notes?: string;
}

export interface LiveRecord {
  id: number | string;
  userId?: string;
  employeeId?: string;
  name: string;
  email?: string;
  avatar: string;
  shift: string;
  punchIn: string;
  punchOut: string;
  workingHours: string;
  status: LiveStatus;
  inOut: 'IN' | 'OUT' | '-';
  department: string;
  location?: string;
  punchInLocationLabel?: string;
  punchOutLocationLabel?: string;
  punchInLocation?: GeoLocation | null;
  punchOutLocation?: GeoLocation | null;
  punchInSelfie?: string | null;
  punchOutSelfie?: string | null;
  sessions?: AttendanceSessionItem[];
  sessionsCount?: number;
  crossSiteCount?: number;
  sitesVisited?: string[];
  activeSiteName?: string | null;
  notes?: string;
  updatedAt?: string | null;
}

interface LiveAttendanceStatusProps {
  records: LiveRecord[];
  loading?: boolean;
  syncing?: boolean;
  lastSyncedAt?: Date | null;
  onRefresh?: () => void;
}

const resolveLocationLabel = (label?: string, loc?: GeoLocation | null): string => {
  if (label && label !== '—') return label;
  if (loc?.address && loc.address.trim()) return loc.address.trim();
  if (
    loc?.latitude != null &&
    loc?.longitude != null &&
    (loc.latitude !== 0 || loc.longitude !== 0)
  ) {
    return `${Number(loc.latitude).toFixed(4)}, ${Number(loc.longitude).toFixed(4)}`;
  }
  return '—';
};

const getMapsHref = (loc?: GeoLocation | null): string | null => {
  if (
    loc?.latitude != null &&
    loc?.longitude != null &&
    (loc.latitude !== 0 || loc.longitude !== 0)
  ) {
    return `https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`;
  }
  return null;
};

export default function LiveAttendanceStatus({
  records,
  loading = false,
  syncing = false,
  lastSyncedAt,
  onRefresh,
}: LiveAttendanceStatusProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LiveStatus | 'All'>('All');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [selectedRecord, setSelectedRecord] = useState<LiveRecord | null>(null);

  const departments = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.department) set.add(r.department);
    });
    return ['All', ...Array.from(set).sort()];
  }, [records]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter((r) => {
      const inLoc = resolveLocationLabel(r.punchInLocationLabel, r.punchInLocation).toLowerCase();
      const outLoc = resolveLocationLabel(r.punchOutLocationLabel, r.punchOutLocation).toLowerCase();
      const matchesSearch =
        !term ||
        r.name.toLowerCase().includes(term) ||
        (r.employeeId || '').toLowerCase().includes(term) ||
        r.department.toLowerCase().includes(term) ||
        (r.location || '').toLowerCase().includes(term) ||
        inLoc.includes(term) ||
        outLoc.includes(term);
      const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
      const matchesDept = departmentFilter === 'All' || r.department === departmentFilter;
      return matchesSearch && matchesStatus && matchesDept;
    });
  }, [records, search, statusFilter, departmentFilter]);

  const counts: Record<LiveStatus | 'All', number> = {
    All: records.length,
    Present: records.filter((r) => r.status === 'Present').length,
    Late: records.filter((r) => r.status === 'Late').length,
    'On Break': records.filter((r) => r.status === 'On Break').length,
    Leave: records.filter((r) => r.status === 'Leave').length,
    Absent: records.filter((r) => r.status === 'Absent').length,
    Offline: records.filter((r) => r.status === 'Offline').length,
  };

  const statusChips: Array<LiveStatus | 'All'> = [
    'All',
    'Present',
    'Late',
    'On Break',
    'Leave',
    'Absent',
    'Offline',
  ];

  const syncedLabel = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : 'connecting...';

  return (
    <Card className="rounded-sm border border-zinc-200/80 dark:border-zinc-800 shadow-sm overflow-hidden font-sans">
      <CardContent className="p-6 space-y-5">
        {/* Header Title & Sync Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                Live Attendance &amp; Punch Status Stream
              </h3>
              <Badge variant="brand" className="text-[10px]">
                {filtered.length} Employees Monitored
              </Badge>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-1.5">
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#94cb3d] ${syncing ? 'animate-spin' : ''}`}
              />
              <span>Live sync every 5s · Last updated {syncedLabel}</span>
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  className="ml-1 text-[#94cb3d] hover:underline cursor-pointer"
                >
                  Sync now
                </button>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <Input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee, ID, site, location..."
                className="pl-10 rounded-sm text-xs font-medium"
              />
            </div>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="rounded-sm border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3.5 py-2 text-xs font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Departments' : d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter Pills with Live Counter Badges */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {statusChips.map((s) => {
            const isActive = statusFilter === s;
            const count = counts[s];
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-sm text-xs font-bold whitespace-nowrap transition-all duration-150 border cursor-pointer ${
                  isActive
                    ? 'bg-[#94cb3d] text-zinc-950 border-[#94cb3d] shadow-md shadow-[#94cb3d]/20 font-extrabold'
                    : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <span>{s}</span>
                <span
                  className={`px-1.5 py-0.2 text-[10px] rounded-full font-extrabold tabular-nums ${
                    isActive
                      ? 'bg-zinc-950/20 text-zinc-950'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Master Live Data Table */}
        <div className="overflow-x-auto border border-zinc-200/80 dark:border-zinc-800 rounded-sm">
          <table className="w-full text-left font-medium text-xs">
            <thead className="bg-zinc-50/80 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3.5">Employee</th>
                <th className="px-4 py-3.5">Department &amp; Shift</th>
                <th className="px-4 py-3.5">Punch In</th>
                <th className="px-4 py-3.5">Punch In Location</th>
                <th className="px-4 py-3.5">Punch Out</th>
                <th className="px-4 py-3.5">Punch Out Location</th>
                <th className="px-4 py-3.5">Hours</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {loading && records.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-zinc-400">
                    Loading live attendance punches from database...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs font-bold text-zinc-400">
                    No active punch records match your filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const inLocText = resolveLocationLabel(
                    r.punchInLocationLabel,
                    r.punchInLocation
                  );
                  const outLocText = resolveLocationLabel(
                    r.punchOutLocationLabel,
                    r.punchOutLocation
                  );
                  const inMaps = getMapsHref(r.punchInLocation);
                  const outMaps = getMapsHref(r.punchOutLocation);

                  return (
                    <tr
                      key={r.id}
                      className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors group"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-[#94cb3d]/15 border border-[#94cb3d]/30 font-bold text-xs text-[#94cb3d] flex items-center justify-center shrink-0">
                            {r.avatar}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                              {r.name}
                            </p>
                            <p className="text-[10px] text-zinc-500 font-mono">
                              ID: {r.employeeId || r.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                          {r.department}
                        </p>
                        <p className="text-[10px] text-zinc-500 whitespace-nowrap">{r.shift}</p>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-xs font-bold ${
                            r.punchIn !== '—'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-zinc-400'
                          }`}
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          {r.punchIn}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 max-w-[190px]">
                        {inLocText === '—' ? (
                          <span className="text-zinc-400">—</span>
                        ) : inMaps ? (
                          <a
                            href={inMaps}
                            target="_blank"
                            rel="noreferrer"
                            title={inLocText}
                            className="inline-flex items-center gap-1 text-[11px] text-zinc-700 dark:text-zinc-300 hover:text-[#94cb3d] max-w-full"
                          >
                            <MapPin className="h-3 w-3 text-emerald-500 shrink-0" />
                            <span className="truncate">{inLocText}</span>
                            <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-60" />
                          </a>
                        ) : (
                          <span
                            title={inLocText}
                            className="inline-flex items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-400 max-w-full"
                          >
                            <MapPin className="h-3 w-3 text-emerald-500 shrink-0" />
                            <span className="truncate">{inLocText}</span>
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-xs ${
                            r.punchOut !== '—'
                              ? 'text-zinc-700 dark:text-zinc-200 font-bold'
                              : 'text-zinc-400'
                          }`}
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          {r.punchOut}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 max-w-[190px]">
                        {outLocText === '—' ? (
                          <span className="text-zinc-400">—</span>
                        ) : outMaps ? (
                          <a
                            href={outMaps}
                            target="_blank"
                            rel="noreferrer"
                            title={outLocText}
                            className="inline-flex items-center gap-1 text-[11px] text-zinc-700 dark:text-zinc-300 hover:text-[#94cb3d] max-w-full"
                          >
                            <MapPin className="h-3 w-3 text-purple-500 shrink-0" />
                            <span className="truncate">{outLocText}</span>
                            <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-60" />
                          </a>
                        ) : (
                          <span
                            title={outLocText}
                            className="inline-flex items-center gap-1 text-[11px] text-zinc-600 dark:text-zinc-400 max-w-full"
                          >
                            <MapPin className="h-3 w-3 text-purple-500 shrink-0" />
                            <span className="truncate">{outLocText}</span>
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                        {r.workingHours}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <Badge
                            variant={
                              r.status === 'Present'
                                ? 'success'
                                : r.status === 'Late'
                                ? 'warning'
                                : r.status === 'On Break' || r.status === 'Leave'
                                ? 'secondary'
                                : r.status === 'Absent'
                                ? 'destructive'
                                : 'outline'
                            }
                            className="text-[10px] font-bold"
                          >
                            {r.status}
                          </Badge>
                          {(r.sessionsCount || 0) > 1 && (
                            <span className="text-[10px] text-zinc-500 tabular-nums">
                              {r.sessionsCount}/5 sites
                              {(r.crossSiteCount || 0) > 0 ? ' · Cross-site' : ''}
                            </span>
                          )}
                          {(r.sessionsCount || 0) <= 1 && (r.crossSiteCount || 0) > 0 && (
                            <span className="text-[10px] text-amber-600 dark:text-amber-400">
                              Cross-site
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(r)}
                          className="h-8 px-2.5 rounded-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-[#94cb3d] hover:text-zinc-950 flex items-center gap-1.5 text-xs font-bold transition-all ml-auto cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Logs</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>

      {/* Inspect Log Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-sm max-w-3xl w-full p-6 space-y-4 shadow-2xl relative font-sans max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                Attendance Audit Log: {selectedRecord.name}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500 font-bold">Employee ID:</span>
                <span className="font-mono text-zinc-900 dark:text-zinc-100">
                  {selectedRecord.employeeId || selectedRecord.id}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-zinc-500 font-bold">Department &amp; Shift:</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-right">
                  {selectedRecord.department} · {selectedRecord.shift}
                </span>
              </div>

              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2.5 space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500 font-bold">Punch In Time:</span>
                  <span className="font-mono font-bold text-emerald-600">
                    {selectedRecord.punchIn}
                  </span>
                </div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-zinc-500 font-bold shrink-0">Punch In Location:</span>
                  <div className="text-right">
                    <p className="text-zinc-900 dark:text-zinc-100">
                      {resolveLocationLabel(
                        selectedRecord.punchInLocationLabel,
                        selectedRecord.punchInLocation
                      )}
                    </p>
                    {getMapsHref(selectedRecord.punchInLocation) && (
                      <a
                        href={getMapsHref(selectedRecord.punchInLocation)!}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#94cb3d] hover:underline mt-0.5"
                      >
                        <span>
                          {Number(selectedRecord.punchInLocation?.latitude).toFixed(5)},{' '}
                          {Number(selectedRecord.punchInLocation?.longitude).toFixed(5)} · Open Map
                        </span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-2.5 space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500 font-bold">Punch Out Time:</span>
                  <span className="font-mono font-bold text-zinc-700 dark:text-zinc-200">
                    {selectedRecord.punchOut}
                  </span>
                </div>
                <div className="flex justify-between items-start gap-3">
                  <span className="text-zinc-500 font-bold shrink-0">Punch Out Location:</span>
                  <div className="text-right">
                    <p className="text-zinc-900 dark:text-zinc-100">
                      {resolveLocationLabel(
                        selectedRecord.punchOutLocationLabel,
                        selectedRecord.punchOutLocation
                      )}
                    </p>
                    {getMapsHref(selectedRecord.punchOutLocation) && (
                      <a
                        href={getMapsHref(selectedRecord.punchOutLocation)!}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#94cb3d] hover:underline mt-0.5"
                      >
                        <span>
                          {Number(selectedRecord.punchOutLocation?.latitude).toFixed(5)},{' '}
                          {Number(selectedRecord.punchOutLocation?.longitude).toFixed(5)} · Open Map
                        </span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-between border-t border-zinc-200 dark:border-zinc-800 pt-2.5">
                <span className="text-zinc-500 font-bold">Total Logged Hours:</span>
                <span className="font-mono font-extrabold text-zinc-900 dark:text-zinc-50">
                  {selectedRecord.workingHours}
                </span>
              </div>
            </div>

            {/* Embedded Check-In & Check-Out Maps with Lat, Lng & Text Address */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <LocationMapPreview
                title={`Check-In Map (${selectedRecord.punchIn})`}
                latitude={selectedRecord.punchInLocation?.latitude ?? null}
                longitude={selectedRecord.punchInLocation?.longitude ?? null}
                address={resolveLocationLabel(
                  selectedRecord.punchInLocationLabel,
                  selectedRecord.punchInLocation
                )}
                height={170}
                compact
              />
              <LocationMapPreview
                title={`Check-Out Map (${selectedRecord.punchOut})`}
                latitude={selectedRecord.punchOutLocation?.latitude ?? null}
                longitude={selectedRecord.punchOutLocation?.longitude ?? null}
                address={resolveLocationLabel(
                  selectedRecord.punchOutLocationLabel,
                  selectedRecord.punchOutLocation
                )}
                error={selectedRecord.punchOut === '—' ? 'Not checked out yet.' : null}
                height={170}
                compact
              />
            </div>

            {/* Multi-Site Sessions Breakdown (1-5 sessions/day + Cross-Site Movement) */}
            {selectedRecord.sessions && selectedRecord.sessions.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-zinc-700 dark:text-zinc-300">
                  Site Punch Sessions ({selectedRecord.sessions.length}/5)
                  {(selectedRecord.crossSiteCount || 0) > 0
                    ? ` · ${selectedRecord.crossSiteCount} Cross-Site`
                    : ''}
                </p>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {selectedRecord.sessions.map((s) => {
                    const sInMap = getMapsHref(s.checkInLocation);
                    const sOutMap = getMapsHref(s.checkOutLocation);
                    return (
                      <div
                        key={s._id || s.sessionNumber}
                        className="p-3 rounded-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs space-y-1"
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
                            <span className="text-[11px] text-zinc-500 font-mono">
                              {s.checkOutTime
                                ? `${Math.floor((s.durationMinutes || 0) / 60)}h ${String(
                                    (s.durationMinutes || 0) % 60
                                  ).padStart(2, '0')}m`
                                : 'Active'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-emerald-600 dark:text-emerald-400">
                            In ({s.checkInTime}):{' '}
                            {s.checkInSiteName || s.checkInLocation?.address || 'Site'}
                          </span>
                          {sInMap && (
                            <a
                              href={sInMap}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#94cb3d] hover:underline shrink-0"
                            >
                              Map
                            </a>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-zinc-500">
                            Out ({s.checkOutTime || 'In Progress'}):{' '}
                            {s.checkOutTime
                              ? s.checkOutSiteName || s.checkOutLocation?.address || 'Site'
                              : '—'}
                          </span>
                          {sOutMap && (
                            <a
                              href={sOutMap}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#94cb3d] hover:underline shrink-0"
                            >
                              Map
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {(selectedRecord.punchInSelfie || selectedRecord.punchOutSelfie) && (
              <div className="grid grid-cols-2 gap-3">
                {selectedRecord.punchInSelfie && (
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase text-zinc-500">Check-In Selfie</p>
                    <img
                      src={selectedRecord.punchInSelfie}
                      alt="Check-In Selfie"
                      className="w-full h-28 object-cover rounded-sm border border-zinc-200 dark:border-zinc-800"
                    />
                  </div>
                )}
                {selectedRecord.punchOutSelfie && (
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase text-zinc-500">Check-Out Selfie</p>
                    <img
                      src={selectedRecord.punchOutSelfie}
                      alt="Check-Out Selfie"
                      className="w-full h-28 object-cover rounded-sm border border-zinc-200 dark:border-zinc-800"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <Button
                onClick={() => setSelectedRecord(null)}
                className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-bold rounded-sm text-xs px-4"
              >
                Close Audit View
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
