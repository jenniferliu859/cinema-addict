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
    <header className="sticky top-0 z-30 bg-[#FFFCFB]/95 backdrop-blur-sm border-b border-[#EFE0E5]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('watchlist')}
          className="font-display italic font-semibold text-xl sm:text-2xl tracking-tight text-[#2C1A22] hover:text-[#BE185D] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE185D] rounded"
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
                className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BE185D] rounded ${
                  isActive
                    ? 'text-[#BE185D]'
                    : 'text-[#6B4E5A] hover:text-[#2C1A22]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#BE185D] rounded-full"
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
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#BE185D] text-white text-sm font-medium hover:bg-[#9D174D] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#BE185D]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Add Movie</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center justify-around border-t border-[#F4E8EC] px-2 py-1.5 bg-[#FFFCFB]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#FFF0F5] text-[#BE185D]'
                  : 'text-[#6B4E5A] hover:text-[#2C1A22]'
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
