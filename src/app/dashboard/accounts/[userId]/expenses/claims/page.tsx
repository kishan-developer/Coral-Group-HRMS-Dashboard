'use client';

import { useState, useEffect } from 'react';
import { Search, Download, Eye, CheckCircle2, FileText, ChevronLeft } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';

interface ExpenseClaim {
  id: string;
  claimNumber: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  category: string;
  expenseDate: string;
  submittedDate: string;
  amount: number;
  approvedAmount: number;
  description: string;
  attachments: Array<{ name: string; url: string }>;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Forwarded to Payroll' | 'Paid';
  timeline: Array<{ date: string; action: string; description: string; actor: string }>;
  paymentReference?: string;
}

export default function ExpenseClaims() {
  const [claims, setClaims] = useState<ExpenseClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClaim, setSelectedClaim] = useState<ExpenseClaim | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [verificationAmount, setVerificationAmount] = useState(0);
  const [paymentReference, setPaymentReference] = useState('');

  useEffect(() => {
    fetchClaims();
  }, []);

  const fetchClaims = async () => {
    setLoading(true);
    try {
      const [reimbRes, empRes] = await Promise.allSettled([
        axiosInstance.get('/reimbursements', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/employees'),
      ]);

      const empList: any[] =
        empRes.status === 'fulfilled' && Array.isArray(empRes.value.data?.data)
          ? empRes.value.data.data
          : [];
      const empMap = new Map<string, any>();
      empList.forEach((e) => {
        if (e._id) empMap.set(String(e._id), e);
        if (e.employeeId) empMap.set(String(e.employeeId), e);
      });

      const items: any[] =
        reimbRes.status === 'fulfilled' && Array.isArray(reimbRes.value.data?.data?.items)
          ? reimbRes.value.data.data.items
          : [];

      const mapped: ExpenseClaim[] = items.map((item, idx) => {
        const rawEmp = item.employeeId;
        const empObj =
          typeof rawEmp === 'object' && rawEmp !== null ? rawEmp : empMap.get(String(rawEmp));
        const amount = Number(item.amountClaimed) || 0;
        const status: ExpenseClaim['status'] = item.status || 'Pending';

        return {
          id: item._id,
          claimNumber: `EXP-${String(item._id || idx + 1).slice(-6).toUpperCase()}`,
          employeeId: empObj?.employeeId || (typeof rawEmp === 'string' ? rawEmp : ''),
          employeeName:
            empObj
              ? `${empObj.firstName || ''} ${empObj.lastName || ''}`.trim() || empObj.email || 'Employee'
              : 'Employee',
          department: empObj?.department || 'Unassigned',
          designation: empObj?.designation || empObj?.role || '-',
          category: item.claimType || 'Other',
          expenseDate: item.claimDate || item.submittedOn || '',
          submittedDate: item.submittedOn || item.createdAt || '',
          amount,
          approvedAmount: status === 'Rejected' ? 0 : status === 'Pending' ? 0 : amount,
          description: item.description || '-',
          attachments: Array.isArray(item.documents)
            ? item.documents.map((d: any) => ({ name: d.name || 'Receipt', url: d.url || '' }))
            : [],
          status,
          timeline: Array.isArray(item.timeline) ? item.timeline : [],
          paymentReference: item.payrollReferenceId,
        };
      });

      setClaims(mapped);
    } catch (error) {
      console.error('Error fetching expense claims:', error);
      setClaims([]);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const departments = Array.from(new Set(claims.map((c) => c.department).filter(Boolean)));
  const categories = Array.from(new Set(claims.map((c) => c.category).filter(Boolean)));

  const filteredClaims = claims.filter((claim) => {
    const matchesTab =
      activeTab === 'All' ||
      (activeTab === 'Pending' && claim.status === 'Pending') ||
      (activeTab === 'Approved' && (claim.status === 'Approved' || claim.status === 'Forwarded to Payroll')) ||
      (activeTab === 'Rejected' && claim.status === 'Rejected') ||
      (activeTab === 'Paid' && claim.status === 'Paid');
    const matchesStatus = selectedStatus === 'All' || claim.status === selectedStatus;
    const matchesDepartment = selectedDepartment === 'All' || claim.department === selectedDepartment;
    const matchesCategory = selectedCategory === 'All' || claim.category === selectedCategory;
    const matchesSearch =
      searchTerm === '' ||
      claim.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      claim.claimNumber.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesTab && matchesStatus && matchesDepartment && matchesCategory && matchesSearch;
  });

  const totalClaims = claims.length;
  const pendingClaims = claims.filter((c) => c.status === 'Pending').length;
  const approvedClaims = claims.filter((c) => c.status === 'Approved' || c.status === 'Forwarded to Payroll').length;
  const rejectedClaims = claims.filter((c) => c.status === 'Rejected').length;
  const paidClaims = claims.filter((c) => c.status === 'Paid').length;
  const totalClaimAmount = claims.reduce((sum, c) => sum + c.amount, 0);
  const totalApprovedAmount = claims.reduce((sum, c) => sum + c.approvedAmount, 0);

  const handleView = (claim: ExpenseClaim) => {
    setSelectedClaim(claim);
    setVerificationAmount(claim.amount);
    setPaymentReference(claim.paymentReference || '');
    setShowViewModal(true);
  };

  const handleApprove = async () => {
    if (!selectedClaim) return;
    try {
      if (verificationAmount !== selectedClaim.amount && verificationAmount > 0) {
        await axiosInstance.put(`/reimbursements/${selectedClaim.id}`, {
          amountClaimed: verificationAmount,
        });
      }
      await axiosInstance.post(`/reimbursements/${selectedClaim.id}/approve`);
      setShowViewModal(false);
      await fetchClaims();
    } catch (error) {
      console.error('Error approving claim:', error);
    }
  };

  const handleReject = async () => {
    if (!selectedClaim) return;
    const remarks = prompt('Please enter rejection reason:');
    if (remarks === null) return;
    try {
      await axiosInstance.post(`/reimbursements/${selectedClaim.id}/reject`, {
        rejectionReason: remarks || 'Rejected by Accounts',
      });
      setShowViewModal(false);
      await fetchClaims();
    } catch (error) {
      console.error('Error rejecting claim:', error);
    }
  };

  const handleProcessPayment = async () => {
    if (!selectedClaim) return;
    try {
      await axiosInstance.post(`/reimbursements/${selectedClaim.id}/mark-paid`, {
        payrollReferenceId: paymentReference || `PAY-${Date.now()}`,
      });
      setShowViewModal(false);
      await fetchClaims();
    } catch (error) {
      console.error('Error marking claim paid:', error);
    }
  };

  const handleExportCsv = () => {
    if (filteredClaims.length === 0) return;
    const headers = ['Claim ID', 'Employee', 'Employee ID', 'Department', 'Category', 'Amount', 'Status', 'Submitted'];
    const csv = [
      headers.join(','),
      ...filteredClaims.map((c) =>
        [c.claimNumber, c.employeeName, c.employeeId, c.department, c.category, c.amount, c.status, c.submittedDate]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expense-claims.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300';
      case 'Approved':
        return 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300';
      case 'Forwarded to Payroll':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300';
      case 'Paid':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'Rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-6 space-y-6 overflow-x-hidden">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Expense Claims Management</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">Manage employee reimbursement requests and approvals</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Total Claims</p>
          <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{totalClaims}</p>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Pending Approval</p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{pendingClaims}</p>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Approved Claims</p>
          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{approvedClaims}</p>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Rejected Claims</p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{rejectedClaims}</p>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Paid Claims</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{paidClaims}</p>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Total Claim Amount</p>
          <p className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{formatCurrency(totalClaimAmount)}</p>
        </div>
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">Total Approved Amount</p>
          <p className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{formatCurrency(totalApprovedAmount)}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-zinc-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search employee or claim ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
              />
            </div>
          </div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Forwarded to Payroll">Forwarded to Payroll</option>
            <option value="Paid">Paid</option>
            <option value="Rejected">Rejected</option>
          </select>
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            onClick={handleExportCsv}
            disabled={filteredClaims.length === 0}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="border-b border-zinc-200 dark:border-zinc-700">
        <nav className="flex gap-4">
          {['All', 'Pending', 'Approved', 'Rejected', 'Paid'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-[#94cb3d] text-[#94cb3d]'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              {tab} Claims
            </button>
          ))}
        </nav>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-zinc-50 dark:bg-zinc-900">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Claim ID</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Employee</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Dept</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Type</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Submitted</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Amount</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Approved</th>
                <th className="px-3 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Status</th>
                <th className="px-3 py-2 text-right text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-zinc-500">
                    Loading expense claims...
                  </td>
                </tr>
              ) : filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredClaims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                    <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">{claim.claimNumber}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{claim.employeeName}</div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">{claim.employeeId}</div>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">{claim.department}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">{claim.category}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {claim.submittedDate ? new Date(claim.submittedDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(claim.amount)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(claim.approvedAmount)}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(claim.status)}`}>
                        {claim.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleView(claim)}
                        className="text-[#94cb3d] hover:text-[#7ab52f] inline-flex items-center gap-1"
                      >
                        <Eye className="h-4 w-4" />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showViewModal && selectedClaim && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-4xl w-full my-8">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Claim Details</h2>
                <p className="text-zinc-600 dark:text-zinc-400">{selectedClaim.claimNumber}</p>
              </div>
              <button
                onClick={() => setShowViewModal(false)}
                className="text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-6 max-h-[60vh] overflow-y-auto">
              <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-3">Employee Information</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-zinc-600 dark:text-zinc-400">Name</p>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedClaim.employeeName}</p>
                  </div>
                  <div>
                    <p className="text-zinc-600 dark:text-zinc-400">Employee ID</p>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedClaim.employeeId}</p>
                  </div>
                  <div>
                    <p className="text-zinc-600 dark:text-zinc-400">Department</p>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedClaim.department}</p>
                  </div>
                  <div>
                    <p className="text-zinc-600 dark:text-zinc-400">Designation</p>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedClaim.designation}</p>
                  </div>
                </div>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-3">Expense Details</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-zinc-600 dark:text-zinc-400">Claim Number</p>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedClaim.claimNumber}</p>
                  </div>
                  <div>
                    <p className="text-zinc-600 dark:text-zinc-400">Expense Date</p>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">
                      {selectedClaim.expenseDate ? new Date(selectedClaim.expenseDate).toLocaleDateString() : '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-600 dark:text-zinc-400">Category</p>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedClaim.category}</p>
                  </div>
                  <div>
                    <p className="text-zinc-600 dark:text-zinc-400">Claimed Amount</p>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedClaim.amount)}</p>
                  </div>
                  <div>
                    <p className="text-zinc-600 dark:text-zinc-400">Status</p>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedClaim.status)}`}>
                      {selectedClaim.status}
                    </span>
                  </div>
                  <div className="md:col-span-3">
                    <p className="text-zinc-600 dark:text-zinc-400">Description</p>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedClaim.description}</p>
                  </div>
                </div>
              </div>

              {selectedClaim.attachments.length > 0 && (
                <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-3">Receipt Attachments</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedClaim.attachments.map((attachment, index) => (
                      <a
                        key={index}
                        href={attachment.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 bg-white dark:bg-zinc-800 px-3 py-2 rounded-md border border-zinc-200 dark:border-zinc-700 text-sm text-blue-600 hover:underline"
                      >
                        <FileText className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
                        <span>{attachment.name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {selectedClaim.timeline.length > 0 && (
                <div className="bg-zinc-50 dark:bg-zinc-900 p-4 rounded-lg">
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-3">Approval Workflow</h3>
                  <div className="space-y-3">
                    {selectedClaim.timeline.map((step, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/20 flex items-center justify-center">
                          <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                            {step.action} ({step.actor})
                          </p>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400">
                            {step.date ? new Date(step.date).toLocaleString() : ''} — {step.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedClaim.status === 'Pending' && (
                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-3">Accounts Verification</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400">Claim Amount</p>
                        <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedClaim.amount)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-zinc-600 dark:text-zinc-400">Verified Amount</p>
                        <input
                          type="number"
                          value={verificationAmount}
                          onChange={(e) => setVerificationAmount(Number(e.target.value))}
                          className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
                        />
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={handleApprove}
                        className="px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors"
                      >
                        Approve
                      </button>
                      <button
                        onClick={handleReject}
                        className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {(selectedClaim.status === 'Approved' || selectedClaim.status === 'Forwarded to Payroll') && (
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
                  <h3 className="font-semibold text-zinc-900 dark:text-zinc-50 mb-3">Payment Processing</h3>
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-2">Payment Reference Number</p>
                      <input
                        type="text"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="Optional reference number"
                        className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
                      />
                    </div>
                    <button
                      onClick={handleProcessPayment}
                      className="px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors"
                    >
                      Mark as Paid
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
