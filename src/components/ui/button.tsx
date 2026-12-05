import * as React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'link';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', isLoading = false, children, disabled, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center whitespace-nowrap font-medium cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#94cb3d] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97] hover:-translate-y-[1px] select-none rounded-xl';

    const variants = {
      default: 'bg-[#94cb3d] text-white hover:bg-[#82b632] shadow-sm hover:shadow-md shadow-[#94cb3d]/20',
      primary: 'bg-[#94cb3d] text-white hover:bg-[#82b632] shadow-sm hover:shadow-md shadow-[#94cb3d]/20',
      secondary: 'bg-zinc-100 text-zinc-900 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 border border-zinc-200/70 dark:border-zinc-700/70 shadow-2xs',
      outline: 'border border-zinc-300 dark:border-zinc-700 bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-2xs',
      ghost: 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:translate-y-0',
      destructive: 'bg-red-600 text-white hover:bg-red-700 shadow-sm hover:shadow-md shadow-red-500/20',
      link: 'text-[#94cb3d] underline-offset-4 hover:underline p-0 h-auto hover:translate-y-0 active:scale-100',
    };

    const sizes = {
      sm: 'h-8 px-3.5 text-xs gap-1.5 rounded-xl',
      md: 'h-9.5 px-4 text-xs sm:text-sm gap-2 rounded-xl',
      lg: 'h-11 px-6 text-sm gap-2.5 rounded-xl',
      icon: 'h-9 w-9 p-0 rounded-xl',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            <span>{children}</span>
          </span>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
