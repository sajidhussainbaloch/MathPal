import { Brand } from './Brand.jsx';

/** Shared sticky top bar for the signed-in pages. */
export function AppHeader({ children, maxWidth = 'max-w-5xl' }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur">
      <div className={`mx-auto flex h-16 items-center justify-between gap-3 px-4 sm:px-6 ${maxWidth}`}>
        <Brand />
        <div className="flex items-center gap-1.5 sm:gap-2.5">{children}</div>
      </div>
    </header>
  );
}

/** Small text/icon button style for header actions. */
export function HeaderButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-200 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
