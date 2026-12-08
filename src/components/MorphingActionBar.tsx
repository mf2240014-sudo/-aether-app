import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronUp,
  Compass,
  Feather,
  Film,
  MapPin,
  MessageSquare,
  Plus,
  Users,
  X,
} from 'lucide-react';
import type { AetherMode } from '../types/aether';

const MODE_OPTIONS: {
  id: AetherMode;
  label: string;
  short: string;
  mobileLabel: string;
  icon: typeof Compass;
}[] = [
  { id: 'explore', label: 'Explore All', short: 'Explore', mobileLabel: 'Home', icon: Compass },
  { id: 'thoughts', label: 'Pure Thoughts', short: 'Thoughts', mobileLabel: 'Notes', icon: Feather },
  { id: 'cinema', label: 'Cinema', short: 'Cinema', mobileLabel: 'Cinema', icon: Film },
  { id: 'pods', label: 'Pods', short: 'Pods', mobileLabel: 'Pods', icon: Users },
  { id: 'radar', label: 'Radar', short: 'Radar', mobileLabel: 'Radar', icon: MapPin },
];

interface MorphingActionBarProps {
  mode: AetherMode;
  onChangeMode: (mode: AetherMode) => void;
  onOpenCreate: () => void;
  onOpenChat: () => void;
  chatOpen?: boolean;
  unreadCount?: number;
  offsetForDock?: boolean;
}

export function MorphingActionBar({
  mode,
  onChangeMode,
  onOpenCreate,
  onOpenChat,
  chatOpen = false,
  unreadCount = 0,
  offsetForDock = false,
}: MorphingActionBarProps) {
  const [expanded, setExpanded] = useState(true);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!expanded) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
    };
  }, [expanded]);

  const currentMeta =
    MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[0];
  const CurrentIcon = currentMeta.icon;
  const badgeText = unreadCount > 9 ? '9+' : String(unreadCount);

  return (
    <>
      {/* Mobile-First Compact Thumb-Friendly Floating Navigation Bar (< 768px) */}
      <nav
        aria-label="Mobile navigation"
        className={`md:hidden fixed inset-x-2.5 bottom-2.5 z-40 pb-[env(safe-area-inset-bottom)] transition-all duration-200 ${
          chatOpen ? 'pointer-events-none translate-y-4 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="aether-glass-strong mx-auto grid max-w-md grid-cols-7 items-center gap-0.5 rounded-[22px] border border-white/[0.15] px-1.5 py-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.04)]">
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = mode === opt.id && !chatOpen;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeMode(opt.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={opt.label}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl py-1.5 px-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#09090B]'
                    : 'text-zinc-400 active:bg-white/[0.1] hover:text-zinc-100'
                }`}
              >
                <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                <span className="text-[9px] leading-none font-medium tracking-tight whitespace-nowrap">
                  {opt.mobileLabel}
                </span>
              </button>
            );
          })}

          {/* Dedicated Mobile Chat Tab with Unread Badge */}
          <button
            type="button"
            onClick={onOpenChat}
            aria-label={
              unreadCount > 0 ? `Open Warp Chat (${unreadCount} unread)` : 'Open Warp Chat'
            }
            aria-pressed={chatOpen}
            className={`relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl py-1.5 px-0.5 transition-colors cursor-pointer ${
              chatOpen
                ? 'bg-emerald-500/20 text-emerald-200'
                : 'text-zinc-400 active:bg-white/[0.1] hover:text-zinc-100'
            }`}
          >
            <span className="relative inline-flex">
              <MessageSquare className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-2 -top-1.5 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-emerald-400 px-0.5 font-mono text-[8px] font-bold leading-none text-[#05140E] ring-2 ring-[#0E0E12]">
                  {badgeText}
                </span>
              )}
            </span>
            <span className="text-[9px] leading-none font-medium tracking-tight whitespace-nowrap">
              Chat
            </span>
          </button>

          {/* Compact Primary Create Action */}
          <button
            type="button"
            onClick={onOpenCreate}
            aria-label={mode === 'pods' ? 'Create New Pod' : 'Create new post'}
            className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl bg-emerald-400 py-1.5 px-0.5 text-[#05140E] active:scale-95 hover:bg-emerald-300 transition-all cursor-pointer"
          >
            <Plus className="h-[17px] w-[17px] shrink-0" strokeWidth={2.6} aria-hidden="true" />
            <span className="text-[9px] leading-none font-semibold tracking-tight whitespace-nowrap">
              New
            </span>
          </button>
        </div>
      </nav>

      {/* Desktop & Tablet Signature Morphing Floating Pill (>= 768px) */}
      <div
        ref={pillRef}
        className={`hidden md:block fixed bottom-5 z-40 left-1/2 -translate-x-1/2 transition-[left] duration-300 ${
          offsetForDock ? 'xl:left-[calc(50%-184px)]' : ''
        }`}
      >
        <motion.div
          layout
          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
          className="aether-glass-strong flex items-center rounded-full border border-white/[0.15] p-1.5 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.04)]"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {!expanded ? (
              <motion.div
                key="collapsed"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.16 }}
                className="flex items-center gap-1"
              >
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  aria-expanded={false}
                  aria-label={`Current mode: ${currentMeta.label}. Expand action bar`}
                  className="inline-flex h-10 items-center gap-2.5 rounded-full px-4 text-xs font-medium text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CurrentIcon
                    className="h-4 w-4 text-emerald-400"
                    aria-hidden="true"
                  />
                  <span className="font-display text-[13px] font-medium tracking-tight">
                    {currentMeta.label}
                  </span>
                  <ChevronUp
                    className="h-3.5 w-3.5 text-zinc-400"
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={onOpenCreate}
                  aria-label="Create new post"
                  title="Create (C)"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-[#05140E] hover:bg-emerald-300 transition-transform hover:scale-105 cursor-pointer"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                </button>
              </motion.div>
            ) : (
              <motion.nav
                key="expanded"
                aria-label="Canvas mode switcher"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className="flex items-center gap-1 max-w-[calc(100vw-2rem)]"
              >
                {MODE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeMode(opt.id)}
                      aria-pressed={active}
                      className={`inline-flex h-10 items-center gap-1.5 lg:gap-2 rounded-full px-3 lg:px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#09090B] font-semibold'
                          : 'text-zinc-300 hover:bg-white/[0.09] hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="hidden lg:inline">{opt.label}</span>
                      <span className="lg:hidden">{opt.short}</span>
                    </button>
                  );
                })}

                <span
                  aria-hidden="true"
                  className="mx-0.5 h-5 w-px bg-white/12 shrink-0"
                />

                <button
                  type="button"
                  onClick={onOpenCreate}
                  title={mode === 'pods' ? 'Create New Pod (C)' : 'Create (C)'}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 lg:px-4 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  <span>Create</span>
                </button>

                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Collapse action bar"
                  title="Collapse pill"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </motion.nav>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </>
  );
}
