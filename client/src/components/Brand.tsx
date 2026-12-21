import { brand } from "../brand";

export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="6" fill="#fff" fillOpacity="0.12" />
      <path d="M10 7h9l5 5v13H10z" fill="#fff" />
      <path d="M19 7v5h5" fill="#D5DCE5" />
      <path d="M13.5 19l2.5 2.5 4.5-5" stroke="#0B7A5C" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TopBar({ children, onHome }: { children?: React.ReactNode; onHome?: () => void }) {
  const mark = (
    <span className="flex items-center gap-3">
      <Logo />
      <span className="text-[17px] font-semibold tracking-tight text-white">{brand.name}</span>
    </span>
  );

  return (
    <header className="bg-ink">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        {onHome ? (
          <button type="button" onClick={onHome} className="rounded-sm">
            {mark}
          </button>
        ) : (
          mark
        )}
        <div className="flex items-center gap-2">{children}</div>
      </div>
    </header>
  );
}

export const buttonPrimary =
  "inline-flex items-center justify-center rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-40";

export const buttonSecondary =
  "inline-flex items-center justify-center rounded-md border border-rule bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:border-ink-soft disabled:cursor-not-allowed disabled:opacity-40";

export const buttonOnDark =
  "inline-flex items-center justify-center rounded-md border border-white/25 px-3.5 py-2 text-sm font-medium text-white hover:bg-white/10";

export const field =
  "w-full rounded-md border border-rule bg-white px-3 py-2 text-[15px] text-ink placeholder:text-muted focus:border-ink focus:outline-none";
