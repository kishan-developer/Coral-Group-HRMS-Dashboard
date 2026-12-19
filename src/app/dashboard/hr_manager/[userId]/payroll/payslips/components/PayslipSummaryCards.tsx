'use client';

import { Users, CheckCircle, Clock, DollarSign, Send, Download } from 'lucide-react';

interface PayslipSummaryCardsProps {
  totalEmployees?: number;
  generatedCount?: number;
  pendingCount?: number;
  totalPayrollAmount?: number;
  sentCount?: number;
  downloadedCount?: number;
}

const formatAmount = (amount: number) => {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  return `₹${amount.toLocaleString('en-IN')}`;
};

export default function PayslipSummaryCards({
  totalEmployees = 0,
  generatedCount = 0,
  pendingCount = 0,
  totalPayrollAmount = 0,
  sentCount = 0,
  downloadedCount = 0,
}: PayslipSummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 text-sm font-medium">Total Employees</p>
            <p className="text-3xl font-bold mt-2">{totalEmployees}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Users className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-green-100 text-sm font-medium">Generated</p>
            <p className="text-3xl font-bold mt-2">{generatedCount}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <CheckCircle className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-amber-100 text-sm font-medium">Pending</p>
            <p className="text-3xl font-bold mt-2">{pendingCount}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Clock className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-purple-100 text-sm font-medium">Total Payroll</p>
            <p className="text-2xl font-bold mt-2">{formatAmount(totalPayrollAmount)}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <DollarSign className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-teal-100 text-sm font-medium">Sent</p>
            <p className="text-3xl font-bold mt-2">{sentCount}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Send className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-indigo-100 text-sm font-medium">Downloaded</p>
            <p className="text-3xl font-bold mt-2">{downloadedCount}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Download className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
