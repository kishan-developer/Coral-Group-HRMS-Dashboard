'use client';

import { Users, Building2, UserCheck, Clock, FileText, DollarSign } from 'lucide-react';

interface MasterSummaryCardsProps {
  totalEmployees?: number;
  totalDepartments?: number;
  totalDesignations?: number;
  totalShifts?: number;
  totalLeaveTypes?: number;
  totalSalaryStructures?: number;
}

export default function MasterSummaryCards({
  totalEmployees = 0,
  totalDepartments = 0,
  totalDesignations = 0,
  totalShifts = 0,
  totalLeaveTypes = 0,
  totalSalaryStructures = 0,
}: MasterSummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 text-sm font-medium">Total Employees</p>
            <p className="text-3xl font-bold mt-2">{totalEmployees}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Users className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-green-100 text-sm font-medium">Departments</p>
            <p className="text-3xl font-bold mt-2">{totalDepartments}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Building2 className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-purple-100 text-sm font-medium">Designations</p>
            <p className="text-3xl font-bold mt-2">{totalDesignations}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <UserCheck className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-amber-100 text-sm font-medium">Shifts</p>
            <p className="text-3xl font-bold mt-2">{totalShifts}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Clock className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-teal-100 text-sm font-medium">Leave Types</p>
            <p className="text-3xl font-bold mt-2">{totalLeaveTypes}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <FileText className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-indigo-100 text-sm font-medium">Salary Structures</p>
            <p className="text-3xl font-bold mt-2">{totalSalaryStructures}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <DollarSign className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
