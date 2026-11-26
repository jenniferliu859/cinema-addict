import { Plus } from 'lucide-react';

export type AppView = 'watchlist' | 'timeline' | 'studios' | 'watched';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenAddModal: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'studios', label: 'Studio Guide' },
  { id: 'watched', label: 'Watched' },
];

export function TopBar({ activeView, onSelectView, onOpenAddModal }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FFF7FA]/95 backdrop-blur-sm border-b border-[#F4CEDD]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('watchlist')}
          className="font-display italic font-semibold text-xl sm:text-2xl tracking-tight text-[#831843] hover:text-[#DB2777] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777] rounded"
        >
          Matinée Ribbon
        </button>

        {/* Zone 2: 4 single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DB2777] rounded ${
                  isActive
                    ? 'text-[#BE185D]'
                    : 'text-[#7B5263] hover:text-[#341A26]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-gradient-to-r from-[#F472B6] to-[#BE185D] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-gradient-to-r from-[#DB2777] to-[#BE185D] text-white text-sm font-medium shadow-[0_4px_12px_rgba(219,39,119,0.25)] hover:from-[#BE185D] hover:to-[#9D174D] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#DB2777]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add Movie</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center justify-around border-t border-[#F7DCE6] px-2 py-1.5 bg-[#FFF9FB]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#FFE8F1] text-[#BE185D]'
                  : 'text-[#7B5263] hover:text-[#341A26]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
