import { BrandIdentity } from '@/components/shared/brand-identity';
import { LogoutButton } from '@/components/auth/logout-button';
import { NavLinks } from '@/components/shared/nav-links';
import { OfflineIndicator } from '@/components/shared/offline-indicator';
import { SyncBootstrap } from '@/components/shared/sync-bootstrap';
import { UnsentSetsNotice } from '@/components/shared/unsent-sets-notice';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { LanguageSelector } from '@/components/shared/language-selector';
import Link from 'next/link';
import { getCurrentUserId } from '@/lib/auth';
import { BRAND_NAME } from '@/lib/brand';

// Layout for protected routes (post-login).
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // From the session cookie, no database call. The offline queue is scoped to
  // this account (issue #490).
  const userId = await getCurrentUserId();
  return (
    <div className="fpassos-app flex min-h-screen flex-col">
      <SyncBootstrap userId={userId} />
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 shadow-sm backdrop-blur">
        <div className="fpassos-stripe" aria-hidden="true" />
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-1 px-2 py-2.5 sm:gap-2 sm:px-4">
          <Link href="/" aria-label={BRAND_NAME} className="flex min-w-0 items-center">
            <BrandIdentity />
          </Link>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <OfflineIndicator userId={userId} />
            <UnsentSetsNotice userId={userId} />
            <LanguageSelector />
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
        <NavLinks />
      </header>
      {children}
    </div>
  );
}
