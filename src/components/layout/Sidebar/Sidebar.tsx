'use client';

import {
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useAppSelector } from '@/store/hooks';
import { STORAGE_KEYS } from '@/lib/constants';
import { replaceUserIdInNavigation } from '@/lib/navigation';
import {
  superadminNavigation,
  hrManagerNavigation,
  accountsNavigation,
  supportNavigation,
  employeeNavigation,
  type Role,
  type NavItem,
} from './sidebar.config';
import SidebarGroup from './SidebarGroup';
import SidebarFooter from './SidebarFooter';

interface SidebarProps {
  fixedRole?: Role;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const getRoleLabel = (role: Role) => {
  switch (role) {
    case 'superadmin':
      return 'Super Admin';
    case 'hr_manager':
      return 'HR Manager';
    case 'accounts':
      return 'Accounts';
    case 'support':
      return 'Support Desk';
    case 'employee':
      return 'Employee';
    default:
      return 'Workspace';
  }
};

export default function Sidebar({
  fixedRole,
  collapsed: controlledCollapsed,
  onToggleCollapsed,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps = {}) {
  const pathname = usePathname();
  const { user } = useAppSelector((state) => state.auth);

  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');

  const isControlled = typeof controlledCollapsed === 'boolean';
  const collapsed = isControlled ? controlledCollapsed : internalCollapsed;

  const role: Role = (fixedRole || (user?.role as Role) || 'employee') as Role;
  const userId = user?.id || 'me';

  useEffect(() => {
    if (isControlled) return;
    const savedCollapsed = localStorage.getItem(STORAGE_KEYS.COLLAPSED);
    if (savedCollapsed) {
      try {
        setInternalCollapsed(JSON.parse(savedCollapsed));
      } catch {
        // ignore invalid stored value
      }
    }
  }, [isControlled]);

  const handleToggleCollapse = () => {
    if (onToggleCollapsed) {
      onToggleCollapsed();
    } else {
      setInternalCollapsed((prev) => {
        const next = !prev;
        localStorage.setItem(STORAGE_KEYS.COLLAPSED, JSON.stringify(next));
        return next;
      });
    }
  };

  const navigation = useMemo<NavItem[]>(() => {
    let baseNavigation: NavItem[];
    if (role === 'superadmin') {
      baseNavigation = superadminNavigation;
    } else if (role === 'hr_manager') {
      baseNavigation = hrManagerNavigation;
    } else if (role === 'accounts') {
      baseNavigation = accountsNavigation;
    } else if (role === 'support') {
      baseNavigation = supportNavigation;
    } else if (role === 'employee') {
      baseNavigation = employeeNavigation;
    } else {
      baseNavigation = [];
    }

    return replaceUserIdInNavigation(baseNavigation, userId) as NavItem[];
  }, [role, userId]);

  // Auto-expand the parent group matching the current pathname
  useEffect(() => {
    const matchingParent = navigation.find((item) =>
      item.children?.some(
        (child) =>
          pathname === child.href ||
          (child.href !== '/' && pathname.startsWith(child.href + '/'))
      )
    );
    if (matchingParent) {
      setExpanded((prev) => ({ ...prev, [matchingParent.name]: true }));
    }
  }, [pathname, navigation]);

  const filteredNavigation = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return navigation;

    return navigation
      .map((item) => {
        const parentMatches = item.name.toLowerCase().includes(q);
        if (!item.children || item.children.length === 0) {
          return parentMatches ? item : null;
        }
        const matchingChildren = item.children.filter((c) =>
          c.name.toLowerCase().includes(q)
        );
        if (parentMatches) return item;
        if (matchingChildren.length > 0) {
          return { ...item, children: matchingChildren };
        }
        return null;
      })
      .filter(Boolean) as NavItem[];
  }, [navigation, searchQuery]);

  const toggleSection = (name: string) => {
    setExpanded((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const overviewHref = `/dashboard/${role}/${userId}/overview`;

  const renderSidebarBody = (isMinimized: boolean, isMobile = false) => (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-900 border-r border-zinc-200/80 dark:border-zinc-800">
      {/* Brand Header + Minimize / Maximize Control */}
      <div
        className={`h-16 flex items-center ${
          isMinimized ? 'justify-center px-2' : 'justify-between px-4'
        } border-b border-zinc-200/80 dark:border-zinc-800 shrink-0`}
      >
        {!isMinimized && (
          <Link
            href={overviewHref}
            onClick={isMobile ? onCloseMobile : undefined}
            className="flex items-center gap-2.5 min-w-0"
          >
            <img
              src="/logo.png"
              alt="Coral Group"
              className="h-8 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <span className="block text-xs text-[#94cb3d] uppercase tracking-wider truncate">
                {getRoleLabel(role)}
              </span>
            </div>
          </Link>
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex items-center justify-center w-8 h-8 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleToggleCollapse}
            className="flex items-center justify-center w-8 h-8 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-300 hover:border-[#94cb3d] hover:text-[#94cb3d] transition-colors cursor-pointer"
            title={isMinimized ? 'Maximize sidebar' : 'Minimize sidebar'}
            aria-label={isMinimized ? 'Maximize sidebar' : 'Minimize sidebar'}
          >
            {isMinimized ? (
              <PanelLeftOpen className="w-4 h-4 text-[#94cb3d]" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Quick Search (Maximized Mode Only) */}
      {!isMinimized && (
        <div className="px-3 pt-3 pb-1 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pages..."
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-sm border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-[#94cb3d]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Navigation List */}
      <nav
        className={`${
          isMinimized ? 'px-2 overflow-visible' : 'px-3 overflow-y-auto'
        } flex-1 space-y-1 py-3`}
      >
        {filteredNavigation.length === 0 ? (
          !isMinimized && (
            <p className="px-3 py-4 text-xs text-zinc-500 text-center">
              No pages match &ldquo;{searchQuery}&rdquo;
            </p>
          )
        ) : (
          filteredNavigation.map((item) => (
            <SidebarGroup
              key={item.name}
              item={item}
              collapsed={isMinimized}
              expanded={Boolean(searchQuery.trim()) || expanded[item.name] || false}
              onToggle={() => toggleSection(item.name)}
              onNavigate={isMobile ? onCloseMobile : undefined}
            />
          ))
        )}
      </nav>

      {/* Minimize / Maximize Action Strip (Desktop Only) */}
      {!isMobile && (
        <div className="px-3 py-2 border-t border-zinc-200/60 dark:border-zinc-800/70">
          <button
            type="button"
            onClick={handleToggleCollapse}
            className={`flex items-center ${
              isMinimized ? 'justify-center' : 'justify-between'
            } w-full px-2.5 py-1.5 rounded-xl text-[11px] text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer`}
            title={isMinimized ? 'Maximize Sidebar' : 'Minimize Sidebar'}
          >
            {isMinimized ? (
              <Maximize2 className="w-3.5 h-3.5 text-[#94cb3d]" />
            ) : (
              <>
                <span>Minimize Sidebar</span>
                <Minimize2 className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}

      {/* User & Sign Out Footer */}
      <SidebarFooter role={role} collapsed={isMinimized} />
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen shrink-0 z-40 transition-all duration-300 ease-in-out ${
          collapsed ? 'w-[72px]' : 'w-[272px]'
        }`}
      >
        {renderSidebarBody(collapsed, false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebarBody(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
