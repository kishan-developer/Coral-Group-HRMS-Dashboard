'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle, Clock, IndianRupee } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import axiosInstance from '@/lib/axiosInstance';

export default function PayrollSummary() {
  const [totalPayroll, setTotalPayroll] = useState(0);
  const [processedPayroll, setProcessedPayroll] = useState(0);
  const [pendingPayroll, setPendingPayroll] = useState(0);
  const [overtimeHours, setOvertimeHours] = useState(0);
  const [baseSalary, setBaseSalary] = useState(0);
  const [allowances, setAllowances] = useState(0);
  const [deductions, setDeductions] = useState(0);

  const now = new Date();
  const cycleLabel = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  useEffect(() => {
    let mounted = true;
    const loadPayroll = async () => {
      try {
        const [payrollRes, otRes] = await Promise.allSettled([
          axiosInstance.get('/payroll'),
          axiosInstance.get('/overtime/summary'),
        ]);

        if (!mounted) return;

        const records =
          payrollRes.status === 'fulfilled'
            ? payrollRes.value.data?.data?.payrolls ||
              payrollRes.value.data?.data?.items ||
              (Array.isArray(payrollRes.value.data?.data) ? payrollRes.value.data.data : [])
            : [];

        let sumTotal = 0;
        let sumBase = 0;
        let sumAllowances = 0;
        let sumDeductions = 0;
        let processedCount = 0;
        let pendingCount = 0;

        records.forEach((p: any) => {
          const net = Number(p.netSalary ?? p.totalPayable ?? p.grossSalary ?? 0);
          sumTotal += net;
          sumBase += Number(p.basicSalary ?? p.baseSalary ?? 0);
          sumAllowances += Number(p.allowances ?? p.hra ?? 0);
          sumDeductions += Number(p.deductions ?? p.totalDeductions ?? 0);
          const status = String(p.status || '').toLowerCase();
          if (status === 'paid' || status === 'processed' || status === 'completed') {
            processedCount += 1;
          } else {
            pendingCount += 1;
          }
        });

        setTotalPayroll(sumTotal);
        setBaseSalary(sumBase);
        setAllowances(sumAllowances);
        setDeductions(sumDeductions);
        setProcessedPayroll(processedCount);
        setPendingPayroll(pendingCount);

        const otData = otRes.status === 'fulfilled' ? otRes.value.data?.data : null;
        setOvertimeHours(Number(otData?.totalOvertimeHours ?? otData?.totalHours ?? 0));
      } catch {
        if (mounted) {
          setTotalPayroll(0);
          setProcessedPayroll(0);
          setPendingPayroll(0);
          setOvertimeHours(0);
        }
      }
    };
    loadPayroll();
    return () => {
      mounted = false;
    };
  }, []);

  const totalRecords = processedPayroll + pendingPayroll;
  const processedPercent = totalRecords > 0 ? Math.round((processedPayroll / totalRecords) * 100) : 0;

  const fmtInr = (val: number) => `₹${val.toLocaleString('en-IN')}`;

  const payrollItems = [
    { label: 'Payroll Completed', value: `${processedPercent}% Processed`, icon: CheckCircle, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50' },
    { label: 'Total Overtime Hours', value: `${overtimeHours} hrs OT`, icon: Clock, color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50' },
    { label: 'Pending Payrolls', value: `${pendingPayroll} Pending`, icon: AlertCircle, color: 'bg-red-50 text-red-600 dark:bg-red-950/50' },
    { label: 'Total Monthly Payout', value: fmtInr(totalPayroll), icon: IndianRupee, color: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50' },
  ];

  return (
    <Card className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm overflow-hidden font-sans">
      <CardContent className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-[#94cb3d]" />
              <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                Indian Statutory Payroll Snapshot (INR ₹)
              </h3>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              Monthly payroll execution including Basic Pay, HRA, Provident Fund (PF), ESI, and Professional Tax.
            </p>
          </div>
          <Badge variant="brand" className="text-[10px] self-start sm:self-auto">
            Cycle: {cycleLabel}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {payrollItems.map((item) => (
            <div key={item.label} className="bg-zinc-50 dark:bg-zinc-950/60 p-4 rounded-xl border border-zinc-200/60 dark:border-zinc-800 flex items-start gap-3">
              <div className={`p-2.5 rounded-xl ${item.color} shrink-0`}>
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider">{item.label}</p>
                <p className="text-lg font-extrabold text-zinc-900 dark:text-zinc-50 mt-0.5">{item.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-zinc-700 dark:text-zinc-300">{cycleLabel} Disbursal Progress</span>
            <span className="text-[#94cb3d]">{processedPercent}% Disbursed</span>
          </div>
          <div className="h-3 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden p-0.5 border border-zinc-200/50 dark:border-zinc-700">
            <div className="h-full rounded-full bg-[#94cb3d] transition-all duration-500" style={{ width: `${processedPercent}%` }} />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
            <span>Base Salary: {fmtInr(baseSalary)}</span>
            <span>Allowances & HRA: {fmtInr(allowances)}</span>
            <span>PF/ESI Deductions: {fmtInr(deductions)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
