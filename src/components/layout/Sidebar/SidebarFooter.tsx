'use client';

import { LogOut, User as UserIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logoutUser } from '@/store/slices/authSlice';
import { type Role } from './sidebar.config';

interface SidebarFooterProps {
  role: Role;
  collapsed?: boolean;
}

const formatRoleLabel = (role?: string) => {
  if (!role) return 'USER';
  if (role === 'hr_manager') return 'HR MANAGER';
  if (role === 'superadmin') return 'SUPER ADMIN';
  return role.toUpperCase();
};

export default function SidebarFooter({ role, collapsed = false }: SidebarFooterProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);

  const handleLogout = async () => {
    await dispatch(logoutUser(user?.id));
    router.push('/auth/login');
  };

  if (collapsed) {
    return (
      <div className="px-2 py-3 border-t border-zinc-200/80 dark:border-zinc-800 flex flex-col items-center gap-2">
        <div className="relative group flex items-center justify-center">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-10 h-10 items-center justify-center rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
          <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden group-hover:flex items-center px-3 py-1.5 bg-zinc-900 dark:bg-zinc-800 text-white text-xs rounded-lg shadow-xl whitespace-nowrap pointer-events-none border border-zinc-700/60">
            Sign out
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 border-t border-zinc-200/80 dark:border-zinc-800 space-y-2.5 bg-zinc-50/70 dark:bg-zinc-950/40">
      <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800">
        <div className="h-8 w-8 rounded-full bg-[#94cb3d]/15 border border-[#94cb3d]/30 flex items-center justify-center text-[#94cb3d] shrink-0">
          <UserIcon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-zinc-900 dark:text-zinc-100 truncate">
            {user?.email?.split('@')[0] || 'Account'}
          </p>
          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
            {formatRoleLabel(role)}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full items-center justify-center gap-2 px-3 py-2 rounded-xl border border-red-200/80 dark:border-red-900/40 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors text-xs cursor-pointer"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>Sign out</span>
      </button>
    </div>
  );
}
