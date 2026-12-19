'use client';

import { useState, useEffect } from 'react';
import axiosInstance from '@/lib/axiosInstance';

interface Reimbursement {
  id: string;
  employeeId: string;
  name: string;
  type: string;
  amount: number;
  date: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid' | 'forwarded';
  rawStatus: string;
  description: string;
}

export default function Reimbursements() {
  const [selectedType, setSelectedType] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [reimbursements, setReimbursements] = useState<Reimbursement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedReimbursement, setSelectedReimbursement] = useState<Reimbursement | null>(null);

  useEffect(() => {
    fetchReimbursements();
  }, []);

  const mapStatus = (status: string): Reimbursement['status'] => {
    const normalized = (status || '').toLowerCase();
    if (normalized === 'approved') return 'approved';
    if (normalized === 'rejected') return 'rejected';
    if (normalized === 'paid') return 'paid';
    if (normalized.includes('forward')) return 'forwarded';
    return 'pending';
  };

  const fetchReimbursements = async () => {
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

      const mapped: Reimbursement[] = items.map((item) => {
        const rawEmp = item.employeeId;
        const empObj =
          typeof rawEmp === 'object' && rawEmp !== null ? rawEmp : empMap.get(String(rawEmp));
        return {
          id: item._id,
          employeeId: empObj?.employeeId || (typeof rawEmp === 'string' ? rawEmp : ''),
          name:
            empObj
              ? `${empObj.firstName || ''} ${empObj.lastName || ''}`.trim() || empObj.email || 'Employee'
              : 'Employee',
          type: item.claimType || 'Other',
          amount: Number(item.amountClaimed) || 0,
          date: item.claimDate
            ? String(item.claimDate).split('T')[0]
            : item.submittedOn
            ? String(item.submittedOn).split('T')[0]
            : '',
          status: mapStatus(item.status),
          rawStatus: item.status || 'Pending',
          description: item.description || '-',
        };
      });

      setReimbursements(mapped);
    } catch (error) {
      console.error('Error fetching reimbursements:', error);
      setReimbursements([]);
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

  const handleApprove = async (id: string) => {
    try {
      await axiosInstance.post(`/reimbursements/${id}/approve`);
      setReimbursements((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'approved', rawStatus: 'Approved' } : r))
      );
    } catch (error) {
      console.error('Error approving reimbursement:', error);
    }
  };

  const handleReject = async (id: string) => {
    try {
      await axiosInstance.post(`/reimbursements/${id}/reject`, { rejectionReason: 'Rejected by Accounts' });
      setReimbursements((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'rejected', rawStatus: 'Rejected' } : r))
      );
    } catch (error) {
      console.error('Error rejecting reimbursement:', error);
    }
  };

  const handlePayment = async (id: string) => {
    try {
      await axiosInstance.post(`/reimbursements/${id}/mark-paid`, { payrollReferenceId: `PAY-${Date.now()}` });
      setReimbursements((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'paid', rawStatus: 'Paid' } : r))
      );
    } catch (error) {
      console.error('Error processing payment:', error);
    }
  };

  const handleView = (id: string) => {
    const reimbursement = reimbursements.find((r) => r.id === id);
    if (reimbursement) {
      setSelectedReimbursement(reimbursement);
      setShowViewModal(true);
    }
  };

  const filteredReimbursements = reimbursements.filter((r) => {
    const matchesType = selectedType === 'All' || r.type.toLowerCase() === selectedType.toLowerCase();
    const matchesStatus = selectedStatus === 'All' || r.status === selectedStatus;
    return matchesType && matchesStatus;
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          Reimbursements
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Process and manage employee reimbursement requests
        </p>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6 mb-6">
        <div className="flex flex-wrap gap-4">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Types</option>
            <option value="Travel">Travel</option>
            <option value="Food">Food</option>
            <option value="Medical">Medical</option>
            <option value="Internet">Internet</option>
            <option value="Fuel">Fuel</option>
            <option value="Other">Other</option>
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="forwarded">Forwarded to Payroll</option>
            <option value="rejected">Rejected</option>
            <option value="paid">Paid</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-zinc-50 dark:bg-zinc-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-zinc-500">
                    Loading reimbursements...
                  </td>
                </tr>
              ) : filteredReimbursements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredReimbursements.map((reimbursement) => (
                  <tr key={reimbursement.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{reimbursement.name}</div>
                        <div className="text-sm text-zinc-600 dark:text-zinc-400">{reimbursement.employeeId}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {reimbursement.type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(reimbursement.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {reimbursement.date || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-600 dark:text-zinc-400 max-w-xs truncate">
                      {reimbursement.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          reimbursement.status === 'approved'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                            : reimbursement.status === 'paid'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                            : reimbursement.status === 'rejected'
                            ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300'
                        }`}
                      >
                        {reimbursement.rawStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        {reimbursement.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleApprove(reimbursement.id)}
                              className="text-[#94cb3d] hover:text-[#7ab52f]"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(reimbursement.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {(reimbursement.status === 'approved' || reimbursement.status === 'forwarded') && (
                          <button
                            onClick={() => handlePayment(reimbursement.id)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            Process Payment
                          </button>
                        )}
                        <button
                          onClick={() => handleView(reimbursement.id)}
                          className="text-purple-600 hover:text-purple-800"
                        >
                          View Details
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

      <div className="mt-6 bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Reimbursement Workflow</h3>
        <div className="flex items-center justify-between text-sm flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-zinc-300 dark:bg-zinc-600"></div>
            <span className="text-zinc-600 dark:text-zinc-400">Employee Request</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber-500"></div>
            <span className="text-zinc-600 dark:text-zinc-400">Manager Approval</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="text-zinc-600 dark:text-zinc-400">Accounts Verification</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span className="text-zinc-600 dark:text-zinc-400">Payment</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-purple-500"></div>
            <span className="text-zinc-600 dark:text-zinc-400">Closed</span>
          </div>
        </div>
      </div>

      {showViewModal && selectedReimbursement && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Reimbursement Details</h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedReimbursement.name}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee ID</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedReimbursement.employeeId}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Type</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedReimbursement.type}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Amount</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedReimbursement.amount)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Date</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedReimbursement.date || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Description</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedReimbursement.description}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Status</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedReimbursement.rawStatus}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setShowViewModal(false);
                setSelectedReimbursement(null);
              }}
              className="mt-6 w-full px-4 py-2 bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 rounded-md hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
