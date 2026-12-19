'use client';

import { useState, useEffect } from 'react';
import { RefreshCw, ShieldCheck, Zap } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface EmployeeBalanceItem {
  id: string;
  rawEmployeeId: string;
  employee: string;
  employeeId?: string;
  casual: number;
  earned: number;
  used: number;
  remaining: number;
  probationMonths: number;
  probationPassed: boolean;
}

export default function EmployeeLeaveBalance() {
  const [loading, setLoading] = useState(true);
  const [accrualRunning, setAccrualRunning] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [balances, setBalances] = useState<EmployeeBalanceItem[]>([]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchLiveBalances = async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/leaves/balances');
      const rows =
        res.data?.data?.balances ||
        (Array.isArray(res.data?.data) ? res.data.data : []);
      const mapped: EmployeeBalanceItem[] = rows.map((b: any, idx: number) => {
        const empObj = typeof b.employeeId === 'object' && b.employeeId ? b.employeeId : {};
        const empName = empObj.firstName
          ? `${empObj.firstName} ${empObj.lastName || ''}`.trim()
          : empObj.name || b.employeeName || 'Employee';
        const tenure = Number(b.monthsServed ?? 0);
        const casual = Number(b.casualLeave?.total ?? b.casualLeave ?? 0);
        const earned = Number(b.privilegeLeave?.total ?? b.earnedLeave ?? 0);
        const used = Number(
          b.leaveUsedTotal ??
            (Number(b.casualLeave?.used ?? 0) + Number(b.privilegeLeave?.used ?? 0))
        );
        const remaining = Math.max(0, casual + earned - used);
        return {
          id: String(b._id || idx),
          rawEmployeeId: String(empObj._id || b.employeeId || ''),
          employee: empName,
          employeeId: empObj.employeeId || '—',
          casual,
          earned,
          used,
          remaining,
          probationMonths: tenure,
          probationPassed: tenure >= 6,
        };
      });
      setBalances(mapped);
    } catch (err) {
      console.error('Error fetching leave balances:', err);
      setBalances([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveBalances();
  }, []);

  const handleRunMonthlyAccrual = async () => {
    setAccrualRunning(true);
    try {
      const res = await axiosInstance.post('/leaves/admin/run-accrual');
      showToast(
        res.data?.message || 'Monthly CL & PL accrual executed.',
        'success'
      );
      await fetchLiveBalances();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to run monthly accrual', 'error');
    } finally {
      setAccrualRunning(false);
    }
  };

  const handleConvertAbsence = async (item: EmployeeBalanceItem) => {
    const daysStr = window.prompt(`Enter absent days to convert for ${item.employee}:`, '1');
    if (!daysStr) return;
    const days = Number(daysStr);
    if (Number.isNaN(days) || days <= 0) return;

    try {
      await axiosInstance.post('/leaves/admin/convert-absence', {
        employeeId: item.rawEmployeeId || item.employeeId,
        absentDays: days,
        convertType: 'AUTO',
      });
      showToast(`Absence of ${days} day(s) for ${item.employee} converted.`, 'success');
      await fetchLiveBalances();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Failed to convert absence', 'error');
    }
  };

  return (
    <div className="space-y-4 font-sans">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl text-white font-medium flex items-center gap-3 border ${
            toast.type === 'success' ? 'bg-emerald-600 border-emerald-500' : 'bg-red-600 border-red-500'
          }`}
        >
          <ShieldCheck className="h-5 w-5 shrink-0 text-white animate-pulse" />
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-100 dark:border-zinc-800 pb-4">
        <div>
          <h2 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
            Employee Leave Balances & Probation Matrix
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Probation Rule: 0-6 Mo Tenure accrued CL Only | 6+ Mo Tenure accrued both CL & PL
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={handleRunMonthlyAccrual}
            disabled={accrualRunning}
            className="bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs px-4 py-2 flex items-center gap-2 shadow-md shadow-[#94cb3d]/20"
          >
            <Zap className={`h-4 w-4 ${accrualRunning ? 'animate-spin' : ''}`} />
            Run Monthly Accrual
          </Button>
          <Button
            onClick={fetchLiveBalances}
            disabled={loading}
            variant="outline"
            className="rounded-xl text-xs font-bold gap-2"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Balances
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto border border-zinc-200/80 dark:border-zinc-800 rounded-2xl">
        <table className="w-full text-left font-medium text-xs">
          <thead className="bg-zinc-50/80 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
            <tr>
              <th className="py-3.5 px-4">Employee</th>
              <th className="py-3.5 px-4">Tenure Status</th>
              <th className="py-3.5 px-4">Casual Leave (CL)</th>
              <th className="py-3.5 px-4">Privilege Leave (PL)</th>
              <th className="py-3.5 px-4">Total Used</th>
              <th className="py-3.5 px-4">Net Available Balance</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:border-zinc-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-xs text-zinc-400">
                  Loading leave balances...
                </td>
              </tr>
            ) : balances.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-xs text-zinc-400 font-medium">
                  No employee leave balances recorded yet.
                </td>
              </tr>
            ) : (
              balances.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors">
                  <td className="py-3.5 px-4">
                    <p className="font-bold text-zinc-900 dark:text-zinc-100">{b.employee}</p>
                    <p className="text-[10px] text-zinc-500 font-mono">{b.employeeId || '—'}</p>
                  </td>

                  <td className="py-3.5 px-4">
                    <Badge
                      variant={b.probationPassed ? 'success' : 'brand'}
                      className="text-[10px] font-bold"
                    >
                      {b.probationPassed ? '6+ Mo (CL & PL Active)' : '0-6 Mo (CL Only)'}
                    </Badge>
                  </td>

                  <td className="py-3.5 px-4 font-mono font-bold text-zinc-900 dark:text-zinc-100">{b.casual} Days</td>
                  <td className="py-3.5 px-4 font-mono font-bold text-zinc-900 dark:text-zinc-100">{b.earned} Days</td>
                  <td className="py-3.5 px-4 font-mono text-red-600 dark:text-red-400">{b.used} Days</td>

                  <td className="py-3.5 px-4 font-mono font-extrabold text-[#94cb3d] text-sm">
                    {b.remaining} Days
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleConvertAbsence(b)}
                      className="rounded-xl text-xs font-bold border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50"
                    >
                      Convert Absence
                    </Button>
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
