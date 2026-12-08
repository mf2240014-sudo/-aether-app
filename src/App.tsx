/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  Bookmark,
  Feather,
  LogIn,
  LogOut,
  MessageSquare,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { CanvasCard } from './components/CanvasCard';
import { CinemaMode } from './components/CinemaMode';
import { CommentDrawer } from './components/CommentDrawer';
import { CreateOverlay, type NewCanvasItemPayload } from './components/CreateOverlay';
import { CreatePodModal, type NewPodPayload } from './components/CreatePodModal';
import { LightboxModal, type LightboxData } from './components/LightboxModal';
import { MorphingActionBar } from './components/MorphingActionBar';
import { OrbAvatar } from './components/OrbAvatar';
import { PodsHub } from './components/PodsHub';
import { PodWorkspace, type NewPodPostPayload } from './components/PodWorkspace';
import { ProfileModal } from './components/ProfileModal';
import { RadarMapView } from './components/RadarMapView';
import { Toast } from './components/Toast';
import { VibeRingRadar } from './components/VibeRingRadar';
import { WarpCallOverlay } from './components/WarpCallOverlay';
import { WarpChatDock } from './components/WarpChatDock';
import {
  getContextualReply,
  INITIAL_CANVAS_ITEMS,
  INITIAL_RADAR_PEOPLE,
  INITIAL_WARP_CHATS,
  SELF_ID,
} from './data/aetherData';
import { INITIAL_SQUAD_SPOTS } from './data/dhakaSpots';
import {
  getPodContextualReply,
  INITIAL_PODS,
  POD_COMMUNITY_MEMBERS,
} from './data/podsData';
import type {
  ActiveCallState,
  ActivityIconKey,
  AetherMode,
  CanvasItem,
  ContentKind,
  HangoutSpot,
  PodChatMessage,
  PodPost,
  PodReactionKey,
  PodSpace,
  RadarPerson,
  RingTone,
  WarpMessage,
} from './types/aether';
import { auth } from './firebase';
import {
  deletePostDoc,
  saveHangoutPlanDoc,
  savePodDoc,
  savePostDoc,
  saveWarpMessageDoc,
  subscribeHangoutPlan,
  subscribeMessages,
  subscribePods,
  subscribePosts,
  toAuthorSnapshot,
  unlockPostCapsuleDoc,
  updateWarpBeamReactionDoc,
  upsertUserProfile,
  type FirestoreSyncError,
} from './services/firestoreSync';
import { playChime } from './utils/audio';

const GUEST_SESSION_KEY = 'aether_guest_mode_v1';

function buildHandleFromUser(user: User): string {
  const base =
    user.email?.split('@')[0] ||
    user.displayName ||
    `member_${user.uid.slice(0, 6)}`;
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '')
    .slice(0, 20);
  return cleaned || `user_${user.uid.slice(0, 6)}`;
}

const STORAGE_KEYS = {
  items: 'aether_items_v1',
  people: 'aether_people_v1',
  chats: 'aether_chats_v1',
  pods: 'aether_pods_v1',
  squadSpots: 'aether_radar_spots_v2',
  planTitle: 'aether_radar_title_v2',
} as const;

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback) && (!Array.isArray(parsed) || parsed.length === 0)) {
      return fallback;
    }
    return parsed;
  } catch {
    return fallback;
  }
}

type BentoCluster =
  | {
      kind: 'trio';
      key: string;
      video: CanvasItem;
      sideA: CanvasItem;
      sideB: CanvasItem;
      videoRight: boolean;
    }
  | {
      kind: 'duo-video';
      key: string;
      video: CanvasItem;
      side: CanvasItem;
      videoRight: boolean;
    }
  | {
      kind: 'pair';
      key: string;
      left: CanvasItem;
      right: CanvasItem;
    }
  | {
      kind: 'videos';
      key: string;
      videos: CanvasItem[];
    }
  | {
      kind: 'single';
      key: string;
      item: CanvasItem;
    };

/**
 * Organizes mixed vertical videos, photos, and short thoughts into balanced,
 * flush-aligned asymmetrical Bento clusters with zero orphan holes.
 */
function buildBentoClusters(items: CanvasItem[]): BentoCluster[] {
  const videos = items.filter((i) => i.kind === 'video');
  const others = items.filter((i) => i.kind !== 'video');
  const clusters: BentoCluster[] = [];

  let vIdx = 0;
  let oIdx = 0;
  let rowParity = 0;

  while (vIdx < videos.length && oIdx + 1 < others.length) {
    const video = videos[vIdx++];
    const sideA = others[oIdx++];
    const sideB = others[oIdx++];
    clusters.push({
      kind: 'trio',
      key: `trio-${video.id}`,
      video,
      sideA,
      sideB,
      videoRight: rowParity % 2 === 1,
    });
    rowParity++;
  }

  while (vIdx < videos.length && oIdx < others.length) {
    const video = videos[vIdx++];
    const side = others[oIdx++];
    clusters.push({
      kind: 'duo-video',
      key: `duov-${video.id}`,
      video,
      side,
      videoRight: rowParity % 2 === 1,
    });
    rowParity++;
  }

  if (vIdx < videos.length) {
    clusters.push({
      kind: 'videos',
      key: `vids-${videos[vIdx].id}`,
      videos: videos.slice(vIdx),
    });
  }

  while (oIdx + 1 < others.length) {
    const left = others[oIdx++];
    const right = others[oIdx++];
    clusters.push({
      kind: 'pair',
      key: `pair-${left.id}`,
      left,
      right,
    });
  }

  if (oIdx < others.length) {
    clusters.push({
      kind: 'single',
      key: `single-${others[oIdx].id}`,
      item: others[oIdx],
    });
  }

  return clusters;
}

interface ToastState {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function App() {
  const [people, setPeople] = useState<RadarPerson[]>(() =>
    loadStored(STORAGE_KEYS.people, INITIAL_RADAR_PEOPLE),
  );
  const [items, setItems] = useState<CanvasItem[]>(() =>
    loadStored(STORAGE_KEYS.items, INITIAL_CANVAS_ITEMS),
  );
  const [chats, setChats] = useState<Record<string, WarpMessage[]>>(() =>
    loadStored(STORAGE_KEYS.chats, INITIAL_WARP_CHATS),
  );
  const [pods, setPods] = useState<PodSpace[]>(() =>
    loadStored(STORAGE_KEYS.pods, INITIAL_PODS),
  );

  // Navigation & filtering
  const [mode, setMode] = useState<AetherMode>('explore');
  const [activePodId, setActivePodId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(
    () => INITIAL_CANVAS_ITEMS.find((i) => i.kind === 'video')?.id ?? null,
  );
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);

  // Warp Chat split-screen dock & drawer state
  const [activeFriendId, setActiveFriendId] = useState<string>('kenji-sato');
  const [desktopChatOpen, setDesktopChatOpen] = useState(true);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [unreadByFriend, setUnreadByFriend] = useState<Record<string, number>>({
    'claire-beaumont': 1,
  });
  const [typingFriendId, setTypingFriendId] = useState<string | null>(null);
  const [typingPodId, setTypingPodId] = useState<string | null>(null);
  const [beamFlashKey, setBeamFlashKey] = useState(0);

  // Overlays & modals
  const [commentItemId, setCommentItemId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createPodOpen, setCreatePodOpen] = useState(false);
  const [createInitialKind, setCreateInitialKind] = useState<ContentKind>('thought');
  const [profilePersonId, setProfilePersonId] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<LightboxData | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Firebase Auth & Guest Demo Mode state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(GUEST_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Collaborative Hangout Radar (CartoDB + local Dhaka catalog + Photon + squad pins)
  const [plannerSpots, setPlannerSpots] = useState<HangoutSpot[]>(() =>
    loadStored(STORAGE_KEYS.squadSpots, INITIAL_SQUAD_SPOTS),
  );
  const [planTitle, setPlanTitle] = useState<string>(() =>
    loadStored(STORAGE_KEYS.planTitle, "Tonight's Dhaka Hangout · 9:30 PM"),
  );

  // Active Warp Call session (Audio / Video + Mini PiP across all tabs)
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);

  // Firestore metadata refs for accurate per-user multi-device merges
  const uidRef = useRef<string | null>(null);
  const postPollVotesRef = useRef<Record<string, Record<string, string>>>({});
  const postSavedUidsRef = useRef<Record<string, string[]>>({});
  const planVotesRef = useRef<Record<string, string[]>>({});
  const planTitleSyncTimerRef = useRef<number | null>(null);
  const planTitleRef = useRef(planTitle);
  const plannerSpotsRef = useRef(plannerSpots);
  const warnedFirestoreRef = useRef(false);
  const skipNextTitleSyncRef = useRef(false);

  useEffect(() => {
    uidRef.current = firebaseUser?.uid ?? null;
  }, [firebaseUser]);

  useEffect(() => {
    planTitleRef.current = planTitle;
  }, [planTitle]);

