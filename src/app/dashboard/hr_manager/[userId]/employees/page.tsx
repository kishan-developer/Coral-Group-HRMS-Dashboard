'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Upload } from 'lucide-react';
import axiosInstance from '@/lib/axiosInstance';
import EmployeeStatusInsights from './components/EmployeeStatusInsights';
import EmployeeFilters from './components/EmployeeFilters';
import EmployeeTable from './components/EmployeeTable';
import EmployeeProfileModal from './components/EmployeeProfileModal';
import EmployeeFormModal from './components/EmployeeFormModal';
import BulkUploadModal from './components/BulkUploadModal';

export default function Page() {
  const [searchTerm, setSearchTerm] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [status, setStatus] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState<any[]>([]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axiosInstance.get('/users', { params: { limit: 100 } });
      const data = res.data;

      const usersList = Array.isArray(data?.data?.users)
        ? data.data.users
        : Array.isArray(data?.data?.items)
        ? data.data.items
        : Array.isArray(data?.data)
        ? data.data
        : [];

      const mappedEmployees = usersList.map((user: any) => {
        const firstName = user.firstName || user.employeeDetails?.firstName || '';
        const lastName = user.lastName || user.employeeDetails?.lastName || '';
        const fullName =
          firstName || lastName
            ? `${firstName} ${lastName}`.trim()
            : user.name || user.email?.split('@')[0] || 'Employee';
        const dept = user.department || user.employeeDetails?.department || 'General Staff';
        const desig = user.designation || user.employeeDetails?.designation || user.role || 'Staff';

        return {
          id: user._id || user.id,
          name: fullName,
          employeeId:
            user.employeeId ||
            'EMP-' + (user._id ? String(user._id).slice(-4).toUpperCase() : '0000'),
          department: dept,
          designation: desig,
          phone: user.phone || user.mobile || user.employeeDetails?.mobile || 'N/A',
          email: user.email || '',
          role: user.role || 'employee',
          employmentType: user.employmentType || '',
          status: user.isActive !== false ? ('active' as const) : ('inactive' as const),
          dateOfJoining: user.createdAt
            ? new Date(user.createdAt).toISOString().split('T')[0]
            : '',
          attendanceSummary: { present: 0, absent: 0, late: 0, totalDays: 0 },
          leaveBalance: { casual: 0, sick: 0, earned: 0 },
        };
      });
      setEmployees(mappedEmployees);
    } catch (error) {
      console.error('Error fetching users:', error);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return employees.filter((emp) => {
      if (
        q &&
        !emp.name.toLowerCase().includes(q) &&
        !emp.employeeId.toLowerCase().includes(q) &&
        !emp.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (department && emp.department.toLowerCase() !== department.toLowerCase()) return false;
      if (designation && !emp.designation.toLowerCase().includes(designation.toLowerCase())) return false;
      if (employmentType && emp.employmentType && emp.employmentType.toLowerCase() !== employmentType.toLowerCase()) return false;
      if (status && emp.status !== status) return false;
      return true;
    });
  }, [employees, searchTerm, department, designation, employmentType, status]);

  const stats = useMemo(() => {
    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const active = employees.filter((e) => e.status === 'active').length;
    const inactive = employees.filter((e) => e.status === 'inactive').length;
    const newThisMonth = employees.filter((e) => (e.dateOfJoining || '').startsWith(monthPrefix)).length;
    return { total: employees.length, active, inactive, onLeave: 0, newThisMonth };
  }, [employees]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setDepartment('');
    setDesignation('');
    setEmploymentType('');
    setStatus('');
  };

  const handleView = (id: string) => {
    const employee = employees.find((e) => e.id === id);
    if (employee) {
      setSelectedEmployee(employee);
      setIsProfileModalOpen(true);
    }
  };

  const handleEdit = (id: string) => {
    const employee = employees.find((e) => e.id === id);
    if (employee) {
      setEditingEmployee(employee);
      setIsFormModalOpen(true);
    }
  };

  const handleResetPassword = (id: string) => {
    const employee = employees.find((e) => e.id === id);
    if (employee) {
      alert(`Use the reset password option in profile for ${employee.email}`);
    }
  };

  const handleToggleStatus = async (id: string) => {
    const targetEmp = employees.find((e) => e.id === id);
    if (!targetEmp) return;

    try {
      const endpoint = targetEmp.status === 'active' ? `/users/${id}/deactivate` : `/users/${id}/activate`;
      await axiosInstance.patch(endpoint);
      await fetchUsers();
    } catch (error) {
      console.error('Failed to toggle user status:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this employee?')) return;
    try {
      await axiosInstance.delete(`/users/${id}`);
      await fetchUsers();
    } catch (error) {
      console.error('Failed to delete employee:', error);
    }
  };

  const handleFormSubmit = async (data: any) => {
    try {
      if (editingEmployee) {
        await axiosInstance.put(`/users/${editingEmployee.id}`, data);
      } else {
        await axiosInstance.post('/users/dashboard/create', data);
      }
      await fetchUsers();
    } catch (error) {
      console.error('Failed to save employee:', error);
    } finally {
      setIsFormModalOpen(false);
      setEditingEmployee(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Employees</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage your workforce</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsBulkUploadOpen(true)}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Upload className="h-4 w-4" />
            Bulk Upload
          </button>
          <button
            onClick={() => { setEditingEmployee(null); setIsFormModalOpen(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Employee
          </button>
        </div>
      </div>

      {/* Employee Status Insights */}
      <EmployeeStatusInsights
        total={stats.total}
        active={stats.active}
        inactive={stats.inactive}
        onLeave={stats.onLeave}
        newThisMonth={stats.newThisMonth}
      />

      {/* Filters & Search */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        <EmployeeFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          department={department}
          onDepartmentChange={setDepartment}
          designation={designation}
          onDesignationChange={setDesignation}
          employmentType={employmentType}
          onEmploymentTypeChange={setEmploymentType}
          status={status}
          onStatusChange={setStatus}
          onClearFilters={handleClearFilters}
        />
      </div>

      {/* Employees Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        {loading ? (
          <div className="py-12 text-center text-sm text-zinc-500">Loading employees...</div>
        ) : (
          <EmployeeTable
            employees={filteredEmployees}
            onView={handleView}
            onEdit={handleEdit}
            onResetPassword={handleResetPassword}
            onToggleStatus={handleToggleStatus}
            onDelete={handleDelete}
          />
        )}
      </div>

      {/* Profile Modal */}
      <EmployeeProfileModal
        employee={selectedEmployee}
        isOpen={isProfileModalOpen}
        onClose={() => { setIsProfileModalOpen(false); setSelectedEmployee(null); }}
      />

      {/* Form Modal */}
      <EmployeeFormModal
        isOpen={isFormModalOpen}
        onClose={() => { setIsFormModalOpen(false); setEditingEmployee(null); }}
        onSubmit={handleFormSubmit}
        initialData={editingEmployee}
      />

      {/* Bulk Upload Modal */}
      <BulkUploadModal
        isOpen={isBulkUploadOpen}
        onClose={() => setIsBulkUploadOpen(false)}
        onUploadComplete={fetchUsers}
      />
    </div>
  );
}
