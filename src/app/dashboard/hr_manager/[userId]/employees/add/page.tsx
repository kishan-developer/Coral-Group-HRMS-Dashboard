'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Phone,
  RefreshCw,
  Smartphone,
  UserPlus,
  Users,
} from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import { validatePassword } from '@/lib/passwordRules';
import PasswordRulesChecklist from '@/components/common/PasswordRulesChecklist';

interface CreatedAccount {
  id: string;
  employeeId: string;
  email: string;
  password: string;
  role: string;
  firstName: string;
  lastName: string;
  department: string;
  designation: string;
  workType: string;
}

const generateStrongPassword = () => {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '@#$%&*!';
  const pick = (s: string) => s[Math.floor(Math.random() * s.length)];
  const raw = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(symbols),
    pick(lower),
    pick(digits),
  ];
  return raw.sort(() => Math.random() - 0.5).join('');
};

export default function AddEmployeePage() {
  const params = useParams();
  const userId = params.userId as string;

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    employeeId: '',
    email: '',
    password: '',
    role: 'employee',
    mobile: '',
    department: '',
    designation: '',
    branch: '',
    workType: 'On Field',
    employmentType: 'full-time',
    joiningDate: new Date().toISOString().split('T')[0],
    salary: '',
  });

  const [showPassword, setShowPassword] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdAccount, setCreatedAccount] = useState<CreatedAccount | null>(null);
  const [copied, setCopied] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleGeneratePassword = () => {
    setFormData((prev) => ({ ...prev, password: generateStrongPassword() }));
    setShowPassword(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const pwCheck = validatePassword(formData.password);
    if (!pwCheck.isValid) {
      setError(pwCheck.errors[0]);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        employeeId: formData.employeeId.trim() || undefined,
        salary: formData.salary ? Number(formData.salary) : undefined,
      };

      const res = await axiosInstance.post('/users/dashboard/create', payload);
      const data = res.data;

      if (!data.success) {
        setError(data.message || 'Failed to create employee account');
        setSubmitting(false);
        return;
      }

      setCreatedAccount({
        id: data.data.id,
        employeeId: data.data.employeeId,
        email: data.data.email,
        password: formData.password,
        role: data.data.role,
        firstName: data.data.firstName || formData.firstName,
        lastName: data.data.lastName || formData.lastName,
        department: data.data.department || formData.department,
        designation: data.data.designation || formData.designation,
        workType: data.data.workType || formData.workType,
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        'Failed to create employee account';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!createdAccount) return;
    const text = [
      'Coral Group HRMS - Employee Login Credentials (Mobile Attendance App & Web Dashboard)',
      `Name: ${createdAccount.firstName} ${createdAccount.lastName}`.trim(),
      `Employee ID: ${createdAccount.employeeId}`,
      `Email: ${createdAccount.email}`,
      `Password: ${createdAccount.password}`,
      `Role: ${createdAccount.role}`,
    ].join('\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleResetForm = () => {
    setCreatedAccount(null);
    setError('');
    setFormData({
      firstName: '',
      lastName: '',
      employeeId: '',
      email: '',
      password: '',
      role: 'employee',
      mobile: '',
      department: '',
      designation: '',
      branch: '',
      workType: 'On Field',
      employmentType: 'full-time',
      joiningDate: new Date().toISOString().split('T')[0],
      salary: '',
    });
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href={`/dashboard/hr_manager/${userId}/employees`}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-[#94cb3d] mb-2 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Employees</span>
          </Link>
          <h1 className="text-xl text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-[#94cb3d]" />
            <span>Create New Employee & Mobile App Login</span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Creates a live employee profile, leave balance, and active login credentials for both the Mobile Attendance App and Web Dashboard.
          </p>
        </div>
      </div>

      {/* Created Credentials Success Card */}
      {createdAccount ? (
        <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-[#94cb3d]/50 shadow-lg p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#94cb3d]/15 text-[#94cb3d] flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg text-zinc-900 dark:text-zinc-50">
                Employee Account Created & Active!
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Share these credentials with the employee. They can sign in immediately on the Android/iOS Attendance App and Employee Dashboard.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
            <div>
              <p className="text-[11px] text-zinc-500 uppercase">Employee Name</p>
              <p className="text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                {createdAccount.firstName} {createdAccount.lastName}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 uppercase">Employee ID</p>
              <p className="text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                {createdAccount.employeeId}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 uppercase">Login Email</p>
              <p className="text-sm text-[#94cb3d] mt-0.5">{createdAccount.email}</p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 uppercase">Login Password</p>
              <p className="text-sm font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                {createdAccount.password}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 uppercase">Assigned Role</p>
              <p className="text-sm text-zinc-900 dark:text-zinc-100 uppercase mt-0.5">
                {createdAccount.role}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 uppercase">Work Mode</p>
              <p className="text-sm text-zinc-900 dark:text-zinc-100 mt-0.5">
                {createdAccount.workType}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyCredentials}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#94cb3d] text-white hover:bg-[#82b632] text-xs transition-colors cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Credentials Copied!' : 'Copy Login Credentials'}</span>
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-800 dark:text-zinc-200 hover:border-[#94cb3d] transition-colors cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Another Employee</span>
            </button>
            <Link
              href={`/dashboard/hr_manager/${userId}/employees`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-xs text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
            >
              <span>View All Employees</span>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-4 py-3 text-xs text-red-600 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Section 1: Mobile App & Dashboard Login Credentials */}
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[#94cb3d]" />
                <h2 className="text-sm text-zinc-900 dark:text-zinc-100">
                  Mobile App & Dashboard Login Credentials
                </h2>
              </div>
              <button
                type="button"
                onClick={handleGeneratePassword}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#94cb3d]/15 text-[#94cb3d] hover:bg-[#94cb3d]/25 text-xs transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Generate Password</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Login Email Address *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="employee@coral-group.in"
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Login Password (min 8 chars) *
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    required
                    minLength={8}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="e.g. Employee@2026"
                    className="w-full pl-9 pr-9 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <div className="mt-2">
                  <PasswordRulesChecklist password={formData.password} compact />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Account Role *
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                >
                  <option value="employee">Employee (Mobile App + ESS)</option>
                  <option value="hr_manager">HR Manager</option>
                  <option value="accounts">Accounts & Payroll</option>
                  <option value="support">Support Desk</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Personal Information */}
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <Users className="h-4 w-4 text-[#94cb3d]" />
              <h2 className="text-sm text-zinc-900 dark:text-zinc-100">
                Personal & Contact Details
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  First Name *
                </label>
                <input
                  type="text"
                  name="firstName"
                  required
                  value={formData.firstName}
                  onChange={handleChange}
                  placeholder="First name"
                  className="w-full px-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Last Name *
                </label>
                <input
                  type="text"
                  name="lastName"
                  required
                  value={formData.lastName}
                  onChange={handleChange}
                  placeholder="Sharma"
                  className="w-full px-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="tel"
                    name="mobile"
                    value={formData.mobile}
                    onChange={handleChange}
                    placeholder="+91 9876543210"
                    className="w-full pl-9 pr-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Work & Payroll Details */}
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <Briefcase className="h-4 w-4 text-[#94cb3d]" />
              <h2 className="text-sm text-zinc-900 dark:text-zinc-100">
                Work & Salary Details
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Employee ID (optional — auto-generated)
                </label>
                <input
                  type="text"
                  name="employeeId"
                  value={formData.employeeId}
                  onChange={handleChange}
                  placeholder="CG-EMP-101"
                  className="w-full px-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Department
                </label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  placeholder="Field Operations / Engineering"
                  className="w-full px-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Designation
                </label>
                <input
                  type="text"
                  name="designation"
                  value={formData.designation}
                  onChange={handleChange}
                  placeholder="Site Executive / Software Engineer"
                  className="w-full px-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Work Type
                </label>
                <select
                  name="workType"
                  value={formData.workType}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                >
                  <option value="On Field">On Field (GPS Mobile App)</option>
                  <option value="Office">Office</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Joining Date
                </label>
                <input
                  type="date"
                  name="joiningDate"
                  value={formData.joiningDate}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Monthly Salary (₹ INR)
                </label>
                <input
                  type="number"
                  name="salary"
                  min={0}
                  value={formData.salary}
                  onChange={handleChange}
                  placeholder="e.g. 35000"
                  className="w-full px-3 py-2.5 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#94cb3d]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <Link
              href={`/dashboard/hr_manager/${userId}/employees`}
              className="px-5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#94cb3d] text-white hover:bg-[#82b632] text-xs shadow-md shadow-[#94cb3d]/25 transition-all disabled:opacity-60 cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span>{submitting ? 'Creating Account...' : 'Create Employee & Generate Login'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
