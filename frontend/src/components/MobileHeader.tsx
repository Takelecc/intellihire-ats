import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

export interface HeaderNavLink {
  to: string;
  label: string;
  end?: boolean;
}

interface MobileHeaderProps {
  homeTo: string;
  subtitle: string;
  links: HeaderNavLink[];
  trailing?: ReactNode;
  mobileTrailing?: ReactNode;
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-4 py-2 text-sm transition-colors ${
    isActive ? "bg-accent/15 text-accent" : "text-muted hover:text-text"
  }`;

const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-4 py-3 text-base transition-colors ${
    isActive ? "bg-accent/15 text-accent font-medium" : "text-text hover:bg-surface"
  }`;

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      className="h-6 w-6"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden
    >
      {open ? (
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      ) : (
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
      )}
    </svg>
  );
}

export default function MobileHeader({
  homeTo,
  subtitle,
  links,
  trailing,
  mobileTrailing,
}: MobileHeaderProps) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const mobileActions = mobileTrailing ?? trailing;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-surface-border bg-surface-raised/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 md:px-6 md:py-4">
        <Link to={homeTo} className="min-w-0 shrink-0" onClick={() => setOpen(false)}>
          <h1 className="font-display text-lg font-bold md:text-xl">
            Intelli<span className="text-accent">Hire</span>
          </h1>
          <p className="truncate text-xs text-muted">{subtitle}</p>
        </Link>

        <div className="flex items-center gap-2 md:gap-4">
          <div className="hidden items-center gap-3 md:flex">{trailing}</div>

          <button
            type="button"
            className="rounded-lg p-2 text-muted hover:bg-surface hover:text-text md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <MenuIcon open={open} />
          </button>
        </div>
      </div>

      {/* Desktop nav */}
      <div className="mx-auto hidden max-w-7xl border-t border-surface-border px-6 pb-3 md:block">
        <nav className="flex flex-wrap gap-1 pt-3">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Mobile nav drawer (inline) */}
      {open && (
        <div className="border-t border-surface-border md:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-1 p-4">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={mobileNavLinkClass}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          {mobileActions && (
            <div className="mx-auto flex max-w-7xl flex-col gap-3 border-t border-surface-border p-4">
              {mobileActions}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
