import { Compass, Home, Image as ImageIcon, Lock, Plus, Unlock } from 'lucide-react';
import { NavSection } from '../types/memory';

interface NavbarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenAuth: () => void;
  isSignedIn: boolean;
  isSupabaseEnabled: boolean;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'memories', label: 'My Memories', icon: ImageIcon },
  { id: 'places', label: 'Places', icon: Compass },
  { id: 'add', label: 'Add Memory', icon: Plus },
];

export function Navbar({
  activeSection,
  onNavigate,
  onOpenAuth,
  isSignedIn,
  isSupabaseEnabled,
}: NavbarProps) {
  return (
    <>
      {/* Minimal Transparent Top Bar */}
      <header className="fixed top-0 inset-x-0 z-40 bg-gradient-to-b from-obsidian/80 via-obsidian/30 to-transparent transition-all duration-500">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-10 lg:px-14 py-4 sm:py-5">
          {/* Brand Emblem */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="group flex items-center gap-3 text-left"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-amberGlow/35 bg-midnight/60 backdrop-blur-md transition-colors group-hover:border-amberGlow">
              <span className="h-2 w-2 rounded-full bg-amberGlow shadow-[0_0_12px_rgba(214,174,104,0.9)]" />
            </span>
            <span className="font-serif text-xl sm:text-2xl tracking-[0.14em] text-parchment font-light">
              MY WORLD
            </span>
          </button>

          {/* Desktop Minimal Navigation (Strictly 4 items) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1 rounded-full glass-pill px-2 py-1.5"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative rounded-full px-5 py-2 text-[11px] uppercase tracking-[0.2em] transition-all duration-300 ${
                    active
                      ? 'bg-gradient-to-r from-parchment via-goldSoft to-amberGlow text-obsidian font-medium shadow-sm'
                      : 'text-sand/85 hover:text-parchment'
                  }`}
                >
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Discreet Private Sanctuary Lock Indicator */}
          <button
            type="button"
            onClick={onOpenAuth}
            title={
              isSupabaseEnabled
                ? isSignedIn
                  ? 'Private Sanctuary Connected'
                  : 'Sign In to Private Sanctuary'
                : 'Private Local Sanctuary'
            }
            className="flex h-9 w-9 items-center justify-center rounded-full border border-parchment/15 bg-midnight/60 text-sand/80 backdrop-blur-md transition-all hover:border-amberGlow/50 hover:text-amberGlow"
          >
            {isSignedIn ? (
              <Unlock className="h-3.5 w-3.5 text-amberGlow" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Floating Dock (Strictly the 4 requested items, safe-area aware) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed inset-x-0 z-40 flex justify-center px-3 pointer-events-none"
        style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <div className="pointer-events-auto glass-pill grid w-full max-w-md grid-cols-4 items-center rounded-full p-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-full px-1 py-1.5 transition-all active:scale-95 ${
                  active
                    ? 'bg-amberGlow/15 text-amberGlow'
                    : 'text-sand/75 hover:text-parchment'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap text-[10px] tracking-[0.04em]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
