import type {
  ActivityIconKey,
  CanvasItem,
  RadarPerson,
  RingTone,
  SoundscapeKind,
  WarpMessage,
} from '../types/aether';

export const SELF_ID = 'maya-lin';

export const RING_STYLES: Record<
  RingTone,
  {
    conic: string;
    glow: string;
    text: string;
    dot: string;
    avatarBg: string;
    softWash: string;
    borderTint: string;
  }
> = {
  emerald: {
    conic: 'conic-gradient(from 0deg, #10B981, #34D399, rgba(16,185,129,0.18), #059669, #10B981)',
    glow: 'shadow-[0_0_22px_-4px_rgba(16,185,129,0.65)]',
    text: 'text-emerald-400',
    dot: 'bg-emerald-400',
    avatarBg: 'bg-emerald-950/90 text-emerald-200',
    softWash: 'from-emerald-500/[0.11] via-emerald-500/[0.02] to-transparent',
    borderTint: 'border-emerald-400/25',
  },
  amber: {
    conic: 'conic-gradient(from 40deg, #F59E0B, #FCD34D, rgba(245,158,11,0.18), #D97706, #F59E0B)',
    glow: 'shadow-[0_0_22px_-4px_rgba(245,158,11,0.65)]',
    text: 'text-amber-300',
    dot: 'bg-amber-400',
    avatarBg: 'bg-amber-950/90 text-amber-200',
    softWash: 'from-amber-500/[0.11] via-amber-500/[0.02] to-transparent',
    borderTint: 'border-amber-400/25',
  },
  indigo: {
    conic: 'conic-gradient(from 90deg, #818CF8, #A78BFA, rgba(129,140,248,0.18), #6366F1, #818CF8)',
    glow: 'shadow-[0_0_22px_-4px_rgba(129,140,248,0.62)]',
    text: 'text-indigo-300',
    dot: 'bg-indigo-400',
    avatarBg: 'bg-indigo-950/90 text-indigo-200',
    softWash: 'from-indigo-500/[0.11] via-indigo-500/[0.02] to-transparent',
    borderTint: 'border-indigo-400/25',
  },
  sky: {
    conic: 'conic-gradient(from 140deg, #38BDF8, #67E8F9, rgba(56,189,248,0.18), #0EA5E9, #38BDF8)',
    glow: 'shadow-[0_0_22px_-4px_rgba(56,189,248,0.6)]',
    text: 'text-sky-300',
    dot: 'bg-sky-400',
    avatarBg: 'bg-sky-950/90 text-sky-200',
    softWash: 'from-sky-500/[0.1] via-sky-500/[0.02] to-transparent',
    borderTint: 'border-sky-400/25',
  },
  rose: {
    conic: 'conic-gradient(from 200deg, #FB7185, #FDA4AF, rgba(251,113,133,0.18), #E11D48, #FB7185)',
    glow: 'shadow-[0_0_22px_-4px_rgba(251,113,133,0.58)]',
    text: 'text-rose-300',
    dot: 'bg-rose-400',
    avatarBg: 'bg-rose-950/90 text-rose-200',
    softWash: 'from-rose-500/[0.1] via-rose-500/[0.02] to-transparent',
    borderTint: 'border-rose-400/25',
  },
  teal: {
    conic: 'conic-gradient(from 260deg, #2DD4BF, #5EEAD4, rgba(45,212,191,0.18), #0D9488, #2DD4BF)',
    glow: 'shadow-[0_0_22px_-4px_rgba(45,212,191,0.6)]',
    text: 'text-teal-300',
    dot: 'bg-teal-400',
    avatarBg: 'bg-teal-950/90 text-teal-200',
    softWash: 'from-teal-500/[0.1] via-teal-500/[0.02] to-transparent',
    borderTint: 'border-teal-400/25',
  },
};

