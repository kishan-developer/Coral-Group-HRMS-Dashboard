'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Eye, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface AlertItem {
  id: string;
  type: string;
  detail: string;
  severity: 'warning' | 'error' | 'info';
  vertical: string;
  date: string;
}

export default function AlertsTable() {
  const [alertsList, setAlertsList] = useState<AlertItem[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchAlerts = async () => {
      try {
        const res = await axiosInstance.get('/dashboard/alerts');
        const rows = Array.isArray(res.data?.data) ? res.data.data : [];
        if (mounted) {
          setAlertsList(
            rows.map((a: any, idx: number) => ({
              id: String(a._id || a.id || idx),
              type: a.type || a.title || 'Compliance Alert',
              detail: a.detail || a.message || a.description || '—',
              severity: a.severity === 'error' || a.severity === 'warning' ? a.severity : 'info',
              vertical: a.vertical || a.department || 'General',
              date: a.date || (a.createdAt ? new Date(a.createdAt).toLocaleString() : '—'),
            }))
          );
        }
      } catch {
        if (mounted) setAlertsList([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchAlerts();
    return () => {
      mounted = false;
    };
  }, []);

  const handleResolveAlert = async (id: string) => {
    try {
      await axiosInstance.put(`/dashboard/alerts/${id}/resolve`);
      setAlertsList((prev) => prev.filter((a) => a.id !== id));
      setSelectedAlert(null);
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  return (
    <Card id="compliance-alerts-section" className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm overflow-hidden font-sans">
      <div className="flex items-center justify-between px-6 py-4 bg-zinc-50/80 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-500" />
          <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-50 uppercase tracking-wider">
            System Compliance Alerts & Policy Notifications
          </h3>
        </div>
        <Badge variant="brand" className="text-[10px]">
          {alertsList.length} Open Alerts
        </Badge>
      </div>

      {selectedAlert && (
        <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>{selectedAlert.type}: {selectedAlert.detail}</span>
            </p>
            <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
              Vertical: {selectedAlert.vertical} • Time: {selectedAlert.date}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => handleResolveAlert(selectedAlert.id)}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs px-3 py-1.5 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Resolve Issue
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedAlert(null)}
              className="rounded-xl text-xs font-bold text-amber-800 dark:text-amber-300"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left font-medium text-xs">
          <thead className="bg-zinc-50/50 dark:bg-zinc-900 text-zinc-500 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="px-4 py-3.5">Alert Type</th>
              <th className="px-4 py-3.5">Incident Details</th>
              <th className="px-4 py-3.5">Business Vertical</th>
              <th className="px-4 py-3.5">Severity</th>
              <th className="px-4 py-3.5">Time Logged</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-zinc-400 text-xs">
                  Loading alerts...
                </td>
              </tr>
            ) : alertsList.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-zinc-400 text-xs font-bold">
                  No open compliance alerts.
                </td>
              </tr>
            ) : (
              alertsList.map((a) => (
                <tr key={a.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                  <td className="px-4 py-3.5 font-bold text-zinc-900 dark:text-zinc-100">{a.type}</td>
                  <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-400 font-medium max-w-xs truncate">{a.detail}</td>
                  <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-400">{a.vertical}</td>
                  <td className="px-4 py-3.5">
                    <Badge
                      variant={
                        a.severity === 'error'
                          ? 'destructive'
                          : a.severity === 'warning'
                          ? 'brand'
                          : 'secondary'
                      }
                      className="text-[10px] font-bold"
                    >
                      {a.severity.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-zinc-500 font-mono text-[11px]">{a.date}</td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedAlert(a)}
                      className="h-8 px-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-[#94cb3d] hover:text-zinc-950 flex items-center gap-1.5 text-xs font-bold transition-all ml-auto"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
