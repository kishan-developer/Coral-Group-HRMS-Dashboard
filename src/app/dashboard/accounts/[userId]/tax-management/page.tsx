'use client';

import { useState } from 'react';

interface TaxDeclaration {
  id: string;
  employeeId: string;
  name: string;
  panNumber: string;
  totalIncome: number;
  taxDeducted: number;
  investmentDeclared: number;
  investmentVerified: number;
  status: 'pending' | 'verified' | 'rejected';
  financialYear: string;
}

export default function TaxManagement() {
  const currentYear = new Date().getFullYear();
  const defaultFy = `${currentYear}-${String((currentYear + 1) % 100).padStart(2, '0')}`;
  const prevFy1 = `${currentYear - 1}-${String(currentYear % 100).padStart(2, '0')}`;
  const prevFy2 = `${currentYear - 2}-${String((currentYear - 1) % 100).padStart(2, '0')}`;

  const [selectedYear, setSelectedYear] = useState(defaultFy);
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [declarations, setDeclarations] = useState<TaxDeclaration[]>([]);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedDeclaration, setSelectedDeclaration] = useState<TaxDeclaration | null>(null);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const filteredDeclarations = declarations.filter((d) => {
    const matchesYear = d.financialYear === selectedYear;
    const matchesStatus = selectedStatus === 'All' || d.status === selectedStatus;
    return matchesYear && matchesStatus;
  });

  const totalTdsCollected = filteredDeclarations.reduce((sum, d) => sum + d.taxDeducted, 0);
  const totalInvestments = filteredDeclarations.reduce((sum, d) => sum + d.investmentDeclared, 0);
  const pendingVerificationCount = filteredDeclarations.filter((d) => d.status === 'pending').length;

  const handleVerify = (id: string) => {
    setDeclarations((prev) =>
      prev.map((decl) => (decl.id === id ? { ...decl, status: 'verified' as const } : decl))
    );
  };

  const handleView = (id: string) => {
    const declaration = declarations.find((d) => d.id === id);
    if (declaration) {
      setSelectedDeclaration(declaration);
      setShowViewModal(true);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          Tax Management
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Manage TDS calculations, tax declarations, and Form 16 generation
        </p>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6 mb-6">
        <div className="flex flex-wrap gap-4">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value={defaultFy}>{defaultFy}</option>
            <option value={prevFy1}>{prevFy1}</option>
            <option value={prevFy2}>{prevFy2}</option>
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-md bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#94cb3d]"
          >
            <option value="All">All Status</option>
            <option value="pending">Pending Verification</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px]">
            <thead className="bg-zinc-50 dark:bg-zinc-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  PAN Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Total Income
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Tax Deducted
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Investment Declared
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Investment Verified
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
              {filteredDeclarations.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredDeclarations.map((declaration) => (
                  <tr key={declaration.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{declaration.name}</div>
                        <div className="text-sm text-zinc-600 dark:text-zinc-400">{declaration.employeeId}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400 font-mono">
                      {declaration.panNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      {formatCurrency(declaration.totalIncome)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 dark:text-red-400">
                      {formatCurrency(declaration.taxDeducted)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {formatCurrency(declaration.investmentDeclared)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-400">
                      {formatCurrency(declaration.investmentVerified)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          declaration.status === 'verified'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                            : declaration.status === 'rejected'
                            ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300'
                        }`}
                      >
                        {declaration.status.charAt(0).toUpperCase() + declaration.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        {declaration.status === 'pending' && (
                          <button
                            onClick={() => handleVerify(declaration.id)}
                            className="text-[#94cb3d] hover:text-[#7ab52f]"
                          >
                            Verify
                          </button>
                        )}
                        <button
                          onClick={() => handleView(declaration.id)}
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

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Tax Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Total TDS Collected</span>
              <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(totalTdsCollected)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Total Investments Declared</span>
              <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(totalInvestments)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-zinc-600 dark:text-zinc-400">Pending Verification</span>
              <span className="text-sm font-medium text-amber-600 dark:text-amber-400">{pendingVerificationCount}</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Filing Status</h3>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No statutory filing deadlines or tax declarations recorded for FY {selectedYear}.
          </p>
        </div>
      </div>

      {showViewModal && selectedDeclaration && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Tax Declaration Details</h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Employee</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedDeclaration.name}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">PAN Number</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedDeclaration.panNumber}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Total Income</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedDeclaration.totalIncome)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Tax Deducted</p>
                <p className="font-medium text-red-600 dark:text-red-400">{formatCurrency(selectedDeclaration.taxDeducted)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Investment Declared</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedDeclaration.investmentDeclared)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Investment Verified</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{formatCurrency(selectedDeclaration.investmentVerified)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Status</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedDeclaration.status}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600 dark:text-zinc-400">Financial Year</p>
                <p className="font-medium text-zinc-900 dark:text-zinc-50">{selectedDeclaration.financialYear}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setShowViewModal(false);
                setSelectedDeclaration(null);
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
