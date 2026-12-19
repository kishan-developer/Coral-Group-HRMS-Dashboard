'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  DollarSign,
  FileText,
  Package,
  Check,
  X,
  Filter,
  Search,
  UserCheck,
  Eye,
  AlertTriangle,
  RefreshCw,
  Info,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import axiosInstance from '@/lib/axiosInstance';

export type ApprovalCategory = 'all' | 'leave' | 'attendance' | 'overtime' | 'expense' | 'loan' | 'asset' | 'document';

export interface ApprovalItem {
  id: string;
  rawId: string;
  sourceType: 'leave' | 'regularization' | 'overtime' | 'reimbursement' | 'loan';
  category: ApprovalCategory;
  categoryLabel: string;
  employeeName: string;
  employeeId: string;
  department: string;
  requestTitle: string;
  details: string;
  amountOrDays?: string;
  requestDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  rejectionReason?: string;
}

function normalizeStatus(status: unknown): 'Pending' | 'Approved' | 'Rejected' {
  const s = String(status || '').toLowerCase();
  if (s === 'approved' || s === 'paid' || s === 'active') return 'Approved';
  if (s === 'rejected' || s === 'cancelled' || s === 'declined') return 'Rejected';
  return 'Pending';
}

function formatEmployeeName(emp: any): string {
  if (!emp) return 'Employee';
  if (typeof emp === 'string') return emp;
  const full = `${emp.firstName || ''} ${emp.lastName || ''}`.trim();
  return full || emp.name || emp.email || 'Employee';
}

