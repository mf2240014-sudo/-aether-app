import type {
  PodCategory,
  PodSpace,
  RadarPerson,
  SoundscapeKind,
} from '../types/aether';
import { SELF_ID } from './aetherData';

/** Additional community member profiles used inside Pods so group spaces feel distinct */
export const POD_COMMUNITY_MEMBERS: Record<string, RadarPerson> = {
  'tariq-rahman': {
    id: 'tariq-rahman',
    name: 'Tariq Rahman',
    handle: 'tariqr',
    role: 'Pod Host · Photographer',
    city: 'Dhaka',
    bio: 'Rooftop cha organizer, monsoon street photographer, and late-night cassette collector.',
    ringTone: 'amber',
    statusLabel: 'At Rooftop Cafe',
    statusDetail: 'Dhanmondi · Post-rain breeze',
    statusIcon: 'coffee',
    isOnline: true,
    since: '18m',
  },
  'nadia-karim': {
    id: 'nadia-karim',
    name: 'Nadia Karim',
    handle: 'nkarim',
    role: 'Acoustic Guitarist',
    city: 'Dhaka',
    bio: 'Midnight rooftop chords, indie Bangla acoustics, and rainy balcony sketches.',
    ringTone: 'emerald',
    statusLabel: 'In Voice Lounge',
    statusDetail: 'Warming up acoustic set',
    statusIcon: 'headphones',
    isLiveAudio: true,
    isOnline: true,
    since: '7m',
  },
  'arif-chowdhury': {
    id: 'arif-chowdhury',
    name: 'Arif Chowdhury',
    handle: 'arifc',
    role: 'Systems Engineer',
    city: 'Dhaka',
    bio: 'Building fast local-first developer tools and hunting the best late-night malai cha.',
    ringTone: 'teal',
    statusLabel: 'Night Coding',
    statusDetail: 'Rust audio router',
    statusIcon: 'moon',
    isOnline: true,
    since: '34m',
  },
  'elena-vargas': {
    id: 'elena-vargas',
    name: 'Elena Vargas',
    handle: 'evargas',
    role: 'ML Research Engineer',
    city: 'Austin',
    bio: 'Compact on-device vision models, calm software interfaces, and espresso dialing.',
    ringTone: 'sky',
    statusLabel: 'Shipping Demo',
    statusDetail: 'Eval suite running',
    statusIcon: 'compass',
    isOnline: true,
    since: '11m',
  },
};

export const POD_CATEGORIES: PodCategory[] = [
  'City & Culture',
  'Technology',
  'Music & Audio',
  'Design & Film',
  'Craft',
];

export const POD_COVER_PRESETS: {
  label: string;
  url: string;
  alt: string;
  soundscape: SoundscapeKind;
  cropEdge?: boolean;
}[] = [
  {
    label: 'Dhaka Rooftop',
    url: '/src/assets/images/pod_dhaka_night_1796742887009.jpg',
    alt: 'Midnight rooftop tea cafe overlooking glowing emerald and amber city lights in Dhaka',
    soundscape: 'rain',
  },
  {
    label: 'Builders Loft',
    url: '/src/assets/images/pod_tech_builders_1796742889746.jpg',
    alt: 'Dark glass late-night design and engineering studio lit by a warm brass lamp',
    soundscape: 'cafe',
  },
  {
    label: 'Vinyl Lounge',
    url: '/src/assets/images/pod_indie_music_1796742891193.jpg',
    alt: 'Intimate underground vinyl listening bar with walnut shelves and glowing tube amplifiers',
    soundscape: 'synth',
  },
  {
    label: 'Glass Atrium',
    url: '/src/assets/images/post_architecture_glass_1796740422961.jpg',
    alt: 'Minimalist concrete and glass courtyard with diagonal amber sunlight and ferns',
    soundscape: 'coast',
  },
  {
    label: 'Coastal Dusk',
    url: '/src/assets/images/profile_cover_coastal_1796739455323.jpg',
    alt: 'Moody twilight ocean horizon over dark rocky coastline',
    soundscape: 'coast',
  },
  {
    label: 'Ceramic Studio',
    url: '/src/assets/images/post_ceramic_studio_1796739452596.jpg',
    alt: 'Handmade matte stoneware vessels drying on warm wooden studio shelves',
    soundscape: 'cafe',
  },
  {
    label: 'Rainy Bookshop',
    url: '/src/assets/images/post_city_evening_1796739454072.jpg',
    alt: 'Warm brick neighborhood bookstore glowing after evening rain',
    soundscape: 'rain',
    cropEdge: true,
  },
];

