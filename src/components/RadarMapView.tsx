import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Clock,
  Compass,
  ExternalLink,
  Globe2,
  Loader2,
  MapPin,
  Plus,
  Search,
  Send,
  Star,
  ThumbsUp,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { RING_STYLES } from '../data/aetherData';
import {
  AREA_LIST,
  DHAKA_AREAS,
  DHAKA_CATALOG_SPOTS,
  inferDhakaNeighborhood,
  NEIGHBORHOOD_LIST,
  SPOT_CATEGORIES,
} from '../data/dhakaSpots';
import type {
  DhakaArea,
  DhakaNeighborhood,
  HangoutSpot,
  RadarPerson,
  SpotFilterCategory,
} from '../types/aether';
import { playChime } from '../utils/audio';
import { OrbAvatar } from './OrbAvatar';

const CARTO_DARK_MATTER_URL =
  'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    osm_value?: string;
    osm_key?: string;
  };
}

function buildMarkerIcon(options: {
  selected: boolean;
  inPlanner: boolean;
  isPhoton: boolean;
  voteCount: number;
}): L.DivIcon {
  const { selected, inPlanner, isPhoton, voteCount } = options;
  const safeCount = Math.max(0, Math.min(999, Math.floor(voteCount)));

  const ringHtml = selected
    ? '<span style="position:absolute;inset:-7px;border-radius:9999px;border:1.5px solid rgba(52,211,153,0.85);animation:voice-ring-pulse 1.9s cubic-bezier(0.16,1,0.3,1) infinite;pointer-events:none;"></span>'
    : '';

  if (inPlanner) {
    const bg = selected ? '#34D399' : 'rgba(18,18,22,0.95)';
    const border = selected ? '#A7F3D0' : 'rgba(251,191,36,0.9)';
    const color = selected ? '#04140D' : '#FDE68A';
    const dotColor = selected ? '#04140D' : '#FBBF24';
    const shadow = selected
      ? '0 0 22px rgba(52,211,153,0.8)'
      : '0 0 18px rgba(245,158,11,0.55)';
    return L.divIcon({
      className: 'aether-pin-wrapper',
      iconSize: [44, 34],
      iconAnchor: [22, 30],
      html: `<div style="position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer;">
        ${ringHtml}
        <div style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:9999px;background:${bg};border:1.5px solid ${border};color:${color};font-family:JetBrains Mono,monospace;font-size:10.5px;font-weight:700;box-shadow:${shadow};white-space:nowrap;">
          <span style="width:6px;height:6px;border-radius:9999px;background:${dotColor};flex-shrink:0;"></span>
          <span>${safeCount}</span>
        </div>
        <span style="width:2px;height:6px;background:${border};"></span>
      </div>`,
    });
  }

  const size = selected ? 18 : 13;
  const fill = selected ? '#34D399' : isPhoton ? '#38BDF8' : '#10B981';
  const ring = selected ? '#ECFDF5' : isPhoton ? 'rgba(56,189,248,0.45)' : 'rgba(16,185,129,0.45)';
  const glow = selected
    ? '0 0 22px rgba(52,211,153,0.95)'
    : isPhoton
      ? '0 0 14px rgba(56,189,248,0.7)'
      : '0 0 14px rgba(16,185,129,0.7)';

  return L.divIcon({
    className: 'aether-pin-wrapper',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;cursor:pointer;">
      ${ringHtml}
      <span style="width:${size}px;height:${size}px;border-radius:9999px;background:${fill};border:2px solid ${ring};box-shadow:${glow};transition:transform 150ms ease;"></span>
    </div>`,
  });
}

function mapPhotonCategory(key?: string, value?: string): string {
  const v = (value || '').toLowerCase();
  if (v.includes('cafe') || v.includes('coffee') || v.includes('tea')) return 'Cafe';
  if (v.includes('restaurant') || v.includes('fast_food') || v.includes('food_court')) {
    return 'Restaurant';
  }
  if (v.includes('park') || v.includes('garden') || v.includes('lake')) return 'Hangout';
  if (key === 'tourism' || key === 'leisure') return 'Hangout';
  if (v) return v.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return 'Dhaka Place';
}

interface RadarMapViewProps {
  plannerSpots: HangoutSpot[];
  planTitle: string;
  peopleById: Record<string, RadarPerson>;
  self: RadarPerson;
  activeChatName: string;
  onChangePlanTitle: (next: string) => void;
  onAddSpotToPlanner: (spot: HangoutSpot) => void;
  onToggleVote: (spotId: string) => void;
  onRemoveSpot: (spotId: string) => void;
  onBeamPlanToChat: (planTitle: string, winningSpot: HangoutSpot, totalVotes: number) => void;
}

export function RadarMapView({
  plannerSpots,
  planTitle,
  peopleById,
  self,
  activeChatName,
  onChangePlanTitle,
  onAddSpotToPlanner,
  onToggleVote,
  onRemoveSpot,
  onBeamPlanToChat,
}: RadarMapViewProps) {
  const [area, setArea] = useState<DhakaArea>('All Dhaka');
  const [category, setCategory] = useState<SpotFilterCategory>('All');
  const [queryInput, setQueryInput] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Live Photon API results
  const [photonResults, setPhotonResults] = useState<HangoutSpot[]>([]);
  const [photonLoading, setPhotonLoading] = useState(false);

  const [selectedSpot, setSelectedSpot] = useState<HangoutSpot | null>(
    () => plannerSpots[0] ?? DHAKA_CATALOG_SPOTS[0],
  );

  // Custom squad spot form
  const [addingCustom, setAddingCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customArea, setCustomArea] = useState<DhakaNeighborhood>('Dhanmondi');
  const [customNote, setCustomNote] = useState('');
  const [beamedFlash, setBeamedFlash] = useState(false);

  // Leaflet refs
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Instant local catalog filter (0ms latency, 30 spots across 6 Dhaka zones)
  const localMatches = useMemo(() => {
    const q = queryInput.trim().toLowerCase();
    return DHAKA_CATALOG_SPOTS.filter((spot) => {
      if (area !== 'All Dhaka' && spot.neighborhood !== area) return false;
      if (category !== 'All' && spot.category !== category) return false;
      if (!q) return true;
      return (
        spot.name.toLowerCase().includes(q) ||
        spot.neighborhood.toLowerCase().includes(q) ||
        spot.category.toLowerCase().includes(q) ||
        spot.address.toLowerCase().includes(q) ||
        (spot.note?.toLowerCase().includes(q) ?? false) ||
        (spot.tags?.some((t) => t.toLowerCase().includes(q)) ?? false)
      );
    });
  }, [area, category, queryInput]);

  // Also match across all Dhaka when user types a specific spot in another neighborhood
  const searchDropdownLocal = useMemo(() => {
    const q = queryInput.trim().toLowerCase();
    if (!q) return localMatches.slice(0, 6);
    const inArea = localMatches;
    if (inArea.length >= 4) return inArea.slice(0, 6);
    const allDhaka = DHAKA_CATALOG_SPOTS.filter(
      (spot) =>
        spot.name.toLowerCase().includes(q) ||
        spot.neighborhood.toLowerCase().includes(q) ||
        spot.category.toLowerCase().includes(q) ||
        spot.address.toLowerCase().includes(q) ||
        (spot.tags?.some((t) => t.toLowerCase().includes(q)) ?? false),
    );
    return allDhaka.slice(0, 6);
  }, [localMatches, queryInput]);

  // Debounced live Photon API search (https://photon.komoot.io/api/)
  useEffect(() => {
    const q = queryInput.trim();
    if (q.length < 2) {
      setPhotonResults([]);
      setPhotonLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setPhotonLoading(true);
      try {
        const scopedQuery = q.toLowerCase().includes('dhaka') ? q : `${q} Dhaka`;
        const params = new URLSearchParams({
          q: scopedQuery,
          lat: '23.784',
          lon: '90.39',
          limit: '6',
          lang: 'en',
          bbox: '90.26,23.66,90.52,23.94',
        });
        const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setPhotonResults([]);
          return;
        }
        const data = (await res.json()) as { features?: PhotonFeature[] };
        const features = Array.isArray(data?.features) ? data.features : [];
        const localNames = new Set(
          DHAKA_CATALOG_SPOTS.map((s) => s.name.toLowerCase()),
        );
        const mapped: HangoutSpot[] = [];

        for (const f of features) {
          const coords = f.geometry?.coordinates;
          const props = f.properties;
          if (!coords || coords.length < 2 || !props?.name) continue;
          const [lng, lat] = coords;
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
          if (localNames.has(props.name.toLowerCase())) continue;

          const addrParts = [
            props.housenumber && props.street
              ? `${props.housenumber} ${props.street}`
              : props.street,
            props.locality || props.district,
            props.city || 'Dhaka',
          ].filter(Boolean);
          const address = addrParts.join(', ') || 'Dhaka, Bangladesh';
          const osmKey = `${props.osm_type ?? 'p'}-${props.osm_id ?? `${lat.toFixed(4)}-${lng.toFixed(4)}`}`;

          mapped.push({
            id: `photon-${osmKey}`,
            placeId: osmKey,
            name: props.name,
            neighborhood: inferDhakaNeighborhood(
              `${props.name} ${address}`,
              lat,
              lng,
              area,
            ),
            address,
            category: mapPhotonCategory(props.osm_key, props.osm_value),
            lat,
            lng,
            mapUrl: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`,
            suggestedById: self.id,
            votes: 0,
            votedByMe: false,
            source: 'photon',
          });
        }
        setPhotonResults(mapped);
      } catch {
        // Silently rely on instant 30-spot local Dhaka database if offline or aborted
        if (!controller.signal.aborted) {
          setPhotonResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setPhotonLoading(false);
        }
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [queryInput, area, self.id]);

  // Close search dropdown when clicking outside
  useEffect(() => {
    if (!dropdownOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [dropdownOpen]);

  // Initialize Bulletproof Leaflet Map with CartoDB Dark Matter tiles
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: DHAKA_AREAS['All Dhaka'].center,
      zoom: DHAKA_AREAS['All Dhaka'].zoom,
      zoomControl: false,
      preferCanvas: true,
    });

    L.tileLayer(CARTO_DARK_MATTER_URL, {
      subdomains: ['a', 'b', 'c', 'd'],
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    // Ensure proper sizing after mount animation / layout paint so map never goes blank
    const rafId = window.requestAnimationFrame(() => map.invalidateSize());
    const tId = window.setTimeout(() => map.invalidateSize(), 260);

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(container);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(tId);
      ro.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Merge visible markers (planner spots take priority so they display live vote badge)
  const allMarkers = useMemo(() => {
    const mapRecord: Record<string, { spot: HangoutSpot; inPlanner: boolean }> = {};
    for (const s of localMatches) {
      mapRecord[s.id] = { spot: s, inPlanner: false };
    }
    for (const p of photonResults) {
      mapRecord[p.id] = { spot: p, inPlanner: false };
    }
    for (const ps of plannerSpots) {
      mapRecord[ps.id] = { spot: ps, inPlanner: true };
    }
    if (selectedSpot && !mapRecord[selectedSpot.id]) {
      const inPlanner = plannerSpots.some((p) => p.id === selectedSpot.id);
      mapRecord[selectedSpot.id] = { spot: selectedSpot, inPlanner };
    }
    return Object.values(mapRecord);
  }, [localMatches, photonResults, plannerSpots, selectedSpot]);

  // Sync Leaflet markers cleanly whenever spots or selection change
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    for (const { spot, inPlanner } of allMarkers) {
      const selected = selectedSpot?.id === spot.id;
      const marker = L.marker([spot.lat, spot.lng], {
        icon: buildMarkerIcon({
          selected,
          inPlanner,
          isPhoton: spot.source === 'photon',
          voteCount: spot.votes,
        }),
        title: spot.name,
        zIndexOffset: selected ? 600 : inPlanner ? 300 : 100,
      });
      marker.on('click', () => {
        setSelectedSpot(spot);
      });
      marker.addTo(layer);
    }
  }, [allMarkers, selectedSpot?.id]);

  const rankedSpots = useMemo(
    () => [...plannerSpots].sort((a, b) => b.votes - a.votes),
    [plannerSpots],
  );
  const totalVotes = useMemo(
    () => plannerSpots.reduce((sum, s) => sum + s.votes, 0),
    [plannerSpots],
  );
  const winner = rankedSpots[0] ?? null;

  const isSpotInPlanner = useCallback(
    (spot: HangoutSpot) => plannerSpots.some((s) => s.id === spot.id),
    [plannerSpots],
  );

  const matchingPlannerSpot = useMemo(() => {
    if (!selectedSpot) return null;
    return plannerSpots.find((s) => s.id === selectedSpot.id) ?? null;
  }, [plannerSpots, selectedSpot]);

  const flyToLocation = useCallback((lat: number, lng: number, zoom: number) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.flyTo([lat, lng], zoom, { duration: 0.65, easeLinearity: 0.25 });
  }, []);

  const handleSelectArea = (nextArea: DhakaArea) => {
    setArea(nextArea);
    const meta = DHAKA_AREAS[nextArea];
    flyToLocation(meta.center[0], meta.center[1], meta.zoom);
  };

  const handleFocusSpot = useCallback(
    (spot: HangoutSpot) => {
      setSelectedSpot(spot);
      setDropdownOpen(false);
      flyToLocation(spot.lat, spot.lng, 15.5);
    },
    [flyToLocation],
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const first = searchDropdownLocal[0] ?? photonResults[0];
    if (first) {
      handleFocusSpot(first);
    }
  };

  const handleCreateCustomSpot = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    const [baseLat, baseLng] = DHAKA_AREAS[customArea].center;
    const seed = (plannerSpots.length * 19) % 10;
    const angle = (seed / 10) * Math.PI * 2;
    const lat = baseLat + Math.sin(angle) * 0.0028;
    const lng = baseLng + Math.cos(angle) * 0.0028;

    const newSpot: HangoutSpot = {
      id: `squad-${Date.now()}`,
      name: trimmed,
      neighborhood: customArea,
      address: `Squad pin · ${customArea}, Dhaka`,
      category: 'Hangout',
      lat,
      lng,
      suggestedById: self.id,
      note: customNote.trim() || undefined,
      votes: 1,
      votedByMe: true,
      source: 'squad',
    };
    playChime('spark');
    onAddSpotToPlanner(newSpot);
    handleFocusSpot(newSpot);
    setCustomName('');
    setCustomNote('');
    setAddingCustom(false);
  };

  const handleBeamPlan = () => {
    if (!winner) return;
    playChime('beam');
    onBeamPlanToChat(planTitle.trim() || 'Dhaka Hangout Plan', winner, totalVotes);
    setBeamedFlash(true);
    window.setTimeout(() => setBeamedFlash(false), 1500);
  };

  const quickStripSpots = useMemo(() => {
    const combined = [...photonResults, ...localMatches];
    return combined.slice(0, 12);
  }, [photonResults, localMatches]);

  return (
    <section aria-label="Dhaka Collaborative Hangout Radar" className="space-y-4">
      {/* Compact Neighborhood Switcher + Instant / Live Search */}
      <div className="aether-glass relative z-30 flex flex-col gap-3 rounded-[22px] sm:rounded-[24px] border border-white/[0.09] p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Horizontal Dhaka Area Tabs */}
        <div
          role="tablist"
          aria-label="Focus Dhaka neighborhood"
          className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-0.5 lg:pb-0"
        >
          {AREA_LIST.map((a) => {
            const active = area === a;
            return (
              <button
                key={a}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectArea(a)}
                className={`inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#09090B] font-semibold'
                    : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {a === 'All Dhaka' ? (
                  <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <MapPin
                    className={`h-3 w-3 shrink-0 ${
                      active ? 'text-[#09090B]' : 'text-emerald-400'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>{a}</span>
              </button>
            );
          })}
        </div>

        {/* Instant Local (30+ spots) + Live Photon Search Bar */}
        <div ref={searchBoxRef} className="relative w-full lg:max-w-sm xl:max-w-md">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <label htmlFor="radar-place-search" className="sr-only">
                Search Dhaka cafes, restaurants, or streets
              </label>
              <input
                id="radar-place-search"
                type="text"
                value={queryInput}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setQueryInput(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder="Search North End, kacchi, rooftop, or any place..."
                className="h-9 w-full rounded-xl border border-white/[0.1] bg-black/45 pl-9 pr-8 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
              />
              {queryInput && (
                <button
                  type="button"
                  onClick={() => {
                    setQueryInput('');
                    setPhotonResults([]);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>
            {photonLoading && (
              <Loader2
                className="h-4 w-4 shrink-0 animate-spin text-emerald-400"
                aria-label="Searching live map"
              />
            )}
          </form>

          {/* Instant Dropdown Suggestions (Local Curated + Live Photon API) */}
          <AnimatePresence>
            {dropdownOpen && queryInput.trim().length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.14 }}
                className="aether-glass-strong aether-scroll absolute left-0 right-0 top-11 z-50 max-h-72 overflow-y-auto rounded-2xl border border-white/[0.14] p-1.5 shadow-2xl"
              >
                {searchDropdownLocal.length > 0 && (
                  <div className="mb-1">
                    <p className="px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-wider text-emerald-300/85">
                      Dhaka Picks · Instant
                    </p>
                    {searchDropdownLocal.map((spot) => (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => handleFocusSpot(spot)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left hover:bg-white/[0.08] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-display text-xs font-semibold text-white">
                            {spot.name}
                          </p>
                          <p className="truncate text-[10.5px] text-zinc-400">
                            {spot.category} · {spot.neighborhood}
                          </p>
                        </div>
                        {typeof spot.rating === 'number' && (
                          <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[10.5px] text-amber-300 tabular-nums">
                            <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                            {spot.rating.toFixed(1)}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {photonResults.length > 0 && (
                  <div className="border-t border-white/[0.07] pt-1">
                    <p className="flex items-center gap-1 px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-wider text-sky-300/85">
                      <Globe2 className="h-2.5 w-2.5" aria-hidden="true" />
                      <span>Live Map Search</span>
                    </p>
                    {photonResults.map((spot) => (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => handleFocusSpot(spot)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left hover:bg-white/[0.08] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-display text-xs font-semibold text-white">
                            {spot.name}
                          </p>
                          <p className="truncate text-[10.5px] text-zinc-400">
                            {spot.address}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-sky-300">
                          {spot.neighborhood}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {searchDropdownLocal.length === 0 && photonResults.length === 0 && (
                  <p className="px-3 py-4 text-center text-xs text-zinc-400">
                    {photonLoading
                      ? 'Searching across Dhaka...'
                      : 'No direct match — drop a custom squad pin below!'}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Category Filter Row */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-0.5">
        {SPOT_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={active}
              className={`inline-flex h-7 items-center rounded-full border px-3 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-emerald-400/55 bg-emerald-500/18 text-emerald-100'
                  : 'border-white/[0.09] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              {cat}
            </button>
          );
        })}
        <span className="ml-auto hidden sm:inline font-mono text-[10.5px] tabular-nums text-zinc-500 whitespace-nowrap">
          {localMatches.length} {localMatches.length === 1 ? 'spot' : 'spots'} shown
          {photonResults.length > 0 ? ` · +${photonResults.length} live` : ''}
        </span>
      </div>

      {/* Responsive Split: Stacked neatly on Mobile, 2-Panel Side-by-Side on Desktop (lg+) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* LEFT / TOP: Bulletproof Dark-Matter Leaflet Map */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-3 min-w-0">
          <div className="relative overflow-hidden rounded-[24px] sm:rounded-[26px] border border-white/[0.11] bg-[#09090B] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]">
            {/* Leaflet Canvas with guaranteed explicit min-h-[400px] */}
            <div
              ref={mapContainerRef}
              aria-label="Interactive dark map of Dhaka hangout spots"
              className="aether-leaflet relative z-0 min-h-[400px] h-[420px] sm:h-[520px] lg:h-[600px] w-full"
            />

            {/* Subtle top-left pin legend */}
            <div className="pointer-events-none absolute left-3 top-3 z-[400] flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#09090B]/82 px-3 py-1.5 text-[10px] text-zinc-300 backdrop-blur-md">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-400" />
                <span>In Poll</span>
              </span>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>Dhaka Spot</span>
              </span>
              {photonResults.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-zinc-600">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                    <span>Live</span>
                  </span>
                </>
              )}
            </div>

            {/* Floating Selected Pin Detail Card */}
            <AnimatePresence>
              {selectedSpot && (
                <motion.div
                  key={selectedSpot.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.18 }}
                  className="aether-glass-strong absolute bottom-7 left-3 right-3 sm:right-auto sm:w-[360px] z-[420] rounded-2xl border border-white/[0.16] p-3.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.95)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-zinc-400">
                        <span
                          className={
                            selectedSpot.source === 'photon'
                              ? 'font-medium text-sky-300'
                              : selectedSpot.source === 'squad'
                                ? 'font-medium text-amber-300'
                                : 'font-medium text-emerald-300'
                          }
                        >
                          {selectedSpot.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedSpot.neighborhood}</span>
                        {selectedSpot.priceTier && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-zinc-300">
                              {selectedSpot.priceTier}
                            </span>
                          </>
                        )}
                        {typeof selectedSpot.rating === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 font-mono text-amber-300 tabular-nums">
                              <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                              {selectedSpot.rating.toFixed(1)}
                            </span>
                          </>
                        )}
                      </p>
                      <h3 className="mt-0.5 truncate font-display text-sm font-semibold text-white">
                        {selectedSpot.name}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-300/90">
                        {selectedSpot.address}
                      </p>
                      {selectedSpot.hours && (
                        <p className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400">
                          <Clock className="h-2.5 w-2.5 text-emerald-400/80" aria-hidden="true" />
                          <span>{selectedSpot.hours}</span>
                        </p>
                      )}
                      {selectedSpot.note && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-zinc-300/85">
                          {selectedSpot.note}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedSpot(null)}
                      aria-label="Close pin details"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5">
                    {matchingPlannerSpot ? (
                      <button
                        type="button"
                        onClick={() => {
                          playChime('spark');
                          onToggleVote(matchingPlannerSpot.id);
                        }}
                        className={`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          matchingPlannerSpot.votedByMe
                            ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-100'
                            : 'border-white/15 bg-white/10 text-white hover:bg-white/16'
                        }`}
                      >
                        <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {matchingPlannerSpot.votedByMe ? 'Voted' : 'Vote spot'} ·{' '}
                          <span className="font-mono tabular-nums">
                            {matchingPlannerSpot.votes}
                          </span>
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playChime('spark');
                          const added: HangoutSpot = {
                            ...selectedSpot,
                            suggestedById: self.id,
                            votes: 1,
                            votedByMe: true,
                          };
                          onAddSpotToPlanner(added);
                          setSelectedSpot(added);
                        }}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-400 px-3 text-[11.5px] font-semibold text-[#05140E] hover:bg-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add to Planner</span>
                      </button>
                    )}

                    <a
                      href={
                        selectedSpot.mapUrl ||
                        `https://www.openstreetmap.org/?mlat=${selectedSpot.lat}&mlon=${selectedSpot.lng}#map=16/${selectedSpot.lat}/${selectedSpot.lng}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] px-2.5 text-[11px] font-medium text-zinc-200 hover:bg-white/[0.12] hover:text-white transition-colors whitespace-nowrap"
                    >
                      <span>Open Map</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Horizontal Quick-Browse Strip of Matching Dhaka Spots */}
          {quickStripSpots.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1 text-[11px] text-zinc-400">
                <span>
                  {area === 'All Dhaka' ? 'Popular across Dhaka' : `Spots in ${area}`} ·{' '}
                  <span className="font-mono tabular-nums text-emerald-300">
                    {localMatches.length + photonResults.length}
                  </span>
                </span>
                <span className="text-[10.5px] text-zinc-500">
                  Swipe to explore &amp; pin
                </span>
              </div>
              <div className="no-scrollbar flex items-stretch gap-2.5 overflow-x-auto pb-1">
                {quickStripSpots.map((spot) => {
                  const added = isSpotInPlanner(spot);
                  const active = selectedSpot?.id === spot.id;
                  return (
                    <div
                      key={spot.id}
                      onClick={() => handleFocusSpot(spot)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleFocusSpot(spot);
                        }
                      }}
                      className={`aether-glass flex w-[212px] sm:w-[228px] shrink-0 flex-col justify-between rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-emerald-400/60 bg-emerald-500/[0.08]'
                          : 'border-white/[0.08] hover:border-white/[0.18]'
                      }`}
                    >
                      <div>
                        <p className="flex items-center justify-between gap-1 text-[10px] text-zinc-400">
                          <span
                            className={`truncate ${
                              spot.source === 'photon'
                                ? 'text-sky-300'
                                : 'text-emerald-300'
                            }`}
                          >
                            {spot.neighborhood}
                          </span>
                          {typeof spot.rating === 'number' && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-amber-300 tabular-nums">
                              <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                              {spot.rating.toFixed(1)}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 truncate font-display text-xs font-semibold text-white">
                          {spot.name}
                        </p>
                        <p className="mt-0.5 truncate text-[10.5px] text-zinc-400">
                          {spot.category}
                          {spot.priceTier ? ` · ${spot.priceTier}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={added}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (added) return;
                          playChime('spark');
                          onAddSpotToPlanner({
                            ...spot,
                            suggestedById: self.id,
                            votes: 1,
                            votedByMe: true,
                          });
                        }}
                        className={`mt-2.5 inline-flex h-7 w-full items-center justify-center gap-1 rounded-lg border text-[10.5px] font-medium transition-colors whitespace-nowrap ${
                          added
                            ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200 cursor-default'
                            : 'border-white/12 bg-white/[0.05] text-zinc-100 hover:border-emerald-400/45 hover:bg-emerald-500/15 hover:text-emerald-100 cursor-pointer'
                        }`}
                      >
                        {added ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>In Planner</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" aria-hidden="true" />
                            <span>Suggest Spot</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT (Desktop) / NEATLY BELOW MAP (Mobile): Squad Hangout Planner */}
        <aside
          aria-label="Squad Hangout Planner"
          className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-[4.5rem] min-w-0"
        >
          <div className="aether-glass flex flex-col overflow-hidden rounded-[24px] sm:rounded-[26px] border border-white/[0.1]">
            {/* Planner Header */}
            <div className="relative border-b border-white/[0.08] p-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/[0.09] via-transparent to-amber-500/[0.07]"
              />
              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold tracking-tight text-white">
                    Squad Hangout Planner
                  </h2>
                  <span className="font-mono text-[10.5px] tabular-nums text-emerald-300">
                    {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
                  </span>
                </div>
                <label htmlFor="radar-plan-title" className="sr-only">
                  Hangout plan title
                </label>
                <input
                  id="radar-plan-title"
                  type="text"
                  maxLength={56}
                  value={planTitle}
                  onChange={(e) => onChangePlanTitle(e.target.value)}
                  className="h-9 w-full rounded-xl border border-white/[0.08] bg-black/35 px-3 text-xs font-medium text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                />
                {winner && (
                  <p className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                    <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                    <span className="truncate">
                      Leading:{' '}
                      <span className="font-semibold text-white">{winner.name}</span> ·{' '}
                      {winner.neighborhood}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {/* Ranked Live Vote List (full natural flow on mobile, scrollable on desktop sticky) */}
            <div className="aether-scroll space-y-2.5 p-3.5 lg:max-h-[390px] lg:overflow-y-auto">
              {rankedSpots.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/12 p-6 text-center text-xs text-zinc-400">
                  Tap any spot on the Dhaka map or drop a custom squad pin below to start voting.
                </div>
              ) : (
                rankedSpots.map((spot, idx) => {
                  const pct =
                    totalVotes > 0 ? Math.round((spot.votes / totalVotes) * 100) : 0;
                  const suggester = peopleById[spot.suggestedById] ?? self;
                  const isLeader = idx === 0 && spot.votes > 0;
                  const isOwn = spot.suggestedById === self.id;
                  const isSelected = selectedSpot?.id === spot.id;

                  return (
                    <div
                      key={spot.id}
                      onClick={() => handleFocusSpot(spot)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleFocusSpot(spot);
                        }
                      }}
                      className={`relative overflow-hidden rounded-2xl border p-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-emerald-400/55 bg-white/[0.04]'
                          : isLeader
                            ? 'border-amber-400/35 bg-white/[0.025] hover:border-amber-400/55'
                            : 'border-white/[0.08] bg-black/30 hover:border-white/[0.16]'
                      }`}
                    >
                      {/* Animated Voting Progress Fill */}
                      <motion.span
                        aria-hidden="true"
                        initial={false}
                        animate={{ scaleX: Math.max(0.02, pct / 100) }}
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                        style={{ transformOrigin: 'left' }}
                        className={`pointer-events-none absolute inset-0 ${
                          spot.votedByMe
                            ? 'bg-emerald-500/[0.14]'
                            : isLeader
                              ? 'bg-amber-400/[0.09]'
                              : 'bg-white/[0.04]'
                        }`}
                      />

                      <div className="relative z-10 flex items-start justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                            <span
                              className={`font-mono font-semibold ${
                                isLeader ? 'text-amber-300' : 'text-zinc-400'
                              }`}
                            >
                              #{idx + 1}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate text-emerald-300">
                              {spot.neighborhood}
                            </span>
                            {typeof spot.rating === 'number' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-0.5 font-mono text-amber-300 tabular-nums">
                                  <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                                  {spot.rating.toFixed(1)}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="mt-0.5 truncate font-display text-[13px] font-semibold text-white">
                            {spot.name}
                          </p>
                          {spot.note && (
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-zinc-300/85">
                              {spot.note}
                            </p>
                          )}
                          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-zinc-400">
                            <OrbAvatar
                              name={suggester.name}
                              src={suggester.avatarUrl}
                              tone={suggester.ringTone}
                              size="xs"
                            />
                            <span className="truncate">
                              {isOwn ? 'You' : suggester.name.split(' ')[0]} ·{' '}
                              <span className={RING_STYLES[suggester.ringTone].text}>
                                {spot.category}
                              </span>
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              playChime('spark');
                              onToggleVote(spot.id);
                            }}
                            aria-pressed={spot.votedByMe}
                            aria-label={
                              spot.votedByMe
                                ? `Remove vote for ${spot.name}`
                                : `Vote for ${spot.name}`
                            }
                            className={`inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 font-mono text-[11px] font-semibold tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                              spot.votedByMe
                                ? 'border-emerald-400/60 bg-emerald-400 text-[#05140E]'
                                : 'border-white/12 bg-black/45 text-zinc-200 hover:border-emerald-400/45 hover:text-emerald-200'
                            }`}
                          >
                            <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                            <span>{spot.votes}</span>
                          </button>

                          <div className="flex items-center gap-1">
                            <span className="font-mono text-[10px] tabular-nums text-zinc-400">
                              {pct}%
                            </span>
                            {isOwn && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRemoveSpot(spot.id);
                                }}
                                aria-label={`Remove ${spot.name}`}
                                className="inline-flex h-5 w-5 items-center justify-center rounded-md text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Suggest Custom Spot Form + Beam Plan to Chat */}
            <div className="border-t border-white/[0.08] p-3.5 space-y-2.5">
              <AnimatePresence initial={false}>
                {addingCustom ? (
                  <motion.form
                    key="custom-form"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    onSubmit={handleCreateCustomSpot}
                    className="space-y-2 overflow-hidden rounded-2xl border border-white/[0.1] bg-black/40 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-[11.5px] font-semibold text-white">
                        Drop a custom Dhaka pin
                      </span>
                      <button
                        type="button"
                        onClick={() => setAddingCustom(false)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                        aria-label="Close custom pin form"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={54}
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g., Rooftop acoustic session"
                      className="h-9 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={customArea}
                        onChange={(e) => setCustomArea(e.target.value as DhakaNeighborhood)}
                        aria-label="Neighborhood"
                        className="h-9 rounded-xl border border-white/10 bg-zinc-950 px-2.5 text-[11px] text-zinc-100 focus:border-emerald-400/55 focus:outline-none"
                      >
                        {NEIGHBORHOOD_LIST.map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        maxLength={60}
                        value={customNote}
                        onChange={(e) => setCustomNote(e.target.value)}
                        placeholder="Short vibe note..."
                        className="h-9 rounded-xl border border-white/10 bg-black/50 px-2.5 text-[11px] text-white placeholder:text-zinc-500 focus:border-emerald-400/55 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={!customName.trim()}
                      className="h-9 w-full rounded-xl bg-white text-xs font-semibold text-[#09090B] hover:bg-zinc-200 disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      Pin &amp; Vote
                    </button>
                  </motion.form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddingCustom(true)}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] text-xs font-medium text-zinc-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Suggest Custom Spot</span>
                  </button>
                )}
              </AnimatePresence>

              <button
                type="button"
                disabled={!winner}
                onClick={handleBeamPlan}
                title={`Share winning plan with ${activeChatName} in Warp Chat`}
                className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all disabled:opacity-35 whitespace-nowrap cursor-pointer ${
                  beamedFlash
                    ? 'bg-emerald-500/25 border border-emerald-400/60 text-emerald-100'
                    : 'bg-emerald-400 text-[#05140E] hover:bg-emerald-300'
                }`}
              >
                {beamedFlash ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Beamed Plan to {activeChatName}</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Beam Plan to Chat</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
