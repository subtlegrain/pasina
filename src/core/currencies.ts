// Pick list only. No exchange rates are shipped; the user types every rate.
export const CURRENCIES = ['QAR', 'SAR', 'AED', 'KWD', 'OMR', 'BHD', 'MYR', 'JPY', 'KRW', 'ILS', 'USD'] as const;
export type KnownCurrency = (typeof CURRENCIES)[number];
export const isKnown = (c: string): c is KnownCurrency => (CURRENCIES as readonly string[]).includes(c);
export const cleanCode = (c: string) => c.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
