const LAKH = 100_000;
const CRORE = 10_000_000;

const CITIES = [
  'Karachi',
  'Hyderabad',
  'Islamabad',
  'Lahore',
  'Rawalpindi',
] as const;

const PROPERTY_TYPES = [
  'Bungalow',
  'Apartment',
  'Penthouse',
  'Duplex',
  'Studio Apartment',
  'Shop',
  'Office',
  'Portion',
  'Farmhouse',
  'Building',
  'Plot',
] as const;

const DEFAULT_BUDGET = {
  buy: 50_000_000,
  rent: 150_000,
} as const;

const PURPOSE_PATTERNS: Array<{ purpose: 'buy' | 'rent'; pattern: RegExp }> = [
  {
    purpose: 'rent',
    pattern:
      /\b(rent|rental|lease|kiraya|kiraye|for\s+rent|to\s+rent|monthly)\b/i,
  },
  {
    purpose: 'buy',
    pattern:
      /\b(buy|purchase|sale|sell|own|investment|for\s+sale|to\s+buy|kharid|booking|book)\b/i,
  },
];

const TYPE_ALIASES: Array<{ type: (typeof PROPERTY_TYPES)[number]; pattern: RegExp }> =
  [
    {
      type: 'Studio Apartment',
      pattern: /\b(studio\s+apartment|studio\s+flat|studio)\b/i,
    },
    { type: 'Penthouse', pattern: /\bpenthouse\b/i },
    { type: 'Duplex', pattern: /\bduplex\b/i },
    { type: 'Farmhouse', pattern: /\b(farm\s*house|farmhouse)\b/i },
    {
      type: 'Apartment',
      pattern: /\b(flat|apartment|appart?ment|appartment)\b/i,
    },
    {
      type: 'Bungalow',
      pattern: /\b(house|home|villa|bangla|bungalow|ghar|makan|makaan)\b/i,
    },
    { type: 'Shop', pattern: /\b(shop|store|dukaan)\b/i },
    { type: 'Office', pattern: /\b(office|workspace)\b/i },
    { type: 'Portion', pattern: /\bportion\b/i },
    { type: 'Building', pattern: /\b(building|plaza)\b/i },
    {
      type: 'Plot',
      pattern:
        /\b(residential\s+plot|commercial\s+plot|plot\s+residential|plot\s+commercial|plots?|zameen|land)\b/i,
    },
  ];

const AREA_HINTS = [
  'north nazimabad',
  'model town',
  'sohrab goth',
  'bahria town',
  'free zone',
  'crescent bay',
  'gulshan',
  'gulberg',
  'clifton',
  'defence',
  'bahria',
  'johar',
  'emaar',
  'dha',
  'f-11',
  'f-10',
  'f-8',
  'f-7',
  'f-6',
  'g-11',
  'i-8',
];

const FILLER_WORDS =
  /\b(?:mein|main|mai|me|mn|m|in|for|the|a|an|of|and|or|with|near|paas|ke|ki|ka|ko|se|pe|par|per|ho|hai|hain|he|tha|thi|ye|yeh|woh|wo|bhi|to|toh|aur|ya|jo|kya|kyu|kyun|ab|phir|phr|bas|sirf|wala|wali|wale|ilaqe|ilaqa|area|ander|under|below|upto|within|tak|mil|mile|jaye|jayega|jayein|agar|please|chahiye|chaiye|mujhe|mujh|chahye|dikhao|dikha|do|koi|acha|achha|best|nice|good|project|booking|budget|max|around|about)\b/gi;

const MONEY_CHUNK =
  /\b(?:under|below|upto|up\s+to|max|budget|within|se\s+kam|tak|ke)?\s*[\d.,]+\s*(?:crore|cr|lac|lakh|lacs|lakhs|k)?(?:\s*(?:ke|ki|ka))?(?:\s*(?:ander|under|tak|below))?\b/gi;

export type AskUnderstood = {
  purpose: 'buy' | 'rent';
  city: string;
  area: string;
  propertyType: string;
  budget: number;
  beds: number | null;
  baths: number | null;
  query: string;
};

function detectPurpose(text: string): 'buy' | 'rent' {
  for (const { purpose, pattern } of PURPOSE_PATTERNS) {
    if (pattern.test(text)) return purpose;
  }
  return 'buy';
}

function detectCity(text: string) {
  const lower = text.toLowerCase();
  return CITIES.find((city) => lower.includes(city.toLowerCase())) ?? '';
}

function detectPropertyType(text: string) {
  for (const { type, pattern } of TYPE_ALIASES) {
    if (pattern.test(text)) return type;
  }
  return '';
}

