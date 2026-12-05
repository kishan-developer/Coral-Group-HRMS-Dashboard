import { cn } from '@/lib/utils';

interface TableHeadProps {
  children: React.ReactNode;
  className?: string;
}

export default function TableHead({ children, className }: TableHeadProps) {
  return (
    <thead
      className={cn(
        'sticky top-0 z-10 bg-zinc-50/95 dark:bg-zinc-900/95 backdrop-blur-xs border-b border-zinc-200/80 dark:border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400',
        className
      )}
    >
      {children}
    </thead>
  );
}
