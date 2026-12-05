'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

const DASHBOARD_ROLES = ['superadmin', 'hr_manager', 'accounts', 'support', 'employee'];

const getRoleOverviewPath = (role: string, userId: string) => {
  if (DASHBOARD_ROLES.includes(role)) {
    return `/dashboard/${role}/${userId}/overview`;
  }
  return '/dashboard';
};

export function RoleGuard({ children, allowedRoles }: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      if (typeof window !== 'undefined' && sessionStorage.getItem('isLoggingOut') !== '1') {
        localStorage.setItem('intendedUrl', pathname);
      }
      router.push('/auth/login');
      return;
    }

    const role = user.role;
    const userId = user.id;

    // Enforce explicit allowedRoles prop if provided
    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
      router.replace(getRoleOverviewPath(role, userId));
      return;
    }

    // Enforce URL role segment matches the authenticated user's role
    const segments = pathname.split('/').filter(Boolean); // ['dashboard', '<routeRole>', '<routeUserId>', ...]
    const routeRole = segments[0] === 'dashboard' ? segments[1] : undefined;
    const routeUserId = segments[0] === 'dashboard' ? segments[2] : undefined;

    if (routeRole && DASHBOARD_ROLES.includes(routeRole) && routeRole !== role) {
      const isSuperadminOnboardingLink =
        role === 'superadmin' &&
        routeRole === 'hr_manager' &&
        routeUserId === userId &&
        segments[3] === 'onboarding';

      if (!isSuperadminOnboardingLink) {
        router.replace(getRoleOverviewPath(role, userId));
      }
    }
  }, [user, isAuthenticated, isLoading, allowedRoles, router, pathname]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="flex flex-col items-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#94cb3d] border-t-transparent" />
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}

export default RoleGuard;
