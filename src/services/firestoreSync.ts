import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type {
  AuthorSnapshot,
  CanvasItem,
  CommentEntry,
  HangoutSpot,
  PodPoll,
  PodSpace,
  RadarPerson,
  WarpMessage,
} from '../types/aether';

export type FirestoreOp = 'get' | 'list' | 'create' | 'update' | 'delete';

export interface FirestoreSyncError {
  code: string;
  message: string;
  operation: FirestoreOp;
  path: string;
  isPermissionDenied: boolean;
}

/** Recursively strip undefined fields because Firestore rejects undefined values. */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function reportFirestoreError(
  error: unknown,
  operation: FirestoreOp,
  path: string,
): FirestoreSyncError {
  const errObj = error as { code?: string; message?: string };
  const code = errObj?.code ?? 'unknown';
  const rawMessage = errObj?.message ?? String(error);
  const isPermissionDenied =
    code === 'permission-denied' ||
    rawMessage.toLowerCase().includes('missing or insufficient permissions');

  const diagnostic = {
    code,
    error: rawMessage,
    operation,
    path,
    uid: auth.currentUser?.uid ?? null,
    email: auth.currentUser?.email ?? null,
  };
  console.warn('[AETHER Firestore]', JSON.stringify(diagnostic));

  return {
    code,
    message: isPermissionDenied
      ? 'Cloud sync blocked by Firestore security rules for aether-social-2. Working locally until rules allow signed-in access.'
      : rawMessage,
    operation,
    path,
    isPermissionDenied,
  };
}

export function toAuthorSnapshot(person: RadarPerson): AuthorSnapshot {
  return stripUndefined({
    id: person.id,
    name: person.name,
    handle: person.handle,
    avatarUrl: person.avatarUrl,
    ringTone: person.ringTone,
    role: person.role,
    city: person.city,
  });
}

/* -------------------------------------------------------------------------- */
/*  USERS COLLECTION                                                          */
/* -------------------------------------------------------------------------- */

export async function upsertUserProfile(person: RadarPerson): Promise<void> {
  const path = `users/${person.id}`;
  try {
    await setDoc(
      doc(db, 'users', person.id),
      stripUndefined({
        id: person.id,
        name: person.name,
        handle: person.handle,
        email: person.email,
        avatarUrl: person.avatarUrl,
        role: person.role,
        city: person.city,
        bio: person.bio,
        ringTone: person.ringTone,
        statusLabel: person.statusLabel,
        statusDetail: person.statusDetail,
        statusIcon: person.statusIcon,
        isLiveAudio: Boolean(person.isLiveAudio),
        updatedAt: Date.now(),
      }),
      { merge: true },
    );
  } catch (err) {
    reportFirestoreError(err, 'update', path);
  }
}

/* -------------------------------------------------------------------------- */
/*  POSTS COLLECTION (Thoughts, Photos, Video Loops, Polls, Time-Capsules)    */
/* -------------------------------------------------------------------------- */

interface StoredPostDoc extends Omit<CanvasItem, 'sparkedByMe' | 'saved'> {
  sparkedByUids?: string[];
  savedByUids?: string[];
  pollVotesByUid?: Record<string, string>;
}

function hydratePostDoc(raw: StoredPostDoc, uid: string): CanvasItem {
  const sparkedByUids = Array.isArray(raw.sparkedByUids) ? raw.sparkedByUids : [];
  const savedByUids = Array.isArray(raw.savedByUids) ? raw.savedByUids : [];
  const pollVotesByUid =
    raw.pollVotesByUid && typeof raw.pollVotesByUid === 'object'
      ? raw.pollVotesByUid
      : {};

  const comments: CommentEntry[] = Array.isArray(raw.comments)
    ? raw.comments.map((cm) => {
        const cmUids = Array.isArray(cm.sparkedByUids) ? cm.sparkedByUids : [];
        return {
          ...cm,
          sparkedByUids: cmUids,
          sparkedByMe: cmUids.includes(uid),
        };
      })
    : [];

  let poll: PodPoll | undefined = raw.poll;
  if (poll) {
    poll = {
      ...poll,
      votedOptionId: pollVotesByUid[uid] ?? undefined,
    };
  }

  return {
    ...raw,
    sparks: typeof raw.sparks === 'number' ? raw.sparks : 0,
    sparkedByUids,
    sparkedByMe: sparkedByUids.includes(uid),
    saved: savedByUids.includes(uid),
    beams: typeof raw.beams === 'number' ? raw.beams : 0,
    comments,
    poll,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
  };
}

export function subscribePosts(
  uid: string,
  onData: (posts: CanvasItem[], pollVotesMap: Record<string, Record<string, string>>, savedMap: Record<string, string[]>) => void,
  onError: (err: FirestoreSyncError) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'posts'),
    orderBy('createdAt', 'desc'),
    limit(60),
  );
  return onSnapshot(
    q,
    (snap) => {
      const pollVotesMap: Record<string, Record<string, string>> = {};
      const savedMap: Record<string, string[]> = {};
      const list: CanvasItem[] = snap.docs.map((d) => {
        const raw = { ...(d.data() as StoredPostDoc), id: d.id };
        if (raw.pollVotesByUid && typeof raw.pollVotesByUid === 'object') {
          pollVotesMap[d.id] = raw.pollVotesByUid;
        }
        if (Array.isArray(raw.savedByUids)) {
          savedMap[d.id] = raw.savedByUids;
        }
        return hydratePostDoc(raw, uid);
      });
      onData(list, pollVotesMap, savedMap);
    },
    (err) => {
      onError(reportFirestoreError(err, 'list', 'posts'));
    },
  );
}