const MIN = 60 * 1000;
const HR = 60 * MIN;
const NOW = Date.now();

export const INITIAL_PODS: PodSpace[] = [
  {
    id: 'pod-dhaka-night-owls',
    name: 'Dhaka Night Owls',
    tagline: 'Midnight cha runs, monsoon reflections & rooftop acoustics',
    description:
      'A calm late-night gathering for Dhaka photographers, coders, musicians, and insomniacs sharing post-rain frames, quiet tea spots, and open voice hangouts past 11 PM.',
    category: 'City & Culture',
    locationScope: 'Dhaka · Global',
    tone: 'amber',
    coverUrl: '/src/assets/images/pod_dhaka_night_1796742887009.jpg',
    coverAlt:
      'Steaming clay cup of cha beside glowing amber lanterns on a Dhaka rooftop overlooking wet city lights',
    soundscape: 'rain',
    memberCount: 1284,
    onlineCount: 47,
    joined: true,
    activeLoungeTitle: 'Rooftop Cha & Lo-fi',
    voiceMembers: [
      { personId: 'tariq-rahman', isSpeaking: true, roleLabel: 'Host' },
      { personId: 'nadia-karim', isSpeaking: true, roleLabel: 'Guitar' },
      { personId: 'arif-chowdhury', isSpeaking: false },
      { personId: 'kenji-sato', isSpeaking: false },
    ],
    posts: [
      {
        id: 'pp-dhaka-1',
        authorId: 'tariq-rahman',
        kind: 'announcement',
        isPinned: true,
        title: 'Friday Monsoon Photo Walk · 10:30 PM sharp',
        body: 'Meet outside the old brick entrance near Dhanmondi Lake bridge. Bring a 35mm or phone with night mode — we will wrap up on the south rooftop for clay-cup malai cha around midnight.',
        createdAt: NOW - 2.2 * HR,
        sparks: 94,
        sparkedByMe: true,
      },
      {
        id: 'pp-dhaka-2',
        authorId: 'nadia-karim',
        kind: 'poll',
        title: 'Where should we host Saturday’s acoustic session?',
        body: 'Forecast says clear skies after 9 PM with a cool south breeze. Vote before Friday noon so we can reserve the terrace lamps.',
        poll: {
          question: 'Pick Saturday night’s gathering spot',
          closesLabel: 'Closes in 14h',
          options: [
            { id: 'opt-d1', label: 'Dhanmondi 27 Rooftop Terrace', votes: 58 },
            { id: 'opt-d2', label: 'Old Dhaka Heritage Courtyard', votes: 41 },
            { id: 'opt-d3', label: 'Uttara Lakefront Quiet Pier', votes: 19 },
            { id: 'opt-d4', label: 'Stay in AETHER Voice Lounge', votes: 27 },
          ],
        },
        createdAt: NOW - 48 * MIN,
        sparks: 62,
        sparkedByMe: false,
      },
      {
        id: 'pp-dhaka-3',
        authorId: 'arif-chowdhury',
        kind: 'post',
        title: 'Rain finally cleared over Satmasjid Road',
        body: 'The wet asphalt looks like liquid emerald under the signal lights tonight. Found a corner bookstore still keeping its amber window lit past eleven.',
        mediaUrl: '/src/assets/images/post_city_evening_1796739454072.jpg',
        mediaAlt: 'Glowing amber neighborhood bookstore reflecting onto wet evening pavement',
        cropEdge: true,
        createdAt: NOW - 19 * MIN,
        sparks: 43,
        sparkedByMe: false,
      },
    ],
    messages: [
      {
        id: 'pm-d1',
        senderId: 'tariq-rahman',
        text: 'Welcome in everyone — rain just stopped on the terrace, kettle is on.',
        createdAt: NOW - 18 * MIN,
        reactions: [
          { key: 'heart', count: 6, reactedByMe: true },
          { key: 'flame', count: 3, reactedByMe: false },
        ],
      },
      {
        id: 'pm-d2',
        senderId: 'nadia-karim',
        text: 'Quick balcony soundcheck before I hop off mute in the lounge.',
        createdAt: NOW - 12 * MIN,
        isAudio: true,
        durationSec: 9,
        bars: [22, 48, 72, 60, 88, 76, 52, 68, 92, 64, 46, 78, 84, 58, 42, 70, 62, 48, 36, 54, 40, 28],
        reactions: [{ key: 'headphones', count: 9, reactedByMe: false }],
      },
      {
        id: 'pm-d3',
        senderId: 'kenji-sato',
        text: 'Joining from Tokyo at 3 AM — those emerald traffic reflections feel right at home.',
        createdAt: NOW - 6 * MIN,
        reactions: [{ key: 'zap', count: 5, reactedByMe: false }],
      },
      {
        id: 'pm-d4',
        senderId: 'arif-chowdhury',
        text: 'Voted for Dhanmondi Terrace! Bringing spare lantern batteries.',
        createdAt: NOW - 2 * MIN,
        reactions: [],
      },
    ],
  },
  {
    id: 'pod-tech-ai-builders',
    name: 'Tech & AI Builders',
    tagline: 'Calm software, local models & live weekend demos',
    description:
      'Engineers, designers, and hardware tinkerers shipping thoughtful prototypes without hype. Share benchmarks, UI motion studies, and join live co-working voice sessions.',
    category: 'Technology',
    locationScope: 'Global · Open',
    tone: 'emerald',
    coverUrl: '/src/assets/images/pod_tech_builders_1796742889746.jpg',
    coverAlt: 'Minimalist dark glass engineering loft with warm brass lamp and rotary dial prototype',
    soundscape: 'cafe',
    memberCount: 3940,
    onlineCount: 128,
    joined: true,
    activeLoungeTitle: 'Live Demo Critique',
    voiceMembers: [
      { personId: 'elena-vargas', isSpeaking: true, roleLabel: 'Host' },
      { personId: 'daniel-okafor', isSpeaking: false, roleLabel: 'Shaders' },
      { personId: 'liam-kowalski', isSpeaking: true, roleLabel: 'Hardware' },
      { personId: 'arif-chowdhury', isSpeaking: false },
    ],
    posts: [
      {
        id: 'pp-tech-1',
        authorId: 'elena-vargas',
        kind: 'announcement',
        isPinned: true,
        title: 'Sunday Ship Club #29 — 3-minute live demos',
        body: 'No slide decks allowed. Drop a working link, hardware cam, or local model benchmark in the thread and take the Voice Lounge stage at 18:00 UTC.',
        createdAt: NOW - 5.4 * HR,
        sparks: 176,
        sparkedByMe: false,
      },
      {
        id: 'pp-tech-2',
        authorId: 'daniel-okafor',
        kind: 'poll',
        title: 'Next deep-dive teardown topic?',
        body: 'We are recording a 30-minute interactive workshop next Thursday inside the lounge.',
        poll: {
          question: 'Choose Thursday’s builder session',
          closesLabel: 'Closes in 2d',
          options: [
            { id: 'opt-t1', label: 'Sub-200ms Local Voice Agents', votes: 142 },
            { id: 'opt-t2', label: 'Spatial Glass & WebGPU Shaders', votes: 118 },
            { id: 'opt-t3', label: 'Offline-First Sync Engines', votes: 89 },
          ],
        },
        createdAt: NOW - 1.7 * HR,
        sparks: 88,
        sparkedByMe: true,
      },
      {
        id: 'pp-tech-3',
        authorId: 'liam-kowalski',
        kind: 'post',
        title: 'Machined a weighted haptic dial for scrubbing video loops',
        body: 'Swapped in a magnetic encoder with 256 micro-detents per turn. Pairs over WebHID with zero drivers — opensourcing the STL and firmware tonight.',
        createdAt: NOW - 38 * MIN,
        sparks: 134,
        sparkedByMe: false,
      },
    ],
    messages: [
      {
        id: 'pm-t1',
        senderId: 'elena-vargas',
        text: 'Cut first-token latency down to 110ms on laptop GPU after quantizing the vision bridge.',
        createdAt: NOW - 15 * MIN,
        reactions: [
          { key: 'flame', count: 14, reactedByMe: true },
          { key: 'zap', count: 8, reactedByMe: false },
        ],
      },
      {
        id: 'pm-t2',
        senderId: 'daniel-okafor',
        text: 'Drop the commit diff! Also testing a frosted refraction pass that stays at 120fps.',
        createdAt: NOW - 9 * MIN,
        reactions: [{ key: 'heart', count: 4, reactedByMe: false }],
      },
      {
        id: 'pm-t3',
        senderId: 'liam-kowalski',
        text: 'Hopped on mic if anyone wants to hear the magnetic detent click on the new dial.',
        createdAt: NOW - 4 * MIN,
        reactions: [{ key: 'headphones', count: 6, reactedByMe: false }],
      },
    ],
  },
  {
    id: 'pod-indie-music-club',
    name: 'Indie Music Club',
    tagline: '33 RPM vinyl rooms, tape loops & midnight playlists',
    description:
      'An intimate listening bar in the cloud. Trade deep cuts, sample analog synth sketches, and tune in for full front-to-back album spins with zero algorithm skipping.',
    category: 'Music & Audio',
    locationScope: 'Tokyo · London · Global',
    tone: 'indigo',
    coverUrl: '/src/assets/images/pod_indie_music_1796742891193.jpg',
    coverAlt: 'Underground walnut vinyl listening room with warm glowing vacuum tube amplifier',
    soundscape: 'synth',
    memberCount: 2150,
    onlineCount: 63,
    joined: true,
    activeLoungeTitle: 'Side B Vinyl Listening Bar',
    voiceMembers: [
      { personId: 'daniel-okafor', isSpeaking: true, roleLabel: 'Selector' },
      { personId: 'liam-kowalski', isSpeaking: false, roleLabel: 'Synth' },
      { personId: 'hannah-park', isSpeaking: false },
      { personId: 'nadia-karim', isSpeaking: true },
    ],
    posts: [
      {
        id: 'pp-indie-1',
        authorId: 'daniel-okafor',
        kind: 'announcement',
        isPinned: true,
        title: 'Rule #1: Always finish Side A before commenting',
        body: 'Tonight’s full-album listening party begins at 22:00 local. Grab open-back headphones, enable ambient sound in the Voice Lounge, and drop your liner notes once the needle lifts.',
        createdAt: NOW - 3.6 * HR,
        sparks: 121,
        sparkedByMe: false,
      },
      {
        id: 'pp-indie-2',
        authorId: 'hannah-park',
        kind: 'poll',
        title: 'Vote for tonight’s midnight needle drop',
        body: 'Four records pulled from the walnut shelf — highest vote spins front-to-back.',
        poll: {
          question: 'Which LP opens the midnight set?',
          closesLabel: 'Closes in 3h',
          options: [
            { id: 'opt-m1', label: 'Nujabes · Modal Soul (2005)', votes: 92 },
            { id: 'opt-m2', label: 'Khruangbin · Mordechai', votes: 67 },
            { id: 'opt-m3', label: 'Men I Trust · Untourable Album', votes: 54 },
            { id: 'opt-m4', label: 'Four Tet · Rounds', votes: 49 },
          ],
        },
        createdAt: NOW - 1.1 * HR,
        sparks: 79,
        sparkedByMe: false,
      },
      {
        id: 'pp-indie-3',
        authorId: 'liam-kowalski',
        kind: 'post',
        title: 'Late-night walnut turntable corner',
        body: 'Swapped the cartridge stylus and suddenly the upright bass transients feel three feet closer. Turn off the overhead lights and put on rain ambiance.',
        mediaUrl: '/src/assets/images/post_vinyl_desk_1796740422482.jpg',
        mediaAlt: 'Walnut listening desk with spinning vinyl turntable and warm architectural lamp',
        createdAt: NOW - 29 * MIN,
        sparks: 64,
        sparkedByMe: true,
      },
    ],
    messages: [
      {
        id: 'pm-m1',
        senderId: 'daniel-okafor',
        text: 'Needle just dropped on track 02 — that warm tube glow is doing heavy lifting tonight.',
        createdAt: NOW - 14 * MIN,
        reactions: [{ key: 'headphones', count: 11, reactedByMe: true }],
      },
      {
        id: 'pm-m2',
        senderId: 'liam-kowalski',
        text: 'Recorded 12 seconds of a warm Prophet chord swell to bridge between records.',
        createdAt: NOW - 8 * MIN,
        isAudio: true,
        durationSec: 12,
        bars: [34, 52, 70, 84, 78, 92, 86, 68, 56, 74, 90, 95, 76, 64, 52, 68, 82, 70, 54, 42, 36, 24],
        reactions: [
          { key: 'flame', count: 7, reactedByMe: false },
          { key: 'heart', count: 5, reactedByMe: false },
        ],
      },
      {
        id: 'pm-m3',
        senderId: 'hannah-park',
        text: 'Modal Soul winning the poll as nature intended.',
        createdAt: NOW - 3 * MIN,
        reactions: [{ key: 'zap', count: 4, reactedByMe: false }],
      },
    ],
  },
  {
    id: 'pod-glass-brutalism',
    name: 'Glass & Brutalism',
    tagline: 'Board-formed concrete, living moss & quiet light',
    description:
      'Architects and visual storytellers documenting minimalist courtyards, acoustic sanctuaries, and fleeting diagonal sunlight across raw concrete.',
    category: 'Design & Film',
    locationScope: 'Portland · Kyoto · Global',
    tone: 'sky',
    coverUrl: '/src/assets/images/post_architecture_glass_1796740422961.jpg',
    coverAlt: 'Minimalist concrete and glass courtyard with diagonal amber sunlight and lush emerald ferns',
    soundscape: 'coast',
    memberCount: 892,
    onlineCount: 22,
    joined: false,
    activeLoungeTitle: 'Courtyard Light Critique',
    voiceMembers: [
      { personId: 'claire-beaumont', isSpeaking: true, roleLabel: 'Host' },
      { personId: 'sora-lind', isSpeaking: false },
    ],
    posts: [
      {
        id: 'pp-arch-1',
        authorId: 'claire-beaumont',
        kind: 'announcement',
        isPinned: true,
        title: 'Weekly Frame Prompt: Shadow Geometry at 4 PM',
        body: 'Share one uncropped architectural frame where natural afternoon light cuts cleanly across concrete, stone, or water.',
        createdAt: NOW - 6.5 * HR,
        sparks: 71,
        sparkedByMe: false,
      },
      {
        id: 'pp-arch-2',
        authorId: 'claire-beaumont',
        kind: 'poll',
        title: 'Preferred aspect ratio for our winter zine?',
        body: 'Locking the print layout specs with the risograph shop next Monday.',
        poll: {
          question: 'Pick the winter print format',
          closesLabel: 'Closes in 3d',
          options: [
            { id: 'opt-a1', label: '4:5 Editorial Portrait', votes: 46 },
            { id: 'opt-a2', label: '16:9 Wide Panoramic Monograph', votes: 61 },
            { id: 'opt-a3', label: 'Square 1:1 Archival Book', votes: 29 },
          ],
        },
        createdAt: NOW - 2.1 * HR,
        sparks: 38,
        sparkedByMe: false,
      },
    ],
    messages: [
      {
        id: 'pm-a1',
        senderId: 'claire-beaumont',
        text: 'Join anytime — reviewing courtyard light studies for the winter monograph.',
        createdAt: NOW - 24 * MIN,
        reactions: [{ key: 'heart', count: 5, reactedByMe: false }],
      },
    ],
  },
  {
    id: 'pod-midnight-cinema',
    name: 'Midnight Cinema Lab',
    tagline: '24fps vertical loops, color grading & field mics',
    description:
      'Independent directors, drone pilots, and sound recordists trading raw ambient stems, LUT experiments, and seamless hypnotic Cinema loops.',
    category: 'Design & Film',
    locationScope: 'Reykjavik · Tokyo · Global',
    tone: 'teal',
    coverUrl: '/src/assets/images/profile_cover_coastal_1796739455323.jpg',
    coverAlt: 'Moody twilight coastal horizon over dark basalt ocean cliffs',
    soundscape: 'coast',
    memberCount: 1620,
    onlineCount: 39,
    joined: false,
    activeLoungeTitle: '35mm Grain & LUT Room',
    voiceMembers: [
      { personId: 'sora-lind', isSpeaking: true, roleLabel: 'Host' },
      { personId: 'kenji-sato', isSpeaking: true, roleLabel: 'DP' },
      { personId: 'hannah-park', isSpeaking: false },
    ],
    posts: [
      {
        id: 'pp-cin-1',
        authorId: 'sora-lind',
        kind: 'announcement',
        isPinned: true,
        title: '16-Second Loop Challenge: Weather & Water',
        body: 'Capture one continuous static or slow-drift shot during rain, fog, or coastal dusk. Pair it with real ambient room tone and post to AETHER Cinema.',
        createdAt: NOW - 4.8 * HR,
        sparks: 108,
        sparkedByMe: false,
      },
      {
        id: 'pp-cin-2',
        authorId: 'kenji-sato',
        kind: 'poll',
        title: 'Favorite night pocket field recorder?',
        body: 'Comparing noise floors in quiet rainy alleys.',
        poll: {
          question: 'What is in your night bag?',
          closesLabel: 'Closes in 20h',
          options: [
            { id: 'opt-c1', label: '32-bit Float Clip Mics', votes: 74 },
            { id: 'opt-c2', label: 'Stereo Handheld XY', votes: 52 },
            { id: 'opt-c3', label: 'Binaural Earbud Mics', votes: 33 },
          ],
        },
        createdAt: NOW - 1.5 * HR,
        sparks: 51,
        sparkedByMe: false,
      },
    ],
    messages: [
      {
        id: 'pm-c1',
        senderId: 'sora-lind',
        text: 'Uploaded the raw North Atlantic surf wav stem for anyone scoring reels tonight.',
        createdAt: NOW - 16 * MIN,
        reactions: [
          { key: 'headphones', count: 8, reactedByMe: false },
          { key: 'zap', count: 4, reactedByMe: false },
        ],
      },
    ],
  },
  {
    id: 'pod-slow-craft',
    name: 'Slow Craft Studio',
    tagline: 'Stoneware glazes, handbound journals & tactile desks',
    description:
      'A serene corner for ceramicists, woodworkers, bookbinders, and analog makers sharing work-in-progress shelves, kiln notes, and unhurried Saturday studio hours.',
    category: 'Craft',
    locationScope: 'Pacific NW · Global',
    tone: 'rose',
    coverUrl: '/src/assets/images/post_ceramic_studio_1796739452596.jpg',
    coverAlt: 'Handmade matte stoneware ceramic mugs and bowls on wooden studio shelves',
    soundscape: 'cafe',
    memberCount: 645,
    onlineCount: 18,
    joined: false,
    activeLoungeTitle: 'Saturday Wheel & Tea',
    voiceMembers: [
      { personId: 'tomas-herrera', isSpeaking: true, roleLabel: 'Host' },
      { personId: 'claire-beaumont', isSpeaking: false },
    ],
    posts: [
      {
        id: 'pp-craft-1',
        authorId: 'tomas-herrera',
        kind: 'announcement',
        isPinned: true,
        title: 'Monthly Cup Swap opens next Tuesday',
        body: 'Hand-throw or craft one vessel, add a handwritten postcard from your desk, and get paired with another maker across the globe.',
        createdAt: NOW - 9 * HR,
        sparks: 83,
        sparkedByMe: false,
      },
    ],
    messages: [
      {
        id: 'pm-s1',
        senderId: 'tomas-herrera',
        text: 'Kiln cooled down to 48C — unloading the moss ash mugs in twenty minutes!',
        createdAt: NOW - 31 * MIN,
        reactions: [{ key: 'heart', count: 7, reactedByMe: false }],
      },
    ],
  },
];

