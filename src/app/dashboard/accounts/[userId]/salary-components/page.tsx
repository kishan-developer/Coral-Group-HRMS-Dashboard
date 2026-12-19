'use client';

import { useState, useEffect } from 'react';
import axiosInstance from '@/lib/axiosInstance';

interface SalaryComponent {
  id: string;
  name: string;
  type: 'earning' | 'deduction';
  amount: number;
  percentage: number;
  taxable: boolean;
  description: string;
}

export default function SalaryComponents() {
  const [activeTab, setActiveTab] = useState<'earning' | 'deduction'>('earning');
  const [components, setComponents] = useState<SalaryComponent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchComponents();
  }, []);

  const fetchComponents = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/payroll/salary/components');
      const raw = response.data?.data;
      if (Array.isArray(raw)) {
        setComponents(
          raw.map((c: any, idx: number) => ({
            id: c._id || c.id || String(idx),
            name: c.name || '',
            type: c.type === 'deduction' ? 'deduction' : 'earning',
            amount: Number(c.amount) || 0,
            percentage: Number(c.percentage) || 0,
            taxable: Boolean(c.taxable),
            description: c.description || '',
          }))
        );
      } else {
        setComponents([]);
      }
    } catch (error) {
      console.error('Error fetching salary components:', error);
      setComponents([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredComponents = components.filter((c) => c.type === activeTab);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleToggleTaxable = (id: string) => {
    setComponents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, taxable: !c.taxable } : c))
    );
  };

  const earnings = components.filter((c) => c.type === 'earning');
  const deductions = components.filter((c) => c.type === 'deduction');

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
          Salary Components
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Configure earnings and deductions for payroll calculation
        </p>
      </div>

      <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
        <div className="border-b border-zinc-200 dark:border-zinc-700">
          <nav className="flex gap-4 px-6">
            <button
              onClick={() => setActiveTab('earning')}
              className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'earning'
                  ? 'border-[#94cb3d] text-[#94cb3d]'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              Earnings
            </button>
            <button
              onClick={() => setActiveTab('deduction')}
              className={`py-4 px-2 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'deduction'
                  ? 'border-[#94cb3d] text-[#94cb3d]'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50'
              }`}
            >
              Deductions
            </button>
          </nav>
        </div>

        <div className="p-6">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-zinc-50 dark:bg-zinc-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Component Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Percentage
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Fixed Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Taxable
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-zinc-500">
                      Loading salary components...
                    </td>
                  </tr>
                ) : filteredComponents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
                      No records found.
                    </td>
                  </tr>
                ) : (
                  filteredComponents.map((component) => (
                    <tr key={component.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-zinc-900 dark:text-zinc-50">
                        {component.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-600 dark:text-zinc-400">
                        {component.description || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                        {component.percentage > 0 ? `${component.percentage}%` : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 dark:text-zinc-50">
                        {component.amount > 0 ? formatCurrency(component.amount) : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleTaxable(component.id)}
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            component.taxable
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                          }`}
                        >
                          {component.taxable ? 'Yes' : 'No'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Earnings Summary</h3>
          {earnings.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">No earning components configured.</p>
          ) : (
            <div className="space-y-3">
              {earnings.map((component) => (
                <div key={component.id} className="flex justify-between items-center">
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">{component.name}</span>
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                    {component.percentage > 0 ? `${component.percentage}%` : formatCurrency(component.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 p-6">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-4">Deductions Summary</h3>
          {deductions.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">No deduction components configured.</p>
          ) : (
            <div className="space-y-3">
              {deductions.map((component) => (
                <div key={component.id} className="flex justify-between items-center">
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">{component.name}</span>
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                    {component.percentage > 0 ? `${component.percentage}%` : formatCurrency(component.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