export async function savePostDoc(
  item: CanvasItem,
  author: RadarPerson,
  uid: string,
  existingSavedUids: string[] = [],
  existingPollVotes: Record<string, string> = {},
): Promise<void> {
  const path = `posts/${item.id}`;
  const sparkedByUids = Array.isArray(item.sparkedByUids)
    ? item.sparkedByUids
    : item.sparkedByMe
      ? [uid]
      : [];

  const savedSet = new Set(existingSavedUids);
  if (item.saved) savedSet.add(uid);
  else savedSet.delete(uid);

  const nextPollVotes = { ...existingPollVotes };
  if (item.poll?.votedOptionId) {
    nextPollVotes[uid] = item.poll.votedOptionId;
  }

  const sanitizedComments = item.comments.map((cm) => {
    const cmUids = Array.isArray(cm.sparkedByUids)
      ? cm.sparkedByUids
      : cm.sparkedByMe
        ? [uid]
        : [];
    const { sparkedByMe: _omit, ...rest } = cm;
    return { ...rest, sparkedByUids: cmUids };
  });

  const { sparkedByMe: _s, saved: _sv, poll, ...restItem } = item;
  const payload = stripUndefined({
    ...restItem,
    authorSnapshot: item.authorSnapshot ?? toAuthorSnapshot(author),
    sparkedByUids,
    savedByUids: Array.from(savedSet),
    comments: sanitizedComments,
    poll: poll
      ? {
          question: poll.question,
          options: poll.options,
          closesLabel: poll.closesLabel,
        }
      : undefined,
    pollVotesByUid: poll ? nextPollVotes : undefined,
    updatedAt: Date.now(),
  });

  try {
    await setDoc(doc(db, 'posts', item.id), payload, { merge: true });
  } catch (err) {
    throw reportFirestoreError(err, 'update', path);
  }
}

export async function deletePostDoc(itemId: string): Promise<void> {
  const path = `posts/${itemId}`;
  try {
    await deleteDoc(doc(db, 'posts', itemId));
  } catch (err) {
    throw reportFirestoreError(err, 'delete', path);
  }
}

export async function unlockPostCapsuleDoc(itemId: string): Promise<void> {
  const path = `posts/${itemId}`;
  try {
    await setDoc(
      doc(db, 'posts', itemId),
      { capsuleUnlocked: true, updatedAt: Date.now() },
      { merge: true },
    );
  } catch (err) {
    reportFirestoreError(err, 'update', path);
  }
}

/* -------------------------------------------------------------------------- */
/*  MESSAGES COLLECTION (Warp Chat real-time sync)                            */
/* -------------------------------------------------------------------------- */

interface StoredWarpMessageDoc {
  id: string;
  ownerUid: string;
  friendId: string;
  senderId: string;
  senderName?: string;
  type: 'text' | 'audio' | 'beam';
  text?: string;
  durationSec?: number;
  bars?: number[];
  label?: string;
  beam?: Extract<WarpMessage, { type: 'beam' }>['beam'];
  note?: string;
  reaction?: string;
  createdAt: number;
}

export function subscribeMessages(
  uid: string,
  onData: (grouped: Record<string, WarpMessage[]>) => void,
  onError: (err: FirestoreSyncError) => void,
): Unsubscribe {
  // Single-field where clause (no composite index required in Firestore)
  const q = query(
    collection(db, 'messages'),
    where('ownerUid', '==', uid),
    limit(200),
  );
  return onSnapshot(
    q,
    (snap) => {
      const grouped: Record<string, WarpMessage[]> = {};
      const rows = snap.docs
        .map((d) => ({ ...(d.data() as StoredWarpMessageDoc), id: d.id }))
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

      for (const row of rows) {
        if (!row.friendId) continue;
        let msg: WarpMessage;
        if (row.type === 'audio') {
          msg = {
            id: row.id,
            senderId: row.senderId,
            type: 'audio',
            durationSec: row.durationSec ?? 6,
            bars: Array.isArray(row.bars) ? row.bars : [40, 65, 50, 80, 45],
            label: row.label,
            createdAt: row.createdAt || Date.now(),
          };
        } else if (row.type === 'beam' && row.beam) {
          msg = {
            id: row.id,
            senderId: row.senderId,
            type: 'beam',
            beam: row.beam,
            note: row.note,
            reaction: row.reaction,
            createdAt: row.createdAt || Date.now(),
          };
        } else {
          msg = {
            id: row.id,
            senderId: row.senderId,
            type: 'text',
            text: row.text ?? '',
            createdAt: row.createdAt || Date.now(),
          };
        }
        if (!grouped[row.friendId]) grouped[row.friendId] = [];
        grouped[row.friendId].push(msg);
      }

      onData(grouped);
    },
    (err) => {
      onError(reportFirestoreError(err, 'list', 'messages'));
    },
  );
}

