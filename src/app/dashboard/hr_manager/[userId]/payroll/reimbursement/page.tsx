'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  Wallet,
  Plus,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  Download,
  CreditCard,
  X,
  ArrowUpRight,
  TrendingUp,
  Paperclip,
  Check,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import axiosInstance from '@/lib/axiosInstance';

export interface ReimbursementClaim {
  id: string;
  claimId: string;
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  department: string;
  avatar: string;
  category: 'Travel' | 'Medical' | 'Client Meeting' | 'Training' | 'Office Supplies' | 'Other';
  title: string;
  description: string;
  amount: number;
  dateSubmitted: string;
  status: 'Pending' | 'Approved' | 'Processed' | 'Rejected';
  receiptUrl?: string;
  receiptName?: string;
  approvedBy?: string;
  approvalDate?: string;
  rejectionReason?: string;
}

interface EmployeeOption {
  id: string;
  name: string;
  employeeId: string;
  department: string;
}

const getInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'NA';

export default function HRReimbursementPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [submitClaimModal, setSubmitClaimModal] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState<ReimbursementClaim | null>(null);
  const [rejectModalClaim, setRejectModalClaim] = useState<ReimbursementClaim | null>(null);
  const [rejectionInput, setRejectionInput] = useState('');

  // Submit Claim Form State
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [departmentsList, setDepartmentsList] = useState<string[]>([]);
  const [newEmployeeId, setNewEmployeeId] = useState('');
  const [newCategory, setNewCategory] = useState<ReimbursementClaim['category']>('Travel');
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const [claims, setClaims] = useState<ReimbursementClaim[]>([]);

  const fetchReimbursements = async () => {
    try {
      setLoading(true);
      const [claimsRes, empRes, deptRes] = await Promise.allSettled([
        axiosInstance.get('/reimbursements', { params: { pageSize: 100 } }),
        axiosInstance.get('/employees'),
        axiosInstance.get('/departments'),
      ]);

      if (claimsRes.status === 'fulfilled') {
        const raw = Array.isArray(claimsRes.value.data?.data?.items)
          ? claimsRes.value.data.data.items
          : Array.isArray(claimsRes.value.data?.data)
            ? claimsRes.value.data.data
            : [];
        const mapped: ReimbursementClaim[] = raw.map((c: any) => {
          const emp = typeof c.employeeId === 'object' && c.employeeId ? c.employeeId : {};
          const empName = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email || 'Unknown Employee';
          const rawStatus = String(c.status || 'Pending');
          const status: ReimbursementClaim['status'] =
            rawStatus === 'Paid' || rawStatus === 'Forwarded to Payroll' || rawStatus === 'Processed'
              ? 'Processed'
              : rawStatus === 'Approved'
                ? 'Approved'
                : rawStatus === 'Rejected'
                  ? 'Rejected'
                  : 'Pending';
          const firstDoc = Array.isArray(c.documents) && c.documents.length > 0 ? c.documents[0] : null;

          return {
            id: c._id || c.id || '',
            claimId: c.claimNumber || c.claimId || String(c._id || '').slice(-8).toUpperCase(),
            employeeId: emp.employeeId || String(c.employeeId || ''),
            employeeName: empName,
            employeeEmail: emp.email || '',
            department: typeof emp.department === 'object' ? emp.department?.name || 'Unassigned' : emp.department || 'Unassigned',
            avatar: getInitials(empName),
            category: c.claimType || c.category || 'Other',
            title: c.title || c.description || c.claimType || 'Expense Claim',
            description: c.description || '',
            amount: Number(c.amountClaimed ?? c.amount ?? 0),
            dateSubmitted: c.submittedOn
              ? String(c.submittedOn).split('T')[0]
              : c.claimDate
                ? String(c.claimDate).split('T')[0]
                : '',
            status,
            receiptUrl: firstDoc?.fileUrl,
            receiptName: firstDoc?.fileName,
            approvedBy: c.approvedBy,
            approvalDate: c.approvalDate ? String(c.approvalDate).split('T')[0] : undefined,
            rejectionReason: c.rejectionReason,
          };
        });
        setClaims(mapped);
      } else {
        setClaims([]);
      }

      if (empRes.status === 'fulfilled') {
        const rawEmps = Array.isArray(empRes.value.data?.data)
          ? empRes.value.data.data
          : Array.isArray(empRes.value.data?.data?.employees)
            ? empRes.value.data.data.employees
            : [];
        const mappedEmps: EmployeeOption[] = rawEmps.map((e: any) => ({
          id: e._id || e.id || '',
          name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || e.email || 'Unknown',
          employeeId: e.employeeId || '',
          department: typeof e.department === 'object' ? e.department?.name || '' : e.department || '',
        }));
        setEmployees(mappedEmps);
        if (mappedEmps.length > 0) {
          setNewEmployeeId((prev) => prev || mappedEmps[0].id);
        }
      } else {
        setEmployees([]);
      }

      if (deptRes.status === 'fulfilled') {
        const rawDepts = Array.isArray(deptRes.value.data?.data) ? deptRes.value.data.data : [];
        setDepartmentsList(rawDepts.map((d: any) => d.name).filter(Boolean));
      } else {
        setDepartmentsList([]);
      }
    } catch (error) {
      console.error('Error loading reimbursements:', error);
      setClaims([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReimbursements();
  }, []);

  const showNotification = (message: string, type: 'success' | 'info' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleApprove = async (claim: ReimbursementClaim) => {
    try {
      await axiosInstance.post(`/reimbursements/${claim.id}/approve`);
      showNotification(`Claim ${claim.claimId} approved for ${claim.employeeName}!`, 'success');
      if (selectedClaim?.id === claim.id) {
        setSelectedClaim({ ...selectedClaim, status: 'Approved' });
      }
      fetchReimbursements();
    } catch (error) {
      console.error('Error approving claim:', error);
      showNotification('Failed to approve claim.', 'error');
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalClaim) return;

    try {
      await axiosInstance.post(`/reimbursements/${rejectModalClaim.id}/reject`, {
        reason: rejectionInput || 'Rejected by HR Manager',
      });
      showNotification(`Claim ${rejectModalClaim.claimId} has been rejected.`, 'error');
      setRejectModalClaim(null);
      setRejectionInput('');
      fetchReimbursements();
    } catch (error) {
      console.error('Error rejecting claim:', error);
      showNotification('Failed to reject claim.', 'error');
    }
  };

  const handleMarkProcessed = async (claim: ReimbursementClaim) => {
    try {
      await axiosInstance.post(`/reimbursements/${claim.id}/forward-payroll`, {
        payrollMonth: new Date().toISOString().slice(0, 7),
      });
      showNotification(`Claim ${claim.claimId} forwarded to payroll!`, 'info');
      fetchReimbursements();
    } catch (error) {
      console.error('Error forwarding claim to payroll:', error);
      showNotification('Failed to forward claim to payroll.', 'error');
    }
  };

  const handleSubmitNewClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmployeeId || !newTitle || !newAmount) return;

    try {
      await axiosInstance.post('/reimbursements', {
        employeeId: newEmployeeId,
        claimType: newCategory,
        claimDate: new Date().toISOString(),
        amountClaimed: Number(newAmount),
        description: newDescription ? `${newTitle} - ${newDescription}` : newTitle,
      });
      setSubmitClaimModal(false);
      setNewTitle('');
      setNewAmount('');
      setNewDescription('');
      showNotification('New reimbursement claim submitted!', 'success');
      fetchReimbursements();
    } catch (error) {
      console.error('Error creating claim:', error);
      showNotification('Failed to submit reimbursement claim.', 'error');
    }
  };

  const departments = useMemo(() => {
    const fromClaims = claims.map((c) => c.department).filter(Boolean);
    return Array.from(new Set([...departmentsList, ...fromClaims]));
  }, [departmentsList, claims]);

  const filteredClaims = useMemo(() => {
    return claims.filter((c) => {
      const matchesSearch =
        c.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.claimId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.title.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
      const matchesCategory = categoryFilter === 'All' || c.category === categoryFilter;
      const matchesDept = departmentFilter === 'All' || c.department === departmentFilter;

      return matchesSearch && matchesStatus && matchesCategory && matchesDept;
    });
  }, [claims, searchTerm, statusFilter, categoryFilter, departmentFilter]);

  // Statistics
  const pendingAmount = claims
    .filter((c) => c.status === 'Pending')
    .reduce((acc, curr) => acc + curr.amount, 0);

  const approvedAmount = claims
    .filter((c) => c.status === 'Approved' || c.status === 'Processed')
    .reduce((acc, curr) => acc + curr.amount, 0);

  const pendingCount = claims.filter((c) => c.status === 'Pending').length;
  const processedCount = claims.filter((c) => c.status === 'Processed').length;
  const processedPct = claims.length > 0 ? Math.round((processedCount / claims.length) * 100) : 0;
  const totalClaimAmount = claims.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-xl text-white font-medium flex items-center gap-2.5 animate-in slide-in-from-top-4 duration-300 ${
            toast.type === 'success'
              ? 'bg-[#94cb3d]'
              : toast.type === 'error'
              ? 'bg-red-500'
              : 'bg-blue-600'
          }`}
        >
          <CheckCircle2 className="h-5 w-5" />
          <span className="text-sm">{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 tracking-tight">
              Payroll Reimbursements & Expense Claims
            </h1>
            <Badge variant="brand" className="text-[11px] px-2.5 py-0.5">
              HR Approval Desk
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Review, approve, and disburse employee travel, medical, training, and operational expense reimbursements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={fetchReimbursements}
            variant="outline"
            className="rounded-xl text-xs font-semibold"
          >
            <Download className="h-4 w-4 mr-1.5" /> Refresh Claims
          </Button>

          <Button
            onClick={() => setSubmitClaimModal(true)}
            className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-xl text-xs font-semibold shadow-md shadow-[#94cb3d]/20"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Submit Claim
          </Button>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Pending Approval</span>
            <div className="p-2 bg-amber-500/10 text-amber-500 rounded-xl">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              ₹{pendingAmount.toLocaleString('en-IN')}
            </span>
            <span className="text-xs font-bold text-amber-500">{pendingCount} Claims</span>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-zinc-400">Awaiting HR manager signoff</p>
        </Card>

        <Card className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Approved & Paid</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-600 rounded-xl">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              ₹{approvedAmount.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
            <ArrowUpRight className="h-3.5 w-3.5" /> Ready for payroll inclusion
          </p>
        </Card>

        <Card className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Total Claimed</span>
            <div className="p-2 bg-blue-500/10 text-blue-500 rounded-xl">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">
              ₹{totalClaimAmount.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-blue-500">{claims.length} total claims</p>
        </Card>

        <Card className="p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Payroll Disbursed</span>
            <div className="p-2 bg-purple-500/10 text-purple-600 rounded-xl">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">{processedPct}%</span>
            <span className="text-xs text-zinc-400">{processedCount} / {claims.length}</span>
          </div>
          <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div className="bg-[#94cb3d] h-full" style={{ width: `${processedPct}%` }} />
          </div>
        </Card>
      </div>

      {/* Filters & Search Controls */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <Input
            type="text"
            placeholder="Search claim ID, employee, title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 rounded-xl text-xs font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending Approval</option>
            <option value="Approved">Approved</option>
            <option value="Processed">Processed in Payroll</option>
            <option value="Rejected">Rejected</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Categories</option>
            <option value="Travel">Travel & Lodging</option>
            <option value="Medical">Medical Checkup</option>
            <option value="Client Meeting">Client Entertainment</option>
            <option value="Training">Training & Certs</option>
            <option value="Office Supplies">Office Supplies</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Claims Directory Table */}
      <Card className="rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-zinc-800 shadow-xs">
        <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Reimbursement Claims Directory</h3>
          <span className="text-xs text-zinc-400 font-semibold">Showing {filteredClaims.length} records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-medium">
            <thead className="bg-zinc-50 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Claim ID</th>
                <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Employee</th>
                <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Category & Title</th>
                <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Amount</th>
                <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Date Submitted</th>
                <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase">Status</th>
                <th className="px-4 py-3.5 text-xs font-semibold text-zinc-500 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-xs text-zinc-500">
                    Loading reimbursement claims...
                  </td>
                </tr>
              ) : filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-xs text-zinc-500">
                    No reimbursement claims found.
                  </td>
                </tr>
              ) : (
                filteredClaims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition-colors">
                    <td className="px-4 py-3.5 text-xs font-bold font-mono text-zinc-800 dark:text-zinc-200">
                      {claim.claimId}
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#94cb3d] to-[#7ab52f] text-white font-bold text-xs flex items-center justify-center shadow-xs">
                          {claim.avatar}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{claim.employeeName}</p>
                          <p className="text-[10px] text-zinc-400">{claim.department}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5 max-w-xs">
                      <Badge variant="secondary" className="text-[9px] mb-1">
                        {claim.category}
                      </Badge>
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">{claim.title}</p>
                    </td>

                    <td className="px-4 py-3.5 text-xs font-extrabold text-zinc-900 dark:text-zinc-50">
                      ₹{claim.amount.toLocaleString('en-IN')}
                    </td>

                    <td className="px-4 py-3.5 text-xs font-mono text-zinc-500">
                      {claim.dateSubmitted || '-'}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          claim.status === 'Approved'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : claim.status === 'Processed'
                            ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                            : claim.status === 'Pending'
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                            : 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/20'
                        }`}
                      >
                        {claim.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        onClick={() => setSelectedClaim(claim)}
                        className="px-2.5 py-1.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>

                      {claim.status === 'Pending' && (
                        <>
                          <button
                            onClick={() => handleApprove(claim)}
                            className="px-2.5 py-1.5 bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => setRejectModalClaim(claim)}
                            className="px-2.5 py-1.5 bg-red-500/10 text-red-600 hover:bg-red-500 hover:text-white rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}

                      {claim.status === 'Approved' && (
                        <button
                          onClick={() => handleMarkProcessed(claim)}
                          className="px-2.5 py-1.5 bg-blue-600 text-white hover:bg-blue-700 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CreditCard className="h-3.5 w-3.5" /> Pay in Payroll
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Claim Details Modal */}
      {selectedClaim && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">{selectedClaim.claimId}</h3>
                <p className="text-xs text-zinc-500">Submitted on {selectedClaim.dateSubmitted || '-'}</p>
              </div>
              <button onClick={() => setSelectedClaim(null)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-500">Claimant Employee:</span>
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  {selectedClaim.employeeName} {selectedClaim.employeeId ? `(${selectedClaim.employeeId})` : ''}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-500">Expense Category:</span>
                <Badge variant="brand" className="text-[10px]">
                  {selectedClaim.category}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-500">Claim Amount:</span>
                <span className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                  ₹{selectedClaim.amount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="space-y-1 text-xs">
              <span className="font-bold text-zinc-700 dark:text-zinc-300">Claim Description:</span>
              <p className="text-zinc-600 dark:text-zinc-400 p-3 bg-zinc-50 dark:bg-zinc-800/30 rounded-xl">
                {selectedClaim.description || '-'}
              </p>
            </div>

            {selectedClaim.receiptName && (
              <div className="flex items-center justify-between p-3 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-800/20 text-xs">
                <div className="flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-[#94cb3d]" />
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">{selectedClaim.receiptName}</span>
                </div>
                {selectedClaim.receiptUrl && (
                  <a
                    href={selectedClaim.receiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#94cb3d] hover:underline font-bold"
                  >
                    View Receipt
                  </a>
                )}
              </div>
            )}

            {selectedClaim.rejectionReason && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-600 dark:text-red-400">
                <span className="font-bold block mb-1">Rejection Reason:</span>
                {selectedClaim.rejectionReason}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <Button size="sm" variant="outline" onClick={() => setSelectedClaim(null)}>
                Close
              </Button>

              {selectedClaim.status === 'Pending' && (
                <Button size="sm" className="bg-[#94cb3d] text-white" onClick={() => handleApprove(selectedClaim)}>
                  Approve Claim
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModalClaim && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h3 className="text-sm font-bold text-red-600">Reject Reimbursement Claim</h3>
              <button onClick={() => setRejectModalClaim(null)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="space-y-4 text-xs">
              <p className="text-zinc-600 dark:text-zinc-400">
                Are you sure you want to reject claim <strong className="font-mono">{rejectModalClaim.claimId}</strong> for{' '}
                <strong>{rejectModalClaim.employeeName}</strong>?
              </p>

              <div>
                <label className="block font-semibold mb-1">Reason for Rejection *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Provide reason for rejection"
                  value={rejectionInput}
                  onChange={(e) => setRejectionInput(e.target.value)}
                  className="w-full p-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setRejectModalClaim(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-red-600 text-white">
                  Reject Claim
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit Claim Modal */}
      {submitClaimModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Submit Reimbursement Claim</h3>
              <button onClick={() => setSubmitClaimModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitNewClaim} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Employee *</label>
                <select
                  required
                  value={newEmployeeId}
                  onChange={(e) => setNewEmployeeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                >
                  {employees.length === 0 ? (
                    <option value="">No employees available</option>
                  ) : (
                    employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} {e.employeeId ? `(${e.employeeId})` : ''}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Expense Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ReimbursementClaim['category'])}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                >
                  <option value="Travel">Travel & Lodging</option>
                  <option value="Medical">Medical Reimbursement</option>
                  <option value="Client Meeting">Client Entertainment</option>
                  <option value="Training">Training & Certification</option>
                  <option value="Office Supplies">Office Supplies</option>
                  <option value="Other">Other Expenses</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Claim Title *</label>
                <Input
                  required
                  placeholder="Enter claim title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Amount (₹ INR) *</label>
                <Input
                  required
                  type="number"
                  min={0}
                  placeholder="Enter amount"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Detailed Description</label>
                <textarea
                  rows={2}
                  placeholder="Add itemized breakdown or details..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <Button type="button" variant="outline" size="sm" onClick={() => setSubmitClaimModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-[#94cb3d] text-white" disabled={!newEmployeeId}>
                  Submit Claim
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
