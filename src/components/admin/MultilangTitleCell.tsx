import React from 'react';

interface MultilangTitleCellProps {
  ru?: string;
  ro?: string;
  en?: string;
  maxLines?: 1 | 2;
}

export function MultilangTitleCell({ ru, ro, en, maxLines = 2 }: MultilangTitleCellProps) {
  const clampCls = maxLines === 1 ? 'line-clamp-1' : 'line-clamp-2';
  const primary = ru?.trim() || ro?.trim() || en?.trim() || '—';

  return (
    <div className="min-w-0 space-y-1">
      <div className="flex items-start gap-1.5 min-w-0">
        <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-[#14161F] text-white shrink-0 mt-0.5">
          RU
        </span>
        <span className={`font-semibold text-sm text-[#14161F] leading-snug break-words min-w-0 ${clampCls}`}>
          {primary}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] text-[#4B505E] min-w-0">
        <div className="flex items-start gap-1 min-w-0">
          <span className="font-mono font-semibold text-[#6C7280] shrink-0">RO:</span>
          <span className="truncate">{ro?.trim() || '—'}</span>
        </div>
        <div className="flex items-start gap-1 min-w-0">
          <span className="font-mono font-semibold text-[#6C7280] shrink-0">EN:</span>
          <span className="truncate">{en?.trim() || '—'}</span>
        </div>
      </div>
    </div>
  );
}
