'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavItem } from './sidebar.config';

interface SidebarItemProps {
  item: NavItem;
  depth?: number;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export default function SidebarItem({
  item,
  depth = 0,
  collapsed = false,
  onNavigate,
}: SidebarItemProps) {
  const pathname = usePathname();
  const isActive =
    pathname === item.href ||
    (depth === 0 && item.href !== '/' && pathname.startsWith(item.href + '/'));
  const Icon = item.icon;

  const paddingClass = depth === 0 ? 'px-3' : 'px-3';
  const textSize = depth === 0 ? 'text-xs' : 'text-xs';

  if (collapsed) {
    return (
      <div className="relative group flex items-center justify-center">
        <Link
          href={item.href}
          onClick={onNavigate}
          className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-150 ${
            isActive
              ? 'bg-[#94cb3d] text-white shadow-md shadow-[#94cb3d]/25'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
          title={item.name}
        >
          <Icon className="w-[18px] h-[18px] shrink-0" />
        </Link>

        {/* Hover Tooltip for Minimized Item */}
        <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 hidden group-hover:flex items-center px-3 py-1.5 bg-zinc-900 dark:bg-zinc-800 text-white text-xs font-medium rounded-lg shadow-xl whitespace-nowrap pointer-events-none border border-zinc-700/60">
          <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-zinc-900 dark:border-r-zinc-800" />
          <span>{item.name}</span>
        </div>
      </div>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`flex items-center gap-2.5 ${paddingClass} py-2 rounded-xl transition-all duration-150 ${
        isActive
          ? 'bg-[#94cb3d] text-white shadow-sm shadow-[#94cb3d]/20'
          : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-white'
      }`}
    >
      <Icon
        className={`w-4 h-4 shrink-0 ${
          isActive ? 'text-white' : 'text-zinc-400 dark:text-zinc-500'
        }`}
      />
      <span className={`${textSize} truncate`}>{item.name}</span>
    </Link>
  );
}
