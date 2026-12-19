'use client';

import { useState, useEffect } from 'react';
import {
  Settings,
  Wallet,
  Building2,
  ShieldCheck,
  FileText,
  Save,
  CheckCircle2,
  ClipboardList,
  Palette,
  AlertCircle,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import axiosInstance from '@/lib/axiosInstance';

export default function AccountSettingsPage() {
  const [activeTab, setActiveTab] = useState<'payroll' | 'bank' | 'pf' | 'esi' | 'tax' | 'template'>('payroll');
  const [toast, setToast] = useState<{ message: string; type?: 'success' | 'error' } | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [payrollSettings, setPayrollSettings] = useState({
    cycle: 'Monthly',
    paymentDay: '',
    cutoffDay: '',
    calculationMethod: 'Actual Days',
  });

  const [bankSettings, setBankSettings] = useState({
    accountNumber: '',
    ifscCode: '',
    bankName: '',
  });

  const [pfSettings, setPfSettings] = useState({
    employerContribution: '',
    employeeContribution: '',
    pfNumber: '',
  });

  const [esiSettings, setEsiSettings] = useState({
    employerContribution: '',
    employeeContribution: '',
    esiNumber: '',
  });

  const [taxSettings, setTaxSettings] = useState({
    tdsRate: '',
    professionalTax: '',
  });

  const [payslipTemplate, setPayslipTemplate] = useState<'standard' | 'detailed' | 'custom'>('standard');

  useEffect(() => {
    fetchCompanySettings();
  }, []);

  const fetchCompanySettings = async () => {
    setLoading(true);
    try {
      const companiesRes = await axiosInstance.get('/companies', { params: { limit: 1 } });
      const companies = companiesRes.data?.data?.companies;
      if (Array.isArray(companies) && companies.length > 0) {
        const activeCompany = companies[0];
        const id = activeCompany._id || activeCompany.id;
        setCompanyId(id);

        const settingsRes = await axiosInstance.get(`/companies/${id}/settings`);
        const accountsConfig = settingsRes.data?.data?.accounts || {};

        if (accountsConfig.payrollSettings) {
          setPayrollSettings((prev) => ({ ...prev, ...accountsConfig.payrollSettings }));
        }
        if (accountsConfig.bankSettings) {
          setBankSettings((prev) => ({ ...prev, ...accountsConfig.bankSettings }));
        }
        if (accountsConfig.pfSettings) {
          setPfSettings((prev) => ({ ...prev, ...accountsConfig.pfSettings }));
        }
        if (accountsConfig.esiSettings) {
          setEsiSettings((prev) => ({ ...prev, ...accountsConfig.esiSettings }));
        }
        if (accountsConfig.taxSettings) {
          setTaxSettings((prev) => ({ ...prev, ...accountsConfig.taxSettings }));
        }
        if (accountsConfig.payslipTemplate) {
          setPayslipTemplate(accountsConfig.payslipTemplate);
        }
      }
    } catch (error) {
      console.error('Error loading accounts settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSave = async () => {
    if (!companyId) {
      showToast('No company profile found to save settings.', 'error');
      return;
    }
    setSaving(true);
    try {
      await axiosInstance.put(`/companies/${companyId}/settings`, {
        settings: {
          accounts: {
            payrollSettings,
            bankSettings,
            pfSettings,
            esiSettings,
            taxSettings,
            payslipTemplate,
          },
        },
      });
      showToast('Accounts & Finance settings saved successfully!', 'success');
    } catch (error) {
      console.error('Error saving accounts settings:', error);
      showToast('Failed to save settings. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-[#94cb3d]'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <Settings className="h-5 w-5 text-[#94cb3d]" />
              Accounts & Finance Settings
            </h1>
            <Badge variant="brand">Statutory Configurations</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Configure payroll cycles, company bank details, PF & ESI rates, TDS tax slabs, and PDF payslip templates.
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={saving || loading}
          className="bg-[#94cb3d] text-white hover:bg-[#82b632] rounded-lg text-xs font-medium"
        >
          <Save className="h-4 w-4 mr-1.5" /> {saving ? 'Saving...' : 'Save Configurations'}
        </Button>
      </div>

      {/* Tab Navigation */}
      <Card className="rounded-xl">
        <div className="border-b border-zinc-200/80 dark:border-zinc-800 px-6">
          <nav className="flex space-x-4 overflow-x-auto scrollbar-none">
            {[
              { id: 'payroll', label: 'Payroll Cycle', icon: Wallet },
              { id: 'bank', label: 'Bank Account', icon: Building2 },
              { id: 'pf', label: 'PF Settings', icon: ShieldCheck },
              { id: 'esi', label: 'ESI Settings', icon: ShieldCheck },
              { id: 'tax', label: 'Tax Rules', icon: FileText },
              { id: 'template', label: 'Payslip Template', icon: Palette },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 py-4 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    isActive
                      ? 'border-[#94cb3d] text-[#94cb3d]'
                      : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        <CardContent className="p-6">
          {loading ? (
            <p className="text-xs text-zinc-500 py-8 text-center">Loading configurations...</p>
          ) : (
            <>
              {activeTab === 'payroll' && (
                <div className="max-w-xl space-y-4 text-xs">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Payroll Cycle Settings</h3>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Payroll Cycle Frequency</label>
                    <select
                      value={payrollSettings.cycle}
                      onChange={(e) => setPayrollSettings({ ...payrollSettings, cycle: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    >
                      <option value="Monthly">Monthly</option>
                      <option value="Bi-Weekly">Bi-Weekly</option>
                      <option value="Weekly">Weekly</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Salary Payment Day</label>
                    <input
                      type="number"
                      placeholder="e.g. 28"
                      value={payrollSettings.paymentDay}
                      onChange={(e) => setPayrollSettings({ ...payrollSettings, paymentDay: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Attendance Cutoff Day</label>
                    <input
                      type="number"
                      placeholder="e.g. 25"
                      value={payrollSettings.cutoffDay}
                      onChange={(e) => setPayrollSettings({ ...payrollSettings, cutoffDay: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'bank' && (
                <div className="max-w-xl space-y-4 text-xs">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Disbursal Bank Account Details</h3>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Corporate Account Number</label>
                    <input
                      type="text"
                      placeholder="Enter corporate account number"
                      value={bankSettings.accountNumber}
                      onChange={(e) => setBankSettings({ ...bankSettings, accountNumber: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Bank IFSC Code</label>
                    <input
                      type="text"
                      placeholder="Enter IFSC code"
                      value={bankSettings.ifscCode}
                      onChange={(e) => setBankSettings({ ...bankSettings, ifscCode: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Bank Name & Branch</label>
                    <input
                      type="text"
                      placeholder="Enter bank name and branch"
                      value={bankSettings.bankName}
                      onChange={(e) => setBankSettings({ ...bankSettings, bankName: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'pf' && (
                <div className="max-w-xl space-y-4 text-xs">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Provident Fund (PF) Contribution Rates</h3>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">PF Establishment Number</label>
                    <input
                      type="text"
                      placeholder="Enter PF establishment number"
                      value={pfSettings.pfNumber}
                      onChange={(e) => setPfSettings({ ...pfSettings, pfNumber: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Employer Contribution (%)</label>
                    <input
                      type="number"
                      placeholder="e.g. 12"
                      value={pfSettings.employerContribution}
                      onChange={(e) => setPfSettings({ ...pfSettings, employerContribution: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Employee Contribution (%)</label>
                    <input
                      type="number"
                      placeholder="e.g. 12"
                      value={pfSettings.employeeContribution}
                      onChange={(e) => setPfSettings({ ...pfSettings, employeeContribution: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'esi' && (
                <div className="max-w-xl space-y-4 text-xs">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Employee State Insurance (ESI) Rates</h3>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">ESI Registration Number</label>
                    <input
                      type="text"
                      placeholder="Enter ESI registration number"
                      value={esiSettings.esiNumber}
                      onChange={(e) => setEsiSettings({ ...esiSettings, esiNumber: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Employer Contribution (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="e.g. 3.25"
                      value={esiSettings.employerContribution}
                      onChange={(e) => setEsiSettings({ ...esiSettings, employerContribution: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Employee Contribution (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="e.g. 0.75"
                      value={esiSettings.employeeContribution}
                      onChange={(e) => setEsiSettings({ ...esiSettings, employeeContribution: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'tax' && (
                <div className="max-w-xl space-y-4 text-xs">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">Tax & Statutory Rules</h3>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Default TDS Rate (%)</label>
                    <input
                      type="number"
                      placeholder="e.g. 10"
                      value={taxSettings.tdsRate}
                      onChange={(e) => setTaxSettings({ ...taxSettings, tdsRate: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">Professional Tax (INR / month)</label>
                    <input
                      type="number"
                      placeholder="e.g. 200"
                      value={taxSettings.professionalTax}
                      onChange={(e) => setTaxSettings({ ...taxSettings, professionalTax: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'template' && (
                <div className="max-w-xl space-y-4 text-xs">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">PDF Payslip Template Design</h3>
                  <p className="text-zinc-500">Select standard format for generated employee salary slips:</p>
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { id: 'standard', label: 'Standard', icon: FileText },
                      { id: 'detailed', label: 'Detailed', icon: ClipboardList },
                      { id: 'custom', label: 'Custom', icon: Palette },
                    ].map((tpl) => {
                      const Icon = tpl.icon;
                      const selected = payslipTemplate === tpl.id;
                      return (
                        <button
                          type="button"
                          key={tpl.id}
                          onClick={() => setPayslipTemplate(tpl.id as any)}
                          className={`rounded-xl p-4 cursor-pointer text-center transition-colors ${
                            selected
                              ? 'border-2 border-[#94cb3d] bg-[#94cb3d]/10'
                              : 'border border-zinc-200 dark:border-zinc-700 hover:border-zinc-400'
                          }`}
                        >
                          <Icon className={`h-6 w-6 mx-auto mb-2 ${selected ? 'text-[#94cb3d]' : 'text-zinc-500'}`} />
                          <p className="font-bold text-zinc-900 dark:text-zinc-50">{tpl.label}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="mt-8 flex justify-end">
            <Button
              onClick={handleSave}
              disabled={saving || loading}
              className="bg-[#94cb3d] text-white hover:bg-[#82b632] text-xs font-medium"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
