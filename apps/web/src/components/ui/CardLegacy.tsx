import * as React from 'react'
import { cn } from '@/lib/utils'

type CardVariant = 'default' | 'dark' | 'accent-red';

const variantStyles: Record<CardVariant, string> = {
  default: 'bg-surface-card text-white border border-white/5',
  dark: 'bg-surface-card text-white border-0',
  'accent-red': 'bg-picoty-red text-white border-0',
};

export function Card({
  variant = 'default',
  padding = true,
  className,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  variant?: CardVariant;
  padding?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-[20px]',
        variantStyles[variant],
        padding && 'p-4 sm:p-6',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