  useEffect(() => {
    plannerSpotsRef.current = plannerSpots;
  }, [plannerSpots]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setAuthModalOpen(false);
        warnedFirestoreRef.current = false;
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (firebaseUser) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.squadSpots, JSON.stringify(plannerSpots));
    } catch {}
  }, [plannerSpots, firebaseUser]);

  useEffect(() => {
    if (firebaseUser) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.planTitle, JSON.stringify(planTitle));
    } catch {}
  }, [planTitle, firebaseUser]);

  // Refs for cleanup & shortcuts
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const replyTimersRef = useRef<number[]>([]);
  const activeFriendRef = useRef(activeFriendId);
  const chatVisibleRef = useRef({ desktop: desktopChatOpen, mobile: mobileChatOpen });

  useEffect(() => {
    activeFriendRef.current = activeFriendId;
  }, [activeFriendId]);

  useEffect(() => {
    chatVisibleRef.current = { desktop: desktopChatOpen, mobile: mobileChatOpen };
  }, [desktopChatOpen, mobileChatOpen]);

  // Persist to localStorage in Guest Demo Mode (signed-in users persist directly to Cloud Firestore)
  useEffect(() => {
    if (firebaseUser) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(items));
    } catch {}
  }, [items, firebaseUser]);

  useEffect(() => {
    if (firebaseUser) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.people, JSON.stringify(people));
    } catch {}
  }, [people, firebaseUser]);

  useEffect(() => {
    if (firebaseUser) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(chats));
    } catch {}
  }, [chats, firebaseUser]);

  useEffect(() => {
    if (firebaseUser) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.pods, JSON.stringify(pods));
    } catch {}
  }, [pods, firebaseUser]);

  // Cleanup all active timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
      if (planTitleSyncTimerRef.current) window.clearTimeout(planTitleSyncTimerRef.current);
      replyTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const showToast = useCallback(
    (message: string, actionLabel?: string, onAction?: () => void) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ message, actionLabel, onAction });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 2900);
    },
    [],
  );

  // Global keyboard shortcuts: Cmd/Ctrl+K or / focuses search, C opens Create
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (inInput) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        e.key.toLowerCase() === 'c' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !createOpen &&
        !createPodOpen &&
        !commentItemId &&
        !profilePersonId &&
        !lightbox &&
        !authModalOpen &&
        (Boolean(firebaseUser) || guestMode)
      ) {
        e.preventDefault();
        if (mode === 'pods' && !activePodId) {
          setCreatePodOpen(true);
        } else {
          setCreateInitialKind(mode === 'cinema' ? 'video' : 'thought');
          setCreateOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    createOpen,
    createPodOpen,
    commentItemId,
    profilePersonId,
    lightbox,
    authModalOpen,
    firebaseUser,
    guestMode,
    mode,
    activePodId,
  ]);

  // Active actor identity: Firebase UID when signed in, demo SELF_ID in Guest mode
  const activeSelfId = firebaseUser?.uid ?? SELF_ID;
  const isAuthenticated = Boolean(firebaseUser);

  const baseSelf = useMemo(
    () => people.find((p) => p.id === SELF_ID) ?? people[0],
    [people],
  );

  const self = useMemo<RadarPerson>(() => {
    if (!firebaseUser) return baseSelf;
    const displayName =
      firebaseUser.displayName?.trim() ||
      firebaseUser.email?.split('@')[0] ||
      'AETHER Member';
    return {
      ...baseSelf,
      id: firebaseUser.uid,
      name: displayName,
      handle: buildHandleFromUser(firebaseUser),
      email: firebaseUser.email ?? undefined,
      avatarUrl: firebaseUser.photoURL ?? undefined,
      role: 'Member',
      isSelf: true,
    };
  }, [baseSelf, firebaseUser]);

  const radarPeople = useMemo<RadarPerson[]>(
    () => people.map((p) => (p.id === SELF_ID ? self : p)),
    [people, self],
  );

  // Derived lookups (merges Pod members, logged-in self, and Firestore post author snapshots)
  const peopleById = useMemo(() => {
    const map: Record<string, RadarPerson> = { ...POD_COMMUNITY_MEMBERS };
    for (const p of people) map[p.id] = p;
    for (const it of items) {
      if (it.authorSnapshot && !map[it.authorSnapshot.id]) {
        const snap = it.authorSnapshot;
        map[snap.id] = {
          id: snap.id,
          name: snap.name,
          handle: snap.handle,
          avatarUrl: snap.avatarUrl,
          ringTone: snap.ringTone || 'emerald',
          role: snap.role || 'Member',
          city: snap.city || 'Dhaka',
          bio: 'Publishing live on AETHER.',
          statusLabel: 'In Orbit',
          statusDetail: 'AETHER Smart Canvas',
          statusIcon: 'compass',
          isOnline: true,
          since: 'now',
        };
      }
    }
    map[SELF_ID] = self;
    map[self.id] = self;
    return map;
  }, [items, people, self]);

  const notifyFirestoreError = useCallback(
    (err: FirestoreSyncError) => {
      if (warnedFirestoreRef.current) return;
      warnedFirestoreRef.current = true;
      showToast(
        err.isPermissionDenied
          ? 'Firestore rules blocked sync — using local session'
          : 'Cloud sync hiccup — changes kept locally',
      );
    },
    [showToast],
  );

  // Real-time Cloud Firestore onSnapshot listeners (active only when signed in)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    void upsertUserProfile(self);

    const unsubPosts = subscribePosts(
      uid,
      (cloudPosts, pollVotesMap, savedMap) => {
        postPollVotesRef.current = pollVotesMap;
        postSavedUidsRef.current = savedMap;
        const cloudById = new Map(cloudPosts.map((p) => [p.id, p]));
        const fallbackSamples = INITIAL_CANVAS_ITEMS.filter(
          (sample) => !cloudById.has(sample.id),
        );
        const merged = [...cloudPosts, ...fallbackSamples].sort(
          (a, b) => b.createdAt - a.createdAt,
        );
        setItems(merged);
      },
      notifyFirestoreError,
    );

    const unsubMessages = subscribeMessages(
      uid,
      (cloudGrouped) => {
        const merged: Record<string, WarpMessage[]> = {};
        const friendKeys = new Set([
          ...Object.keys(INITIAL_WARP_CHATS),
          ...Object.keys(cloudGrouped),
        ]);
        for (const fId of friendKeys) {
          const byId = new Map<string, WarpMessage>();
          for (const m of INITIAL_WARP_CHATS[fId] ?? []) {
            byId.set(m.id, m.senderId === SELF_ID ? { ...m, senderId: uid } : m);
          }
          for (const m of cloudGrouped[fId] ?? []) byId.set(m.id, m);
          merged[fId] = Array.from(byId.values()).sort(
            (a, b) => a.createdAt - b.createdAt,
          );
        }
        setChats(merged);
      },
      notifyFirestoreError,
    );

    const unsubPods = subscribePods(
      (cloudPods) => {
        const cloudById = new Map(cloudPods.map((p) => [p.id, p]));
        const sampleRemainder = INITIAL_PODS.filter((s) => !cloudById.has(s.id));
        setPods([...cloudPods, ...sampleRemainder]);
      },
      notifyFirestoreError,
    );

    const unsubPlan = subscribeHangoutPlan(
      uid,
      (plan) => {
        if (!plan) return;
        planVotesRef.current = plan.votesBySpotAndUid;
        skipNextTitleSyncRef.current = true;
        setPlanTitle(plan.title);
        if (plan.spots.length > 0) {
          setPlannerSpots(plan.spots);
        }
      },
      notifyFirestoreError,
    );

    return () => {
      unsubPosts();
      unsubMessages();
      unsubPods();
      unsubPlan();
    };
    // Intentionally keyed on authReady + firebaseUser.uid so listeners never churn on status edits
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, firebaseUser?.uid, notifyFirestoreError]);

  // Debounced sync for Hangout Plan title edits (avoids writing on every keystroke)
  const handleChangePlanTitle = useCallback(
    (nextTitle: string) => {
      setPlanTitle(nextTitle);
      if (skipNextTitleSyncRef.current) {
        skipNextTitleSyncRef.current = false;
        return;
      }
      const uid = uidRef.current;
      if (!uid) return;
      if (planTitleSyncTimerRef.current) {
        window.clearTimeout(planTitleSyncTimerRef.current);
      }
      planTitleSyncTimerRef.current = window.setTimeout(() => {
        void saveHangoutPlanDoc(
          nextTitle,
          plannerSpotsRef.current,
          uid,
          planVotesRef.current,
        ).catch(notifyFirestoreError);
      }, 1000);
    },
    [notifyFirestoreError],
  );

  const handleContinueAsGuest = useCallback(() => {
    setGuestMode(true);
    setAuthModalOpen(false);
    try {
      window.sessionStorage.setItem(GUEST_SESSION_KEY, '1');
    } catch {}
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      setGuestMode(false);
      try {
        window.sessionStorage.removeItem(GUEST_SESSION_KEY);
      } catch {}
      setItems(loadStored(STORAGE_KEYS.items, INITIAL_CANVAS_ITEMS));
      setChats(loadStored(STORAGE_KEYS.chats, INITIAL_WARP_CHATS));
      setPods(loadStored(STORAGE_KEYS.pods, INITIAL_PODS));
      setPlannerSpots(loadStored(STORAGE_KEYS.squadSpots, INITIAL_SQUAD_SPOTS));
      setPlanTitle(
        loadStored(STORAGE_KEYS.planTitle, "Tonight's Dhaka Hangout · 9:30 PM"),
      );
      showToast('Signed out of AETHER');
    } catch {
      showToast('Could not sign out right now');
    }
  }, [showToast]);

  const activePod = useMemo(
    () => (activePodId ? pods.find((p) => p.id === activePodId) ?? null : null),
    [activePodId, pods],
  );
  const inPodWorkspace = mode === 'pods' && Boolean(activePod);
  const inWideWorkspace = inPodWorkspace || mode === 'radar';
  const showDesktopWarp = desktopChatOpen && !inWideWorkspace;

  const friends = useMemo(() => people.filter((p) => !p.isSelf), [people]);
  const activeFriend =
    friends.find((f) => f.id === activeFriendId) ?? friends[0];
  const activeChatName = activeFriend?.name.split(' ')[0] ?? 'friend';

  const totalUnread = useMemo(
    () => Object.values(unreadByFriend).reduce((sum, n) => sum + n, 0),
    [unreadByFriend],
  );

  const savedCount = useMemo(
    () => items.filter((i) => i.saved).length,
    [items],
  );

  // Filtered canvas items
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (savedOnly && !item.saved) return false;
      if (!q) return true;
      const author = peopleById[item.authorId];
      return (
        item.title?.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q) ||
        item.vibeLabel.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q) ||
        item.audioLabel?.toLowerCase().includes(q) ||
        author?.name.toLowerCase().includes(q) ||
        author?.handle.toLowerCase().includes(q)
      );
    });
  }, [items, peopleById, savedOnly, searchQuery]);

  const bentoClusters = useMemo(
    () => buildBentoClusters(filteredItems),
    [filteredItems],
  );

  const thoughtItems = useMemo(
    () => filteredItems.filter((i) => i.kind === 'thought'),
    [filteredItems],
  );

  const videoItems = useMemo(
    () => filteredItems.filter((i) => i.kind === 'video'),
    [filteredItems],
  );

  const activeCommentItem = useMemo(
    () => (commentItemId ? items.find((i) => i.id === commentItemId) ?? null : null),
    [commentItemId, items],
  );

  const activeProfilePerson = useMemo(
    () => (profilePersonId ? peopleById[profilePersonId] ?? null : null),
    [profilePersonId, peopleById],
  );

  const activeProfileItems = useMemo(
    () =>
      profilePersonId ? items.filter((i) => i.authorId === profilePersonId) : [],
    [items, profilePersonId],
  );

  // Simulate contextual friend reply in Warp Chat
  const scheduleFriendReply = useCallback(
    (
      friendId: string,
      triggerKind: 'text' | 'audio' | 'beam',
      beamKind?: ContentKind,
    ) => {
      const startTypingTimer = window.setTimeout(() => {
        setTypingFriendId(friendId);
      }, 420);

      const replyTimer = window.setTimeout(() => {
        setTypingFriendId((curr) => (curr === friendId ? null : curr));
        const reply: WarpMessage = {
          id: `wm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderId: friendId,
          type: 'text',
          text: getContextualReply(triggerKind, beamKind),
          createdAt: Date.now(),
        };
        setChats((prev) => ({
          ...prev,
          [friendId]: [...(prev[friendId] ?? []), reply],
        }));

        const uid = uidRef.current;
        if (uid) {
          void saveWarpMessageDoc(uid, friendId, reply).catch(() => {});
        }

        const isDesktop = window.innerWidth >= 1280;
        const threadVisible =
          activeFriendRef.current === friendId &&
          (isDesktop
            ? chatVisibleRef.current.desktop
            : chatVisibleRef.current.mobile);

        if (!threadVisible) {
          setUnreadByFriend((prev) => ({
            ...prev,
            [friendId]: (prev[friendId] ?? 0) + 1,
          }));
        }
      }, 1550);

      replyTimersRef.current.push(startTypingTimer, replyTimer);
    },
    [],
  );

  // Canvas interactions (with live Cloud Firestore persistence when signed in)
  const handleSpark = useCallback(
    (itemId: string) => {
      const uid = uidRef.current;
      let updated: CanvasItem | null = null;
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== itemId) return it;
          const nextActive = !it.sparkedByMe;
          const existingUids = new Set(it.sparkedByUids ?? (it.sparkedByMe ? [activeSelfId] : []));
          if (nextActive) existingUids.add(activeSelfId);
          else existingUids.delete(activeSelfId);
          updated = {
            ...it,
            sparkedByMe: nextActive,
            sparkedByUids: Array.from(existingUids),
            sparks: nextActive ? it.sparks + 1 : Math.max(0, it.sparks - 1),
          };
          return updated;
        }),
      );
      if (uid && updated) {
        const target = updated as CanvasItem;
        const author = peopleById[target.authorId] ?? self;
        void savePostDoc(
          target,
          author,
          uid,
          postSavedUidsRef.current[itemId] ?? [],
          postPollVotesRef.current[itemId] ?? {},
        ).catch(notifyFirestoreError);
      }
    },
    [activeSelfId, notifyFirestoreError, peopleById, self],
  );

  const handleToggleSave = useCallback(
    (itemId: string) => {
      const uid = uidRef.current;
      let updated: CanvasItem | null = null;
      setItems((prev) => {
        let nowSaved = false;
        const next = prev.map((it) => {
          if (it.id !== itemId) return it;
          nowSaved = !it.saved;
          updated = { ...it, saved: nowSaved };
          return updated;
        });
        showToast(nowSaved ? 'Saved to your collection' : 'Removed from saved');
        return next;
      });
      if (uid && updated) {
        const target = updated as CanvasItem;
        const author = peopleById[target.authorId] ?? self;
        void savePostDoc(
          target,
          author,
          uid,
          postSavedUidsRef.current[itemId] ?? [],
          postPollVotesRef.current[itemId] ?? {},
        ).catch(notifyFirestoreError);
      }
    },
    [notifyFirestoreError, peopleById, self, showToast],
  );

  const handleVoteCanvasPoll = useCallback(
    (itemId: string, optionId: string) => {
      const uid = uidRef.current;
      let updated: CanvasItem | null = null;
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== itemId || !it.poll) return it;
          const prevChoice = it.poll.votedOptionId;
          if (prevChoice === optionId) return it;
          updated = {
            ...it,
            poll: {
              ...it.poll,
              votedOptionId: optionId,
              options: it.poll.options.map((opt) => {
                if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
                if (opt.id === prevChoice) {
                  return { ...opt, votes: Math.max(0, opt.votes - 1) };
                }
                return opt;
              }),
            },
          };
          return updated;
        }),
      );
      if (uid && updated) {
        const target = updated as CanvasItem;
        const author = peopleById[target.authorId] ?? self;
        const nextVotes = {
          ...(postPollVotesRef.current[itemId] ?? {}),
          [uid]: optionId,
        };
        postPollVotesRef.current[itemId] = nextVotes;
        void savePostDoc(
          target,
          author,
          uid,
          postSavedUidsRef.current[itemId] ?? [],
          nextVotes,
        ).catch(notifyFirestoreError);
      }
    },
    [notifyFirestoreError, peopleById, self],
  );

  const handleDeleteItem = useCallback(
    (itemId: string) => {
      setItems((prev) => prev.filter((it) => it.id !== itemId));
      setCommentItemId((curr) => (curr === itemId ? null : curr));
      const uid = uidRef.current;
      if (uid) {
        void deletePostDoc(itemId).catch(notifyFirestoreError);
      }
      showToast('Card removed from canvas');
    },
    [notifyFirestoreError, showToast],
  );

  const handleAddComment = useCallback(
    (itemId: string, text: string) => {
      const uid = uidRef.current;
      let updated: CanvasItem | null = null;
      const newComment = {
        id: `cm-${Date.now()}`,
        authorId: activeSelfId,
        authorName: self.name,
        authorAvatar: self.avatarUrl,
        text,
        createdAt: Date.now(),
        sparks: 0,
        sparkedByMe: false,
        sparkedByUids: [] as string[],
      };
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== itemId) return it;
          updated = {
            ...it,
            comments: [...it.comments, newComment],
          };
          return updated;
        }),
      );
      if (uid && updated) {
        const target = updated as CanvasItem;
        const author = peopleById[target.authorId] ?? self;
        void savePostDoc(
          target,
          author,
          uid,
          postSavedUidsRef.current[itemId] ?? [],
          postPollVotesRef.current[itemId] ?? {},
        ).catch(notifyFirestoreError);
      }
    },
    [activeSelfId, notifyFirestoreError, peopleById, self],
  );

  const handleSparkComment = useCallback(
    (itemId: string, commentId: string) => {
      const uid = uidRef.current;
      let updated: CanvasItem | null = null;
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== itemId) return it;
          updated = {
            ...it,
            comments: it.comments.map((cm) => {
              if (cm.id !== commentId) return cm;
              const nextActive = !cm.sparkedByMe;
              const set = new Set(cm.sparkedByUids ?? (cm.sparkedByMe ? [activeSelfId] : []));
              if (nextActive) set.add(activeSelfId);
              else set.delete(activeSelfId);
              return {
                ...cm,
                sparkedByMe: nextActive,
                sparkedByUids: Array.from(set),
                sparks: nextActive ? cm.sparks + 1 : Math.max(0, cm.sparks - 1),
              };
            }),
          };
          return updated;
        }),
      );
      if (uid && updated) {
        const target = updated as CanvasItem;
        const author = peopleById[target.authorId] ?? self;
        void savePostDoc(
          target,
          author,
          uid,
          postSavedUidsRef.current[itemId] ?? [],
          postPollVotesRef.current[itemId] ?? {},
        ).catch(notifyFirestoreError);
      }
    },
    [activeSelfId, notifyFirestoreError, peopleById, self],
  );

  const handleDeleteComment = useCallback(
    (itemId: string, commentId: string) => {
      const uid = uidRef.current;
      let updated: CanvasItem | null = null;
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== itemId) return it;
          updated = {
            ...it,
            comments: it.comments.filter((cm) => cm.id !== commentId),
          };
          return updated;
        }),
      );
      if (uid && updated) {
        const target = updated as CanvasItem;
        const author = peopleById[target.authorId] ?? self;
        void savePostDoc(
          target,
          author,
          uid,
          postSavedUidsRef.current[itemId] ?? [],
          postPollVotesRef.current[itemId] ?? {},
        ).catch(notifyFirestoreError);
      }
    },
    [notifyFirestoreError, peopleById, self],
  );

  const handleSelectFriend = useCallback((friendId: string) => {
    setActiveFriendId(friendId);
    setUnreadByFriend((prev) => {
      if (!prev[friendId]) return prev;
      const next = { ...prev };
      delete next[friendId];
      return next;
    });
  }, []);

  const openWarpForFriend = useCallback(
    (friendId: string) => {
      // If messaging a Pod community member for the first time, add them to contacts
      const extraMember = POD_COMMUNITY_MEMBERS[friendId];
      if (extraMember) {
        setPeople((prev) =>
          prev.some((p) => p.id === friendId) ? prev : [...prev, extraMember],
        );
      }
      handleSelectFriend(friendId);
      if (window.innerWidth >= 1280 && !inWideWorkspace) {
        setDesktopChatOpen(true);
      } else {
        setMobileChatOpen(true);
      }
    },
    [handleSelectFriend, inWideWorkspace],
  );

  const handleBeamToChat = useCallback(
    (item: CanvasItem) => {
      if (!activeFriend) return;
      const author = peopleById[item.authorId];
      playChime('beam');

      const isLockedCapsule =
        Boolean(item.unlockAt) && !item.capsuleUnlocked && Date.now() < (item.unlockAt ?? 0);

      const beamMessage: WarpMessage = {
        id: `wm-${Date.now()}`,
        senderId: activeSelfId,
        type: 'beam',
        beam: {
          itemId: item.id,
          kind: item.kind,
          authorName: author?.name || 'Member',
          title: isLockedCapsule ? 'Locked Time Capsule' : item.title,
          excerpt: isLockedCapsule
            ? item.capsuleHint || 'Sealed until its unlock countdown reaches zero.'
            : item.body,
          mediaUrl: isLockedCapsule ? undefined : item.mediaUrl,
          cropEdge: isLockedCapsule ? undefined : item.cropEdge,
          vibeLabel: isLockedCapsule ? 'Time Capsule' : item.vibeLabel,
          vibeTone: isLockedCapsule ? 'amber' : item.vibeTone,
          durationSec: item.durationSec,
        },
        createdAt: Date.now(),
      };

      setChats((prev) => ({
        ...prev,
        [activeFriend.id]: [...(prev[activeFriend.id] ?? []), beamMessage],
      }));
      let updatedItem: CanvasItem | null = null;
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== item.id) return it;
          updatedItem = { ...it, beams: it.beams + 1 };
          return updatedItem;
        }),
      );
      const uid = uidRef.current;
      if (uid) {
        void saveWarpMessageDoc(uid, activeFriend.id, beamMessage, self.name).catch(
          notifyFirestoreError,
        );
        if (updatedItem) {
          void savePostDoc(
            updatedItem,
            author ?? self,
            uid,
            postSavedUidsRef.current[item.id] ?? [],
            postPollVotesRef.current[item.id] ?? {},
          ).catch(() => {});
        }
      }
      setBeamFlashKey((k) => k + 1);

      const firstName = activeFriend.name.split(' ')[0];
      if (window.innerWidth >= 1280 && !inWideWorkspace) {
        if (!desktopChatOpen) setDesktopChatOpen(true);
        showToast(`Beamed to ${firstName} in Warp Chat`);
      } else {
        showToast(`Beamed to ${firstName}`, 'Open Chat', () => {
          setMobileChatOpen(true);
        });
      }

      scheduleFriendReply(activeFriend.id, 'beam', item.kind);
    },
    [
      activeFriend,
      activeSelfId,
      desktopChatOpen,
      inWideWorkspace,
      notifyFirestoreError,
      peopleById,
      scheduleFriendReply,
      self,
      showToast,
    ],
  );

  const handleSendText = useCallback(
    (friendId: string, text: string) => {
      const msg: WarpMessage = {
        id: `wm-${Date.now()}`,
        senderId: activeSelfId,
        type: 'text',
        text,
        createdAt: Date.now(),
      };
      setChats((prev) => ({
        ...prev,
        [friendId]: [...(prev[friendId] ?? []), msg],
      }));
      const uid = uidRef.current;
      if (uid) {
        void saveWarpMessageDoc(uid, friendId, msg, self.name).catch(notifyFirestoreError);
      }
      scheduleFriendReply(friendId, 'text');
    },
    [activeSelfId, notifyFirestoreError, scheduleFriendReply, self.name],
  );

  const handleSendAudio = useCallback(
    (friendId: string, durationSec: number, bars: number[]) => {
      const msg: WarpMessage = {
        id: `wm-${Date.now()}`,
        senderId: activeSelfId,
        type: 'audio',
        durationSec,
        bars,
        label: 'Voice note',
        createdAt: Date.now(),
      };
      setChats((prev) => ({
        ...prev,
        [friendId]: [...(prev[friendId] ?? []), msg],
      }));
      const uid = uidRef.current;
      if (uid) {
        void saveWarpMessageDoc(uid, friendId, msg, self.name).catch(notifyFirestoreError);
      }
      scheduleFriendReply(friendId, 'audio');
    },
    [activeSelfId, notifyFirestoreError, scheduleFriendReply, self.name],
  );

  const handleRadarVoiceNote = useCallback(
    (personId: string, durationSec: number, bars: number[]) => {
      playChime('send');
      handleSendAudio(personId, durationSec, bars);
      openWarpForFriend(personId);
      const name = peopleById[personId]?.name.split(' ')[0] ?? 'friend';
      showToast(`Voice note dropped to ${name}`);
    },
    [handleSendAudio, openWarpForFriend, peopleById, showToast],
  );

  const handleReactToStatus = useCallback(
    (personId: string, reactionLabel: string) => {
      const person = peopleById[personId];
      if (!person) return;
      const msg: WarpMessage = {
        id: `wm-${Date.now()}`,
        senderId: activeSelfId,
        type: 'text',
        text: `Sent a ${reactionLabel} pulse to your radar: ${person.statusLabel}`,
        createdAt: Date.now(),
      };
      setChats((prev) => ({
        ...prev,
        [personId]: [...(prev[personId] ?? []), msg],
      }));
      const uid = uidRef.current;
      if (uid) {
        void saveWarpMessageDoc(uid, personId, msg, self.name).catch(notifyFirestoreError);
      }
      showToast(`Sent ${reactionLabel} to ${person.name.split(' ')[0]}`);
    },
    [activeSelfId, notifyFirestoreError, peopleById, self.name, showToast],
  );

  const handleUpdateMyStatus = useCallback(
    (payload: {
      statusLabel: string;
      statusDetail: string;
      statusIcon: ActivityIconKey;
      ringTone: RingTone;
      isLiveAudio?: boolean;
    }) => {
      setPeople((prev) =>
        prev.map((p) =>
          p.id === SELF_ID
            ? {
                ...p,
                statusLabel: payload.statusLabel,
                statusDetail: payload.statusDetail,
                statusIcon: payload.statusIcon,
                ringTone: payload.ringTone,
                isLiveAudio: payload.isLiveAudio,
                since: '1m',
              }
            : p,
        ),
      );
      if (uidRef.current) {
        void upsertUserProfile({
          ...self,
          statusLabel: payload.statusLabel,
          statusDetail: payload.statusDetail,
          statusIcon: payload.statusIcon,
          ringTone: payload.ringTone,
          isLiveAudio: payload.isLiveAudio,
          since: '1m',
        });
      }
      showToast(`Vibe Ring updated: ${payload.statusLabel}`);
    },
    [self, showToast],
  );

  const handleReactBeam = useCallback(
    (friendId: string, messageId: string, reaction: string) => {
      playChime('spark');
      let nextReaction: string | undefined;
      setChats((prev) => ({
        ...prev,
        [friendId]: (prev[friendId] ?? []).map((m) => {
          if (m.id === messageId && m.type === 'beam') {
            nextReaction = m.reaction === reaction ? undefined : reaction;
            return { ...m, reaction: nextReaction };
          }
          return m;
        }),
      }));
      if (uidRef.current) {
        void updateWarpBeamReactionDoc(messageId, nextReaction);
      }
    },
    [],
  );

  const focusCanvasItem = useCallback(
    (item: CanvasItem) => {
      setMobileChatOpen(false);
      const isLockedCapsule =
        Boolean(item.unlockAt) && !item.capsuleUnlocked && Date.now() < (item.unlockAt ?? 0);
      if (!isLockedCapsule && item.kind === 'video') {
        setSearchQuery('');
        setSavedOnly(false);
        setActiveVideoId(item.id);
        setMode('cinema');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (!isLockedCapsule && item.kind === 'photo' && item.mediaUrl) {
        const author = peopleById[item.authorId];
        setLightbox({
          src: item.mediaUrl,
          alt: item.mediaAlt || item.title || 'Photo preview',
          caption: item.title || item.body,
          authorName: author?.name,
        });
        return;
      }
      setSearchQuery('');
      setSavedOnly(false);
      setMode('explore');
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
      setHighlightedItemId(item.id);
      window.setTimeout(() => {
        document
          .getElementById(`canvas-${item.id}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      highlightTimerRef.current = window.setTimeout(
        () => setHighlightedItemId(null),
        1900,
      );
    },
    [peopleById],
  );

  const handleOpenBeamedItem = useCallback(
    (itemId: string) => {
      if (itemId === 'radar-plan') {
        setMobileChatOpen(false);
        setSearchQuery('');
        setActivePodId(null);
        setMode('radar');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const targetPod = pods.find((p) => p.id === itemId);
      if (targetPod) {
        setMobileChatOpen(false);
        setSearchQuery('');
        setActivePodId(targetPod.id);
        setMode('pods');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const target = items.find((i) => i.id === itemId);
      if (!target) {
        showToast('That card is no longer on the canvas');
        return;
      }
      focusCanvasItem(target);
    },
    [focusCanvasItem, items, pods, showToast],
  );

  // Pods interactive handlers
  const handleOpenPod = useCallback((podId: string) => {
    setActivePodId(podId);
    setMode('pods');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const persistPodIfSignedIn = useCallback(
    (pod: PodSpace | null) => {
      const uid = uidRef.current;
      if (uid && pod) {
        void savePodDoc(pod, uid).catch(notifyFirestoreError);
      }
    },
    [notifyFirestoreError],
  );

  const handleToggleJoinPod = useCallback(
    (podId: string) => {
      let updatedPod: PodSpace | null = null;
      setPods((prev) => {
        let joinedNow = false;
        let podName = 'Pod';
        const next = prev.map((pod) => {
          if (pod.id !== podId) return pod;
          joinedNow = !pod.joined;
          podName = pod.name;
          updatedPod = {
            ...pod,
            joined: joinedNow,
            memberCount: joinedNow
              ? pod.memberCount + 1
              : Math.max(1, pod.memberCount - 1),
          };
          return updatedPod;
        });
        showToast(joinedNow ? `Joined ${podName}` : `Left ${podName}`);
        return next;
      });
      persistPodIfSignedIn(updatedPod);
    },
    [persistPodIfSignedIn, showToast],
  );

  const handleCreatePod = useCallback(
    (payload: NewPodPayload) => {
      const now = Date.now();
      const newPodId = `pod-${now}`;
      const welcomePost: PodPost = {
        id: `pp-${now}`,
        authorId: activeSelfId,
        kind: 'announcement',
        isPinned: true,
        title: `Welcome to ${payload.name}`,
        body:
          payload.welcomeNote ||
          `${payload.tagline}. Drop a quick hello in the Pod Chat or hop into the Voice Lounge anytime.`,
        createdAt: now,
        sparks: 1,
        sparkedByMe: true,
      };
      const firstMessage: PodChatMessage = {
        id: `pm-${now}`,
        senderId: activeSelfId,
        text: `Opened ${payload.name} — feel free to tune into ${payload.activeLoungeTitle}!`,
        createdAt: now,
        reactions: [],
      };
      const newPod: PodSpace = {
        id: newPodId,
        name: payload.name,
        tagline: payload.tagline,
        description: payload.description,
        category: payload.category,
        locationScope: payload.locationScope,
        tone: payload.tone,
        coverUrl: payload.coverUrl,
        coverAlt: payload.coverAlt,
        cropEdge: payload.cropEdge,
        soundscape: payload.soundscape,
        memberCount: 1,
        onlineCount: 1,
        joined: true,
        createdByMe: true,
        activeLoungeTitle: payload.activeLoungeTitle,
        voiceMembers: [
          { personId: activeSelfId, isSpeaking: true, roleLabel: 'Host' },
        ],
        posts: [welcomePost],
        messages: [firstMessage],
      };
      setPods((prev) => [newPod, ...prev]);
      persistPodIfSignedIn(newPod);
      setActivePodId(newPodId);
      setMode('pods');
      setSearchQuery('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Launched ${payload.name}`);
    },
    [activeSelfId, persistPodIfSignedIn, showToast],
  );

  const handleVotePodPoll = useCallback(
    (podId: string, postId: string, optionId: string) => {
      let updatedPod: PodSpace | null = null;
      setPods((prev) =>
        prev.map((pod) => {
          if (pod.id !== podId) return pod;
          updatedPod = {
            ...pod,
            posts: pod.posts.map((post) => {
              if (post.id !== postId || !post.poll) return post;
              const prevChoice = post.poll.votedOptionId;
              if (prevChoice === optionId) return post;
              return {
                ...post,
                poll: {
                  ...post.poll,
                  votedOptionId: optionId,
                  options: post.poll.options.map((opt) => {
                    if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
                    if (opt.id === prevChoice) {
                      return { ...opt, votes: Math.max(0, opt.votes - 1) };
                    }
                    return opt;
                  }),
                },
              };
            }),
          };
          return updatedPod;
        }),
      );
      persistPodIfSignedIn(updatedPod);
    },
    [persistPodIfSignedIn],
  );

  const handleSparkPodPost = useCallback(
    (podId: string, postId: string) => {
      let updatedPod: PodSpace | null = null;
      setPods((prev) =>
        prev.map((pod) => {
          if (pod.id !== podId) return pod;
          updatedPod = {
            ...pod,
            posts: pod.posts.map((post) =>
              post.id !== postId
                ? post
                : {
                    ...post,
                    sparkedByMe: !post.sparkedByMe,
                    sparks: post.sparkedByMe
                      ? Math.max(0, post.sparks - 1)
                      : post.sparks + 1,
                  },
            ),
          };
          return updatedPod;
        }),
      );
      persistPodIfSignedIn(updatedPod);
    },
    [persistPodIfSignedIn],
  );

  const handleTogglePinPodPost = useCallback(
    (podId: string, postId: string) => {
      let updatedPod: PodSpace | null = null;
      setPods((prev) =>
        prev.map((pod) => {
          if (pod.id !== podId) return pod;
          updatedPod = {
            ...pod,
            posts: pod.posts.map((post) =>
              post.id !== postId ? post : { ...post, isPinned: !post.isPinned },
            ),
          };
          return updatedPod;
        }),
      );
      persistPodIfSignedIn(updatedPod);
    },
    [persistPodIfSignedIn],
  );

  const handleDeletePodPost = useCallback(
    (podId: string, postId: string) => {
      let updatedPod: PodSpace | null = null;
      setPods((prev) =>
        prev.map((pod) => {
          if (pod.id !== podId) return pod;
          updatedPod = {
            ...pod,
            posts: pod.posts.filter((post) => post.id !== postId),
          };
          return updatedPod;
        }),
      );
      persistPodIfSignedIn(updatedPod);
      showToast('Post removed from Pod');
    },
    [persistPodIfSignedIn, showToast],
  );

  const handleCreatePodPost = useCallback(
    (podId: string, payload: NewPodPostPayload) => {
      const now = Date.now();
      const newPost: PodPost = {
        id: `pp-${now}`,
        authorId: activeSelfId,
        kind: payload.kind,
        isPinned: payload.isPinned,
        title: payload.title,
        body: payload.body,
        mediaUrl: payload.mediaUrl,
        mediaAlt: payload.title || 'Pod post image',
        poll:
          payload.kind === 'poll' && payload.pollOptions
            ? {
                question: payload.pollQuestion || payload.title || 'Pod poll',
                closesLabel: 'Closes in 24h',
                options: payload.pollOptions.map((label, i) => ({
                  id: `opt-${now}-${i}`,
                  label,
                  votes: 0,
                })),
              }
            : undefined,
        createdAt: now,
        sparks: 1,
        sparkedByMe: true,
      };
      let updatedPod: PodSpace | null = null;
      setPods((prev) =>
        prev.map((pod) => {
          if (pod.id !== podId) return pod;
          updatedPod = { ...pod, posts: [newPost, ...pod.posts] };
          return updatedPod;
        }),
      );
      persistPodIfSignedIn(updatedPod);
      showToast(
        payload.kind === 'poll'
          ? 'Live poll published to Pod'
          : payload.isPinned
            ? 'Pinned announcement published'
            : 'Posted to Pod feed',
      );
    },
    [activeSelfId, persistPodIfSignedIn, showToast],
  );

  const handleSendPodChatMessage = useCallback(
    (
      podId: string,
      payload: {
        text: string;
        isAudio?: boolean;
        durationSec?: number;
        bars?: number[];
      },
    ) => {
      const now = Date.now();
      const msg: PodChatMessage = {
        id: `pm-${now}`,
        senderId: activeSelfId,
        text: payload.text,
        createdAt: now,
        isAudio: payload.isAudio,
        durationSec: payload.durationSec,
        bars: payload.bars,
        reactions: [],
      };
      let matchedPod: PodSpace | undefined;
      let updatedPod: PodSpace | null = null;
      setPods((prev) =>
        prev.map((pod) => {
          if (pod.id !== podId) return pod;
          matchedPod = pod;
          updatedPod = { ...pod, messages: [...pod.messages, msg] };
          return updatedPod;
        }),
      );
      persistPodIfSignedIn(updatedPod);

      // Schedule a lively contextual reply if the Pod has other members
      const tStart = window.setTimeout(() => {
        if (
          matchedPod &&
          matchedPod.voiceMembers.some(
            (m) => m.personId !== SELF_ID && m.personId !== activeSelfId,
          )
        ) {
          setTypingPodId(podId);
        }
      }, 480);

      const tReply = window.setTimeout(() => {
        setTypingPodId((curr) => (curr === podId ? null : curr));
        if (
          !matchedPod ||
          !matchedPod.voiceMembers.some(
            (m) => m.personId !== SELF_ID && m.personId !== activeSelfId,
          )
        ) {
          return;
        }
        const reply = getPodContextualReply(matchedPod);
        const replyMsg: PodChatMessage = {
          id: `pm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderId: reply.senderId,
          text: reply.text,
          createdAt: Date.now(),
          reactions: [],
        };
        let podWithReply: PodSpace | null = null;
        setPods((prev) =>
          prev.map((pod) => {
            if (pod.id !== podId) return pod;
            podWithReply = { ...pod, messages: [...pod.messages, replyMsg] };
            return podWithReply;
          }),
        );
        persistPodIfSignedIn(podWithReply);
      }, 1700);

      replyTimersRef.current.push(tStart, tReply);
    },
    [activeSelfId, persistPodIfSignedIn],
  );

  const handleTogglePodChatReaction = useCallback(
    (podId: string, messageId: string, reactionKey: PodReactionKey) => {
      let updatedPod: PodSpace | null = null;
      setPods((prev) =>
        prev.map((pod) => {
          if (pod.id !== podId) return pod;
          updatedPod = {
            ...pod,
            messages: pod.messages.map((m) => {
              if (m.id !== messageId) return m;
              const existing = m.reactions.find((r) => r.key === reactionKey);
              if (existing) {
                const updated = m.reactions
                  .map((r) =>
                    r.key !== reactionKey
                      ? r
                      : {
                          ...r,
                          reactedByMe: !r.reactedByMe,
                          count: r.reactedByMe
                            ? Math.max(0, r.count - 1)
                            : r.count + 1,
                        },
                  )
                  .filter((r) => r.count > 0);
                return { ...m, reactions: updated };
              }
              return {
                ...m,
                reactions: [
                  ...m.reactions,
                  { key: reactionKey, count: 1, reactedByMe: true },
                ],
              };
            }),
          };
          return updatedPod;
        }),
      );
      persistPodIfSignedIn(updatedPod);
    },
    [persistPodIfSignedIn],
  );

  const handleSharePodToWarp = useCallback(
    (pod: PodSpace) => {
      if (!activeFriend) return;
      playChime('beam');
      const inviteMsg: WarpMessage = {
        id: `wm-${Date.now()}`,
        senderId: activeSelfId,
        type: 'beam',
        note: `Come hang out in ${pod.name} — ${pod.onlineCount} active right now.`,
        beam: {
          itemId: pod.id,
          kind: 'pod',
          authorName: `${pod.memberCount.toLocaleString()} members`,
          title: pod.name,
          excerpt: pod.tagline,
          mediaUrl: pod.coverUrl,
          cropEdge: pod.cropEdge,
          vibeLabel: 'Pod Invite',
          vibeTone: pod.tone,
        },
        createdAt: Date.now(),
      };
      setChats((prev) => ({
        ...prev,
        [activeFriend.id]: [...(prev[activeFriend.id] ?? []), inviteMsg],
      }));
      const uid = uidRef.current;
      if (uid) {
        void saveWarpMessageDoc(uid, activeFriend.id, inviteMsg, self.name).catch(
          notifyFirestoreError,
        );
      }
      setBeamFlashKey((k) => k + 1);
      const firstName = activeFriend.name.split(' ')[0];
      showToast(`Invited ${firstName} to ${pod.name}`, 'Open Warp', () => {
        setMobileChatOpen(true);
      });
      scheduleFriendReply(activeFriend.id, 'text');
    },
    [activeFriend, activeSelfId, notifyFirestoreError, scheduleFriendReply, self.name, showToast],
  );

  const handleBeamPodPost = useCallback(
    (pod: PodSpace, post: PodPost) => {
      if (!activeFriend) return;
      const author = peopleById[post.authorId];
      playChime('beam');
      const beamMsg: WarpMessage = {
        id: `wm-${Date.now()}`,
        senderId: activeSelfId,
        type: 'beam',
        note: `Shared from ${pod.name}`,
        beam: {
          itemId: pod.id,
          kind: 'pod',
          authorName: author?.name || pod.name,
          title: post.title || post.poll?.question || pod.name,
          excerpt: post.body,
          mediaUrl: post.mediaUrl,
          cropEdge: post.cropEdge,
          vibeLabel: post.kind === 'poll' ? 'Pod Poll' : pod.name,
          vibeTone: pod.tone,
        },
        createdAt: Date.now(),
      };
      setChats((prev) => ({
        ...prev,
        [activeFriend.id]: [...(prev[activeFriend.id] ?? []), beamMsg],
      }));
      const uid = uidRef.current;
      if (uid) {
        void saveWarpMessageDoc(uid, activeFriend.id, beamMsg, self.name).catch(
          notifyFirestoreError,
        );
      }
      setBeamFlashKey((k) => k + 1);
      const firstName = activeFriend.name.split(' ')[0];
      showToast(`Beamed post to ${firstName}`, 'Open Warp', () => {
        setMobileChatOpen(true);
      });
      scheduleFriendReply(activeFriend.id, 'beam', 'thought');
    },
    [
      activeFriend,
      activeSelfId,
      notifyFirestoreError,
      peopleById,
      scheduleFriendReply,
      self.name,
      showToast,
    ],
  );

  // Collaborative Hangout Radar handlers (sync live to hangout_plans/dhaka-tonight)
  const handleAddSpotToPlanner = useCallback(
    (spot: HangoutSpot) => {
      const uid = uidRef.current;
      let nextSpots: HangoutSpot[] | null = null;
      setPlannerSpots((prev) => {
        const exists = prev.some(
          (s) => s.id === spot.id || (Boolean(spot.placeId) && s.placeId === spot.placeId),
        );
        if (exists) return prev;
        nextSpots = [spot, ...prev];
        return nextSpots;
      });
      if (uid && nextSpots) {
        const nextVotes = { ...planVotesRef.current };
        if (spot.votedByMe) {
          nextVotes[spot.id] = Array.from(new Set([...(nextVotes[spot.id] ?? []), uid]));
        }
        planVotesRef.current = nextVotes;
        void saveHangoutPlanDoc(planTitleRef.current, nextSpots, uid, nextVotes).catch(
          notifyFirestoreError,
        );
      }
      showToast(`Added ${spot.name} to Squad Planner`);
    },
    [notifyFirestoreError, showToast],
  );

  const handleToggleSpotVote = useCallback(
    (spotId: string) => {
      const uid = uidRef.current;
      let nextSpots: HangoutSpot[] | null = null;
      let nowVoted = false;
      setPlannerSpots((prev) => {
        nextSpots = prev.map((s) => {
          if (s.id !== spotId) return s;
          nowVoted = !s.votedByMe;
          return {
            ...s,
            votedByMe: nowVoted,
            votes: nowVoted ? s.votes + 1 : Math.max(0, s.votes - 1),
          };
        });
        return nextSpots;
      });
      if (uid && nextSpots) {
        const currentVoters = new Set(planVotesRef.current[spotId] ?? []);
        if (nowVoted) currentVoters.add(uid);
        else currentVoters.delete(uid);
        const nextVotes = {
          ...planVotesRef.current,
          [spotId]: Array.from(currentVoters),
        };
        planVotesRef.current = nextVotes;
        void saveHangoutPlanDoc(planTitleRef.current, nextSpots, uid, nextVotes).catch(
          notifyFirestoreError,
        );
      }
    },
    [notifyFirestoreError],
  );

  const handleRemovePlannerSpot = useCallback(
    (spotId: string) => {
      const uid = uidRef.current;
      let nextSpots: HangoutSpot[] | null = null;
      setPlannerSpots((prev) => {
        nextSpots = prev.filter((s) => s.id !== spotId);
        return nextSpots;
      });
      if (uid && nextSpots) {
        const nextVotes = { ...planVotesRef.current };
        delete nextVotes[spotId];
        planVotesRef.current = nextVotes;
        void saveHangoutPlanDoc(planTitleRef.current, nextSpots, uid, nextVotes).catch(
          notifyFirestoreError,
        );
      }
      showToast('Removed spot from planner');
    },
    [notifyFirestoreError, showToast],
  );

  const handleBeamHangoutPlan = useCallback(
    (title: string, winningSpot: HangoutSpot, totalVotes: number) => {
      if (!activeFriend) return;
      const msg: WarpMessage = {
        id: `wm-${Date.now()}`,
        senderId: activeSelfId,
        type: 'beam',
        note: `Vote live on Dhaka Radar — ${winningSpot.name} is leading with ${winningSpot.votes}/${totalVotes} votes!`,
        beam: {
          itemId: 'radar-plan',
          kind: 'plan',
          authorName: `${winningSpot.neighborhood}, Dhaka`,
          title,
          excerpt: `Leading spot: ${winningSpot.name} · ${winningSpot.address}`,
          vibeLabel: `${winningSpot.votes} votes`,
          vibeTone: 'emerald',
        },
        createdAt: Date.now(),
      };
      setChats((prev) => ({
        ...prev,
        [activeFriend.id]: [...(prev[activeFriend.id] ?? []), msg],
      }));
      const uid = uidRef.current;
      if (uid) {
        void saveWarpMessageDoc(uid, activeFriend.id, msg, self.name).catch(
          notifyFirestoreError,
        );
      }
      setBeamFlashKey((k) => k + 1);
      const firstName = activeFriend.name.split(' ')[0];
      showToast(`Beamed hangout plan to ${firstName}`, 'Open Warp', () => {
        setMobileChatOpen(true);
      });
      scheduleFriendReply(activeFriend.id, 'text');
    },
    [activeFriend, activeSelfId, notifyFirestoreError, scheduleFriendReply, self.name, showToast],
  );

  // Audio & Video Warp Call handlers
  const handleStartDirectCall = useCallback(
    (friend: RadarPerson, callMode: 'audio' | 'video') => {
      playChime('call');
      setMobileChatOpen(false);
      setActiveCall({
        id: `call-${Date.now()}`,
        mode: callMode,
        source: 'warp',
        title: friend.name,
        subtitle: `Direct Warp · ${callMode === 'video' ? 'Video Call' : 'Audio Call'}`,
        tone: friend.ringTone,
        participantIds: [friend.id],
        startedAt: Date.now(),
        minimized: false,
      });
    },
    [],
  );

  const handleStartPodCall = useCallback(
    (pod: PodSpace, callMode: 'audio' | 'video') => {
      playChime('call');
      const memberIds = pod.voiceMembers
        .map((vm) => vm.personId)
        .filter((id) => id !== SELF_ID);
      setActiveCall({
        id: `call-pod-${Date.now()}`,
        mode: callMode,
        source: 'pod',
        title: pod.name,
        subtitle: `Pod Lounge · ${callMode === 'video' ? 'Video Room' : 'Audio Room'}`,
        tone: pod.tone,
        participantIds: memberIds.length > 0 ? memberIds : ['kenji-sato', 'claire-beaumont'],
        startedAt: Date.now(),
        minimized: false,
      });
    },
    [],
  );

  const handleUnlockCapsule = useCallback(
    (itemId: string) => {
      setItems((prev) =>
        prev.map((it) =>
          it.id === itemId ? { ...it, capsuleUnlocked: true } : it,
        ),
      );
      if (uidRef.current) {
        void unlockPostCapsuleDoc(itemId);
      }
      showToast('Time Capsule unlocked!');
    },
    [showToast],
  );

  const handleOpenCinema = useCallback((videoId: string) => {
    setActiveVideoId(videoId);
    setMode('cinema');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenLightbox = useCallback((item: CanvasItem, authorName: string) => {
    if (!item.mediaUrl) return;
    setLightbox({
      src: item.mediaUrl,
      alt: item.mediaAlt || item.title || `Photo by ${authorName}`,
      caption: item.title || item.body,
      authorName,
    });
  }, []);

  const handlePublish = useCallback(
    (payload: NewCanvasItemPayload) => {
      const now = Date.now();
      const driftOptions: ('a' | 'b' | 'c')[] = ['a', 'b', 'c'];
      const newItem: CanvasItem = {
        id: `${payload.kind}-${now}`,
        kind: payload.kind,
        authorId: activeSelfId,
        authorSnapshot: toAuthorSnapshot(self),
        title: payload.title,
        body: payload.body,
        mediaUrl: payload.mediaUrl,
        mediaAlt: payload.mediaAlt,
        cropEdge: payload.cropEdge,
        durationSec: payload.durationSec,
        driftVariant:
          payload.kind === 'video'
            ? driftOptions[Math.floor(Math.random() * driftOptions.length)]
            : undefined,
        soundscape: payload.soundscape,
        audioLabel: payload.audioLabel,
        poll:
          payload.kind === 'poll' && payload.pollOptions && payload.pollOptions.length >= 2
            ? {
                question: payload.pollQuestion || payload.title || 'Live Poll',
                closesLabel: 'Closes in 24h',
                options: payload.pollOptions.map((label, i) => ({
                  id: `popt-${now}-${i}`,
                  label,
                  votes: 0,
                })),
              }
            : undefined,
        vibeLabel: payload.vibeLabel,
        vibeTone: payload.vibeTone,
        location: payload.location,
        createdAt: now,
        sparks: 1,
        sparkedByMe: true,
        sparkedByUids: [activeSelfId],
        comments: [],
        beams: 0,
        saved: false,
        unlockAt: payload.unlockAt,
        capsuleHint: payload.capsuleHint,
      };

      setItems((prev) => [newItem, ...prev]);
      const uid = uidRef.current;
      if (uid) {
        void savePostDoc(newItem, self, uid, [], {}).catch(notifyFirestoreError);
      }

      setSavedOnly(false);
      setSearchQuery('');

      if (payload.kind === 'video') {
        setActiveVideoId(newItem.id);
        if (mode === 'thoughts' || mode === 'pods' || mode === 'radar') {
          setActivePodId(null);
          setMode('explore');
        }
      } else if ((payload.kind === 'photo' || payload.kind === 'poll') && mode !== 'explore') {
        setActivePodId(null);
        setMode('explore');
      } else if (payload.kind === 'thought' && (mode === 'pods' || mode === 'radar')) {
        setActivePodId(null);
        setMode('explore');
      }

      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
      setHighlightedItemId(newItem.id);
      highlightTimerRef.current = window.setTimeout(
        () => setHighlightedItemId(null),
        1900,
      );

      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(
        payload.unlockAt
          ? 'Time Capsule sealed on Smart Canvas'
          : payload.kind === 'poll'
            ? 'Live poll published to Smart Canvas'
            : payload.kind === 'video'
              ? 'Video loop published to Canvas & Cinema'
              : payload.kind === 'photo'
                ? 'Frame published to Smart Canvas'
                : 'Thought dropped onto canvas',
      );
    },
    [activeSelfId, mode, notifyFirestoreError, self, showToast],
  );

  const handleResetDemo = useCallback(() => {
    setPeople(INITIAL_RADAR_PEOPLE);
    setItems(INITIAL_CANVAS_ITEMS);
    setChats(INITIAL_WARP_CHATS);
    setPods(INITIAL_PODS);
    setPlannerSpots(INITIAL_SQUAD_SPOTS);
    setPlanTitle("Tonight's Dhaka Hangout · 9:30 PM");
    setUnreadByFriend({ 'claire-beaumont': 1 });
    setSearchQuery('');
    setSavedOnly(false);
    setActivePodId(null);
    setMode('explore');
    try {
      window.localStorage.removeItem(STORAGE_KEYS.items);
      window.localStorage.removeItem(STORAGE_KEYS.people);
      window.localStorage.removeItem(STORAGE_KEYS.chats);
      window.localStorage.removeItem(STORAGE_KEYS.pods);
      window.localStorage.removeItem(STORAGE_KEYS.squadSpots);
      window.localStorage.removeItem(STORAGE_KEYS.planTitle);
    } catch {}
    showToast('Sample canvas restored');
  }, [showToast]);

  const handleToggleWarpButton = () => {
    if (window.innerWidth >= 1280 && !inWideWorkspace) {
      setDesktopChatOpen((open) => {
        const next = !open;
        if (next && activeFriend) {
          setUnreadByFriend((prev) => {
            if (!prev[activeFriend.id]) return prev;
            const copy = { ...prev };
            delete copy[activeFriend.id];
            return copy;
          });
        }
        return next;
      });
    } else {
      setMobileChatOpen((open) => !open);
      if (activeFriend) {
        setUnreadByFriend((prev) => {
          if (!prev[activeFriend.id]) return prev;
          const copy = { ...prev };
          delete copy[activeFriend.id];
          return copy;
        });
      }
    }
  };

  const renderCard = (
    item: CanvasItem,
    extraClass = '',
    imageHeightClass = 'h-56 sm:h-60',
  ) => {
    const author = peopleById[item.authorId] ?? self;
    const isOwn = item.authorId === activeSelfId || (!isAuthenticated && item.authorId === SELF_ID);
    return (
      <CanvasCard
        key={item.id}
        item={item}
        author={author}
        isOwn={isOwn}
        activeChatName={activeChatName}
        className={extraClass}
        imageHeightClass={imageHeightClass}
        highlighted={highlightedItemId === item.id}
        onSpark={handleSpark}
        onOpenComments={(it) => setCommentItemId(it.id)}
        onBeamToChat={handleBeamToChat}
        onToggleSave={handleToggleSave}
        onDelete={handleDeleteItem}
        onOpenCinema={handleOpenCinema}
        onOpenLightbox={handleOpenLightbox}
        onOpenProfile={(pid) => setProfilePersonId(pid)}
        onUnlockCapsule={handleUnlockCapsule}
        onVotePoll={handleVoteCanvasPoll}
      />
    );
  };

  const hasActiveFilter = Boolean(searchQuery.trim() || savedOnly);

  return (
    <MotionConfig reducedMotion="user">
      <div className="aether-mesh relative min-h-screen overflow-x-clip bg-[#09090B] text-zinc-100 selection:bg-emerald-400/30 selection:text-emerald-100">
        {/* Minimal 3-Zone Sticky Glass Header */}
        <header className="sticky top-0 z-30 h-14 border-b border-white/[0.07] bg-[#09090B]/75 backdrop-blur-xl">
          <div className="mx-auto flex h-full w-full max-w-[1560px] items-center justify-between gap-2.5 sm:gap-3 px-4 sm:px-6">
            {/* Brand Wordmark */}
            <button
              type="button"
              onClick={() => {
                setMode('explore');
                setActivePodId(null);
                setSearchQuery('');
                setSavedOnly(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400 rounded-lg"
            >
              <span
                aria-hidden="true"
                className="relative flex h-6 w-6 items-center justify-center"
              >
                <span
                  className="animate-orbit-slow absolute inset-0 rounded-full"
                  style={{
                    background:
                      'conic-gradient(from 0deg, #10B981, #F59E0B, rgba(255,255,255,0.12), #10B981)',
                  }}
                />
                <span className="relative h-4 w-4 rounded-full bg-[#09090B]" />
                <span className="absolute h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              <span className="font-display text-[15px] font-semibold tracking-[0.22em] text-white">
                AETHER
              </span>
            </button>

            {/* Center Search */}
            <div className="relative mx-auto w-full max-w-md min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <label htmlFor="aether-search" className="sr-only">
                Search canvas, people, vibes
              </label>
              <input
                ref={searchInputRef}
                id="aether-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  mode === 'pods'
                    ? activePod
                      ? `Search ${activePod.name}...`
                      : 'Search Pods, cities...'
                    : 'Search canvas, people...'
                }
                className="h-9 w-full rounded-full border border-white/[0.08] bg-white/[0.04] pl-9 pr-8 sm:pr-14 text-xs text-zinc-100 placeholder:text-zinc-500 transition-colors focus:border-emerald-400/50 focus:bg-black/45 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none hidden sm:inline-block absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-zinc-500"
                >
                  ⌘K
                </kbd>
              )}
            </div>

            {/* Right Controls */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !savedOnly;
                  setSavedOnly(next);
                  if (next && (mode === 'pods' || mode === 'radar')) {
                    setActivePodId(null);
                    setMode('explore');
                  }
                }}
                aria-pressed={savedOnly}
                title={savedOnly ? 'Showing saved cards' : 'Filter saved cards'}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  savedOnly
                    ? 'border-amber-400/45 bg-amber-400/15 text-amber-200'
                    : 'border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <Bookmark
                  className="h-3.5 w-3.5"
                  fill={savedOnly ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span className="hidden md:inline">Saved</span>
                <span className="font-mono text-[10.5px] tabular-nums opacity-75">
                  {savedCount}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleWarpButton}
                aria-pressed={showDesktopWarp || mobileChatOpen}
                aria-label="Toggle Warp Chat"
                className={`relative hidden md:inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showDesktopWarp || mobileChatOpen
                    ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-200'
                    : 'border-white/[0.08] bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09] hover:text-white'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Warp</span>
                {totalUnread > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-400 px-1 font-mono text-[9.5px] font-bold text-[#05140E]">
                    {totalUnread}
                  </span>
                )}
              </button>

              {isAuthenticated && self ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setProfilePersonId(self.id)}
                    aria-label={`Open profile for ${self.name}`}
                    title={`${self.name} · Profile`}
                    className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] p-0.5 sm:pr-3 hover:border-white/[0.2] hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
                  >
                    <OrbAvatar
                      name={self.name}
                      src={self.avatarUrl}
                      tone={self.ringTone}
                      size="sm"
                      orbit
                    />
                    <span className="hidden sm:inline max-w-[100px] truncate font-display text-xs font-medium text-white">
                      {self.name.split(' ')[0]}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    aria-label="Log out"
                    title="Log out"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-2.5 sm:px-3 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign In</span>
                  </button>
                  {self && (
                    <button
                      type="button"
                      onClick={() => setProfilePersonId(self.id)}
                      aria-label="Open guest profile"
                      title={`${self.name} (Guest Demo)`}
                      className="shrink-0 rounded-full transition-transform hover:scale-105 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400"
                    >
                      <OrbAvatar
                        name={self.name}
                        src={self.avatarUrl}
                        tone={self.ringTone}
                        size="sm"
                        orbit
                      />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Split-Screen Workspace */}
        <div className="mx-auto flex w-full max-w-[1560px] gap-5 px-4 sm:px-6 pt-3.5 sm:pt-4 pb-safe-nav md:pb-28">
          {/* Primary Canvas Stage */}
          <main className="min-w-0 flex-1 space-y-4 sm:space-y-5">
            {/* Top Interactive Vibe Ring Radar */}
            {mode !== 'cinema' && mode !== 'pods' && mode !== 'radar' && (
              <VibeRingRadar
                people={radarPeople}
                onReactToStatus={handleReactToStatus}
                onSendVoiceNote={handleRadarVoiceNote}
                onOpenInWarp={openWarpForFriend}
                onUpdateMyStatus={handleUpdateMyStatus}
              />
            )}

            {/* Slim Editorial Section Header / Active Filter Reset */}
            {!inPodWorkspace && (
              <div className="flex flex-wrap items-baseline justify-between gap-3 px-1">
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <h1 className="font-display text-lg font-semibold tracking-tight text-white">
                    {mode === 'explore'
                      ? savedOnly
                        ? 'Saved Canvas'
                        : 'Smart Canvas'
                      : mode === 'thoughts'
                        ? 'Pure Thoughts'
                        : mode === 'pods'
                          ? 'Community Pods'
                          : mode === 'radar'
                            ? 'Dhaka Radar'
                            : 'Cinema'}
                  </h1>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-500">
                    {mode === 'explore'
                      ? `${filteredItems.length} ${filteredItems.length === 1 ? 'card' : 'cards'}`
                      : mode === 'thoughts'
                        ? `${thoughtItems.length} ${thoughtItems.length === 1 ? 'note' : 'notes'}`
                        : mode === 'pods'
                          ? `${pods.length} ${pods.length === 1 ? 'space' : 'spaces'}`
                          : mode === 'radar'
                            ? `${plannerSpots.length} ${plannerSpots.length === 1 ? 'spot' : 'spots'} in planner`
                            : `${videoItems.length} ${videoItems.length === 1 ? 'loop' : 'loops'}`}
                  </span>
                  {searchQuery.trim() && (
                    <span className="truncate text-xs text-zinc-400">
                      · matching &ldquo;{searchQuery.trim()}&rdquo;
                    </span>
                  )}
                </div>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSavedOnly(false);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    <span>Reset filter</span>
                  </button>
                )}
              </div>
            )}

            {/* Mode Content */}
            <AnimatePresence mode="wait">
              {mode === 'explore' && (
                <motion.div
                  key="mode-explore"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-4"
                >
                  {bentoClusters.length === 0 ? (
                    <div className="aether-glass flex min-h-[320px] flex-col items-center justify-center rounded-[28px] border border-white/[0.08] p-8 text-center">
                      <p className="font-display text-lg font-semibold text-white">
                        Nothing matches this view
                      </p>
                      <p className="mt-1 max-w-sm text-xs text-zinc-400">
                        Try clearing your filter or drop a new thought, frame, or video loop onto the canvas.
                      </p>
                      <div className="mt-5 flex items-center gap-2">
                        {hasActiveFilter && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setSavedOnly(false);
                            }}
                            className="h-9 rounded-xl border border-white/12 px-4 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] cursor-pointer"
                          >
                            Show all cards
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setCreateInitialKind('thought');
                            setCreateOpen(true);
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-400 px-4 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Create card</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    bentoClusters.map((cluster) => {
                      if (cluster.kind === 'trio') {
                        return (
                          <div
                            key={cluster.key}
                            className="grid grid-cols-1 gap-4 md:grid-cols-12 items-stretch"
                          >
                            <div
                              className={`md:col-span-5 flex ${
                                cluster.videoRight ? 'md:order-2' : 'md:order-1'
                              }`}
                            >
                              {renderCard(cluster.video, 'w-full min-h-[500px] md:min-h-[560px]')}
                            </div>
                            <div
                              className={`md:col-span-7 flex flex-col gap-4 ${
                                cluster.videoRight ? 'md:order-1' : 'md:order-2'
                              }`}
                            >
                              {renderCard(cluster.sideA, 'flex-1', 'h-56 sm:h-64')}
                              {renderCard(cluster.sideB, 'flex-1', 'h-48 sm:h-52')}
                            </div>
                          </div>
                        );
                      }

                      if (cluster.kind === 'duo-video') {
                        return (
                          <div
                            key={cluster.key}
                            className="grid grid-cols-1 gap-4 md:grid-cols-12 items-stretch"
                          >
                            <div
                              className={`md:col-span-5 flex ${
                                cluster.videoRight ? 'md:order-2' : 'md:order-1'
                              }`}
                            >
                              {renderCard(cluster.video, 'w-full min-h-[460px]')}
                            </div>
                            <div
                              className={`md:col-span-7 flex ${
                                cluster.videoRight ? 'md:order-1' : 'md:order-2'
                              }`}
                            >
                              {renderCard(cluster.side, 'w-full', 'h-72 sm:h-80')}
                            </div>
                          </div>
                        );
                      }

                      if (cluster.kind === 'videos') {
                        return (
                          <div
                            key={cluster.key}
                            className={`grid grid-cols-1 gap-4 ${
                              cluster.videos.length === 1
                                ? 'max-w-md mx-auto'
                                : 'md:grid-cols-2'
                            }`}
                          >
                            {cluster.videos.map((v) =>
                              renderCard(v, 'min-h-[480px]'),
                            )}
                          </div>
                        );
                      }

                      if (cluster.kind === 'pair') {
                        const leftIsPhoto = cluster.left.kind === 'photo';
                        const rightIsPhoto = cluster.right.kind === 'photo';
                        const leftSpan =
                          leftIsPhoto && !rightIsPhoto
                            ? 'md:col-span-7'
                            : !leftIsPhoto && rightIsPhoto
                              ? 'md:col-span-5'
                              : 'md:col-span-6';
                        const rightSpan =
                          leftIsPhoto && !rightIsPhoto
                            ? 'md:col-span-5'
                            : !leftIsPhoto && rightIsPhoto
                              ? 'md:col-span-7'
                              : 'md:col-span-6';

                        return (
                          <div
                            key={cluster.key}
                            className="grid grid-cols-1 gap-4 md:grid-cols-12 items-stretch"
                          >
                            <div className={`${leftSpan} flex`}>
                              {renderCard(cluster.left, 'w-full', 'h-60 sm:h-64')}
                            </div>
                            <div className={`${rightSpan} flex`}>
                              {renderCard(cluster.right, 'w-full', 'h-60 sm:h-64')}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={cluster.key} className="grid grid-cols-1">
                          {renderCard(cluster.item, 'w-full', 'h-64 sm:h-80')}
                        </div>
                      );
                    })
                  )}
                </motion.div>
              )}

              {mode === 'thoughts' && (
                <motion.div
                  key="mode-thoughts"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                  className="mx-auto max-w-2xl space-y-4"
                >
                  {thoughtItems.length === 0 ? (
                    <div className="aether-glass flex min-h-[320px] flex-col items-center justify-center rounded-[28px] border border-white/[0.08] p-8 text-center">
                      <Feather className="h-7 w-7 text-zinc-500" aria-hidden="true" />
                      <p className="mt-3 font-display text-lg font-semibold text-white">
                        No thoughts here yet
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setCreateInitialKind('thought');
                          setCreateOpen(true);
                        }}
                        className="mt-4 h-9 rounded-xl bg-emerald-400 px-4 text-xs font-semibold text-[#05140E] hover:bg-emerald-300 cursor-pointer"
                      >
                        Write a thought
                      </button>
                    </div>
                  ) : (
                    thoughtItems.map((it) => renderCard(it, 'w-full'))
                  )}
                </motion.div>
              )}

              {mode === 'cinema' && (
                <motion.div
                  key="mode-cinema"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24 }}
                  className="pt-1"
                >
                  <CinemaMode
                    videos={videoItems}
                    activeVideoId={activeVideoId}
                    peopleById={peopleById}
                    activeChatName={activeChatName}
                    onSelectVideo={setActiveVideoId}
                    onSpark={handleSpark}
                    onOpenComments={(it) => setCommentItemId(it.id)}
                    onBeamToChat={handleBeamToChat}
                    onToggleSave={handleToggleSave}
                    onOpenProfile={(pid) => setProfilePersonId(pid)}
                    onCreateVideo={() => {
                      setCreateInitialKind('video');
                      setCreateOpen(true);
                    }}
                  />
                </motion.div>
              )}

              {mode === 'pods' && !activePod && (
                <motion.div
                  key="mode-pods-hub"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                >
                  <PodsHub
                    pods={pods}
                    peopleById={peopleById}
                    searchQuery={searchQuery}
                    onOpenPod={handleOpenPod}
                    onToggleJoin={handleToggleJoinPod}
                    onOpenCreatePod={() => setCreatePodOpen(true)}
                  />
                </motion.div>
              )}

              {mode === 'pods' && activePod && self && (
                <motion.div
                  key={`mode-pod-${activePod.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24 }}
                >
                  <PodWorkspace
                    pod={activePod}
                    self={self}
                    peopleById={peopleById}
                    activeChatName={activeChatName}
                    searchQuery={searchQuery}
                    isTyping={typingPodId === activePod.id}
                    onBack={() => {
                      setActivePodId(null);
                      setSearchQuery('');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onToggleJoin={handleToggleJoinPod}
                    onShareToWarp={handleSharePodToWarp}
                    onVotePoll={handleVotePodPoll}
                    onSparkPost={handleSparkPodPost}
                    onTogglePinPost={handleTogglePinPodPost}
                    onDeletePost={handleDeletePodPost}
                    onCreatePost={handleCreatePodPost}
                    onSendChatMessage={handleSendPodChatMessage}
                    onToggleChatReaction={handleTogglePodChatReaction}
                    onOpenLightbox={(src, alt, caption, authorName) =>
                      setLightbox({ src, alt, caption, authorName })
                    }
                    onOpenProfile={(pid) => setProfilePersonId(pid)}
                    onStartPodCall={handleStartPodCall}
                    onBeamPodPost={handleBeamPodPost}
                  />
                </motion.div>
              )}

              {mode === 'radar' && self && (
                <motion.div
                  key="mode-radar"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24 }}
                >
                  <RadarMapView
                    plannerSpots={plannerSpots}
                    planTitle={planTitle}
                    peopleById={peopleById}
                    self={self}
                    activeChatName={activeChatName}
                    onChangePlanTitle={handleChangePlanTitle}
                    onAddSpotToPlanner={handleAddSpotToPlanner}
                    onToggleVote={handleToggleSpotVote}
                    onRemoveSpot={handleRemovePlannerSpot}
                    onBeamPlanToChat={handleBeamHangoutPlan}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Split-Screen Right Warp Chat Dock (yields cleanly to Pod & Radar 2-panel workspaces on xl) */}
          <WarpChatDock
            friends={friends}
            activeFriendId={activeFriendId}
            selfId={activeSelfId}
            messages={chats[activeFriendId] ?? []}
            unreadByFriend={unreadByFriend}
            isTyping={typingFriendId === activeFriendId}
            beamFlashKey={beamFlashKey}
            mobileOpen={mobileChatOpen}
            desktopVisible={showDesktopWarp}
            onSelectFriend={handleSelectFriend}
            onSendText={handleSendText}
            onSendAudio={handleSendAudio}
            onReactBeam={handleReactBeam}
            onOpenBeamedItem={handleOpenBeamedItem}
            onStartDirectCall={handleStartDirectCall}
            onCloseMobile={() => setMobileChatOpen(false)}
            onToggleDesktop={() => setDesktopChatOpen((v) => !v)}
          />
        </div>

        {/* Bottom Floating Morphing Action Bar */}
        <MorphingActionBar
          mode={mode}
          onChangeMode={(nextMode) => {
            setMode(nextMode);
            if (nextMode === 'pods') {
              setActivePodId(null);
            }
            if (nextMode === 'cinema' && !activeVideoId && videoItems[0]) {
              setActiveVideoId(videoItems[0].id);
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenCreate={() => {
            if (mode === 'pods' && !activePodId) {
              setCreatePodOpen(true);
            } else {
              setCreateInitialKind(mode === 'cinema' ? 'video' : 'thought');
              setCreateOpen(true);
            }
          }}
          onOpenChat={handleToggleWarpButton}
          chatOpen={mobileChatOpen}
          unreadCount={totalUnread}
          offsetForDock={showDesktopWarp}
        />

        {/* Interactive Comment Drawer */}
        <CommentDrawer
          item={activeCommentItem}
          peopleById={peopleById}
          selfId={activeSelfId}
          activeChatName={activeChatName}
          onClose={() => setCommentItemId(null)}
          onAddComment={handleAddComment}
          onSparkComment={handleSparkComment}
          onDeleteComment={handleDeleteComment}
          onBeamToChat={handleBeamToChat}
          onOpenProfile={(pid) => setProfilePersonId(pid)}
        />

        {/* Create Canvas Card Overlay */}
        {self && (
          <CreateOverlay
            open={createOpen}
            initialKind={createInitialKind}
            author={self}
            onClose={() => setCreateOpen(false)}
            onPublish={handlePublish}
          />
        )}

        {/* Create New Community Pod Modal */}
        <CreatePodModal
          open={createPodOpen}
          onClose={() => setCreatePodOpen(false)}
          onCreate={handleCreatePod}
        />

        {/* Member / Self Profile Modal */}
        <ProfileModal
          person={activeProfilePerson}
          isSelf={
            activeProfilePerson?.id === activeSelfId ||
            activeProfilePerson?.id === SELF_ID
          }
          isAuthenticated={isAuthenticated}
          items={activeProfileItems}
          savedCount={savedCount}
          onClose={() => setProfilePersonId(null)}
          onMessageInWarp={openWarpForFriend}
          onOpenSavedFilter={() => {
            setMode('explore');
            setActivePodId(null);
            setSavedOnly(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectItem={focusCanvasItem}
          onResetDemo={handleResetDemo}
          onSignOut={handleSignOut}
          onOpenAuth={() => setAuthModalOpen(true)}
        />

        {/* Cosmic-Glass Firebase Auth Gate (Google + Email/Password + Guest Preview) */}
        <AuthModal
          open={authModalOpen || (authReady && !firebaseUser && !guestMode)}
          onContinueAsGuest={handleContinueAsGuest}
          onClose={guestMode ? () => setAuthModalOpen(false) : undefined}
          onAuthSuccess={(displayName) => {
            setAuthModalOpen(false);
            showToast(`Welcome to AETHER, ${displayName}`);
          }}
        />

        {/* Fullscreen Photo Lightbox */}
        <LightboxModal data={lightbox} onClose={() => setLightbox(null)} />

        {/* Persistent Global Warp Call Overlay & Floating Mini-PiP Capsule */}
        {self && (
          <WarpCallOverlay
            call={activeCall}
            self={self}
            peopleById={peopleById}
            onToggleMinimize={() =>
              setActiveCall((prev) =>
                prev ? { ...prev, minimized: !prev.minimized } : null,
              )
            }
            onEndCall={() => {
              setActiveCall(null);
              showToast('Warp Call ended');
            }}
          />
        )}

        {/* Subtle Floating Toast */}
        <Toast
          message={toast?.message ?? null}
          actionLabel={toast?.actionLabel}
          onAction={() => {
            toast?.onAction?.();
            setToast(null);
          }}
          offsetForDock={showDesktopWarp}
        />
      </div>
    </MotionConfig>
  );
}
