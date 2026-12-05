'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold' | 'custom';
  size?: 'sm' | 'md';
  shape?: 'pill' | 'rounded';
}

export function Badge({
  className,
  variant = 'neutral',
  size = 'sm',
  shape = 'pill',
  children,
  ...props
}: BadgeProps) {
  const variantStyles = {
    primary:
      'bg-[var(--app-primary-100)] text-[var(--app-primary-text)] border border-[var(--app-primary-border)]',
    success:
      'bg-[var(--app-success-bg)] text-[var(--app-success-text)] border border-[var(--app-success-border)]',
    custom:
      'bg-[var(--app-success-bg)] text-[var(--app-success-text)] border border-dashed border-[var(--app-success-border)]',
    warning: 'bg-amber-50 text-amber-700 border border-amber-200',
    danger: 'bg-red-50 text-red-700 border border-red-200',
    info: 'bg-blue-50 text-blue-700 border border-blue-200',
    neutral:
      'bg-[var(--app-surface-2)] text-[var(--app-text-secondary)] border border-[var(--app-border)]',
    gold:
      'bg-amber-100/60 text-[var(--app-accent-brown)] border border-[var(--app-accent-gold)]/40 font-semibold',
  };

  const sizeStyles = {
    sm: 'px-2.5 py-0.5 text-xs font-medium',
    md: 'px-3 py-1 text-xs font-semibold',
  };

  const shapeStyles = {
    pill: 'rounded-full',
    rounded: 'rounded-lg',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 transition-colors',
        variantStyles[variant],
        sizeStyles[size],
        shapeStyles[shape],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
