'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import axiosInstance from '@/lib/axiosInstance';

interface Loan {
  id: string;
  employeeId: string;
  name: string;
  loanType: 'Personal' | 'Housing' | 'Education' | 'Medical' | 'Emergency' | 'Other';
  loanAmount: number;
  emi: number;
  balance: number;
  tenureMonths: number;
  interestRate: number;
  startDate: string;
  purpose?: string;
  status: string;
}

const LOAN_TYPES: Loan['loanType'][] = ['Personal', 'Housing', 'Education', 'Medical', 'Emergency', 'Other'];

export default function LoansAndAdvances() {
  const params = useParams();
  const userId = params.userId as string;

  const [selectedType, setSelectedType] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [loans, setLoans] = useState<Loan[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [newLoan, setNewLoan] = useState({
    employeeId: '',
    loanType: 'Personal' as Loan['loanType'],
    amount: '',
    tenureMonths: '12',
    interestRate: '0',
    purpose: '',
  });

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    setLoading(true);
    try {
      const [loansRes, empRes] = await Promise.allSettled([
        axiosInstance.get('/loans', { params: { page: 1, pageSize: 100 } }),
        axiosInstance.get('/employees'),
      ]);

      const empList: any[] =
        empRes.status === 'fulfilled' && Array.isArray(empRes.value.data?.data)
          ? empRes.value.data.data
          : [];
      setEmployees(empList);

      const empMap = new Map<string, any>();
      empList.forEach((e) => {
        if (e._id) empMap.set(String(e._id), e);
        if (e.employeeId) empMap.set(String(e.employeeId), e);
      });

      const items: any[] =
        loansRes.status === 'fulfilled' && Array.isArray(loansRes.value.data?.data?.items)
          ? loansRes.value.data.data.items
          : [];

      const mapped: Loan[] = items.map((item) => {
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
          loanType: item.loanType || 'Personal',
          loanAmount: Number(item.amount) || 0,
          emi: Math.round(Number(item.monthlyInstallment) || 0),
          balance: Math.round(Number(item.remainingAmount) || 0),
          tenureMonths: Number(item.tenureMonths) || 1,
          interestRate: Number(item.interestRate) || 0,
          startDate: item.startDate ? String(item.startDate).split('T')[0] : '',
          purpose: item.purpose || '',
          status: item.status || 'Pending',
        };
      });

      setLoans(mapped);
    } catch (error) {
      console.error('Error fetching loans:', error);
      setLoans([]);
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

  const handleCreateLoan = async () => {
    if (!newLoan.employeeId || !newLoan.amount || !newLoan.tenureMonths) return;
    setSubmitting(true);
    try {
      await axiosInstance.post('/loans/create', {
        employeeId: newLoan.employeeId,
        loanType: newLoan.loanType,
        amount: Number(newLoan.amount),
        tenureMonths: Number(newLoan.tenureMonths),
        interestRate: Number(newLoan.interestRate) || 0,
        purpose: newLoan.purpose,
      });
      setShowCreateModal(false);
      setNewLoan({
        employeeId: '',
        loanType: 'Personal',
        amount: '',
        tenureMonths: '12',
        interestRate: '0',
        purpose: '',
      });
      await fetchLoans();
    } catch (error) {
      console.error('Error creating loan:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveLoan = async (id: string) => {
    try {
      await axiosInstance.post(`/loans/${id}/approve`, { approvedBy: userId });
      setLoans((prev) => prev.map((loan) => (loan.id === id ? { ...loan, status: 'Approved' } : loan)));
    } catch (error) {
      console.error('Error approving loan:', error);
    }
  };

  const handleRejectLoan = async (id: string) => {
    try {
      await axiosInstance.post(`/loans/${id}/reject`, { rejectionReason: 'Rejected by Accounts' });
      setLoans((prev) => prev.map((loan) => (loan.id === id ? { ...loan, status: 'Rejected' } : loan)));
    } catch (error) {
      console.error('Error rejecting loan:', error);
    }
  };

  const handleViewLoan = (id: string) => {
    const loan = loans.find((l) => l.id === id);
    if (loan) {
      setSelectedLoan(loan);
      setShowViewModal(true);
    }
  };

  const handleViewSchedule = (id: string) => {
    const loan = loans.find((l) => l.id === id);
    if (loan) {
      setSelectedLoan(loan);
      setShowScheduleModal(true);
    }
  };

  const filteredLoans = loans.filter((l) => {
    const matchesType = selectedType === 'All' || l.loanType === selectedType;
    const matchesStatus = selectedStatus === 'All' || l.status.toLowerCase() === selectedStatus.toLowerCase();
    return matchesType && matchesStatus;
  });

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
            Loans & Advances
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Manage employee salary advances and loans
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create New Loan
        </button>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6 mb-6">
        <div className="flex flex-wrap gap-4">
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Types</option>
            {LOAN_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Active">Active</option>
            <option value="Completed">Completed</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="bg-zinc-50 dark:bg-zinc-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Loan Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Loan Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">EMI</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Balance</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Start Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-sm text-zinc-500">
                    Loading loans...
                  </td>
                </tr>
              ) : filteredLoans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{loan.name}</div>
                        <div className="text-sm text-zinc-600 dark:text-zinc-400">{loan.employeeId}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {loan.loanType}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(loan.loanAmount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {formatCurrency(loan.emi)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(loan.balance)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {loan.startDate || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          loan.status === 'Active' || loan.status === 'Approved'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                            : loan.status === 'Completed'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                            : loan.status === 'Rejected' || loan.status === 'Defaulted'
                            ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300'
                        }`}
                      >
                        {loan.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        {loan.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => handleApproveLoan(loan.id)}
                              className="text-[#94cb3d] hover:text-[#7ab52f]"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleRejectLoan(loan.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleViewLoan(loan.id)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleViewSchedule(loan.id)}
                          className="text-purple-600 hover:text-purple-800"
                        >
                          Schedule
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

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Create New Loan</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Employee</label>
                <select
                  value={newLoan.employeeId}
                  onChange={(e) => setNewLoan({ ...newLoan, employeeId: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
                >
                  <option value="">Select Employee</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {`${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.email} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Loan Type</label>
                <select
                  value={newLoan.loanType}
                  onChange={(e) => setNewLoan({ ...newLoan, loanType: e.target.value as Loan['loanType'] })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
                >
                  {LOAN_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Amount (INR)</label>
                <input
                  type="number"
                  value={newLoan.amount}
                  onChange={(e) => setNewLoan({ ...newLoan, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Tenure (Months)</label>
                  <input
                    type="number"
                    min="1"
                    value={newLoan.tenureMonths}
                    onChange={(e) => setNewLoan({ ...newLoan, tenureMonths: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Interest Rate (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={newLoan.interestRate}
                    onChange={(e) => setNewLoan({ ...newLoan, interestRate: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Purpose</label>
                <textarea
                  rows={2}
                  value={newLoan.purpose}
                  onChange={(e) => setNewLoan({ ...newLoan, purpose: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateLoan}
                disabled={submitting}
                className="flex-1 px-4 py-2 bg-[#94cb3d] text-white rounded-md hover:bg-[#7ab52f] disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create Loan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showViewModal && selectedLoan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Loan Details</h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedLoan.name}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee ID</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedLoan.employeeId}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Loan Type</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedLoan.loanType}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Loan Amount</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedLoan.loanAmount)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">EMI</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedLoan.emi)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Balance</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedLoan.balance)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Status</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedLoan.status}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setShowViewModal(false);
                setSelectedLoan(null);
              }}
              className="mt-6 w-full px-4 py-2 bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 rounded-md hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {showScheduleModal && selectedLoan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">EMI Schedule</h3>
            <div className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">
              <p>Loan: {selectedLoan.name}</p>
              <p>Amount: {formatCurrency(selectedLoan.loanAmount)}</p>
              <p>EMI: {formatCurrency(selectedLoan.emi)} ({selectedLoan.tenureMonths} months)</p>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-zinc-50 dark:bg-zinc-900">
                  <th className="px-4 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">Month</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">EMI</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">Projected Balance</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: Math.min(selectedLoan.tenureMonths, 24) }, (_, idx) => idx + 1).map((month) => (
                  <tr key={month} className="border-b border-zinc-200 dark:border-zinc-700">
                    <td className="px-4 py-2 text-sm text-zinc-900 dark:text-zinc-50">Month {month}</td>
                    <td className="px-4 py-2 text-sm text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedLoan.emi)}</td>
                    <td className="px-4 py-2 text-sm text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(Math.max(0, selectedLoan.balance - month * selectedLoan.emi))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              onClick={() => {
                setShowScheduleModal(false);
                setSelectedLoan(null);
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
