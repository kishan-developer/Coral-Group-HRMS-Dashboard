'use client';

import { Users, UserCheck, TrendingUp, Award, Target, Clock, Activity } from 'lucide-react';

export interface PerformanceStats {
  totalEmployees: number;
  activeEmployees: number;
  avgScore: number;
  topPerformerName: string;
  topPerformerScore: number;
  targetAchievement: number;
  attendanceRate: number;
  productivityScore: number;
  onLeave: number;
}

const DEFAULT_STATS: PerformanceStats = {
  totalEmployees: 0,
  activeEmployees: 0,
  avgScore: 0,
  topPerformerName: '—',
  topPerformerScore: 0,
  targetAchievement: 0,
  attendanceRate: 0,
  productivityScore: 0,
  onLeave: 0,
};

export default function PerformanceStatsCards({ stats = DEFAULT_STATS }: { stats?: PerformanceStats }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 text-sm font-medium">Total Employees</p>
            <p className="text-3xl font-bold mt-2">{stats.totalEmployees}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Users className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-green-100 text-sm font-medium">Active Employees</p>
            <p className="text-3xl font-bold mt-2">{stats.activeEmployees}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <UserCheck className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-purple-100 text-sm font-medium">Avg Performance Score</p>
            <p className="text-3xl font-bold mt-2">{stats.avgScore}%</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-amber-100 text-sm font-medium">Top Performer</p>
            <p className="text-lg font-bold mt-2">{stats.topPerformerName}</p>
            <p className="text-amber-100 text-sm">{stats.topPerformerScore}%</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Award className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-indigo-100 text-sm font-medium">Target Achievement</p>
            <p className="text-3xl font-bold mt-2">{stats.targetAchievement}%</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Target className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-teal-100 text-sm font-medium">Attendance Rate</p>
            <p className="text-3xl font-bold mt-2">{stats.attendanceRate}%</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Clock className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-rose-500 to-rose-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-rose-100 text-sm font-medium">Productivity Score</p>
            <p className="text-3xl font-bold mt-2">{stats.productivityScore}%</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Activity className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-orange-100 text-sm font-medium">On Leave</p>
            <p className="text-3xl font-bold mt-2">{stats.onLeave}</p>
          </div>
          <div className="bg-white/20 p-3 rounded-lg">
            <Clock className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
