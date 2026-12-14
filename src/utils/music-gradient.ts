import { isMusicMood, MUSIC_MOODS, type MusicMood } from '@/constants/music-moods';
import type { Interest } from '@/constants/categories';

type MusicDescription = Pick<Interest, 'category'> & Partial<Pick<Interest, 'title' | 'comment' | 'musicMood'>>;

/** A conservative text suggestion, not audio analysis or a Spotify genre claim. */
export function suggestMusicMood(title = '', comment = ''): MusicMood {
  const text = `${title} ${comment}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // Heartbreak comes before love: "lost love" should not get romantic colors.
  if (/\b(heartbreak|heartbroken|broken heart|lost love|liefdesverdriet|gebroken hart|verdriet|sad|sadness|lonely|melanchol\w*|miss you|mis je)\b/.test(text)) return 'melancholy';
  if (/\b(love|loving|lovesong|liefde|liefdeslied\w*|verliefd|romanti\w*|amour|amor|kiss|kisses|liefdesnummer\w*)\b/.test(text)) return 'love';
  if (/\b(party|dance|dancing|feest\w*|dans\w*|energi\w*|energy|workout|zomerhit|summer hit|happy|vrolijk)\b/.test(text)) return 'energy';
  if (/\b(angry|anger|rage|woede|boos|dark|duister\w*|intens\w*|metal)\b/.test(text)) return 'dark';
  if (/\b(dream|dreamy|dromen|dromerig|zweverig|ethereal|shoegaze)\b/.test(text)) return 'dreamy';
  if (/\b(calm|rust|rustig|relax\w*|chill|ambient|meditati\w*|lo fi|lofi|peaceful)\b/.test(text)) return 'calm';
  return 'neutral';
}

export function musicMoodOf(item: MusicDescription): MusicMood {
  return isMusicMood(item.musicMood) ? item.musicMood : suggestMusicMood(item.title, item.comment);
}

export function musicGradient(item: MusicDescription, vivid = false) {
  if (item.category !== 'muziek') return undefined;
  const palette = MUSIC_MOODS[musicMoodOf(item)];
  return {
    backgroundColor: palette.light,
    backgroundImage: vivid
      ? `linear-gradient(135deg, ${palette.light} 0%, ${palette.dominant} 45%, ${palette.accent} 100%)`
      : `radial-gradient(ellipse at 0% 0%, ${palette.dominant}55 0%, ${palette.dominant}00 70%), radial-gradient(ellipse at 100% 100%, ${palette.accent}38 0%, ${palette.accent}00 70%)`,
  };
}
