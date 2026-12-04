export interface GradeBand {
  id: 'k2' | '35';
  label: string;
  title: string;
  description: string;
  weeklyHighlights: string[];
  studioHours: string;
}

export interface StudioProgram {
  id: string;
  category: string;
  categoryTone: 'secondary' | 'primary' | 'tertiary';
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  fallbackIcon: string;
  facultyLead: string;
  roomLocation: string;
  weeklyCadence: string;
  k2Focus: string;
  upperFocus: string;
  materials: string[];
}

export interface CampusEvent {
  id: string;
  eventDateIso: string;
  dateLabel: string;
  title: string;
  timeAndLocation: string;
  description: string;
  audience: string;
  spotsAvailable: number;
}

export const HERO_IMAGE = {
  url: `${import.meta.env.BASE_URL}src/assets/images/hero_classroom_1796354638002.jpg`,
  alt: 'Maplebrook Sample School students painting watercolors and reading together in a sunlit classroom',
};

export const SCHOOL_CONTACT = {
  email: 'admissions@maplebrooksample.edu',
  phone: '(555) 234-8910',
  phoneHref: 'tel:+15552348910',
  address: '420 Maplebrook Lane, Sample City',
  hours: 'Mon–Fri, 8:00 AM – 4:00 PM',
};

export const PRINCIPAL_PROFILE = {
  name: 'Dr. Elena Vance',
  role: 'Principal • Maplebrook Sample School',
  quote:
    '“A joyful elementary school feels like a workshop, a library, and a neighborhood porch all at once.”',
  bio:
    'At Maplebrook Sample School, we know children learn deepest when their hands are busy and their questions lead the lesson. Whether fifth graders are mentoring kindergarten reading buddies or testing solar ovens in the garden, every day is built around curiosity and belonging.',
  imageUrl: `${import.meta.env.BASE_URL}src/assets/images/principal_portrait_1796354639223.jpg`,
  imageAlt: 'Portrait of Dr. Elena Vance, Principal at Maplebrook Sample School',
};

export const KEY_RATIOS = [
  { value: '14:1', label: 'Student-Teacher Ratio' },
  { value: '100%', label: 'Daily Arts & Music' },
  { value: '18', label: 'Average Class Size' },
] as const;

export const GRADE_BANDS: GradeBand[] = [
  {
    id: 'k2',
    label: 'Grades K–2',
    title: 'Early Inquiry & Bilingual Storytime',
    description:
      'Foundational literacy, tactile math manipulatives, daily ceramics, and guided outdoor discovery in our courtyard garden.',
    weeklyHighlights: [
      'Morning bilingual read-aloud circles (English & Spanish)',
      'Daily tactile clay & studio work for fine-motor fluency',
      'Courtyard ecology journals and seasonal plant care',
    ],
    studioHours: '45 min daily arts + 60 min inquiry math',
  },
  {
    id: '35',
    label: 'Grades 3–5',
    title: 'Upper Studio & Research Projects',
    description:
      'Collaborative math modeling, ensemble music, printmaking, and student-led ecology experiments along the neighborhood garden.',
    weeklyHighlights: [
      'Small-group mathematical modeling & geometry labs',
      'Woodblock printmaking, wheel throwing, and ensemble strings',
      'Student-designed weather & pollinator field studies',
    ],
    studioHours: '60 min studio craft + 75 min applied math & science',
  },
];

