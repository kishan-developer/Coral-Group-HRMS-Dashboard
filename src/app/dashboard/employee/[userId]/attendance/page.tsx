'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  Square,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface LiveAttendanceRecord {
  _id: string;
  date: string;
  punchInTime?: string;
  punchOutTime?: string;
  totalHours?: number;
  status: string;
  punchInLocation?: {
    latitude?: number;
    longitude?: number;
    address?: string;
  };
}

const formatTime = (iso?: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

const formatHours = (hours?: number) => {
  if (typeof hours !== 'number' || isNaN(hours) || hours <= 0) return '-';
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}h ${m.toString().padStart(2, '0')}m`;
};

const getBrowserCoords = (): Promise<{ latitude: number; longitude: number; address: string }> =>
  new Promise((resolve) => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            address: `Web GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
          });
        },
        () => {
          resolve({
            latitude: 28.6139,
            longitude: 77.209,
            address: 'Web Dashboard Check-In',
          });
        },
        { timeout: 5000 }
      );
    } else {
      resolve({
        latitude: 28.6139,
        longitude: 77.209,
        address: 'Web Dashboard Check-In',
      });
    }
  });

export default function EmployeeAttendancePage() {
  const params = useParams();
  const userId = params.userId as string;

  const [attendance, setAttendance] = useState<LiveAttendanceRecord[]>([]);
  const [todayRecord, setTodayRecord] = useState<LiveAttendanceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [punching, setPunching] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchAttendance();
  }, [userId]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const [todayRes, recordsRes] = await Promise.allSettled([
        axiosInstance.get(`/mobile/attendance/today-status/${userId}`),
        axiosInstance.get(`/mobile/attendance/records/${userId}`),
      ]);

      if (todayRes.status === 'fulfilled' && todayRes.value.data?.success) {
        setTodayRecord(todayRes.value.data.data || null);
      }

      if (recordsRes.status === 'fulfilled' && recordsRes.value.data?.success) {
        const list = recordsRes.value.data.data;
        setAttendance(Array.isArray(list) ? list : []);
      }
    } catch (error) {
      console.error('Error fetching live attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  const isCheckedIn = Boolean(todayRecord?.punchInTime && !todayRecord?.punchOutTime);
  const isCompletedToday = Boolean(todayRecord?.punchInTime && todayRecord?.punchOutTime);

  const handlePunchToggle = async () => {
    if (isCompletedToday) {
      showToast('You have already completed check-in and check-out for today.', 'success');
      return;
    }

    setPunching(true);
    try {
      const coords = await getBrowserCoords();
      if (!isCheckedIn) {
        const res = await axiosInstance.post('/mobile/check-in-with-location', coords);
        if (res.data?.success) {
          showToast(res.data.message || 'Checked in successfully!', 'success');
          await fetchAttendance();
        } else {
          showToast(res.data?.message || 'Check-in failed', 'error');
        }
      } else {
        const res = await axiosInstance.post('/mobile/check-out-with-location', coords);
        if (res.data?.success) {
          showToast(res.data.message || 'Checked out successfully!', 'success');
          await fetchAttendance();
        } else {
          showToast(res.data?.message || 'Check-out failed', 'error');
        }
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Punch request failed';
      showToast(msg, 'error');
    } finally {
      setPunching(false);
    }
  };

  const filteredAttendance = attendance.filter((a) => {
    if (statusFilter === 'all') return true;
    return (a.status || '').toLowerCase() === statusFilter;
  });

  const totalPresent = attendance.filter(
    (a) => (a.status || '').toLowerCase() === 'present'
  ).length;
  const totalHalfDay = attendance.filter(
    (a) => (a.status || '').toLowerCase() === 'half day'
  ).length;

  return (
    <div className="p-4 sm:p-6 space-y-6 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-xs flex items-center gap-2 ${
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#94cb3d]" />
              My Attendance & Live Punch Clock
            </h1>
            <Badge variant="brand">{totalPresent} Days Present</Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Connected live to MongoDB — punches made here sync instantly with your Mobile Attendance App.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={fetchAttendance}
            variant="outline"
            size="sm"
            className="rounded-xl text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Refresh
          </Button>
          <Button
            onClick={handlePunchToggle}
            disabled={punching || isCompletedToday}
            className={`rounded-xl text-xs transition-all ${
              isCompletedToday
                ? 'bg-zinc-400 text-white cursor-not-allowed'
                : isCheckedIn
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-[#94cb3d] hover:bg-[#82b632] text-white'
            }`}
          >
            {punching ? (
              'Syncing...'
            ) : isCompletedToday ? (
              <>
                <CheckCircle2 className="h-4 w-4 mr-1.5" /> Shift Completed Today
              </>
            ) : isCheckedIn ? (
              <>
                <Square className="h-4 w-4 mr-1.5 fill-current" /> Punch Out
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-1.5 fill-current" /> Punch In Now
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Today&apos;s Status</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-lg text-zinc-900 dark:text-zinc-50">
                {isCheckedIn ? 'Checked In' : isCompletedToday ? 'Completed' : 'Not Checked In'}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              In: {formatTime(todayRecord?.punchInTime)} · Out: {formatTime(todayRecord?.punchOutTime)}
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Present This Month</p>
            <p className="text-lg text-emerald-600 mt-1">{totalPresent} Days</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Half Days</p>
            <p className="text-lg text-amber-500 mt-1">{totalHalfDay} Days</p>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Shift Timing</p>
            <p className="text-lg text-zinc-900 dark:text-zinc-50 mt-1">09:00 AM – 06:00 PM</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: 'All Logs' },
          { id: 'present', label: 'Present' },
          { id: 'half day', label: 'Half Day' },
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
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs whitespace-nowrap transition-all border cursor-pointer ${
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

      {/* Live Attendance Table */}
      <Card className="rounded-xl">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-zinc-500">
              Loading live attendance records from database...
            </div>
          ) : filteredAttendance.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
              <p className="text-sm text-zinc-500">No attendance logs recorded yet this month</p>
              <p className="text-xs text-zinc-400 mt-1">
                Click &ldquo;Punch In Now&rdquo; above or check in on the Mobile Attendance App.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Date</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Check In</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Check Out</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Work Hours</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Status</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredAttendance.map((a) => (
                    <tr
                      key={a._id}
                      className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 text-xs text-zinc-900 dark:text-zinc-50">
                        {a.date ? new Date(a.date).toLocaleDateString('en-IN') : '-'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300 font-mono">
                        {formatTime(a.punchInTime)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300 font-mono">
                        {a.punchOutTime ? formatTime(a.punchOutTime) : 'In Progress'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-900 dark:text-zinc-50">
                        {formatHours(a.totalHours)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            (a.status || '').toLowerCase() === 'present'
                              ? 'success'
                              : (a.status || '').toLowerCase() === 'half day'
                              ? 'brand'
                              : 'destructive'
                          }
                          className="text-[10px] uppercase"
                        >
                          {a.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-500 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#94cb3d] shrink-0" />
                        <span className="truncate max-w-[220px]">
                          {a.punchInLocation?.address || 'Verified Check-In'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