export const STATUS_PRESETS: {
  label: string;
  detail: string;
  icon: ActivityIconKey;
  tone: RingTone;
  isLiveAudio?: boolean;
}[] = [
  {
    label: 'Listening to Lo-fi',
    detail: 'Midnight Tape · Side B',
    icon: 'headphones',
    tone: 'emerald',
    isLiveAudio: true,
  },
  {
    label: 'At Coffee Shop',
    detail: 'Washed pour-over & sketchbook',
    icon: 'coffee',
    tone: 'amber',
  },
  {
    label: 'Gaming',
    detail: 'Late-night co-op session',
    icon: 'gamepad',
    tone: 'indigo',
  },
  {
    label: 'In the Studio',
    detail: 'Prototyping spatial UI',
    icon: 'palette',
    tone: 'sky',
  },
  {
    label: 'Night Walk',
    detail: 'Rainy street photography',
    icon: 'moon',
    tone: 'teal',
  },
  {
    label: 'Spinning Vinyl',
    detail: 'Bill Evans Trio · 33 RPM',
    icon: 'disc',
    tone: 'rose',
    isLiveAudio: true,
  },
];

export const PHOTO_PRESETS = [
  {
    label: 'Glass Atrium',
    url: '/src/assets/images/post_architecture_glass_1796740422961.jpg',
    alt: 'Concrete and glass atrium bathed in diagonal amber light and lush emerald ferns',
  },
  {
    label: 'Vinyl Desk',
    url: '/src/assets/images/post_vinyl_desk_1796740422482.jpg',
    alt: 'Walnut creative desk with amber architectural lamp and matte black turntable',
  },
  {
    label: 'Alpine Ridge',
    url: '/src/assets/images/post_mountain_trail_1796739453091.jpg',
    alt: 'Pacific Northwest ridge trail winding toward sunlit misty mountain peaks',
  },
  {
    label: 'Pour-Over Cafe',
    url: '/src/assets/images/post_coffee_morning_1796739451037.jpg',
    alt: 'Ceramic pour-over coffee carafe and flaky croissant by a sunlit window',
  },
  {
    label: 'Stoneware Studio',
    url: '/src/assets/images/post_ceramic_studio_1796739452596.jpg',
    alt: 'Handmade matte stoneware mugs and bowls on warm wood shelves',
  },
  {
    label: 'Bookshop Rain',
    url: '/src/assets/images/post_city_evening_1796739454072.jpg',
    alt: 'Neighborhood brick bookstore glowing warm amber after rain',
    cropEdge: true,
  },
] as const;

export const VIDEO_PRESETS: {
  label: string;
  url: string;
  alt: string;
  soundscape: SoundscapeKind;
  audioLabel: string;
  durationSec: number;
}[] = [
  {
    label: 'Tokyo Rain Alley',
    url: '/src/assets/images/reel_tokyo_rain_1796741820139.jpg',
    alt: 'Midnight rain-slicked Tokyo side alley with warm amber lantern glow',
    soundscape: 'rain',
    audioLabel: 'Shinjuku Rain · Field Rec',
    durationSec: 18,
  },
  {
    label: 'Basalt Sea Cliffs',
    url: '/src/assets/images/reel_ocean_cliff_1796741821071.jpg',
    alt: 'Aerial twilight waves breaking against volcanic basalt sea cliffs',
    soundscape: 'coast',
    audioLabel: 'North Atlantic Swell · Tape',
    durationSec: 16,
  },
  {
    label: 'Prism Analog Synth',
    url: '/src/assets/images/reel_prism_synth_1796741821633.jpg',
    alt: 'Macro glass prism refracting amber and emerald light onto an analog synthesizer',
    soundscape: 'synth',
    audioLabel: 'Prophet Patch 04 · Live',
    durationSec: 14,
  },
];

const MIN = 60 * 1000;
const HR = 60 * MIN;
const NOW = Date.now();

