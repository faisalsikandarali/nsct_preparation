'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X, LogOut, ShieldCheck } from 'lucide-react';
import { BrandMark } from '@/components/ui/BrandMark';
import { useAuth } from '@/components/providers/AuthProvider';
import { cn } from '@/lib/cn';

const NAV_LINKS = [
  { href: '/learn', label: 'Learn' },
  { href: '/why-nsct', label: 'Why NSCT' },
  { href: '/syllabus', label: 'Syllabus' },
  { href: '/practice', label: 'Practice' },
  { href: '/mock-test', label: 'Mock Test' },
  { href: '/prompt-practice', label: 'Part B' },
  { href: '/rankings', label: 'Rankings' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/exam-guide', label: 'Exam Guide' },
];

export function HeaderNavigationBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const visibleNavLinks = NAV_LINKS.filter((item) => {
    if (user?.role === 'admin' && item.href === '/dashboard') return false;
    return true;
  });

  const handleLogout = async () => {
    await logout();
    setDrawerOpen(false);
    router.push('/');
  };

  return (
    <header className="site-header sticky top-0 z-40 w-full backdrop-blur-lg">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] rounded-lg"
        >
          <BrandMark />
        </Link>

        <nav className="hidden xl:flex items-center gap-0.5 min-w-0" aria-label="Main Navigation">
          {visibleNavLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition-colors duration-200',
                  active
                    ? 'bg-[#FFEDD5] text-[#C2410C]'
                    : 'text-stone-600 hover:bg-[#F3ECE1] hover:text-[#1C1917]'
                )}
              >
                {item.label}
              </Link>
            );
          })}
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              className={cn(
                'whitespace-nowrap inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-semibold transition-colors duration-200',
                pathname === '/admin'
                  ? 'bg-[#1C1917] text-[#FAF6F0]'
                  : 'text-stone-600 hover:bg-[#F3ECE1] hover:text-[#1C1917]'
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
              <span>Admin</span>
            </Link>
          )}
        </nav>

        <div className="hidden xl:flex items-center gap-2 shrink-0">
          {loading ? (
            <span className="h-9 w-28 rounded-full bg-stone-200/70 animate-pulse" />
          ) : user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-stone-600 hover:text-[#1C1917] hover:bg-[#F3ECE1] transition-colors"
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
              <span>Log Out</span>
            </button>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-[#F3ECE1] hover:text-[#1C1917] transition-colors"
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-5 py-2.5 text-sm font-bold text-white shadow-terracottaGlow hover:bg-[#C2410C] transition-colors duration-200"
              >
                <span>Sign Up</span>
                <span aria-hidden="true">→</span>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          className="xl:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E0D6] bg-white text-[#1C1917]"
          aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={drawerOpen}
        >
          {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {drawerOpen && (
        <div className="xl:hidden border-t border-[#E7E0D6] bg-white px-5 py-5 space-y-4">
          <nav className="flex flex-col gap-1.5" aria-label="Mobile Navigation">
            {visibleNavLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={cn(
                    'rounded-xl px-4 py-2.5 text-base font-semibold transition-colors',
                    active
                      ? 'bg-[#FFEDD5] text-[#C2410C]'
                      : 'text-stone-700 hover:bg-[#F3ECE1]'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            {user?.role === 'admin' && (
              <Link
                href="/admin"
                onClick={() => setDrawerOpen(false)}
                className={cn(
                  'rounded-xl px-4 py-2.5 text-base font-semibold transition-colors',
                  pathname === '/admin'
                    ? 'bg-[#1C1917] text-[#FAF6F0]'
                    : 'text-stone-700 hover:bg-[#F3ECE1]'
                )}
              >
                Admin Console
              </Link>
            )}
            <Link
              href="/contact"
              onClick={() => setDrawerOpen(false)}
              className="rounded-xl px-4 py-2.5 text-base font-semibold text-stone-700 hover:bg-[#F3ECE1]"
            >
              Contact
            </Link>
          </nav>

          <div className="pt-3 border-t border-[#E7E0D6] flex flex-col gap-2.5">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-full border border-[#E7E0D6] bg-[#FAF6F0] px-5 py-2.5 text-sm font-semibold text-[#1C1917]"
              >
                Log Out ({user.name})
              </button>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full text-center rounded-full border border-[#E7E0D6] bg-white px-5 py-2.5 text-sm font-semibold text-[#1C1917]"
                >
                  Log In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full text-center rounded-full bg-[#EA580C] px-5 py-2.5 text-sm font-bold text-white"
                >
                  Sign Up →
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
