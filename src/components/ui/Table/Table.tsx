import { cn } from '@/lib/utils';

interface TableProps {
  children: React.ReactNode;
  className?: string;
}

export default function Table({ children, className }: TableProps) {
  return (
    <div className="w-full overflow-x-auto rounded-sm border border-zinc-200/80 dark:border-zinc-800/80 bg-white dark:bg-zinc-900 shadow-xs">
      <table className={cn('w-full border-collapse text-xs sm:text-sm text-left tabular-nums', className)}>
        {children}
      </table>
    </div>
  );
}
