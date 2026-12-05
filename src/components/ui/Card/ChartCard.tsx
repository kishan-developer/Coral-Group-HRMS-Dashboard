import { cn } from '@/lib/utils';

interface ChartCardProps {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export default function ChartCard({ title, children, action, className }: ChartCardProps) {
  return (
    <div
      className={cn(
        'bg-white dark:bg-zinc-900 rounded-sm border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden',
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-zinc-100 dark:border-zinc-800/80">
        <h3 className="text-sm tracking-tight text-zinc-900 dark:text-zinc-50">{title}</h3>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}