export function getPodContextualReply(
  pod: PodSpace,
): { senderId: string; text: string } {
  const candidates = pod.voiceMembers
    .map((m) => m.personId)
    .filter((id) => id !== SELF_ID);
  const senderId =
    candidates[Math.floor(Math.random() * candidates.length)] || 'kenji-sato';

  if (pod.id === 'pod-dhaka-night-owls') {
    const lines = [
      'Save a clay cup of malai cha for me — heading up to the terrace now.',
      'The monsoon haze looks unreal tonight, drop a photo in the feed!',
      'So glad this room is always awake past midnight.',
    ];
    return { senderId, text: lines[Math.floor(Math.random() * lines.length)] };
  }
  if (pod.id === 'pod-tech-ai-builders') {
    const lines = [
      'Clean approach — put yourself on the Sunday Ship Club list so we can see it live.',
      'Agreed, zero latency matters way more than extra settings panels.',
      'Hop into the voice lounge if you want to screen-share that prototype.',
    ];
    return { senderId, text: lines[Math.floor(Math.random() * lines.length)] };
  }
  if (pod.id === 'pod-indie-music-club') {
    const lines = [
      'Queueing that track right after Side B fades out.',
      'That warm analog low-end translates so nicely on headphones.',
      'Instant addition to the midnight club archive.',
    ];
    return { senderId, text: lines[Math.floor(Math.random() * lines.length)] };
  }
  const generic = [
    'Love having that energy in this Pod tonight.',
    'Pinning that thought for our weekend thread!',
    '100% with you — let us keep building on this idea.',
  ];
  return { senderId, text: generic[Math.floor(Math.random() * generic.length)] };
}
