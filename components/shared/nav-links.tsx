'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { House, History, ChartNoAxesCombined, BrainCircuit, MessageCircle, ClipboardList, Dumbbell, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/', label: 'home', icon: House },
  { href: '/history', label: 'history', icon: History },
  { href: '/progress', label: 'progress', icon: ChartNoAxesCombined },
  { href: '/coach', label: 'coach', icon: BrainCircuit },
  { href: '/chat', label: 'chat', icon: MessageCircle },
  { href: '/programs', label: 'programs', icon: ClipboardList },
  { href: '/exercises', label: 'catalog', icon: Dumbbell },
  { href: '/settings', label: 'settings', icon: Settings },
] as const;

export function NavLinks() {
  const pathname = usePathname();
  const t = useTranslations('navigation');
  return (
    <nav className="mx-auto flex w-full max-w-7xl gap-1 overflow-x-auto border-t border-border px-2 py-1 xl:justify-center">
      {LINKS.map((link) => {
        const Icon = link.icon;
        const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2.5 py-2.5 text-sm font-medium transition-colors sm:px-3',
              active
                ? 'border-primary/30 bg-primary/10 text-primary shadow-sm'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {t(link.label)}
          </Link>
        );
      })}
    </nav>
  );
}
