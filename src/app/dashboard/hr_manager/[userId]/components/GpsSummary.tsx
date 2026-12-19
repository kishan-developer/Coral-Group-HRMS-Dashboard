'use client';

import { useEffect, useState } from 'react';
import { MapPin, Navigation, ShieldAlert, Wifi, CheckCircle2, RefreshCw } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import axiosInstance from '@/lib/axiosInstance';

interface GpsUserRow {
  id: string;
  name: string;
  site: string;
  time: string;
  coords: string;
  status: string;
}

export default function GpsSummary() {
  const [activeGpsUsers, setActiveGpsUsers] = useState<GpsUserRow[]>([]);
  const [totalGpsCheckedIn, setTotalGpsCheckedIn] = useState(0);
  const [inTransitCount, setInTransitCount] = useState(0);
  const [complianceRate, setComplianceRate] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<string>('—');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadGpsData = async () => {
      try {
        const [liveRes, gpsRes] = await Promise.allSettled([
          axiosInstance.get('/attendance/live-overview'),
          axiosInstance.get('/dashboard/gps-summary'),
        ]);

        if (!mounted) return;

        const records =
          liveRes.status === 'fulfilled' && Array.isArray(liveRes.value.data?.data?.records)
            ? liveRes.value.data.data.records
            : [];

        const gpsRows: GpsUserRow[] = records
          .filter((r: any) => {
            const loc = r.punchInLocation || r.punchOutLocation;
            return (
              loc &&
              loc.latitude != null &&
              loc.longitude != null &&
              (loc.latitude !== 0 || loc.longitude !== 0)
            );
          })
          .map((r: any) => {
            const loc = r.punchInLocation || r.punchOutLocation;
            return {
              id: String(r.id || r.userId),
              name: r.name || 'Employee',
              site: r.punchInLocationLabel || r.activeSiteName || loc?.address || r.location || 'Field Location',
              time: r.punchIn || '—',
              coords: `${Number(loc.latitude).toFixed(4)}, ${Number(loc.longitude).toFixed(4)}`,
              status: r.inOut === 'IN' ? 'Active' : r.status || 'Checked Out',
            };
          });

        const gpsSummary =
          gpsRes.status === 'fulfilled' ? gpsRes.value.data?.data : null;

        setActiveGpsUsers(gpsRows);
        setTotalGpsCheckedIn(gpsSummary?.checkedIn || gpsRows.length);
        setInTransitCount(gpsRows.filter((g) => g.status === 'Active').length);
        setComplianceRate(gpsSummary?.locationCompliance ?? (gpsRows.length > 0 ? 100 : 0));
        setLastUpdated(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      } catch {
        if (mounted) {
          setActiveGpsUsers([]);
          setTotalGpsCheckedIn(0);
          setInTransitCount(0);
          setComplianceRate(0);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadGpsData();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-4 font-sans">
      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Active GPS Users</span>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
              <MapPin className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">{totalGpsCheckedIn} Users</h3>
            <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 mt-1 flex items-center gap-1">
              <Wifi className="h-3.5 w-3.5" /> Live GPS Check-Ins
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">In-Field Staff</span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
              <Navigation className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">{inTransitCount} Staff</h3>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Currently Punched In
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Geofence Compliance</span>
            <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">{complianceRate}%</h3>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Site Compliance
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl p-5 border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">Telemetry Sync</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">Real-Time</h3>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
              Synced {lastUpdated}
            </p>
          </div>
        </div>
      </div>

      {/* Live GPS Telemetry Table */}
      <Card className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          <div className="p-4 bg-zinc-50/80 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-purple-600" />
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider">
                Live Geofenced Field Worker Telemetry
              </span>
            </div>
            <Badge variant="brand" className="text-[10px]">
              {activeGpsUsers.length} Field Trackers Online
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-medium text-xs">
              <thead className="bg-zinc-50/50 dark:bg-zinc-900 text-zinc-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Field Employee</th>
                  <th className="px-4 py-3">Assigned Site / Location</th>
                  <th className="px-4 py-3">Coordinates (Lat, Lng)</th>
                  <th className="px-4 py-3">Geofence Status</th>
                  <th className="px-4 py-3 text-right">Punch Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-zinc-400 text-xs">
                      Loading GPS telemetry...
                    </td>
                  </tr>
                ) : activeGpsUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-zinc-400 text-xs font-medium">
                      No active GPS field check-ins recorded today.
                    </td>
                  </tr>
                ) : (
                  activeGpsUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                      <td className="px-4 py-3 font-bold text-zinc-900 dark:text-zinc-100">{u.name}</td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400 font-medium">{u.site}</td>
                      <td className="px-4 py-3 text-zinc-500 font-mono text-[11px]">{u.coords}</td>
                      <td className="px-4 py-3">
                        <Badge variant="success" className="text-[10px] font-bold">{u.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-zinc-500">{u.time}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
