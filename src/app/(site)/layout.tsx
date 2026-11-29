'use client';

import { usePathname } from 'next/navigation';
import SiteShell from '@/components/SiteShell';
import Footer from '@/components/Footer';

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // The operator dashboard is a standalone app surface — no marketing chrome.
  const isChromeless = pathname?.startsWith('/operator');

  if (isChromeless) {
    return <>{children}</>;
  }

  return <SiteShell footer={<Footer />}>{children}</SiteShell>;
}