export const INITIAL_RADAR_PEOPLE: RadarPerson[] = [
  {
    id: SELF_ID,
    name: 'Maya Lin',
    handle: 'mayalin',
    role: 'Spatial Designer',
    city: 'Seattle',
    bio: 'Building calm luminous interfaces. Collecting field recordings, rain reflections, and stoneware cups.',
    avatarUrl: '/src/assets/images/avatar_maya_lin_1796739455550.jpg',
    ringTone: 'emerald',
    statusLabel: 'In the Studio',
    statusDetail: 'Designing AETHER layouts',
    statusIcon: 'palette',
    isOnline: true,
    since: '12m',
    isSelf: true,
  },
  {
    id: 'kenji-sato',
    name: 'Kenji Sato',
    handle: 'ksato',
    role: 'Night Cinematographer',
    city: 'Tokyo',
    bio: 'Handheld 35mm rain loops, sodium-vapor alleys, and ambient field recordings after midnight.',
    ringTone: 'emerald',
    statusLabel: 'Listening to Lo-fi',
    statusDetail: 'Nujabes · Luv(sic) Pt. 3',
    statusIcon: 'headphones',
    isLiveAudio: true,
    isOnline: true,
    since: '4m',
  },
  {
    id: 'claire-beaumont',
    name: 'Claire Beaumont',
    handle: 'cbeaumont',
    role: 'Architectural Photographer',
    city: 'Portland',
    bio: 'Concrete shadows, living moss, and quiet five-minute windows of late afternoon light.',
    ringTone: 'amber',
    statusLabel: 'At Coffee Shop',
    statusDetail: 'Heart Roasters · Cortado',
    statusIcon: 'coffee',
    isOnline: true,
    since: '19m',
  },
  {
    id: 'liam-kowalski',
    name: 'Liam Kowalski',
    handle: 'lkowalski',
    role: 'Sound & Hardware Designer',
    city: 'San Francisco',
    bio: 'Analog synthesizers, optical glass, and slow late-night mechanical sketches.',
    ringTone: 'indigo',
    statusLabel: 'Gaming',
    statusDetail: 'Outer Wilds · Echoes',
    statusIcon: 'gamepad',
    isOnline: true,
    since: '31m',
  },
  {
    id: 'sora-lind',
    name: 'Sora Lind',
    handle: 'slind',
    role: 'Documentary Filmmaker',
    city: 'Reykjavik',
    bio: 'Basalt coastlines, analog drone studies, and cold ocean wind captured on cassette.',
    ringTone: 'sky',
    statusLabel: 'Editing Film',
    statusDetail: 'Color grading Reel 07',
    statusIcon: 'film',
    isOnline: true,
    since: '9m',
  },
  {
    id: 'daniel-okafor',
    name: 'Daniel Okafor',
    handle: 'dokafor',
    role: 'Creative Technologist',
    city: 'Seattle',
    bio: 'Real-time shaders, washed Ethiopian pour-overs, and Sunday morning tempo runs.',
    ringTone: 'rose',
    statusLabel: 'Spinning Vinyl',
    statusDetail: 'Khruangbin · Mordechai',
    statusIcon: 'disc',
    isLiveAudio: true,
    isOnline: true,
    since: '27m',
  },
  {
    id: 'tomas-herrera',
    name: 'Tomas Herrera',
    handle: 'therrera',
    role: 'Ceramicist',
    city: 'Bellingham',
    bio: 'Wood-ash glazes, reduction kilns, and quiet Saturday studio hours.',
    ringTone: 'amber',
    statusLabel: 'In the Studio',
    statusDetail: 'Unloading reduction kiln',
    statusIcon: 'palette',
    isOnline: true,
    since: '44m',
  },
  {
    id: 'hannah-park',
    name: 'Hannah Park',
    handle: 'hpark',
    role: 'Essayist & Editor',
    city: 'Vancouver',
    bio: 'Collecting rainy-night bookshop receipts and short notes about attention.',
    ringTone: 'teal',
    statusLabel: 'Night Walk',
    statusDetail: 'Gastown · Post-rain mist',
    statusIcon: 'moon',
    isOnline: true,
    since: '15m',
  },
];

