import { cn } from '@/lib/utils';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export default function Checkbox({ label, className, ...props }: CheckboxProps) {
  return (
    <label className={cn('flex items-center gap-2 cursor-pointer', className)}>
      <input
        type="checkbox"
        className="h-4 w-4 rounded-sm border-zinc-300 accent-[#94cb3d] text-[#94cb3d] focus:ring-[#94cb3d]/50 dark:border-zinc-600 dark:bg-zinc-900"
        {...props}
      />
      {label && <span className="text-sm text-zinc-800 dark:text-white">{label}</span>}
    </label>
  );
}
