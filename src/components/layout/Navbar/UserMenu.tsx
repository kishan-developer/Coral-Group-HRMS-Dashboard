'use client';

import { LogOut, Settings, UserCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logoutUser } from '@/store/slices/authSlice';
import { type Role } from '../Sidebar/sidebar.config';

const VALID_ROLES: Role[] = ['superadmin', 'hr_manager', 'accounts', 'support', 'employee'];

export default function UserMenu({ role }: { role?: Role }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const displayName = user?.name || user?.email?.split('@')[0] || 'User';
  const displayEmail = user?.email || '';
  const initial = displayName.charAt(0).toUpperCase();

  // Resolve active role & userId from URL first, falling back to prop / Redux auth state
  const pathSegments = (pathname || '').split('/').filter(Boolean);
  const urlRole = pathSegments[0] === 'dashboard' ? (pathSegments[1] as Role | undefined) : undefined;
  const activeRole: Role =
    (urlRole && VALID_ROLES.includes(urlRole) ? urlRole : undefined) ||
    role ||
    (user?.role && VALID_ROLES.includes(user.role as Role) ? (user.role as Role) : 'employee');

  const paramUserId = typeof params?.userId === 'string' ? params.userId : undefined;
  const activeUserId = paramUserId || user?.id || (user as any)?._id || '';

  const handleNavigate = (section: 'profile' | 'settings') => {
    setOpen(false);
    if (activeUserId) {
      router.push(`/dashboard/${activeRole}/${activeUserId}/${section}`);
    } else {
      router.push(`/dashboard/${activeRole}/${section}`);
    }
  };

  const handleSignOut = async () => {
    setOpen(false);
    await dispatch(logoutUser(user?.id));
    router.push('/auth/login');
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Profile"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-[#94cb3d] text-white font-semibold hover:ring-2 hover:ring-[#94cb3d]/40 transition-all cursor-pointer"
      >
        {initial}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-lg z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 capitalize">{displayName}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{displayEmail}</p>
          </div>

          <div className="py-1">
            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <UserCircle className="h-4 w-4" />
              My Profile
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Settings className="h-4 w-4" />
              Settings
            </button>
          </div>

          <div className="border-t border-zinc-200 dark:border-zinc-800 py-1">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