export const STUDIO_PROGRAMS: StudioProgram[] = [
  {
    id: 'ceramics',
    category: 'Arts & Studio',
    categoryTone: 'secondary',
    title: 'Ceramics & Printmaking',
    description:
      'Students work with natural clay, our campus kiln, and woodblock presses to build fine-motor craft and visual storytelling.',
    imageUrl: `${import.meta.env.BASE_URL}src/assets/images/program_ceramics_1796354637949.jpg`,
    imageAlt: 'Elementary students shaping clay bowls in the ceramics studio',
    fallbackIcon: 'palette',
    facultyLead: 'Ms. Clara Morales, Lead Studio Artist',
    roomLocation: 'North Wing Studio 104',
    weeklyCadence: '4 sessions / week',
    k2Focus:
      'Pinch pots, coil vessels, natural earth glazes, and mono-print botanical impressions.',
    upperFocus:
      'Wheel-thrown stoneware, multi-layer linocut editions, and collaborative kiln firing logs.',
    materials: ['Stoneware & terracotta clay', 'Low-fire mineral glazes', 'Birch woodblocks & brayers'],
  },
  {
    id: 'math-lab',
    category: 'Core Inquiry',
    categoryTone: 'primary',
    title: 'Hands-On Math Lab',
    description:
      'Small-group problem solving with geometric tiles, measurement tools, and collaborative logic puzzles tailored to each learner.',
    imageUrl: `${import.meta.env.BASE_URL}src/assets/images/program_math_lab_1796354639489.jpg`,
    imageAlt: 'Wooden geometric math blocks and student graph notebooks on a classroom table',
    fallbackIcon: 'calculate',
    facultyLead: 'Mr. David Chen, K–5 Mathematics Chair',
    roomLocation: 'Commons Lab 202',
    weeklyCadence: 'Daily 60-minute workshops',
    k2Focus:
      'Number sense with base-ten timber blocks, spatial tangrams, and pattern-making.',
    upperFocus:
      'Fraction modeling, architectural scale blueprints, probability games, and peer math talks.',
    materials: ['Cuisenaire & pattern blocks', 'Grid inquiry journals', 'Balance scales & calipers'],
  },
  {
    id: 'garden',
    category: 'Outdoor Science',
    categoryTone: 'tertiary',
    title: 'Neighborhood Garden',
    description:
      'Weekly ecology lessons in our raised courtyard beds where classes track rainfall, study pollinators, and harvest seasonal greens.',
    imageUrl: `${import.meta.env.BASE_URL}src/assets/images/program_garden_1796354637050.jpg`,
    imageAlt: 'Students watering raised wooden garden beds in the schoolyard',
    fallbackIcon: 'yard',
    facultyLead: 'Mx. Jordan Patel, Ecology Educator',
    roomLocation: 'South Courtyard Beds & Greenhouse',
    weeklyCadence: '2 outdoor field labs / week',
    k2Focus:
      'Seed germination, worm composting, sensory herb beds, and daily weather observations.',
    upperFocus:
      'Soil pH testing, rainwater catchment math, pollinator counts, and solar oven engineering.',
    materials: ['12 cedar raised beds', 'Rain gauges & soil probes', 'Native pollinator meadow'],
  },
];

export const CAMPUS_EVENTS: CampusEvent[] = [
  {
    id: 'autumn-showcase',
    eventDateIso: '2026-10-14',
    dateLabel: 'OCT 14',
    title: 'Autumn Art & Science Showcase',
    timeAndLocation: '5:30 PM • Studio & Courtyard',
    description:
      'Walk through student ceramics displays, hands-on math puzzle stations, and autumn harvest tastings in the courtyard.',
    audience: 'Current & Prospective Families',
    spotsAvailable: 18,
  },
  {
    id: 'bilingual-storytime',
    eventDateIso: '2026-10-22',
    dateLabel: 'OCT 22',
    title: 'Bilingual Storytime Morning',
    timeAndLocation: '8:45 AM • Main Library',
    description:
      'Join our K–2 literacy team for an interactive English & Spanish picture-book morning followed by warm cider and Q&A.',
    audience: 'Rising Kindergarten & K–2 Families',
    spotsAvailable: 12,
  },
  {
    id: 'campus-tour',
    eventDateIso: '2026-11-05',
    dateLabel: 'NOV 05',
    title: 'Prospective Family Campus Tour',
    timeAndLocation: '9:30 AM • Welcome Hall',
    description:
      'Visit active K–5 classrooms, tour the ceramics kiln room and courtyard garden, and meet Principal Dr. Elena Vance.',
    audience: 'Prospective K–5 Parents & Guardians',
    spotsAvailable: 9,
  },
];