export const INITIAL_CANVAS_ITEMS: CanvasItem[] = [
  {
    id: 'vid-tokyo',
    kind: 'video',
    authorId: 'kenji-sato',
    title: '00:42 in Shinjuku after the rain',
    body: 'Lantern warmth meeting wet asphalt two blocks off the main station. Recorded handheld at 24fps with pocket mics.',
    mediaUrl: '/src/assets/images/reel_tokyo_rain_1796741820139.jpg',
    mediaAlt: 'Midnight rain-slicked Tokyo alley with glowing amber lanterns and misty emerald reflections',
    durationSec: 18,
    driftVariant: 'a',
    soundscape: 'rain',
    audioLabel: 'Shinjuku Rain · Field Rec',
    vibeLabel: 'Night Loop',
    vibeTone: 'emerald',
    location: 'Tokyo',
    createdAt: NOW - 16 * MIN,
    sparks: 342,
    sparkedByMe: false,
    beams: 41,
    saved: true,
    comments: [
      {
        id: 'cm-1',
        authorId: 'claire-beaumont',
        text: 'The split between lantern amber and green neon on the wet cobblestone is unreal.',
        createdAt: NOW - 10 * MIN,
        sparks: 14,
        sparkedByMe: true,
      },
      {
        id: 'cm-2',
        authorId: 'liam-kowalski',
        text: 'Need the raw ambient rain track for a synth pad sample.',
        createdAt: NOW - 5 * MIN,
        sparks: 7,
        sparkedByMe: false,
      },
    ],
  },
  {
    id: 'photo-atrium',
    kind: 'photo',
    authorId: 'claire-beaumont',
    title: 'Five minutes of diagonal sun',
    body: 'Caught the fern courtyard just before lock-up. When raw board-formed concrete meets wet moss and low autumn light, the whole building drops ten decibels.',
    mediaUrl: '/src/assets/images/post_architecture_glass_1796740422961.jpg',
    mediaAlt: 'Minimalist concrete and glass architectural courtyard with afternoon amber sunbeams and indoor emerald ferns',
    vibeLabel: 'Golden Hour',
    vibeTone: 'amber',
    location: 'Portland',
    createdAt: NOW - 48 * MIN,
    sparks: 218,
    sparkedByMe: true,
    beams: 29,
    saved: true,
    comments: [
      {
        id: 'cm-3',
        authorId: 'daniel-okafor',
        text: 'That water mirror reflection looks like a calm sci-fi film set.',
        createdAt: NOW - 31 * MIN,
        sparks: 9,
        sparkedByMe: false,
      },
    ],
  },
  {
    id: 'thought-attention',
    kind: 'thought',
    authorId: 'hannah-park',
    title: 'The best interfaces feel like quiet rooms',
    body: 'Not everything needs a feed ticker, a red notification badge, or a ten-second race for attention. Sometimes the most futuristic thing software can do is slow your breathing down by twenty percent.',
    vibeLabel: 'Pure Thought',
    vibeTone: 'teal',
    location: 'Vancouver',
    createdAt: NOW - 1.4 * HR,
    sparks: 187,
    sparkedByMe: false,
    beams: 36,
    saved: false,
    comments: [
      {
        id: 'cm-4',
        authorId: 'maya-lin',
        text: 'Pinning this sentence beside my desk all month.',
        createdAt: NOW - 58 * MIN,
        sparks: 12,
        sparkedByMe: false,
      },
    ],
  },
  {
    id: 'photo-vinyl',
    kind: 'photo',
    authorId: 'daniel-okafor',
    title: 'Flipping a record is the best focus timer',
    body: 'Twenty-two uninterrupted minutes per side. No browser tabs, just walnut, warm brass light, and rain tapping against the glass.',
    mediaUrl: '/src/assets/images/post_vinyl_desk_1796740422482.jpg',
    mediaAlt: 'Minimalist walnut creative desk with amber lamp, matte charcoal turntable spinning vinyl, and rainy window',
    vibeLabel: 'Deep Focus',
    vibeTone: 'rose',
    location: 'Seattle',
    createdAt: NOW - 2.6 * HR,
    sparks: 164,
    sparkedByMe: false,
    beams: 18,
    saved: false,
    comments: [
      {
        id: 'cm-5',
        authorId: 'kenji-sato',
        text: 'That desk lighting feels like a warm headphone mix.',
        createdAt: NOW - 2 * HR,
        sparks: 5,
        sparkedByMe: false,
      },
    ],
  },
  {
    id: 'vid-synth',
    kind: 'video',
    authorId: 'liam-kowalski',
    title: 'Refracting sunset through a cutoff filter',
    body: 'Placed an old camera prism on the Prophet panel while testing an ambient pad. Watch how the dust drifts right through the emerald beam.',
    mediaUrl: '/src/assets/images/reel_prism_synth_1796741821633.jpg',
    mediaAlt: 'Macro glass prism refracting amber and emerald light onto a matte black analog synthesizer',
    durationSec: 14,
    driftVariant: 'c',
    soundscape: 'synth',
    audioLabel: 'Prophet Patch 04 · Live',
    vibeLabel: 'Studio Loop',
    vibeTone: 'indigo',
    location: 'San Francisco',
    createdAt: NOW - 3.8 * HR,
    sparks: 291,
    sparkedByMe: true,
    beams: 33,
    saved: true,
    comments: [
      {
        id: 'cm-6',
        authorId: 'sora-lind',
        text: 'Can I score my next coastal short with this exact patch?',
        createdAt: NOW - 3.1 * HR,
        sparks: 16,
        sparkedByMe: true,
      },
    ],
  },
  {
    id: 'thought-craft',
    kind: 'thought',
    authorId: 'maya-lin',
    title: 'Small studio discovery',
    body: 'Sending a 9-second voice note beats writing a four-paragraph message almost every time. You hear the smile, the rain behind them, the pause before the punchline.',
    vibeLabel: 'Signal',
    vibeTone: 'emerald',
    location: 'Seattle',
    createdAt: NOW - 5.1 * HR,
    sparks: 119,
    sparkedByMe: false,
    beams: 15,
    saved: false,
    comments: [],
  },
  {
    id: 'capsule-kyoto-roll',
    kind: 'photo',
    authorId: 'maya-lin',
    title: 'After-rain rooftop film roll',
    body: 'Developed the final 35mm roll from our golden-hour bookshop walk — keeping it sealed until tomorrow morning so everyone in the circle opens it together with their first coffee.',
    mediaUrl: '/src/assets/images/post_city_evening_1796739454072.jpg',
    mediaAlt: 'Neighborhood brick bookstore glowing warm amber after rain',
    cropEdge: true,
    vibeLabel: 'Time Capsule',
    vibeTone: 'amber',
    location: 'Seattle',
    createdAt: NOW - 24 * MIN,
    unlockAt: NOW + 18 * HR + 24 * MIN,
    capsuleHint: 'Sealing our warm amber bookshop roll until tomorrow morning coffee.',
    sparks: 88,
    sparkedByMe: true,
    beams: 12,
    saved: true,
    comments: [
      {
        id: 'cm-cap-1',
        authorId: 'kenji-sato',
        text: 'Setting a reminder for when this vault opens.',
        createdAt: NOW - 11 * MIN,
        sparks: 6,
        sparkedByMe: false,
      },
    ],
  },
  {
    id: 'vid-cliff',
    kind: 'video',
    authorId: 'sora-lind',
    title: 'Last slit of amber over basalt',
    body: 'North Atlantic fog rolled in four minutes after takeoff. One continuous hover watching white foam dissolve into black volcanic stone.',
    mediaUrl: '/src/assets/images/reel_ocean_cliff_1796741821071.jpg',
    mediaAlt: 'Aerial vertical frame of slate-black ocean waves rolling against dark basalt sea cliffs at twilight',
    durationSec: 16,
    driftVariant: 'b',
    soundscape: 'coast',
    audioLabel: 'North Atlantic Swell · Tape',
    vibeLabel: 'Cinema',
    vibeTone: 'sky',
    location: 'Reykjavik',
    createdAt: NOW - 7.5 * HR,
    sparks: 412,
    sparkedByMe: false,
    beams: 52,
    saved: false,
    comments: [
      {
        id: 'cm-7',
        authorId: 'tomas-herrera',
        text: 'Those slate and foam tones are the exact glaze I have been trying to mix all autumn.',
        createdAt: NOW - 6.4 * HR,
        sparks: 19,
        sparkedByMe: false,
      },
    ],
  },
  {
    id: 'photo-trail',
    kind: 'photo',
    authorId: 'claire-beaumont',
    title: 'Above the inversion deck at mile four',
    body: 'Nearly called it off in soaking gray fog. Twenty minutes later the clouds dropped straight into the valley floor.',
    mediaUrl: '/src/assets/images/post_mountain_trail_1796739453091.jpg',
    mediaAlt: 'Scenic alpine ridge trail winding above evergreen forest toward misty sunlit peaks',
    vibeLabel: 'Horizon',
    vibeTone: 'amber',
    location: 'North Cascades',
    createdAt: NOW - 11 * HR,
    sparks: 276,
    sparkedByMe: false,
    beams: 22,
    saved: false,
    comments: [],
  },
  {
    id: 'thought-late',
    kind: 'thought',
    authorId: 'tomas-herrera',
    title: 'Why handmade cups taste better',
    body: 'You can feel the slight ridge where someone hesitated for half a second on the wheel. Perfection has nowhere for your fingers to remember.',
    vibeLabel: 'In the Studio',
    vibeTone: 'amber',
    location: 'Bellingham',
    createdAt: NOW - 15 * HR,
    sparks: 204,
    sparkedByMe: true,
    beams: 27,
    saved: true,
    comments: [
      {
        id: 'cm-8',
        authorId: 'hannah-park',
        text: 'Putting this in the opening epigraph of next month’s issue if you let me.',
        createdAt: NOW - 13 * HR,
        sparks: 11,
        sparkedByMe: false,
      },
    ],
  },
  {
    id: 'photo-ceramics',
    kind: 'photo',
    authorId: 'tomas-herrera',
    title: 'Morning shelf, still warm from the kiln',
    body: 'Speckled wood-ash beside matte moss and raw iron clay. Open studio doors this Saturday from ten to two.',
    mediaUrl: '/src/assets/images/post_ceramic_studio_1796739452596.jpg',
    mediaAlt: 'Handmade matte stoneware ceramic mugs and bowls drying on wooden shelves in a sunlit studio',
    vibeLabel: 'Craft',
    vibeTone: 'emerald',
    location: 'Bellingham',
    createdAt: NOW - 21 * HR,
    sparks: 149,
    sparkedByMe: false,
    beams: 11,
    saved: false,
    comments: [],
  },
];

