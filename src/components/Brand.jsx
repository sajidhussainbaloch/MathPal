import { Sigma } from 'lucide-react';

export function Brand({ size = 'md', tone = 'default' }) {
  const box = size === 'sm' ? 'h-9 w-9 rounded-xl' : 'h-10 w-10 rounded-2xl';
  const text = size === 'sm' ? 'text-lg' : 'text-xl';
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`grid place-items-center bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-600/25 ${box}`}
      >
        <Sigma className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
      </span>
      <span
        className={`font-extrabold tracking-tight ${text} ${tone === 'light' ? 'text-white' : 'text-slate-900'}`}
      >
        Math<span className={tone === 'light' ? 'text-brand-200' : 'text-brand-600'}>Pal</span>
      </span>
    </span>
  );
}
