export const MUSIC_MOODS = {
  love: { label: { nl: 'Liefde', en: 'Love' }, dominant: '#EB5B91', accent: '#D93650', light: '#FFF0F5' },
  melancholy: { label: { nl: 'Melancholie', en: 'Melancholy' }, dominant: '#6387D9', accent: '#8663BD', light: '#EEF2FF' },
  energy: { label: { nl: 'Energie', en: 'Energy' }, dominant: '#F18B38', accent: '#F2CA46', light: '#FFF3E6' },
  calm: { label: { nl: 'Rust', en: 'Calm' }, dominant: '#69AD94', accent: '#82C6CD', light: '#ECF8F3' },
  dark: { label: { nl: 'Intens', en: 'Intense' }, dominant: '#8055AE', accent: '#B5476D', light: '#F3ECFA' },
  dreamy: { label: { nl: 'Dromerig', en: 'Dreamy' }, dominant: '#B38ADE', accent: '#83B9EB', light: '#F6EFFF' },
  neutral: { label: { nl: 'Mix', en: 'Mix' }, dominant: '#F06A35', accent: '#B989D8', light: '#FFF3ED' },
} as const;
export type MusicMood = keyof typeof MUSIC_MOODS;
export const MUSIC_MOOD_IDS = Object.keys(MUSIC_MOODS) as MusicMood[];
export function isMusicMood(value: unknown): value is MusicMood {
  return typeof value === 'string' && Object.hasOwn(MUSIC_MOODS, value);
}