export const INITIAL_WARP_CHATS: Record<string, WarpMessage[]> = {
  'kenji-sato': [
    {
      id: 'wm-1',
      senderId: 'kenji-sato',
      type: 'text',
      text: 'Just finished the midnight alley walk before the last train. Color grade came out wild.',
      createdAt: NOW - 28 * MIN,
    },
    {
      id: 'wm-2',
      senderId: 'kenji-sato',
      type: 'audio',
      durationSec: 11,
      label: 'Voice note · rain mic',
      bars: [26, 44, 68, 52, 84, 72, 40, 62, 92, 78, 55, 36, 66, 88, 74, 48, 82, 95, 64, 42, 58, 70, 46, 32, 48, 28],
      createdAt: NOW - 22 * MIN,
    },
    {
      id: 'wm-3',
      senderId: SELF_ID,
      type: 'beam',
      note: 'This light matches your reel tone perfectly.',
      reaction: 'Saved',
      beam: {
        itemId: 'photo-atrium',
        kind: 'photo',
        authorName: 'Claire Beaumont',
        title: 'Five minutes of diagonal sun',
        excerpt: 'Caught the fern courtyard just before lock-up.',
        mediaUrl: '/src/assets/images/post_architecture_glass_1796740422961.jpg',
        vibeLabel: 'Golden Hour',
        vibeTone: 'amber',
      },
      createdAt: NOW - 14 * MIN,
    },
    {
      id: 'wm-4',
      senderId: 'kenji-sato',
      type: 'text',
      text: 'Beam me anything else with that emerald + amber bounce — building a moodboard tonight.',
      createdAt: NOW - 9 * MIN,
    },
  ],
  'claire-beaumont': [
    {
      id: 'wm-10',
      senderId: 'claire-beaumont',
      type: 'text',
      text: 'Grabbed the window table at Heart if you are down in Portland next week.',
      createdAt: NOW - 52 * MIN,
    },
    {
      id: 'wm-11',
      senderId: SELF_ID,
      type: 'text',
      text: 'Friday morning train is booked! Bringing the medium format body.',
      createdAt: NOW - 41 * MIN,
    },
    {
      id: 'wm-12',
      senderId: 'claire-beaumont',
      type: 'audio',
      durationSec: 7,
      label: 'Voice note',
      bars: [22, 38, 60, 76, 54, 42, 86, 92, 68, 50, 74, 62, 44, 80, 64, 48, 38, 72, 58, 40, 52, 34, 44, 28, 36, 22],
      createdAt: NOW - 35 * MIN,
    },
  ],
  'liam-kowalski': [
    {
      id: 'wm-20',
      senderId: 'liam-kowalski',
      type: 'text',
      text: 'Just bounced the prism synth loop at 96kHz — want the wav?',
      createdAt: NOW - 2 * HR,
    },
    {
      id: 'wm-21',
      senderId: 'liam-kowalski',
      type: 'audio',
      durationSec: 14,
      label: 'Prophet Patch 04 sketch',
      bars: [32, 56, 70, 82, 74, 88, 62, 48, 78, 94, 86, 68, 54, 72, 90, 80, 60, 44, 68, 84, 76, 58, 42, 52, 36, 24],
      createdAt: NOW - 1.8 * HR,
    },
  ],
  'sora-lind': [
    {
      id: 'wm-30',
      senderId: 'sora-lind',
      type: 'text',
      text: 'The coastal wind nearly took the drone out on take two, haha.',
      createdAt: NOW - 4 * HR,
    },
  ],
  'daniel-okafor': [
    {
      id: 'wm-40',
      senderId: 'daniel-okafor',
      type: 'text',
      text: 'Spinning Khruangbin while debugging a glass blur shader. Peak evening.',
      createdAt: NOW - 1.2 * HR,
    },
  ],
};

