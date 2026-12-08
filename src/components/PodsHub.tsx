import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Headphones,
  Plus,
  Users,
} from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import type { PodSpace, RadarPerson } from '../types/aether';
import { formatCount } from '../utils/url';
import { OrbAvatar } from './OrbAvatar';
import { ResilientImage } from './ResilientImage';

type HubFilter = 'all' | 'joined' | 'discover';

interface PodsHubProps {
  pods: PodSpace[];
  peopleById: Record<string, RadarPerson>;
  searchQuery: string;
  onOpenPod: (podId: string) => void;
  onToggleJoin: (podId: string) => void;
  onOpenCreatePod: () => void;
}

export function PodsHub({
  pods,
  peopleById,
  searchQuery,
  onOpenPod,
  onToggleJoin,
  onOpenCreatePod,
}: PodsHubProps) {
  const [filter, setFilter] = useState<HubFilter>('all');

  const counts = useMemo(
    () => ({
      all: pods.length,
      joined: pods.filter((p) => p.joined).length,
      discover: pods.filter((p) => !p.joined).length,
    }),
    [pods],
  );

  const visiblePods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pods.filter((pod) => {
      if (filter === 'joined' && !pod.joined) return false;
      if (filter === 'discover' && pod.joined) return false;
      if (!q) return true;
      return (
        pod.name.toLowerCase().includes(q) ||
        pod.tagline.toLowerCase().includes(q) ||
        pod.category.toLowerCase().includes(q) ||
        pod.locationScope.toLowerCase().includes(q) ||
        pod.activeLoungeTitle.toLowerCase().includes(q)
      );
    });
  }, [pods, filter, searchQuery]);

  const totalOnline = useMemo(
    () => pods.reduce((sum, p) => sum + p.onlineCount, 0),
    [pods],
  );

  const filterTabs: { id: HubFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All Pods', count: counts.all },
    { id: 'joined', label: 'Joined', count: counts.joined },
    { id: 'discover', label: 'Discover', count: counts.discover },
  ];

  return (
    <section aria-label="Pods community hub" className="space-y-5">
      {/* Toolbar: Segmented Filters + Live Summary + Create New Pod CTA */}
      <div className="aether-glass flex flex-col gap-3 rounded-[24px] border border-white/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Filter community pods"
            className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-black/40 p-1"
          >
            {filterTabs.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#09090B] font-semibold'
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[10.5px] tabular-nums ${
                      active ? 'text-zinc-700' : 'text-zinc-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="hidden md:flex items-center gap-2 text-xs text-zinc-400">
            <span className="font-mono tabular-nums text-emerald-300">
              {totalOnline} active
            </span>
            <span aria-hidden="true">·</span>
            <span>{pods.length} live voice lounges</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreatePod}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          <span>Create New Pod</span>
        </button>
      </div>

      {/* Pods Grid */}
      {visiblePods.length === 0 ? (
        <div className="aether-glass flex min-h-[300px] flex-col items-center justify-center rounded-[28px] border border-white/[0.08] p-8 text-center">
          <Users className="h-7 w-7 text-zinc-500" aria-hidden="true" />
          <p className="mt-3 font-display text-lg font-semibold text-white">
            No Pods match this view
          </p>
          <p className="mt-1 max-w-sm text-xs text-zinc-400">
            Switch tabs, clear your search, or spin up a dedicated community Pod for your circle.
          </p>
          <div className="mt-5 flex items-center gap-2">
            {filter !== 'all' && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="h-9 rounded-xl border border-white/12 px-4 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
              >
                Show all Pods
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCreatePod}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create New Pod</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3 items-stretch">
          {visiblePods.map((pod, idx) => {
            const style = RING_STYLES[pod.tone];
            const speakingCount = pod.voiceMembers.filter((m) => m.isSpeaking).length;
            const pollCount = pod.posts.filter((p) => p.kind === 'poll').length;

            return (
              <motion.article
                key={pod.id}
                layout="position"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.04, 0.16),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="aether-glass group relative flex flex-col overflow-hidden rounded-[26px] border border-white/[0.09] hover:border-white/[0.2] transition-colors duration-200"
              >
                {/* Directional top glow matching Pod tone */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b ${style.softWash}`}
                />

                {/* Edge-inset 16:9 Cover Visual */}
                <div className="relative p-2 pb-0">
                  <button
                    type="button"
                    onClick={() => onOpenPod(pod.id)}
                    aria-label={`Open ${pod.name}`}
                    className="relative block w-full overflow-hidden rounded-[19px] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
                  >
                    <ResilientImage
                      src={pod.coverUrl}
                      alt={pod.coverAlt}
                      cropEdge={pod.cropEdge}
                      className="h-44 w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.035]"
                    />

                    {/* Scrim for guaranteed legibility */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/82 via-black/20 to-black/35"
                    />

                    {/* Top-right Glowing Active Status Indicator (requested explicitly) */}
                    <div className="absolute right-3 top-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 backdrop-blur-md">
                      <span className="relative flex h-2 w-2 items-center justify-center">
                        <span
                          className={`animate-voice-ring absolute inline-flex h-full w-full rounded-full ${style.dot}`}
                        />
                        <span
                          className={`relative inline-flex h-1.5 w-1.5 rounded-full ${style.dot}`}
                        />
                      </span>
                      <span className="font-mono text-[10.5px] font-medium tabular-nums text-white">
                        {pod.onlineCount} active
                      </span>
                    </div>

                    {/* Bottom-left overlapping live voice lounge members */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                      <div className="flex items-center -space-x-1.5">
                        {pod.voiceMembers.slice(0, 4).map((vm) => {
                          const member = peopleById[vm.personId];
                          if (!member) return null;
                          return (
                            <OrbAvatar
                              key={vm.personId}
                              name={member.name}
                              src={member.avatarUrl}
                              tone={member.ringTone}
                              size="xs"
                              orbit={vm.isSpeaking}
                              className="ring-2 ring-[#09090B]"
                            />
                          );
                        })}
                      </div>

                      {pod.voiceMembers.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-white/90 drop-shadow-sm truncate">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-2.5 items-end gap-[1.5px] shrink-0"
                          >
                            <span
                              className={`eq-bar h-full w-[1.5px] rounded-full ${style.dot}`}
                            />
                            <span
                              className={`eq-bar h-full w-[1.5px] rounded-full ${style.dot}`}
                              style={{ animationDelay: '160ms' }}
                            />
                            <span
                              className={`eq-bar h-full w-[1.5px] rounded-full ${style.dot}`}
                              style={{ animationDelay: '300ms' }}
                            />
                          </span>
                          <span className="truncate">
                            {speakingCount > 0 ? 'Voice live' : 'Lounge open'}
                          </span>
                        </span>
                      )}
                    </div>
                  </button>
                </div>

                {/* Card Copy & Unboxed Metadata */}
                <div className="relative z-10 flex flex-1 flex-col px-5 pt-4 pb-4">
                  <p className="flex items-center gap-1.5 truncate text-[11px] text-zinc-400">
                    <span className={style.text}>{pod.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{pod.locationScope}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-zinc-300">
                      {formatCount(pod.memberCount)}
                    </span>
                  </p>

                  <button
                    type="button"
                    onClick={() => onOpenPod(pod.id)}
                    className="mt-1.5 text-left cursor-pointer group/title"
                  >
                    <h2 className="font-display text-lg font-semibold leading-snug tracking-tight text-white [text-wrap:balance] group-hover/title:text-emerald-200 transition-colors">
                      {pod.name}
                    </h2>
                  </button>

                  <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-zinc-300/90">
                    {pod.tagline}
                  </p>

                  {/* Active Lounge Context Line */}
                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                        <Headphones
                          className={`h-3.5 w-3.5 shrink-0 ${style.text}`}
                          aria-hidden="true"
                        />
                        <span className="truncate text-zinc-200">
                          {pod.activeLoungeTitle}
                        </span>
                      </span>
                      {pollCount > 0 && (
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-zinc-500">
                          {pollCount} {pollCount === 1 ? 'poll' : 'polls'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="relative z-10 mx-5 flex items-center justify-between gap-2 border-t border-white/[0.07] py-3">
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                    {pod.memberCount.toLocaleString()} members
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleJoin(pod.id)}
                      aria-pressed={pod.joined}
                      className={`inline-flex h-8 items-center gap-1 rounded-xl border px-3 text-[11.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        pod.joined
                          ? 'border-white/[0.1] bg-white/[0.05] text-zinc-200 hover:border-rose-400/35 hover:text-rose-200'
                          : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100 hover:bg-emerald-500/30'
                      }`}
                    >
                      {pod.joined ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                          <span>Joined</span>
                        </>
                      ) : (
                        <span>Join</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenPod(pod.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-xl bg-white px-3 text-[11.5px] font-semibold text-[#09090B] hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
