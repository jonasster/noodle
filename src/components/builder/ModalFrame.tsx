import type { ReactNode } from 'react';

import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface BuilderModalContentProps {
  icon: ReactNode;
  title: string;
  description: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/** A builder dialog: card surface, ink outline, the icon in a gold tile beside the title. */
export function BuilderModalContent({
  icon,
  title,
  description,
  children,
  className,
  bodyClassName,
}: BuilderModalContentProps) {
  return (
    <DialogContent className={cn('overflow-hidden p-0', className)}>
      <DialogHeader className="border-b-[1.5px] border-outline bg-surface-2 px-6 pb-5 pt-6 text-left sm:px-7">
        <div className="flex items-start gap-4 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] border-outline bg-gold text-[#263B52]">
            {icon}
          </div>
          <div className="min-w-0 space-y-1.5">
            <DialogTitle className="max-w-3xl text-[1.5rem] leading-tight sm:text-[1.65rem]">{title}</DialogTitle>
            <DialogDescription className="max-w-[62ch] text-sm leading-6 text-muted-foreground sm:text-[15px]">
              {description}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className={cn('px-6 py-5 sm:px-7 sm:py-6', bodyClassName)}>{children}</div>
    </DialogContent>
  );
}

/** A small section label inside a dialog: Geist Mono caps in deep gold. */
export function BuilderModalEyebrow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <p className={cn('label-mono text-gold-deep', className)}>{children}</p>;
}

interface BuilderModalPanelProps {
  children?: ReactNode;
  className?: string;
  title?: ReactNode;
  description?: ReactNode;
  tone?: 'default' | 'muted' | 'accent' | 'success' | 'warning';
}

const toneClasses: Record<NonNullable<BuilderModalPanelProps['tone']>, string> = {
  default: 'bg-card border-outline',
  muted: 'bg-surface-2 border-border',
  accent: 'bg-gold-tint border-outline',
  success: 'bg-success-tint border-outline',
  warning: 'bg-gold-tint border-outline',
};

export function BuilderModalPanel({
  children,
  className,
  title,
  description,
  tone = 'default',
}: BuilderModalPanelProps) {
  return (
    <section className={cn('rounded-[16px] border-[1.5px] p-5', toneClasses[tone], className)}>
      {(title || description) && (
        <div className="mb-4 space-y-1">
          {title && <div className="font-heading text-[15px] font-semibold text-foreground">{title}</div>}
          {description && <div className="text-sm leading-6 text-muted-foreground">{description}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
