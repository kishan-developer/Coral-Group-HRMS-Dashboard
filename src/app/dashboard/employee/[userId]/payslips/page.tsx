'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { FileText, Download, CheckCircle2, Wallet } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

interface LivePayslipRecord {
  _id: string;
  month: string;
  year: number;
  daysPresent: number;
  totalHours: number;
  grossSalary: number;
  netSalary: string;
  currency?: string;
  issuedDate: string;
}

export default function EmployeePayslipsPage() {
  const params = useParams();
  const userId = params.userId as string;

  const [payslips, setPayslips] = useState<LivePayslipRecord[]>([]);
  const [baseSalary, setBaseSalary] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string } | null>(null);

  useEffect(() => {
    fetchPayslips();
  }, [userId]);

  const fetchPayslips = async () => {
    setLoading(true);
    try {
      const [payslipsRes, userRes] = await Promise.allSettled([
        axiosInstance.get(`/mobile/payslips/recent/${userId}`),
        axiosInstance.get(`/users/${userId}`),
      ]);

      if (payslipsRes.status === 'fulfilled' && payslipsRes.value.data?.success) {
        const list = payslipsRes.value.data.data;
        setPayslips(Array.isArray(list) ? list : []);
      } else {
        setPayslips([]);
      }

      if (userRes.status === 'fulfilled' && userRes.value.data?.success) {
        setBaseSalary(Number(userRes.value.data.data?.salary || 0));
      } else {
        setBaseSalary(0);
      }
    } catch (error) {
      console.error('Error fetching payslips:', error);
      setPayslips([]);
      setBaseSalary(0);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (payslip: LivePayslipRecord) => {
    const lines = [
      `Payslip Statement — ${payslip.month}`,
      `Issued Date: ${payslip.issuedDate}`,
      `Days Present: ${payslip.daysPresent}`,
      `Hours Logged: ${payslip.totalHours} hrs`,
      `Base Gross Salary: INR ${Number(payslip.grossSalary || 0).toLocaleString('en-IN')}`,
      `Net Payout: INR ${payslip.netSalary}`,
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payslip-${payslip.month.replace(/\s+/g, '-').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ message: `Downloaded INR Payslip statement for ${payslip.month}` });
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 font-sans">
      {toast && (
        <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-xs flex items-center gap-2 bg-[#94cb3d]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <Wallet className="h-5 w-5 text-purple-500" />
              My Salary Payslips (INR)
            </h1>
            <Badge variant="brand">{payslips.length} Statements</Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Calculated live from your salary profile and verified attendance logs (synced with Mobile Attendance App).
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Base Monthly Salary</p>
            <p className="text-xl text-zinc-900 dark:text-zinc-50 mt-1">
              ₹{baseSalary.toLocaleString('en-IN')}
            </p>
            <span className="text-[10px] text-emerald-600">Configured in HRMS Profile</span>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Latest Net Payout</p>
            <p className="text-xl text-[#94cb3d] mt-1">
              {payslips[0] ? `₹${payslips[0].netSalary}` : '—'}
            </p>
            <span className="text-[10px] text-zinc-400">
              {payslips[0] ? `${payslips[0].daysPresent} days attended` : 'No attendance recorded yet'}
            </span>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-zinc-200/80 dark:border-zinc-800">
          <CardContent className="p-5">
            <p className="text-xs text-zinc-500 uppercase">Latest Statement Date</p>
            <p className="text-xl text-zinc-900 dark:text-zinc-50 mt-1">
              {payslips[0]?.issuedDate || '—'}
            </p>
            <span className="text-[10px] text-zinc-400">Live MongoDB Sync</span>
          </CardContent>
        </Card>
      </div>

      {/* Payslip Table */}
      <Card className="rounded-xl">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-zinc-500">
              Loading payslip records from backend...
            </div>
          ) : payslips.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
              <p className="text-sm text-zinc-500">No payslips generated yet</p>
              <p className="text-xs text-zinc-400 mt-1">
                Payslips will appear automatically once attendance is recorded for a month.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Pay Period</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Days Present</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Hours Logged</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Base Gross</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Net Payout</th>
                    <th className="px-4 py-3.5 text-xs text-zinc-500 uppercase">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {payslips.map((p) => (
                    <tr
                      key={p._id}
                      className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 text-xs text-zinc-900 dark:text-zinc-50">
                        {p.month}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300">
                        {p.daysPresent} days
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300 font-mono">
                        {p.totalHours} hrs
                      </td>
                      <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300 font-mono">
                        ₹{Number(p.grossSalary || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#94cb3d] font-mono">
                        ₹{p.netSalary}
                      </td>
                      <td className="px-4 py-3.5">
                        <Button
                          onClick={() => handleDownload(p)}
                          variant="outline"
                          size="sm"
                          className="text-xs border-zinc-200 dark:border-zinc-700 hover:border-[#94cb3d]"
                        >
                          <Download className="h-3.5 w-3.5 mr-1 text-[#94cb3d]" />
                          Statement
                        </Button>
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
