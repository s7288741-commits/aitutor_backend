"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Menu, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { session, useSession } from "@/lib/session";
import { DURATION, EASE } from "@/lib/motion";
import { IS_MOCK } from "@/services/api";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/dashboard", label: "Learn", match: ["/dashboard", "/learn", "/assessment", "/tutor"] },
  { href: "/results", label: "Results", match: ["/results"] },
  { href: "/teacher", label: "Teacher", match: ["/teacher"] },
];

type IsActive = (m: string[]) => boolean;
const none: IsActive = () => false;

/** usePathname must sit inside Suspense (cacheComponents); fallbacks render links without an active state. */
function useActive(): IsActive {
  const path = usePathname();
  return (m) => m.some((p) => path.startsWith(p));
}

function DesktopLinks() {
  return <DesktopLinksView isActive={useActive()} />;
}

function DesktopLinksView({ isActive }: { isActive: IsActive }) {
  return (
    <div className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-9 md:flex">
      {LINKS.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={isActive(l.match) ? "page" : undefined}
          className={cn(
            "relative py-1 text-sm transition-colors duration-150",
            isActive(l.match) ? "text-ivory" : "text-ash hover:text-ivory"
          )}
        >
          {l.label}
          {isActive(l.match) && (
            <motion.span
              layoutId="nav-underline"
              transition={{ duration: 0.45, ease: EASE }}
              className="absolute inset-x-0 -bottom-0.5 h-px bg-champagne"
            />
          )}
        </Link>
      ))}
    </div>
  );
}

function MobileLinks({ onPick }: { onPick: () => void }) {
  return <MobileLinksView isActive={useActive()} onPick={onPick} />;
}

function MobileLinksView({ isActive, onPick }: { isActive: IsActive; onPick: () => void }) {
  return (
    <>
      {LINKS.map((l, i) => (
        <motion.div
          key={l.href}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.ui, ease: EASE, delay: 0.04 * i }}
        >
          <Link
            href={l.href}
            onClick={onPick}
            aria-current={isActive(l.match) ? "page" : undefined}
            className={cn(
              "flex h-14 items-center justify-between rounded-md px-3 font-serif text-3xl",
              isActive(l.match) ? "text-ivory" : "text-ash"
            )}
          >
            {l.label}
            {isActive(l.match) && <span className="size-1.5 rounded-full bg-champagne" />}
          </Link>
        </motion.div>
      ))}
    </>
  );
}

/** Closes the mobile menu whenever the route changes. */
function CloseOnNavigate({ onChange }: { onChange: () => void }) {
  const path = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onChange();
  }, [path, onChange]);
  return null;
}

function DemoTag({ className }: { className?: string }) {
  if (!IS_MOCK) return null;
  return (
    <span
      title="The backend is not connected yet. AI responses are simulated and data stays in this browser."
      className={cn("type-label rounded-xs border border-amber/30 px-2 py-1 text-[0.625rem] text-amber", className)}
    >
      Demo data
    </span>
  );
}

function StudentMenu({ name, studentId }: { name: string; studentId: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative hidden sm:block">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Student menu, ${name}`}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 items-center gap-2 rounded-md px-2.5 text-sm text-ash transition-colors hover:bg-graphite/50 hover:text-ivory"
      >
        <span className="grid size-6 place-items-center rounded-full border border-stone font-serif text-[0.8125rem] text-ivory">
          {name.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-28 truncate">{name}</span>
        <ChevronDown className={cn("size-3.5 transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: EASE }}
            className="surface-raised absolute top-12 right-0 w-64 p-2"
          >
            <div className="px-3 pt-2 pb-3">
              <p className="type-label text-ash">Student ID</p>
              <p className="type-metric mt-1 truncate text-sm text-ivory">{studentId}</p>
            </div>
            <div className="h-px bg-stone/60" />
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="flex h-10 items-center rounded-sm px-3 text-sm text-ivory/90 hover:bg-graphite"
            >
              Dashboard
            </Link>
            <Link
              href="/results"
              onClick={() => setOpen(false)}
              className="flex h-10 items-center rounded-sm px-3 text-sm text-ivory/90 hover:bg-graphite"
            >
              My results
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                session.signOut();
              }}
              className="flex h-10 w-full items-center rounded-sm px-3 text-left text-sm text-ash hover:bg-graphite hover:text-ivory"
            >
              Switch student
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SiteNav() {
  const { ready, studentId, name } = useSession();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  // Escape closes the mobile menu.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 pt-3 md:pt-4">
      <Container>
        <nav
          aria-label="Main"
          className="glass relative flex h-14 items-center justify-between rounded-lg pr-2 pl-4 md:pr-2.5 md:pl-5"
        >
          <Link
            href="/"
            className="font-serif text-[1.625rem] leading-none tracking-[-0.01em] text-ivory"
            onClick={close}
          >
            Mentora<span className="text-champagne">.</span>
          </Link>

          <Suspense fallback={<DesktopLinksView isActive={none} />}>
            <DesktopLinks />
          </Suspense>

          <div className="flex items-center gap-2">
            <DemoTag className="hidden lg:inline" />
            {ready && studentId ? (
              <StudentMenu name={name ?? studentId} studentId={studentId} />
            ) : (
              <Link href="/dashboard" className={buttonVariants({ size: "sm", className: "hidden sm:inline-flex" })}>
                Start learning
              </Link>
            )}
            <button
              type="button"
              className="grid size-11 place-items-center rounded-md text-ivory md:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={open ? "x" : "menu"}
                  initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
                  transition={{ duration: 0.2, ease: EASE }}
                >
                  {open ? <X className="size-5" /> : <Menu className="size-5" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </nav>

        <Suspense fallback={null}>
          <CloseOnNavigate onChange={close} />
        </Suspense>

        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="glass mt-2 rounded-lg p-2 md:hidden"
            >
              <Suspense fallback={<MobileLinksView isActive={none} onPick={close} />}>
                <MobileLinks onPick={close} />
              </Suspense>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-stone/60 px-3 pt-4 pb-2">
                {ready && studentId ? (
                  <>
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-ivory">{name ?? studentId}</span>
                      <span className="type-metric block truncate text-xs text-ash">{studentId}</span>
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        close();
                        session.signOut();
                      }}
                    >
                      Switch student
                    </Button>
                  </>
                ) : (
                  <Link href="/dashboard" onClick={close} className={buttonVariants({ size: "sm" })}>
                    Start learning
                  </Link>
                )}
                <DemoTag />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Container>
    </header>
  );
}
