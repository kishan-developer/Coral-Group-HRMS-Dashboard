'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Calendar } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface HolidayRow {
  id: string;
  name: string;
  date: string;
  type: string;
}

export default function HolidayManagement() {
  const [holidays, setHolidays] = useState<HolidayRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/leaves/holidays');
      const rows =
        res.data?.data?.holidays ||
        (Array.isArray(res.data?.data) ? res.data.data : []);
      setHolidays(
        rows.map((h: any, idx: number) => ({
          id: String(h._id || h.id || idx),
          name: h.name || h.title || 'Holiday',
          date: h.date
            ? new Date(h.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
            : '—',
          type: String(h.type || 'public').toLowerCase(),
        }))
      );
    } catch {
      setHolidays([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHolidays();
  }, [fetchHolidays]);

  const handleAddHoliday = async () => {
    const name = window.prompt('Holiday name:');
    if (!name) return;
    const date = window.prompt('Holiday date (YYYY-MM-DD):', new Date().toISOString().split('T')[0]);
    if (!date) return;
    try {
      await axiosInstance.post('/leaves/holidays', { name, date, type: 'Public' });
      await fetchHolidays();
    } catch (err) {
      console.error('Failed to add holiday:', err);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    if (!confirm('Are you sure you want to delete this holiday?')) return;
    try {
      await axiosInstance.delete(`/leaves/holidays/${id}`);
      await fetchHolidays();
    } catch (err) {
      console.error('Failed to delete holiday:', err);
    }
  };

  const getHolidayTypeColor = (type: string) => {
    switch (type) {
      case 'public':
      case 'national':
        return 'bg-blue-100 text-blue-700';
      case 'religious':
      case 'festival':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-zinc-100 text-zinc-700';
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Holiday Management</h2>
        <button
          onClick={handleAddHoliday}
          className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors mt-2 sm:mt-0"
        >
          <Plus className="h-4 w-4" />
          Add Holiday
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-zinc-700">
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Holiday</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Date</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Type</th>
              <th className="text-left py-3 px-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-sm text-zinc-400">
                  Loading holidays...
                </td>
              </tr>
            ) : holidays.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-sm text-zinc-400">
                  No holidays configured yet.
                </td>
              </tr>
            ) : (
              holidays.map((holiday) => (
                <tr key={holiday.id} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <td className="py-3 px-4 text-sm text-zinc-900 dark:text-zinc-100 font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#94cb3d]" />
                    {holiday.name}
                  </td>
                  <td className="py-3 px-4 text-sm text-zinc-600 dark:text-zinc-400">{holiday.date}</td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${getHolidayTypeColor(holiday.type)}`}>
                      {holiday.type.charAt(0).toUpperCase() + holiday.type.slice(1)}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDeleteHoliday(holiday.id)}
                        className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
