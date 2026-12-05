'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  User as UserIcon,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { logoutUser } from '@/store/slices/authSlice';
import { STORAGE_KEYS } from '@/lib/constants';
import RoleGuard from '@/components/auth/RoleGuard';
import Sidebar from '@/components/layout/Sidebar/Sidebar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Notifications from '@/components/layout/Navbar/Notifications';
import UserMenu from '@/components/layout/Navbar/UserMenu';
import ThemeSwitcher from '@/components/theme/ThemeSwitcher';
import FullscreenToggle from '@/components/common/FullscreenToggle';

const formatRoleLabel = (role?: string) => {
  if (!role) return 'USER';
  if (role === 'hr_manager') return 'HR MANAGER';
  if (role === 'superadmin') return 'SUPER ADMIN';
  return role.toUpperCase();
};

const getPageTitleFromPath = (pathname: string) => {
  const segments = pathname.split('/').filter(Boolean);
  // Format: /dashboard/<role>/<userId>/<section>/<subpage...>
  const pageSegments = segments.slice(3);
  if (pageSegments.length === 0) return 'Overview';
  return pageSegments
    .filter((seg) => !/^[0-9a-f]{24}$/i.test(seg))
    .map((seg) =>
      seg
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
    )
    .join(' / ');
};

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.COLLAPSED);
    if (saved) {
      try {
        setSidebarCollapsed(JSON.parse(saved));
      } catch {
        // ignore invalid JSON
      }
    }
  }, []);

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEYS.COLLAPSED, JSON.stringify(next));
      return next;
    });
  };

  const handleLogout = async () => {
    await dispatch(logoutUser(user?.id));
    router.push('/auth/login');
  };

  const currentPageLabel = getPageTitleFromPath(pathname);

  return (
    <RoleGuard>
      <div className="min-h-screen flex bg-zinc-50 dark:bg-[#09090b] font-sans antialiased">
        {/* Persistent Role Sidebar with Minimize / Maximize + Mobile Drawer */}
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapsed={toggleSidebarCollapsed}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        {/* Right Workspace Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Compact Sticky Top Header */}
          <header className="h-16 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800/80 sticky top-0 z-30 shrink-0">
            <div className="h-full px-4 sm:px-6 flex items-center justify-between gap-3">
              {/* Left: Mobile Menu + Desktop Sidebar Minimize/Maximize + Page Title */}
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  className="lg:hidden flex items-center justify-center w-9 h-9 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-zinc-700 dark:text-zinc-200 hover:border-[#94cb3d] transition-colors cursor-pointer"
                  aria-label="Open navigation sidebar"
                >
                  <Menu className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={toggleSidebarCollapsed}
                  className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-600 dark:text-zinc-300 hover:border-[#94cb3d] hover:text-[#94cb3d] transition-colors cursor-pointer"
                  title={sidebarCollapsed ? 'Maximize Sidebar' : 'Minimize Sidebar'}
                >
                  {sidebarCollapsed ? (
                    <>
                      <PanelLeftOpen className="h-4 w-4 text-[#94cb3d]" />
                      <span className="hidden xl:inline">Maximize</span>
                    </>
                  ) : (
                    <>
                      <PanelLeftClose className="h-4 w-4" />
                      <span className="hidden xl:inline">Minimize</span>
                    </>
                  )}
                </button>

                <div className="h-5 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block" />

                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 truncate">
                    {currentPageLabel}
                  </span>
                  <Badge
                    variant="brand"
                    className="hidden sm:inline-flex text-[10px] py-0 px-2 uppercase shrink-0"
                  >
                    {formatRoleLabel(user?.role)}
                  </Badge>
                </div>
              </div>

              {/* Right: Utilities, Profile & Logout */}
              <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                <div className="hidden xl:flex items-center gap-2 bg-zinc-100/80 dark:bg-zinc-800/60 border border-zinc-200/60 dark:border-zinc-700/60 px-2.5 py-1 rounded-xl">
                  <div className="h-6 w-6 rounded-full bg-[#94cb3d]/15 border border-[#94cb3d]/30 flex items-center justify-center text-[#94cb3d]">
                    <UserIcon className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs text-zinc-700 dark:text-zinc-200 max-w-[160px] truncate">
                    {user?.email}
                  </span>
                </div>

                <FullscreenToggle />
                <ThemeSwitcher />
                <Notifications />
                <UserMenu />

                <Button
                  onClick={handleLogout}
                  variant="outline"
                  size="sm"
                  title="Sign out"
                  className="hidden sm:inline-flex border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </header>

          {/* Main Dashboard Content */}
          <main className="flex-1 min-w-0 transition-all duration-200">
            {children}
          </main>
        </div>
      </div>
    </RoleGuard>
  );
}
