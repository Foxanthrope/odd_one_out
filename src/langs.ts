// The languages of the app, in the order every table follows: English, French, Spanish, German, Italian.
export const LANGS = ["en", "fr", "es", "de", "it"] as const;
export type Lang = (typeof LANGS)[number];