function detectBeds(text: string) {
  const match =
    text.match(/\b(\d+)\s*(?:bed(?:room)?s?|br|bhk)\b/i) ||
    text.match(/\b(\d+)\s*bed\b/i);
  if (!match) return null;
  const beds = Number(match[1]);
  return Number.isFinite(beds) && beds > 0 ? beds : null;
}

function detectBaths(text: string) {
  const match = text.match(/\b(\d+)\s*(?:bath(?:room)?s?)\b/i);
  if (!match) return null;
  const baths = Number(match[1]);
  return Number.isFinite(baths) && baths > 0 ? baths : null;
}

function detectBudget(text: string, purpose: 'buy' | 'rent') {
  const lower = text.toLowerCase();

  const crore = lower.match(/([\d.]+)\s*(crore|cr)\b/);
  if (crore) return Math.round(Number(crore[1]) * CRORE);

  const lac = lower.match(/([\d.]+)\s*(lac|lakh|lacs|lakhs)\b/);
  if (lac) return Math.round(Number(lac[1]) * LAKH);

  const thousand = lower.match(
    /(?:under|below|upto|up\s+to|max|budget|within|ander)\s*([\d.]+)\s*k\b/,
  );
  if (thousand) return Math.round(Number(thousand[1]) * 1_000);

  const raw = lower.match(
    /(?:under|below|upto|up\s+to|max|budget|within|ander)\s*([\d,]+)\b/,
  );
  if (raw) {
    const amount = Number(raw[1].replace(/,/g, ''));
    if (Number.isFinite(amount) && amount > 0) return amount;
  }

  return DEFAULT_BUDGET[purpose];
}

function detectArea(text: string, city: string, propertyType: string) {
  let leftover = text;

  if (city) leftover = leftover.replace(new RegExp(city, 'ig'), ' ');
  for (const { pattern } of PURPOSE_PATTERNS) {
    leftover = leftover.replace(pattern, ' ');
  }
  for (const { pattern } of TYPE_ALIASES) {
    leftover = leftover.replace(pattern, ' ');
  }

  leftover = leftover
    .replace(/\b\d+\s*(?:bed(?:room)?s?|br|bhk|bath(?:room)?s?)\b/gi, ' ')
    .replace(MONEY_CHUNK, ' ')
    .replace(FILLER_WORDS, ' ')
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const lower = leftover.toLowerCase();

  for (const hint of AREA_HINTS) {
    if (!lower.includes(hint)) continue;
    const escaped = hint.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const structured = lower.match(
      new RegExp(
        `\\b${escaped}(?:\\s+block\\s*\\d+)?(?:\\s+phase\\s*\\d+)?`,
        'i',
      ),
    );
    if (structured?.[0]) return structured[0].replace(/\s+/g, ' ').trim();
    return hint;
  }

  leftover = leftover
    .replace(/\b(?:block|phase|sector|town|scheme|enclave)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const meaningful = leftover
    .split(/\s+/)
    .filter(Boolean)
    .filter((token) => token.length >= 4);

  if (
    meaningful.length > 0 &&
    leftover.toLowerCase() !== String(propertyType || '').toLowerCase()
  ) {
    return meaningful.join(' ').slice(0, 60);
  }
  return '';
}

export function parseAskIntent(query: string): AskUnderstood {
  const text = String(query || '').trim();
  const purpose = detectPurpose(text) === 'rent' ? 'rent' : 'buy';
  const city = detectCity(text);
  const propertyType = detectPropertyType(text);
  const budget = detectBudget(text, purpose);
  const beds = detectBeds(text);
  const baths = detectBaths(text);
  const area = detectArea(text, city, propertyType);

  return {
    purpose,
    city,
    area,
    propertyType,
    budget,
    beds,
    baths,
    query: text,
  };
}

export function askClarificationMessage(understood: AskUnderstood) {
  const missingCity = !understood.city;
  const missingType = !understood.propertyType;

  if (missingCity && missingType) {
    return 'Please be more specific. Include a city and property type — for example, “Lahore mein 3 bed house under 2 crore”.';
  }
  if (missingCity) {
    return 'Please include a city — for example, Karachi, Lahore, Islamabad, Hyderabad, or Rawalpindi.';
  }
  if (missingType) {
    return 'Please include a property type — for example, house, flat, plot, or penthouse.';
  }
  return '';
}

export const ASK_SUGGESTIONS = [
  'Lahore mein 3 bed house under 2 crore',
  'Karachi DHA flat for rent under 1 lac',
  'Islamabad residential plot buy',
  'Hyderabad ke ilaqe Clifton ka penthouse 10 cr ke ander',
  'ghar acha ho hyderabad mai ho',
];
