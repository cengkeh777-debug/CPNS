import { User } from 'firebase/auth';

export type ActiveTab =
  | 'materi'
  | 'materi-video'
  | 'bank-soal'
  | 'simulasi-cat'
  | 'tutor-dokumen'
  | 'panel-admin';

interface TopNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'materi', label: 'Materi' },
  { id: 'materi-video', label: 'Materi Video' },
  { id: 'bank-soal', label: 'Bank Soal' },
  { id: 'simulasi-cat', label: 'Simulasi CAT' },
  { id: 'tutor-dokumen', label: 'Tutor & Dokumen' },
  { id: 'panel-admin', label: 'Panel Admin' },
];

export function TopNav({
  activeTab,
  onSelectTab,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('materi')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-[#B91C1C] transition-colors cursor-pointer"
        >
          CPNS Master AI
        </button>

        {/* Zone 2: 6 clean single-line navigation links */}
        <nav aria-label="Navigasi Utama" className="hidden md:flex items-center gap-5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#B91C1C] border-[#B91C1C]'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authLoading}
              title={`Masuk sebagai ${user.email || 'Peserta'} — klik untuk keluar`}
              className="px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 max-w-[180px] truncate cursor-pointer"
            >
              Keluar ({user.displayName?.split(' ')[0] || 'Peserta'})
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {authLoading ? 'Menghubungkan...' : 'Masuk Gratis'}
            </button>
          )}
        </div>
      </div>

      {/* Mobile secondary single-row nav */}
      <nav
        aria-label="Navigasi Seluler"
        className="md:hidden flex items-center justify-between gap-2 px-3 pb-2.5 overflow-x-auto border-t border-slate-100"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`pt-2 pb-1 text-[11px] font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive ? 'text-[#B91C1C] border-[#B91C1C]' : 'text-slate-600 border-transparent'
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
