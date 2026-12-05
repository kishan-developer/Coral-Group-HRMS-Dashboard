'use client';

import { ChevronDown, ChevronRight } from 'lucide-react';
import { usePathname } from 'next/navigation';
import type { NavItem } from './sidebar.config';
import SidebarItem from './SidebarItem';

interface SidebarGroupProps {
  item: NavItem;
  depth?: number;
  collapsed?: boolean;
  expanded?: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
}

export default function SidebarGroup({
  item,
  depth = 0,
  collapsed = false,
  expanded = false,
  onToggle,
  onNavigate,
}: SidebarGroupProps) {
  const pathname = usePathname();
  const hasChildren = Boolean(item.children && item.children.length > 0);

  if (!hasChildren) {
    return (
      <SidebarItem
        item={item}
        depth={depth}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />
    );
  }

  const Icon = item.icon;
  const isAnyChildActive = item.children!.some(
    (child) =>
      pathname === child.href ||
      (child.href !== '/' && pathname.startsWith(child.href + '/'))
  );

  /* Minimized Sidebar Icon with Hover Flyout Menu */
  if (collapsed) {
    return (
      <div className="relative group flex items-center justify-center">
        <button
          type="button"
          className={`flex items-center justify-center w-10 h-10 rounded-xl transition-all duration-150 cursor-pointer ${
            isAnyChildActive
              ? 'bg-[#94cb3d] text-white shadow-md shadow-[#94cb3d]/25'
              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
          }`}
          title={item.name}
        >
          <Icon className="w-[18px] h-[18px] shrink-0" />
        </button>

        {/* Flyout Popover with bridge padding so hover doesn't drop */}
        <div className="absolute left-full top-0 pl-2.5 z-50 hidden group-hover:block">
          <div className="w-60 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-2xl py-2">
            <div className="px-3.5 py-2 border-b border-zinc-100 dark:border-zinc-800 mb-1 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 text-[#94cb3d] shrink-0" />
                <span className="text-xs text-zinc-900 dark:text-zinc-50 tracking-wide truncate">
                  {item.name}
                </span>
              </div>
              <span className="text-[10px] text-[#94cb3d] bg-[#94cb3d]/15 px-2 py-0.5 rounded-full shrink-0">
                {item.children!.length}
              </span>
            </div>

            <div className="px-2 space-y-0.5 max-h-72 overflow-y-auto">
              {item.children!.map((child) => (
                <SidebarItem
                  key={child.name + child.href}
                  item={child}
                  depth={depth + 1}
                  collapsed={false}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Maximized Accordion Group */
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        className={`flex items-center justify-between w-full px-3 py-2 rounded-xl transition-all duration-150 text-xs cursor-pointer ${
          isAnyChildActive
            ? 'bg-[#94cb3d]/10 text-zinc-900 dark:text-zinc-50 border border-[#94cb3d]/25'
            : expanded
            ? 'bg-zinc-100/80 dark:bg-zinc-800/70 text-zinc-900 dark:text-zinc-50'
            : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-white'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={`w-4 h-4 shrink-0 ${
              isAnyChildActive ? 'text-[#94cb3d]' : 'text-zinc-400 dark:text-zinc-500'
            }`}
          />
          <span className="truncate">{item.name}</span>
        </div>
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
        )}
      </button>

      {expanded && (
        <div className="mt-1 ml-4 pl-2.5 border-l border-zinc-200 dark:border-zinc-800 space-y-0.5">
          {item.children!.map((child) => (
            <SidebarItem
              key={child.name + child.href}
              item={child}
              depth={depth + 1}
              collapsed={false}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
