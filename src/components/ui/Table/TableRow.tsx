import { cn } from '@/lib/utils';

interface TableRowProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hover?: boolean;
}

export default function TableRow({
  children,
  className,
  onClick,
  hover = true,
}: TableRowProps) {
  return (
    <tr
      onClick={onClick}
      className={cn(
        'border-b border-zinc-100 dark:border-zinc-800/70 last:border-b-0 transition-colors duration-150',
        hover && 'hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40',
        onClick && 'cursor-pointer',
        className
      )}
    >
      {children}
    </tr>
  );
}