export default function UnifiedApprovalsPage() {
  const params = useParams();
  const userId = params.userId as string;

  const [activeCategory, setActiveCategory] = useState<ApprovalCategory>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('Pending');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [loading, setLoading] = useState(true);
  const [approvals, setApprovals] = useState<ApprovalItem[]>([]);

  // Modal States
  const [viewingItem, setViewingItem] = useState<ApprovalItem | null>(null);
  const [rejectingItem, setRejectingItem] = useState<ApprovalItem | null>(null);
  const [rejectionReasonText, setRejectionReasonText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' | 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Fetch Live Approvals from Backend APIs
  const fetchBackendApprovals = useCallback(async () => {
    setLoading(true);
    try {
      const [leavesRes, regRes, otRes, reimbRes, loansRes] = await Promise.allSettled([
        axiosInstance.get('/leaves/approvals'),
        axiosInstance.get('/regularization'),
        axiosInstance.get('/overtime'),
        axiosInstance.get('/reimbursements'),
        axiosInstance.get('/loans'),
      ]);

      const combined: ApprovalItem[] = [];

      if (leavesRes.status === 'fulfilled') {
        const list = Array.isArray(leavesRes.value.data?.data) ? leavesRes.value.data.data : [];
        list.forEach((l: any) => {
          const id = String(l._id || l.id);
          combined.push({
            id: `leave-${id}`,
            rawId: id,
            sourceType: 'leave',
            category: 'leave',
            categoryLabel: l.leaveType || 'Leave Request',
            employeeName: formatEmployeeName(l.employeeId),
            employeeId: l.employeeId?.employeeId || (typeof l.employeeId === 'string' ? l.employeeId : '—'),
            department: l.employeeId?.department || '—',
            requestTitle: `${l.leaveType || 'Leave'} Request (${l.totalDays || 1} Days)`,
            details: l.reason || 'Leave application requested',
            amountOrDays: `${l.totalDays || 1} Days`,
            requestDate: l.createdAt ? new Date(l.createdAt).toISOString().split('T')[0] : '—',
            status: normalizeStatus(l.status),
            rejectionReason: l.rejectionReason || l.managerNotes,
          });
        });
      }

      if (regRes.status === 'fulfilled') {
        const list = Array.isArray(regRes.value.data?.data) ? regRes.value.data.data : [];
        list.forEach((r: any) => {
          const id = String(r._id || r.id);
          combined.push({
            id: `reg-${id}`,
            rawId: id,
            sourceType: 'regularization',
            category: 'attendance',
            categoryLabel: r.issueType || 'Attendance Regularization',
            employeeName: formatEmployeeName(r.employeeId),
            employeeId: r.employeeId?.employeeId || (typeof r.employeeId === 'string' ? r.employeeId : '—'),
            department: r.employeeId?.department || '—',
            requestTitle: `${r.issueType || 'Regularization'} (${r.punchType || 'Punch'})`,
            details: r.reason || 'Attendance correction request',
            amountOrDays: r.requestedTime || '—',
            requestDate: (r.date || r.createdAt) ? new Date(r.date || r.createdAt).toISOString().split('T')[0] : '—',
            status: normalizeStatus(r.status),
            rejectionReason: r.rejectionReason,
          });
        });
      }

      if (otRes.status === 'fulfilled') {
        const list = Array.isArray(otRes.value.data?.data) ? otRes.value.data.data : [];
        list.forEach((o: any) => {
          const id = String(o._id || o.id);
          combined.push({
            id: `ot-${id}`,
            rawId: id,
            sourceType: 'overtime',
            category: 'overtime',
            categoryLabel: `${o.otType || 'Overtime'} OT`,
            employeeName: formatEmployeeName(o.employeeId),
            employeeId: o.employeeId?.employeeId || (typeof o.employeeId === 'string' ? o.employeeId : '—'),
            department: o.employeeId?.department || '—',
            requestTitle: `${o.otType || 'Overtime'} Request`,
            details: o.reason || `Actual: ${o.actualHours ?? 0}h, Allowed: ${o.allowedHours ?? 0}h`,
            amountOrDays: `${o.overtimeHours ?? 0} Hrs`,
            requestDate: (o.date || o.createdAt) ? new Date(o.date || o.createdAt).toISOString().split('T')[0] : '—',
            status: normalizeStatus(o.status),
            rejectionReason: o.rejectionReason,
          });
        });
      }

      if (reimbRes.status === 'fulfilled') {
        const list = Array.isArray(reimbRes.value.data?.data) ? reimbRes.value.data.data : [];
        list.forEach((e: any) => {
          const id = String(e._id || e.id);
          combined.push({
            id: `reimb-${id}`,
            rawId: id,
            sourceType: 'reimbursement',
            category: 'expense',
            categoryLabel: e.claimType || 'Expense Claim',
            employeeName: formatEmployeeName(e.employeeId),
            employeeId: e.employeeId?.employeeId || (typeof e.employeeId === 'string' ? e.employeeId : '—'),
            department: e.employeeId?.department || '—',
            requestTitle: `${e.claimType || 'Reimbursement'} Claim`,
            details: e.description || e.remarks || 'Reimbursement claim submitted',
            amountOrDays: `₹${Number(e.amountClaimed || 0).toLocaleString('en-IN')}`,
            requestDate: (e.claimDate || e.createdAt) ? new Date(e.claimDate || e.createdAt).toISOString().split('T')[0] : '—',
            status: normalizeStatus(e.status),
            rejectionReason: e.rejectionReason,
          });
        });
      }

      if (loansRes.status === 'fulfilled') {
        const list = Array.isArray(loansRes.value.data?.data) ? loansRes.value.data.data : [];
        list.forEach((ln: any) => {
          const id = String(ln._id || ln.id);
          combined.push({
            id: `loan-${id}`,
            rawId: id,
            sourceType: 'loan',
            category: 'loan',
            categoryLabel: `${ln.loanType || 'Loan'} Request`,
            employeeName: formatEmployeeName(ln.employeeId),
            employeeId: ln.employeeId?.employeeId || (typeof ln.employeeId === 'string' ? ln.employeeId : '—'),
            department: ln.employeeId?.department || '—',
            requestTitle: `${ln.loanType || 'Salary'} Loan (${ln.tenureMonths || 0} Months)`,
            details: ln.purpose || ln.reason || 'Loan application submitted',
            amountOrDays: `₹${Number(ln.amount || 0).toLocaleString('en-IN')}`,
            requestDate: ln.createdAt ? new Date(ln.createdAt).toISOString().split('T')[0] : '—',
            status: normalizeStatus(ln.status),
            rejectionReason: ln.rejectionReason,
          });
        });
      }

      setApprovals(combined);
    } catch (err) {
      console.error('Error fetching approvals:', err);
      setApprovals([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBackendApprovals();
  }, [fetchBackendApprovals]);

  // Handle Approval Action
  const handleApprove = async (item: ApprovalItem) => {
    setIsSubmitting(true);
    try {
      const payload = { approvedBy: userId, managerNotes: 'Approved by SuperAdmin' };
      if (item.sourceType === 'leave') {
        await axiosInstance.put(`/leaves/${item.rawId}/approve`, payload);
      } else if (item.sourceType === 'regularization') {
        await axiosInstance.post(`/regularization/${item.rawId}/approve`, payload);
      } else if (item.sourceType === 'overtime') {
        await axiosInstance.post(`/overtime/${item.rawId}/approve`, payload);
      } else if (item.sourceType === 'reimbursement') {
        await axiosInstance.post(`/reimbursements/${item.rawId}/approve`, payload);
      } else if (item.sourceType === 'loan') {
        await axiosInstance.post(`/loans/${item.rawId}/approve`, payload);
      }

      setApprovals((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: 'Approved' } : i))
      );
      showToast(`Request for ${item.employeeName} Approved successfully!`, 'success');
    } catch (error: any) {
      console.error('Error approving request:', error);
      showToast(
        error?.response?.data?.message ||
          error?.response?.data?.error?.message ||
          `Failed to approve request for ${item.employeeName}`,
        'error'
      );
    } finally {
      setIsSubmitting(false);
      if (viewingItem?.id === item.id) setViewingItem(null);
    }
  };

  // Trigger Rejection Modal
  const openRejectModal = (item: ApprovalItem) => {
    setRejectingItem(item);
    setRejectionReasonText('');
  };

  // Submit Rejection (Optional Reason)
  const handleConfirmRejection = async () => {
    if (!rejectingItem) return;
    setIsSubmitting(true);
    const targetItem = rejectingItem;

    try {
      const payload = {
        approvedBy: userId,
        rejectionReason: rejectionReasonText.trim() || undefined,
        managerNotes: rejectionReasonText.trim() || 'Rejected by SuperAdmin',
      };

      if (targetItem.sourceType === 'leave') {
        await axiosInstance.put(`/leaves/${targetItem.rawId}/reject`, payload);
      } else if (targetItem.sourceType === 'regularization') {
        await axiosInstance.post(`/regularization/${targetItem.rawId}/reject`, payload);
      } else if (targetItem.sourceType === 'overtime') {
        await axiosInstance.post(`/overtime/${targetItem.rawId}/reject`, payload);
      } else if (targetItem.sourceType === 'reimbursement') {
        await axiosInstance.post(`/reimbursements/${targetItem.rawId}/reject`, payload);
      } else if (targetItem.sourceType === 'loan') {
        await axiosInstance.post(`/loans/${targetItem.rawId}/reject`, payload);
      }

      setApprovals((prev) =>
        prev.map((i) =>
          i.id === targetItem.id
            ? { ...i, status: 'Rejected', rejectionReason: rejectionReasonText.trim() || 'No specific reason provided' }
            : i
        )
      );
      showToast(
        `Request for ${targetItem.employeeName} Rejected${rejectionReasonText.trim() ? ' with reason' : ''}.`,
        'info'
      );
    } catch (error: any) {
      console.error('Error rejecting request:', error);
      showToast(
        error?.response?.data?.message ||
          error?.response?.data?.error?.message ||
          `Failed to reject request for ${targetItem.employeeName}`,
        'error'
      );
    } finally {
      setIsSubmitting(false);
      setRejectingItem(null);
      setRejectionReasonText('');
      if (viewingItem?.id === targetItem.id) setViewingItem(null);
    }
  };

  const filteredApprovals = approvals.filter((item) => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
    const matchesSearch =
      item.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.requestTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.department.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesStatus && matchesSearch;
  });

  const categoryCounts = {
    all: approvals.length,
    leave: approvals.filter((a) => a.category === 'leave').length,
    attendance: approvals.filter((a) => a.category === 'attendance').length,
    overtime: approvals.filter((a) => a.category === 'overtime').length,
    expense: approvals.filter((a) => a.category === 'expense').length,
    loan: approvals.filter((a) => a.category === 'loan').length,
    asset: approvals.filter((a) => a.category === 'asset').length,
    document: approvals.filter((a) => a.category === 'document').length,
  };

  const pendingCount = approvals.filter((a) => a.status === 'Pending').length;

  return (
    <div className="space-y-6 font-sans text-zinc-900 dark:text-zinc-100 pb-12">
      {/* Toast Notification Alert */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-5 py-3.5 rounded-xl shadow-2xl text-white font-medium flex items-center gap-3 transition-all duration-300 backdrop-blur-md border ${
            toast.type === 'success'
              ? 'bg-emerald-600/95 border-emerald-500 shadow-emerald-900/20'
              : toast.type === 'info'
              ? 'bg-blue-600/95 border-blue-500 shadow-blue-900/20'
              : 'bg-red-600/95 border-red-500 shadow-red-900/20'
          }`}
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-white animate-pulse" />
          <span className="text-xs font-semibold tracking-wide">{toast.message}</span>
        </div>
      )}

      {/* Header Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-zinc-900 via-zinc-850 to-zinc-900 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 p-6 md:p-8 rounded-2xl border border-zinc-800 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-[#94cb3d]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-16 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#94cb3d]/20 border border-[#94cb3d]/40 text-[#94cb3d] text-xs font-bold tracking-wide uppercase">
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>SuperAdmin Approvals Engine</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                {pendingCount} Requests Pending Approval
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Unified HR Approvals Command Center
            </h1>
            <p className="text-xs md:text-sm text-zinc-300 font-normal leading-relaxed">
              Inspect details, view attached proof documents, approve with 1-click, or reject with optional custom reasons connected live to MongoDB.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              onClick={fetchBackendApprovals}
              disabled={loading}
              className="bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs px-4 py-2.5 shadow-lg shadow-[#94cb3d]/20 transition-all flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Sync Database Requests
            </Button>
          </div>
        </div>
      </div>

      {/* Category Tabs Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'all', label: 'All Approvals', count: categoryCounts.all, icon: ClipboardCheck },
          { id: 'leave', label: 'Leaves', count: categoryCounts.leave, icon: Calendar },
          { id: 'attendance', label: 'Regularization', count: categoryCounts.attendance, icon: Clock },
          { id: 'overtime', label: 'Overtime', count: categoryCounts.overtime, icon: UserCheck },
          { id: 'expense', label: 'Expenses', count: categoryCounts.expense, icon: DollarSign },
          { id: 'loan', label: 'Loans & Advances', count: categoryCounts.loan, icon: FileText },
          { id: 'asset', label: 'Assets', count: categoryCounts.asset, icon: Package },
        ].map((cat) => {
          const Icon = cat.icon;
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id as ApprovalCategory)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-150 border ${
                isActive
                  ? 'bg-[#94cb3d] text-zinc-950 border-[#94cb3d] shadow-md shadow-[#94cb3d]/20 font-extrabold'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-850'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{cat.label}</span>
              <span
                className={`px-1.5 py-0.2 text-[10px] rounded-full font-extrabold ${
                  isActive ? 'bg-zinc-950/20 text-zinc-950' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {cat.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Status Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <Input
            type="text"
            placeholder="Search employee, request, or department..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 rounded-xl text-xs font-medium"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Filter className="h-4 w-4 text-zinc-400" />
          {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === st
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Approvals Master Table */}
      <Card className="rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-16 text-center text-xs font-bold text-zinc-500 flex items-center justify-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-[#94cb3d]" />
              <span>Loading approval requests...</span>
            </div>
          ) : filteredApprovals.length === 0 ? (
            <div className="text-center py-16">
              <ClipboardCheck className="h-12 w-12 text-zinc-300 dark:text-zinc-700 mx-auto mb-3" />
              <p className="text-sm font-bold text-zinc-600 dark:text-zinc-400">No approval requests found</p>
              <p className="text-xs text-zinc-400 mt-1">Try resetting search query or switching category filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-medium">
                <thead className="bg-zinc-50/80 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3.5">Employee</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Request Details</th>
                    <th className="px-4 py-3.5">Value / Duration</th>
                    <th className="px-4 py-3.5">Request Date</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
                  {filteredApprovals.map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-950/40 transition-colors group">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-[#94cb3d]/15 border border-[#94cb3d]/30 font-bold text-xs text-[#94cb3d] flex items-center justify-center shrink-0">
                            {item.employeeName[0]?.toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                              {item.employeeName}
                            </p>
                            <p className="text-[10px] font-medium text-zinc-500">
                              {item.employeeId} • {item.department}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge variant="secondary" className="text-[10px] font-semibold">
                          {item.categoryLabel}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                          {item.requestTitle}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                          {item.details}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                        {item.amountOrDays || '—'}
                      </td>

                      <td className="px-4 py-3.5 text-xs text-zinc-500 font-mono">
                        {item.requestDate}
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            item.status === 'Approved'
                              ? 'success'
                              : item.status === 'Rejected'
                              ? 'destructive'
                              : 'brand'
                          }
                          className="text-[10px] font-bold"
                        >
                          {item.status}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setViewingItem(item)}
                            className="h-8 px-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 flex items-center gap-1 text-xs font-bold transition-all"
                            title="View Request Details"
                          >
                            <Eye className="h-3.5 w-3.5 text-blue-500" />
                            <span>View</span>
                          </button>

                          {item.status === 'Pending' && (
                            <button
                              onClick={() => handleApprove(item)}
                              disabled={isSubmitting}
                              className="h-8 w-8 rounded-xl bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500 hover:text-white border border-emerald-500/20 flex items-center justify-center transition-all shadow-sm"
                              title="Approve Request"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          )}

                          {item.status === 'Pending' && (
                            <button
                              onClick={() => openRejectModal(item)}
                              disabled={isSubmitting}
                              className="h-8 w-8 rounded-xl bg-red-500/10 text-red-600 hover:bg-red-500 hover:text-white border border-red-500/20 flex items-center justify-center transition-all shadow-sm"
                              title="Reject Request with Optional Reason"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal 1: Request View Inspection Modal */}
      {viewingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setViewingItem(null)}
              className="absolute right-4 top-4 p-1.5 rounded-full text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-[#94cb3d]/20 text-[#94cb3d] flex items-center justify-center font-bold">
                <Eye className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                  Request Inspection Details
                </h3>
                <p className="text-xs text-zinc-500">ID: {viewingItem.rawId}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
                <span className="text-xs font-bold text-zinc-500">Employee</span>
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  {viewingItem.employeeName} ({viewingItem.employeeId})
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
                <span className="text-xs font-bold text-zinc-500">Department</span>
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{viewingItem.department}</span>
              </div>

              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
                <span className="text-xs font-bold text-zinc-500">Category</span>
                <Badge variant="secondary" className="text-[10px]">{viewingItem.categoryLabel}</Badge>
              </div>

              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
                <span className="text-xs font-bold text-zinc-500">Value / Duration</span>
                <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">{viewingItem.amountOrDays || 'N/A'}</span>
              </div>

              <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
                <span className="text-xs font-bold text-zinc-500">Request Date</span>
                <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400">{viewingItem.requestDate}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-500">Current Status</span>
                <Badge
                  variant={
                    viewingItem.status === 'Approved'
                      ? 'success'
                      : viewingItem.status === 'Rejected'
                      ? 'destructive'
                      : 'brand'
                  }
                  className="text-[10px] font-bold"
                >
                  {viewingItem.status}
                </Badge>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Detailed Reason / Purpose:</span>
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed font-medium">
                {viewingItem.details}
              </div>
            </div>

            {viewingItem.rejectionReason && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400 font-medium space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" /> Rejection Note:
                </p>
                <p>{viewingItem.rejectionReason}</p>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3 border-t border-zinc-100 dark:border-zinc-800">
              {viewingItem.status === 'Pending' && (
                <>
                  <Button
                    onClick={() => openRejectModal(viewingItem)}
                    variant="outline"
                    className="rounded-xl text-xs font-bold text-red-600 border-red-200 hover:bg-red-50"
                  >
                    Reject Request
                  </Button>
                  <Button
                    onClick={() => handleApprove(viewingItem)}
                    className="bg-[#94cb3d] text-zinc-950 hover:bg-[#83b733] font-bold rounded-xl text-xs px-5 shadow-md shadow-[#94cb3d]/20"
                  >
                    Approve Request
                  </Button>
                </>
              )}
              <Button
                onClick={() => setViewingItem(null)}
                variant="secondary"
                className="rounded-xl text-xs font-bold"
              >
                Close View
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Rejection Modal with Optional Reason Field */}
      {rejectingItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setRejectingItem(null)}
              className="absolute right-4 top-4 p-1.5 rounded-full text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-red-500/10 text-red-600 flex items-center justify-center font-bold border border-red-500/20">
                <XCircle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                  Reject Request: {rejectingItem.employeeName}
                </h3>
                <p className="text-xs text-zinc-500">{rejectingItem.requestTitle}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 font-medium flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0" />
              <span>You can provide an optional rejection reason or leave it blank.</span>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                Rejection Reason <span className="text-zinc-400 font-normal">(Optional — Not mandatory)</span>
              </label>
              <textarea
                rows={3}
                placeholder="Type reason for rejection (optional)..."
                value={rejectionReasonText}
                onChange={(e) => setRejectionReasonText(e.target.value)}
                className="w-full p-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>

            <div className="pt-3 flex items-center justify-end gap-3 border-t border-zinc-100 dark:border-zinc-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectingItem(null)}
                className="rounded-xl text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleConfirmRejection}
                isLoading={isSubmitting}
                className="bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs px-5 shadow-md shadow-red-900/20"
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
