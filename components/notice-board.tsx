"use client";

import * as React from 'react';
import { Copy, Pin, Megaphone, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

export interface NoticeItem {
  id: string;
  title: string;
  body: string;
  audience_tag: string;
  is_pinned: number | boolean;
  created_at: string;
  author_name?: string;
}

const FILTER_OPTIONS = [
  { id: 'all_view', label: 'All School' },
  { id: 'pinned', label: 'Pinned' },
  { id: 'Form 1', label: 'Form 1' },
  { id: 'Form 2', label: 'Form 2' },
  { id: 'Form 3', label: 'Form 3' },
  { id: 'Form 4', label: 'Form 4' },
  { id: 'parents', label: 'Parents' },
  { id: 'clubs', label: 'Sports & Clubs' },
];

export function NoticeBoard({
  notices,
  defaultFilter = 'all_view',
  allowedFilters,
  headerAction,
}: {
  notices: NoticeItem[];
  defaultFilter?: string;
  allowedFilters?: string[];
  headerAction?: React.ReactNode;
}) {
  const { toast } = useToast();
  const [activeFilter, setActiveFilter] = React.useState(defaultFilter);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  const visibleFilters = allowedFilters
    ? FILTER_OPTIONS.filter((f) => allowedFilters.includes(f.id))
    : FILTER_OPTIONS;

  const filteredNotices = React.useMemo(() => {
    return notices
      .filter((n) => {
        if (activeFilter === 'all_view') return true;
        if (activeFilter === 'pinned') return Boolean(n.is_pinned);
        return n.audience_tag === activeFilter || n.audience_tag === 'all';
      })
      .sort((a, b) => Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned)));
  }, [notices, activeFilter]);

  const handleCopyWhatsApp = async (notice: NoticeItem) => {
    const tagLabel =
      notice.audience_tag === 'all'
        ? 'All School'
        : notice.audience_tag === 'clubs'
          ? 'Sports & Clubs'
          : notice.audience_tag === 'parents'
            ? 'Parents'
            : notice.audience_tag;

    const summary = `*GIS Notice — ${tagLabel}*\n*${notice.title}*\n\n${notice.body}\n\n— Gaborone International School`;

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedId(notice.id);
      toast({
        title: 'WhatsApp summary copied',
        description: `"${notice.title}" is ready to paste.`,
        variant: 'success',
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast({
        title: 'Copy failed',
        description: 'Clipboard permission was denied by the browser.',
        variant: 'destructive',
      });
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-gisNavy" />
          <h2 className="text-lg font-semibold text-textPrimary">Notice Board</h2>
        </div>
        {headerAction}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {visibleFilters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => setActiveFilter(filter.id)}
            className={cn(
              'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
              activeFilter === filter.id
                ? 'border-gisNavy bg-gisNavy text-white'
                : 'border-borderSubtle bg-white text-textMuted hover:bg-slate-50 hover:text-textPrimary'
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {filteredNotices.length === 0 ? (
        <Card className="py-8 text-center">
          <p className="text-sm text-textMuted">No notices match the selected filter.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredNotices.map((notice) => {
            const isPinned = Boolean(notice.is_pinned);
            const isExpanded = expandedId === notice.id;

            return (
              <Card
                key={notice.id}
                className={cn(
                  'flex flex-col justify-between p-4',
                  isPinned ? 'border-gisGold bg-gisGoldLight/40' : 'border-borderSubtle bg-white'
                )}
              >
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isPinned && (
                        <span className="inline-flex items-center gap-1 rounded bg-gisGold px-2 py-0.5 text-[11px] font-bold text-gisNavy">
                          <Pin className="h-3 w-3" />
                          Pinned
                        </span>
                      )}
                      <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-gisNavy">
                        {notice.audience_tag === 'all'
                          ? 'All School'
                          : notice.audience_tag === 'clubs'
                            ? 'Sports & Clubs'
                            : notice.audience_tag}
                      </span>
                    </div>
                    <span className="text-[11px] text-textMuted">
                      {notice.created_at?.slice(0, 10)}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-textPrimary">{notice.title}</h3>
                  <p
                    className={cn(
                      'mt-1.5 text-xs leading-relaxed text-textMuted',
                      !isExpanded && 'line-clamp-3'
                    )}
                  >
                    {notice.body}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-borderSubtle pt-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : notice.id)}
                    className="text-xs font-medium text-gisNavy hover:underline"
                  >
                    {isExpanded ? 'Show less' : 'Read full notice'}
                  </button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopyWhatsApp(notice)}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    {copiedId === notice.id ? (
                      <>
                        <Check className="h-3 w-3 text-statusPresent" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy WhatsApp Summary
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
