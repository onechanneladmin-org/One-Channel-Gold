import {
  PRODUCT_BASE_URL,
  CLIENT_NAME,
  APP_LABEL,
  USE_GUEST_CART,
} from '@/utils/constants';

export { PRODUCT_BASE_URL, APP_LABEL, USE_GUEST_CART, isB2B, SetIsB2B, getIsB2B } from '@/utils/constants';
export const Client_Name = CLIENT_NAME;
export const dyanamicLabel = 'OneGold';

/** A currency the shop sells in (same shape as Rangoli Canada's ICurrency). */
export interface ICurrency {
  code: string;
  symbol: string;
  name: string;
  rate: number;
}

/**
 * OneGold sells in Malaysia: every price is stored in Malaysian Ringgit (rate 1).
 * Visitors can also show prices in US dollars; the USD rate is replaced at run time by the
 * live rate from the gold price feed (XAU/USD ÷ XAU/MYR). 0.24 is only the starting value.
 */
export const SITE_CURRENCY: ICurrency = { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', rate: 1 };
export const SHOP_CURRENCIES: ICurrency[] = [
  SITE_CURRENCY,
  { code: 'USD', symbol: '$', name: 'US Dollar', rate: 0.24 },
];
export const affirmExtraPercentage = 0;
export const squareExtraPercentage = 0;
export const isAffirmEnabled = false;
export const isAcimaEnabled = true;

export const appTheme = {
  primaryColor: '#C8A45D',
  navBarColor: '#111111',
  secondaryColor: '#080A0D',
};

// Malaysia checkout data (meeting 2026-12-10): states, main cities and postcodes.
export const COUNTRY_NAME = 'Malaysia';

export const stateOptions = [
  { label: 'Johor', value: 'Johor' },
  { label: 'Kedah', value: 'Kedah' },
  { label: 'Kelantan', value: 'Kelantan' },
  { label: 'Melaka', value: 'Melaka' },
  { label: 'Negeri Sembilan', value: 'Negeri Sembilan' },
  { label: 'Pahang', value: 'Pahang' },
  { label: 'Perak', value: 'Perak' },
  { label: 'Perlis', value: 'Perlis' },
  { label: 'Pulau Pinang', value: 'Pulau Pinang' },
  { label: 'Sabah', value: 'Sabah' },
  { label: 'Sarawak', value: 'Sarawak' },
  { label: 'Selangor', value: 'Selangor' },
  { label: 'Terengganu', value: 'Terengganu' },
  { label: 'W.P. Kuala Lumpur', value: 'W.P. Kuala Lumpur' },
  { label: 'W.P. Labuan', value: 'W.P. Labuan' },
  { label: 'W.P. Putrajaya', value: 'W.P. Putrajaya' },
];

/** Main towns per state, offered as suggestions in the City field (any city can still be typed). */
export const MALAYSIA_CITIES: Record<string, string[]> = {
  Johor: ['Johor Bahru', 'Iskandar Puteri', 'Batu Pahat', 'Muar', 'Kluang', 'Segamat', 'Pontian', 'Kota Tinggi', 'Kulai', 'Pasir Gudang'],
  Kedah: ['Alor Setar', 'Sungai Petani', 'Kulim', 'Langkawi', 'Jitra', 'Baling'],
  Kelantan: ['Kota Bharu', 'Pasir Mas', 'Tanah Merah', 'Machang', 'Kuala Krai', 'Gua Musang'],
  Melaka: ['Melaka', 'Alor Gajah', 'Jasin', 'Ayer Keroh'],
  'Negeri Sembilan': ['Seremban', 'Nilai', 'Port Dickson', 'Bahau', 'Kuala Pilah', 'Rembau'],
  Pahang: ['Kuantan', 'Temerloh', 'Bentong', 'Raub', 'Pekan', 'Jerantut', 'Cameron Highlands'],
  Perak: ['Ipoh', 'Taiping', 'Teluk Intan', 'Sitiawan', 'Kampar', 'Lumut', 'Batu Gajah', 'Kuala Kangsar'],
  Perlis: ['Kangar', 'Arau', 'Padang Besar'],
  'Pulau Pinang': ['George Town', 'Butterworth', 'Bukit Mertajam', 'Bayan Lepas', 'Nibong Tebal', 'Balik Pulau'],
  Sabah: ['Kota Kinabalu', 'Sandakan', 'Tawau', 'Lahad Datu', 'Keningau', 'Semporna', 'Penampang'],
  Sarawak: ['Kuching', 'Miri', 'Sibu', 'Bintulu', 'Sri Aman', 'Kota Samarahan', 'Limbang'],
  Selangor: ['Shah Alam', 'Petaling Jaya', 'Subang Jaya', 'Klang', 'Kajang', 'Puchong', 'Ampang', 'Seri Kembangan', 'Selayang', 'Rawang', 'Sepang', 'Cyberjaya', 'Bangi'],
  Terengganu: ['Kuala Terengganu', 'Kemaman', 'Dungun', 'Marang', 'Besut', 'Kuala Nerus'],
  'W.P. Kuala Lumpur': ['Kuala Lumpur'],
  'W.P. Labuan': ['Labuan'],
  'W.P. Putrajaya': ['Putrajaya'],
};

/** Keeps the city when it belongs to the new state, otherwise clears it (used when the state changes). */
export function cityForState(state: string, city: string): string {
  const list = MALAYSIA_CITIES[state];
  return list && list.includes(city) ? city : '';
}

/**
 * State for a 5-digit Malaysian postcode, from its first two digits.
 * Used only to pre-fill the State field; the customer can still change it.
 */
export function stateFromPostcode(postcode: string): string | null {
  if (!/^\d{5}$/.test(postcode)) return null;
  const p = Number(postcode.slice(0, 2));
  const n = Number(postcode);
  if (n >= 62000 && n <= 62988) return 'W.P. Putrajaya';
  if (p >= 50 && p <= 60) return 'W.P. Kuala Lumpur';
  if (p === 87) return 'W.P. Labuan';
  if (p >= 1 && p <= 2) return 'Perlis';
  if (p >= 5 && p <= 9) return 'Kedah';
  if (p >= 10 && p <= 14) return 'Pulau Pinang';
  if (p >= 15 && p <= 18) return 'Kelantan';
  if (p >= 20 && p <= 24) return 'Terengganu';
  if ((p >= 25 && p <= 28) || p === 39 || p === 49 || p === 69) return 'Pahang';
  if (p >= 30 && p <= 36) return 'Perak';
  if ((p >= 40 && p <= 48) || (p >= 63 && p <= 68)) return 'Selangor';
  if (p >= 70 && p <= 73) return 'Negeri Sembilan';
  if (p >= 75 && p <= 78) return 'Melaka';
  if (p >= 79 && p <= 86) return 'Johor';
  if (p >= 88 && p <= 91) return 'Sabah';
  if (p >= 93 && p <= 98) return 'Sarawak';
  return null;
}

/** Malaysian phone numbers: 9 to 11 digits without the +60 (e.g. 0123456789, 01123456789). */
export const isValidMalaysianPhone = (phone: string): boolean => {
  const digits = phone.replace(/\D/g, '').replace(/^60/, '0');
  return digits.length >= 9 && digits.length <= 11;
};