export async function saveWarpMessageDoc(
  ownerUid: string,
  friendId: string,
  msg: WarpMessage,
  senderName?: string,
): Promise<void> {
  const path = `messages/${msg.id}`;
  try {
    await setDoc(
      doc(db, 'messages', msg.id),
      stripUndefined({
        ...msg,
        ownerUid,
        friendId,
        senderName,
      }),
    );
  } catch (err) {
    throw reportFirestoreError(err, 'create', path);
  }
}

export async function updateWarpBeamReactionDoc(
  messageId: string,
  reaction: string | undefined,
): Promise<void> {
  const path = `messages/${messageId}`;
  try {
    await updateDoc(doc(db, 'messages', messageId), {
      reaction: reaction ?? null,
    });
  } catch (err) {
    reportFirestoreError(err, 'update', path);
  }
}

/* -------------------------------------------------------------------------- */
/*  PODS COLLECTION (Community Spaces, Group Posts, Polls & Pod Chat)         */
/* -------------------------------------------------------------------------- */

interface StoredPodDoc extends PodSpace {
  ownerUid?: string;
  updatedAt?: number;
}

export function subscribePods(
  onData: (pods: PodSpace[]) => void,
  onError: (err: FirestoreSyncError) => void,
): Unsubscribe {
  const q = query(collection(db, 'pods'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const list: PodSpace[] = snap.docs
        .map((d) => {
          const data = d.data() as StoredPodDoc;
          return {
            ...data,
            id: d.id,
            posts: Array.isArray(data.posts) ? data.posts : [],
            messages: Array.isArray(data.messages) ? data.messages : [],
            voiceMembers: Array.isArray(data.voiceMembers) ? data.voiceMembers : [],
          };
        })
        .sort((a, b) => ((b as StoredPodDoc).updatedAt ?? 0) - ((a as StoredPodDoc).updatedAt ?? 0));
      onData(list);
    },
    (err) => {
      onError(reportFirestoreError(err, 'list', 'pods'));
    },
  );
}

export async function savePodDoc(pod: PodSpace, ownerUid: string): Promise<void> {
  const path = `pods/${pod.id}`;
  try {
    await setDoc(
      doc(db, 'pods', pod.id),
      stripUndefined({
        ...pod,
        ownerUid,
        updatedAt: Date.now(),
      }),
      { merge: true },
    );
  } catch (err) {
    throw reportFirestoreError(err, 'update', path);
  }
}

/* -------------------------------------------------------------------------- */
/*  HANGOUT_PLANS COLLECTION (Dhaka Radar collaborative spots & live votes)   */
/* -------------------------------------------------------------------------- */

const ACTIVE_PLAN_DOC_ID = 'dhaka-tonight';

interface StoredHangoutPlanDoc {
  title: string;
  spots: Omit<HangoutSpot, 'votedByMe'>[];
  votesBySpotAndUid?: Record<string, string[]>;
  updatedAt: number;
  updatedByUid?: string;
}

export function subscribeHangoutPlan(
  uid: string,
  onData: (plan: {
    title: string;
    spots: HangoutSpot[];
    votesBySpotAndUid: Record<string, string[]>;
  } | null) => void,
  onError: (err: FirestoreSyncError) => void,
): Unsubscribe {
  const ref = doc(db, 'hangout_plans', ACTIVE_PLAN_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as StoredHangoutPlanDoc;
      const votesMap =
        data.votesBySpotAndUid && typeof data.votesBySpotAndUid === 'object'
          ? data.votesBySpotAndUid
          : {};
      const spots: HangoutSpot[] = Array.isArray(data.spots)
        ? data.spots.map((s) => {
            const voters = Array.isArray(votesMap[s.id]) ? votesMap[s.id] : [];
            return {
              ...s,
              votedByMe: voters.includes(uid),
            };
          })
        : [];
      onData({
        title: data.title || "Tonight's Dhaka Hangout · 9:30 PM",
        spots,
        votesBySpotAndUid: votesMap,
      });
    },
    (err) => {
      onError(reportFirestoreError(err, 'get', `hangout_plans/${ACTIVE_PLAN_DOC_ID}`));
    },
  );
}

export async function saveHangoutPlanDoc(
  title: string,
  spots: HangoutSpot[],
  uid: string,
  votesBySpotAndUid: Record<string, string[]>,
): Promise<void> {
  const path = `hangout_plans/${ACTIVE_PLAN_DOC_ID}`;
  const cleanSpots = spots.map(({ votedByMe: _omit, ...rest }) => rest);
  try {
    await setDoc(
      doc(db, 'hangout_plans', ACTIVE_PLAN_DOC_ID),
      stripUndefined({
        title,
        spots: cleanSpots,
        votesBySpotAndUid,
        updatedAt: Date.now(),
        updatedByUid: uid,
      }),
      { merge: true },
    );
  } catch (err) {
    throw reportFirestoreError(err, 'update', path);
  }
}
