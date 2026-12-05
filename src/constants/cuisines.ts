export interface CuisineOption {
  id: string;
  label: string;
}

export const MASTER_CUISINES: readonly CuisineOption[] = [
  { id: 'north-indian', label: 'North Indian' },
  { id: 'gujarati', label: 'Gujarati' },
  { id: 'chinese', label: 'Chinese' },
  { id: 'punjabi', label: 'Punjabi' },
  { id: 'kathiyawadi', label: 'Kathiyawadi' },
  { id: 'south-indian', label: 'South Indian' },
  { id: 'rajasthani', label: 'Rajasthani' },
  { id: 'surti', label: 'Surti' },
  { id: 'pure-jain', label: 'Pure Jain' },
  { id: 'swaminarayan', label: 'Swaminarayan' },
  { id: 'chaat-street-food', label: 'Chaat & Street Food' },
  { id: 'live-counters', label: 'Live Counters' },
  { id: 'continental', label: 'Continental' },
  { id: 'italian', label: 'Italian' },
  { id: 'mexican', label: 'Mexican' },
] as const;

export const POPULAR_CUISINES: readonly CuisineOption[] = [
  { id: 'punjabi', label: 'Punjabi' },
  { id: 'kathiyawadi', label: 'Kathiyawadi' },
  { id: 'south-indian', label: 'South Indian' },
  { id: 'pure-jain', label: 'Pure Jain' },
  { id: 'rajasthani', label: 'Rajasthani' },
  { id: 'surti', label: 'Surti' },
  { id: 'swaminarayan', label: 'Swaminarayan' },
  { id: 'chaat-street-food', label: 'Chaat & Street Food' },
  { id: 'live-counters', label: 'Live Counters' },
  { id: 'north-indian', label: 'North Indian' },
  { id: 'gujarati', label: 'Gujarati' },
  { id: 'chinese', label: 'Chinese' },
  { id: 'continental', label: 'Continental' },
  { id: 'italian', label: 'Italian' },
  { id: 'mexican', label: 'Mexican' },
] as const;

export const MAX_QUICK_ADD_PILLS = 4;
export const CUISINE_MAX_LENGTH = 50;
export const CUISINE_MAX_SELECTIONS = 20;

export const MOBILE_BREAKPOINT_PX = 640;
export const MOBILE_MEDIA_QUERY = `(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`;
