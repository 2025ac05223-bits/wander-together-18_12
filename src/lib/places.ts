import type { Place } from '@/types';

/**
 * Static place catalogue used for destination pickers and the mock API.
 * A real deployment would replace this with a geocoding service.
 */
export const PLACES: Place[] = [
  { id: 'goa', name: 'Goa', city: 'Panaji', country: 'India', countryCode: 'IN', continent: 'Asia', lat: 15.4909, lng: 73.8278 },
  { id: 'jaipur', name: 'Jaipur', city: 'Jaipur', country: 'India', countryCode: 'IN', continent: 'Asia', lat: 26.9124, lng: 75.7873 },
  { id: 'udaipur', name: 'Udaipur', city: 'Udaipur', country: 'India', countryCode: 'IN', continent: 'Asia', lat: 24.5854, lng: 73.7125 },
  { id: 'manali', name: 'Manali', city: 'Manali', country: 'India', countryCode: 'IN', continent: 'Asia', lat: 32.2432, lng: 77.1892 },
  { id: 'kerala', name: 'Kochi', city: 'Kochi', country: 'India', countryCode: 'IN', continent: 'Asia', lat: 9.9312, lng: 76.2673 },
  { id: 'tokyo', name: 'Tokyo', city: 'Tokyo', country: 'Japan', countryCode: 'JP', continent: 'Asia', lat: 35.6762, lng: 139.6503 },
  { id: 'kyoto', name: 'Kyoto', city: 'Kyoto', country: 'Japan', countryCode: 'JP', continent: 'Asia', lat: 35.0116, lng: 135.7681 },
  { id: 'bali', name: 'Bali', city: 'Denpasar', country: 'Indonesia', countryCode: 'ID', continent: 'Asia', lat: -8.3405, lng: 115.092 },
  { id: 'bangkok', name: 'Bangkok', city: 'Bangkok', country: 'Thailand', countryCode: 'TH', continent: 'Asia', lat: 13.7563, lng: 100.5018 },
  { id: 'paris', name: 'Paris', city: 'Paris', country: 'France', countryCode: 'FR', continent: 'Europe', lat: 48.8566, lng: 2.3522 },
  { id: 'lisbon', name: 'Lisbon', city: 'Lisbon', country: 'Portugal', countryCode: 'PT', continent: 'Europe', lat: 38.7223, lng: -9.1393 },
  { id: 'barcelona', name: 'Barcelona', city: 'Barcelona', country: 'Spain', countryCode: 'ES', continent: 'Europe', lat: 41.3874, lng: 2.1686 },
  { id: 'rome', name: 'Rome', city: 'Rome', country: 'Italy', countryCode: 'IT', continent: 'Europe', lat: 41.9028, lng: 12.4964 },
  { id: 'reykjavik', name: 'Reykjavík', city: 'Reykjavík', country: 'Iceland', countryCode: 'IS', continent: 'Europe', lat: 64.1466, lng: -21.9426 },
  { id: 'newyork', name: 'New York', city: 'New York', country: 'United States', countryCode: 'US', continent: 'North America', lat: 40.7128, lng: -74.006 },
  { id: 'cusco', name: 'Cusco', city: 'Cusco', country: 'Peru', countryCode: 'PE', continent: 'South America', lat: -13.5319, lng: -71.9675 },
  { id: 'capetown', name: 'Cape Town', city: 'Cape Town', country: 'South Africa', countryCode: 'ZA', continent: 'Africa', lat: -33.9249, lng: 18.4241 },
  { id: 'sydney', name: 'Sydney', city: 'Sydney', country: 'Australia', countryCode: 'AU', continent: 'Oceania', lat: -33.8688, lng: 151.2093 },
];

export const placeById = (id: string): Place | undefined => PLACES.find((p) => p.id === id);
