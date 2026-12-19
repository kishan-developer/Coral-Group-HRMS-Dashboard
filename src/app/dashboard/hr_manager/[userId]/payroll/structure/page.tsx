'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Download } from 'lucide-react';
import StructureSummaryWidgets from './components/StructureSummaryWidgets';
import StructureFilters from './components/StructureFilters';
import StructureTable from './components/StructureTable';
import axiosInstance from '@/lib/axiosInstance';

interface SalaryStructureItem {
  id: string;
  structureName: string;
  structureCode: string;
  salaryCycle: 'monthly' | 'weekly';
  earningsComponents: number;
  deductionComponents: number;
  totalCTC: number;
  assignedEmployees: number;
  status: 'active' | 'inactive';
  effectiveFrom: string;
  department?: string;
}

export default function Page() {
  const [searchTerm, setSearchTerm] = useState('');
  const [department, setDepartment] = useState('');
  const [designation, setDesignation] = useState('');
  const [salaryType, setSalaryType] = useState('');
  const [activeStatus, setActiveStatus] = useState('');
  const [structures, setStructures] = useState<SalaryStructureItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStructures = async () => {
    try {
      setLoading(true);
      const { data } = await axiosInstance.get('/payroll/salary/components');
      const raw = Array.isArray(data?.data) ? data.data : [];
      const mapped: SalaryStructureItem[] = raw.map((item: any, idx: number) => ({
        id: item._id || item.id || String(idx),
        structureName: item.structureName || item.name || '',
        structureCode: item.structureCode || item.code || '',
        salaryCycle: item.salaryCycle === 'weekly' ? 'weekly' : 'monthly',
        earningsComponents: Number(item.earningsComponents || item.earnings?.length || 0),
        deductionComponents: Number(item.deductionComponents || item.deductions?.length || 0),
        totalCTC: Number(item.totalCTC || item.ctc || 0),
        assignedEmployees: Number(item.assignedEmployees || 0),
        status: item.status === 'inactive' ? 'inactive' : 'active',
        effectiveFrom: item.effectiveFrom ? String(item.effectiveFrom).split('T')[0] : '',
        department: item.department || '',
      }));
      setStructures(mapped);
    } catch (error) {
      console.error('Error loading salary structures:', error);
      setStructures([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStructures();
  }, []);

  const filteredStructures = useMemo(() => {
    return structures.filter((s) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        !q ||
        s.structureName.toLowerCase().includes(q) ||
        s.structureCode.toLowerCase().includes(q);
      const matchesDept = !department || (s.department && s.department.toLowerCase().includes(department.toLowerCase()));
      const matchesType = !salaryType || s.salaryCycle === salaryType;
      const matchesStatus = !activeStatus || s.status === activeStatus;
      return matchesSearch && matchesDept && matchesType && matchesStatus;
    });
  }, [structures, searchTerm, department, salaryType, activeStatus]);

  const totalStructures = structures.length;
  const activeStructures = structures.filter((s) => s.status === 'active').length;
  const assignedEmployees = structures.reduce((acc, s) => acc + s.assignedEmployees, 0);
  const nowMonth = new Date().toISOString().slice(0, 7);
  const updatedThisMonth = structures.filter((s) => s.effectiveFrom.startsWith(nowMonth)).length;

  const handleClearFilters = () => {
    setSearchTerm('');
    setDepartment('');
    setDesignation('');
    setSalaryType('');
    setActiveStatus('');
  };

  const handleExport = async () => {
    try {
      await axiosInstance.get('/payroll/export');
    } catch (error) {
      console.error('Error exporting salary structures:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Salary Structure</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Manage and configure salary structures</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            Export
          </button>
          <button
            onClick={fetchStructures}
            className="flex items-center gap-2 px-4 py-2 bg-[#94cb3d] text-white rounded-lg text-sm font-medium hover:bg-[#7ab32e] transition-colors"
          >
            <Plus className="h-4 w-4" />
            Refresh Structures
          </button>
        </div>
      </div>

      {/* Structure Summary Widgets */}
      <StructureSummaryWidgets
        totalStructures={totalStructures}
        activeStructures={activeStructures}
        assignedEmployees={assignedEmployees}
        updatedThisMonth={updatedThisMonth}
      />

      {/* Filters */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        <StructureFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          department={department}
          onDepartmentChange={setDepartment}
          designation={designation}
          onDesignationChange={setDesignation}
          salaryType={salaryType}
          onSalaryTypeChange={setSalaryType}
          activeStatus={activeStatus}
          onActiveStatusChange={setActiveStatus}
          onClearFilters={handleClearFilters}
        />
      </div>

      {/* Structure Table */}
      <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-4">
        {loading ? (
          <div className="py-10 text-center text-sm text-zinc-500">Loading salary structures...</div>
        ) : (
          <StructureTable
            structures={filteredStructures}
            onView={() => {}}
            onEdit={() => {}}
            onAssign={() => {}}
            onDuplicate={() => {}}
            onDelete={() => {}}
          />
        )}
      </div>
    </div>
  );
}
