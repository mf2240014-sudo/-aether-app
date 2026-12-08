export type AetherMode = 'explore' | 'thoughts' | 'cinema' | 'pods' | 'radar';

export type ContentKind = 'thought' | 'photo' | 'video' | 'poll';

export type RingTone = 'emerald' | 'amber' | 'indigo' | 'sky' | 'rose' | 'teal';

export type SoundscapeKind = 'rain' | 'coast' | 'synth' | 'cafe';

export type ActivityIconKey =
  | 'headphones'
  | 'coffee'
  | 'gamepad'
  | 'palette'
  | 'moon'
  | 'disc'
  | 'compass'
  | 'film';

export interface RadarPerson {
  id: string;
  name: string;
  handle: string;
  role: string;
  city: string;
  bio: string;
  avatarUrl?: string;
  ringTone: RingTone;
  statusLabel: string;
  statusDetail: string;
  statusIcon: ActivityIconKey;
  isLiveAudio?: boolean;
  isOnline: boolean;
  since: string;
  isSelf?: boolean;
  email?: string;
}

export interface AuthorSnapshot {
  id: string;
  name: string;
  handle: string;
  avatarUrl?: string;
  ringTone: RingTone;
  role?: string;
  city?: string;
}

export interface CommentEntry {
  id: string;
  authorId: string;
  authorName?: string;
  authorAvatar?: string;
  text: string;
  createdAt: number;
  sparks: number;
  sparkedByMe: boolean;
  sparkedByUids?: string[];
}

export interface CanvasItem {
  id: string;
  kind: ContentKind;
  authorId: string;
  authorSnapshot?: AuthorSnapshot;
  title?: string;
  body: string;
  mediaUrl?: string;
  mediaAlt?: string;
  cropEdge?: boolean;
  durationSec?: number;
  driftVariant?: 'a' | 'b' | 'c';
  soundscape?: SoundscapeKind;
  audioLabel?: string;
  poll?: PodPoll;
  vibeLabel: string;
  vibeTone: RingTone;
  location?: string;
  createdAt: number;
  sparks: number;
  sparkedByMe: boolean;
  sparkedByUids?: string[];
  comments: CommentEntry[];
  beams: number;
  saved: boolean;
  unlockAt?: number;
  capsuleUnlocked?: boolean;
  capsuleHint?: string;
}

export interface BeamedItemRef {
  itemId: string;
  kind: ContentKind | 'pod' | 'plan';
  authorName: string;
  title?: string;
  excerpt: string;
  mediaUrl?: string;
  cropEdge?: boolean;
  vibeLabel: string;
  vibeTone: RingTone;
  durationSec?: number;
}

export type WarpMessage =
  | {
      id: string;
      senderId: string;
      type: 'text';
      text: string;
      createdAt: number;
    }
  | {
      id: string;
      senderId: string;
      type: 'audio';
      durationSec: number;
      bars: number[];
      label?: string;
      createdAt: number;
    }
  | {
      id: string;
      senderId: string;
      type: 'beam';
      beam: BeamedItemRef;
      note?: string;
      reaction?: string;
      createdAt: number;
    };

export type PodCategory =
  | 'City & Culture'
  | 'Technology'
  | 'Music & Audio'
  | 'Design & Film'
  | 'Craft';

export type PodReactionKey = 'zap' | 'heart' | 'flame' | 'headphones';

export interface PodVoiceMember {
  personId: string;
  isSpeaking: boolean;
  muted?: boolean;
  roleLabel?: string;
}

export interface PodPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface PodPoll {
  question: string;
  options: PodPollOption[];
  votedOptionId?: string;
  closesLabel: string;
}

export interface PodPost {
  id: string;
  authorId: string;
  kind: 'announcement' | 'post' | 'poll';
  isPinned?: boolean;
  title?: string;
  body: string;
  mediaUrl?: string;
  mediaAlt?: string;
  cropEdge?: boolean;
  poll?: PodPoll;
  createdAt: number;
  sparks: number;
  sparkedByMe: boolean;
}

export interface PodChatReaction {
  key: PodReactionKey;
  count: number;
  reactedByMe: boolean;
}

export interface PodChatMessage {
  id: string;
  senderId: string;
  text: string;
  createdAt: number;
  isAudio?: boolean;
  durationSec?: number;
  bars?: number[];
  reactions: PodChatReaction[];
}

export interface PodSpace {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: PodCategory;
  locationScope: string;
  tone: RingTone;
  coverUrl: string;
  coverAlt: string;
  cropEdge?: boolean;
  soundscape: SoundscapeKind;
  memberCount: number;
  onlineCount: number;
  joined: boolean;
  createdByMe?: boolean;
  activeLoungeTitle: string;
  voiceMembers: PodVoiceMember[];
  posts: PodPost[];
  messages: PodChatMessage[];
}

export type DhakaArea =
  | 'All Dhaka'
  | 'Dhanmondi'
  | 'Mohammadpur'
  | 'Gulshan'
  | 'Banani'
  | 'Uttara'
  | 'Mirpur';

export type DhakaNeighborhood = Exclude<DhakaArea, 'All Dhaka'>;

export type SpotFilterCategory =
  | 'All'
  | 'Cafe'
  | 'Restaurant'
  | 'Rooftop'
  | 'Hangout'
  | 'Street Food';

export interface HangoutSpot {
  id: string;
  placeId?: string;
  name: string;
  neighborhood: DhakaNeighborhood;
  address: string;
  category: Exclude<SpotFilterCategory, 'All'> | string;
  lat: number;
  lng: number;
  rating?: number;
  userRatingCount?: number;
  hours?: string;
  priceTier?: '$' | '$$' | '$$$';
  tags?: string[];
  mapUrl?: string;
  suggestedById: string;
  note?: string;
  votes: number;
  votedByMe: boolean;
  source: 'catalog' | 'photon' | 'squad';
}

export interface ActiveCallState {
  id: string;
  mode: 'audio' | 'video';
  source: 'warp' | 'pod';
  title: string;
  subtitle: string;
  tone: RingTone;
  participantIds: string[];
  startedAt: number;
  minimized: boolean;
}
