// User-approved copy. Keep these strings and their order verbatim.
export const PARIS_SET_VERSION = 'approved-paris-2026-12-07-v1';
export const PARIS_PRIMARY = Object.freeze([
  'What should I look for when choosing a private Paris tour?',
  'What kind of private Paris tour should I book for my first visit?',
  'Which private Paris tour should I choose if I’ve visited before?',
  'Should I book a Paris highlights tour or a tour focused on one neighborhood?',
  'Should I book one full-day private Paris tour or split my sightseeing into shorter tours?',
  'Can I combine Paris landmarks and neighborhood walks in one private tour?',
  'How do I find a private Paris tour that matches my interests, such as art, history, or food?',
  'Should I choose a private walking tour or a tour with a car and driver?',
  'How do I choose the right local guide for my interests in Paris?',
  'How can I find a private Paris tour in my preferred language?',
  'Which details in traveler reviews should I consider when choosing a Paris tour and guide?',
  'Can I message the guide before booking to discuss my plans?',
  'Can I customize a private Paris tour to include my interests and skip places I’ve already visited?',
  'How much does a private Paris tour cost for my group?',
  'What is included in the tour price, and which expenses might cost extra?',
  'Who arranges attraction tickets and timed-entry reservations for my private Paris tour?',
  'Can my private Paris tour start and finish at my hotel?',
  'How do I choose a Paris tour with a suitable walking distance and pace for my group?',
  'How far in advance should I book my private Paris tour?',
  'What cancellation and rescheduling terms should I check before booking?',
]);
export const PARIS_ADDITIONAL = Object.freeze([
  'If I only have one day in Paris, should I book a city highlights tour or a trip to Versailles?',
  'Should I choose a private Louvre tour or a Musée d’Orsay tour for my interests in art?',
  'What experiences should I consider including in my private Paris tour beyond visiting the main landmarks?',
  'Should I choose Montmartre or Le Marais for a private neighborhood walking tour?',
  'Can I visit Paris on a private shore excursion from Le Havre and still return before my ship departs?',
  'What transportation options are commonly used on private Paris tours, and how do I choose the right one?',
  'Should I choose a private Paris food tour or a neighborhood walk that includes food tastings?',
  'Should I book a wine-tasting experience in Paris or a private day trip to a wine region?',
  'Should I explore wartime history in Paris or dedicate a day to a Normandy D-Day tour?',
  'Should I choose a private photography tour or a sightseeing tour with time for photos near the Eiffel Tower?',
  'How do I choose a private day trip from Paris based on my interests and available time?',
  'Is Mont-Saint-Michel worth a day trip from Paris, considering the travel time?',
  'Should I choose Versailles or Mont-Saint-Michel for a private day trip from Paris?',
  'How much time will I spend traveling versus exploring on a private day trip from Paris?',
  'What time should I book a Seine cruise if I want to see the Eiffel Tower sparkle?',
  'Should I choose a daytime, sunset, or after-dark Seine cruise for my Paris visit?',
  'How can I check whether a Seine cruise passes the Eiffel Tower while it is sparkling?',
  'Should I visit the Eiffel Tower before or after my Seine cruise?',
  'Can my private guide help coordinate sightseeing stops with a Seine cruise departure?',
  'Which Paris experiences should I schedule around sunset, evening lights, or special opening times?',
]);

export function isApprovedParisSeed(seed, pageType) {
  return (!pageType || pageType === 'City / destination') &&
    /^(?:best\s+)?private\s+tours?\s+(?:in\s+|of\s+)?paris$/i.test(String(seed).trim());
}

export function approvedParisResult({ categories, seed = 'private tours in Paris', publishingUrl = '' }) {
  const primaryCategories = [2,4,4,2,4,4,4,2,3,3,6,5,8,1,1,5,5,7,5,9];
  const extraCategories = [2,2,4,2,7,2,2,2,2,2,4,2,2,4,5,2,5,5,5,5];
  const make = (question, i, category, additional) => ({
    question, rank: i + 1 + (additional ? 20 : 0), category: categories[category],
    rationale: additional
      ? 'Approved additional option, kept verbatim for review. It is not included in the primary FAQ export.'
      : 'Approved on-page tour-selection question, kept verbatim in the agreed order.',
    source_ids: [],
  });
  return {
    seed, publishingUrl, mode: 'approved', researchMode: PARIS_SET_VERSION,
    summary: 'Approved Paris set: 20 primary FAQs plus 20 additional options, preserved exactly as agreed. File exports include only the 20 primary questions.',
    questions: PARIS_PRIMARY.map((q, i) => make(q, i, primaryCategories[i], false)),
    additionalQuestions: PARIS_ADDITIONAL.map((q, i) => make(q, i, extraCategories[i], true)),
    candidateCount: 40, createdAt: new Date().toISOString(), sources: [], researchContext: '',
    coverage: categories.map(category => ({ category, assessment: 'Descriptive category only. No coverage quota or AI re-ranking was applied to this approved set.' })),
    limitations: [
      'User-approved editorial questions, not observed search queries. No live web research, scoring, or fact verification was performed when loading this set.',
      'Additional questions are review options with intentional overlap; wording, schedules, tour availability and booking terms need verification before answers are published.',
      'This exact set applies to Paris city-level private tours. It is not a city-name substitution template for other destinations.',
    ],
  };
}