export function getContextualReply(
  kind: 'text' | 'audio' | 'beam',
  beamKind?: 'thought' | 'photo' | 'video' | 'poll',
): string {
  if (kind === 'beam') {
    if (beamKind === 'video') {
      const lines = [
        'That loop is hypnotic — the motion timing is spot on.',
        'Instant save. Let me grab headphones and rewatch with sound on.',
        'Whoa, the framing on this clip feels straight out of a midnight film.',
      ];
      return lines[Math.floor(Math.random() * lines.length)];
    }
    if (beamKind === 'photo') {
      const lines = [
        'The light balance in this frame is ridiculous.',
        'Good catch beaming this over — adding it straight to our reference deck.',
        'Love the restraint in the tones here.',
      ];
      return lines[Math.floor(Math.random() * lines.length)];
    }
    return 'Read that twice — honestly needed that reminder tonight.';
  }
  if (kind === 'audio') {
    const lines = [
      'Just listened — love the ambient room tone behind your voice.',
      'Haha heard that! Sending a quick note back once this track finishes.',
      'Got it — 100% in for that plan.',
    ];
    return lines[Math.floor(Math.random() * lines.length)];
  }
  const lines = [
    'On the exact same wavelength tonight.',
    'Say less — drop the link or beam it here whenever you find it.',
    'Love that. Let us catch up properly tomorrow morning.',
    'Right? This whole evening feels unusually calm.',
  ];
  return lines[Math.floor(Math.random() * lines.length)];
}
