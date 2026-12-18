import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { isMusicMood, type MusicMood } from '@/constants/music-moods';

import { CATEGORY_IDS, type Category, type Interest, type Reply } from '@/constants/categories';

/**
 * The user's collection, saved on this device.
 *
 * On the web AsyncStorage is a thin wrapper around `window.localStorage`, so the
 * collection is still there after a page refresh. On iOS and Android it uses the
 * phone's own storage. Every account gets its own key, so two people who share a
 * device never see each other's collection.
 */
export function useCollection(userId: string) {
  const storageKey = `interesses:v1:${userId}`;
  const [items, setItems] = useState<Interest[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  // 1. Read the saved collection once.
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey)
      .then((saved) => {
        if (active) setItems(parseCollection(saved));
      })
      .catch(() => {
        if (active) setLoadFailed(true);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [storageKey]);

  // 2. Write every change back. Skipped when reading failed, so a hiccup can never wipe saved items.
  useEffect(() => {
    if (!loaded || loadFailed) return;
    AsyncStorage.setItem(storageKey, JSON.stringify(items))
      .then(() => setSaveFailed(false))
      .catch(() => setSaveFailed(true));
  }, [items, loaded, loadFailed, storageKey]);

  // Newest first, and never the same item twice.
  function add({ id, category, title, name, artwork, url, musicMood }: Interest, comment: string, rating: number) {
    if (category !== 'muziek') return;
    const reason = comment.trim();
    if (!reason) throw new Error('A comment is required to add an item to the profile.');
    if (!isRating(rating)) throw new Error('A rating of 1 to 5 stars is required.');
    const postedAt = new Date().toISOString();
    setItems((current) =>
      current.some((item) => item.id === id)
        ? current
        : [{ id, category, title, name, artwork, url, musicMood: category === 'muziek' && isMusicMood(musicMood) ? musicMood : undefined, comment: reason, rating, postedAt, replies: [] }, ...current],
    );
  }

  /** Adds a comment under a post. */
  function addReply(itemId: string, author: { id: string; name: string }, text: string) {
    const body = text.trim();
    if (!body) return;
    const reply: Reply = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      authorId: author.id,
      authorName: author.name,
      text: body,
      postedAt: new Date().toISOString(),
    };
    setItems((current) =>
      current.map((item) => (item.id === itemId ? { ...item, replies: [...(item.replies ?? []), reply] } : item)),
    );
  }

  function setMusicMood(id: string, mood: MusicMood) {
    if (!isMusicMood(mood)) return;
    setItems((current) => current.map((item) => item.id === id && item.category === 'muziek' ? { ...item, musicMood: mood } : item));
  }

  function remove(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  const problem: 'load' | 'save' | null = loadFailed ? 'load' : saveFailed ? 'save' : null;
  return { items: items.filter((item) => item.category === 'muziek'), loaded, problem, add, addReply, remove, setMusicMood };
}

// Saved data is plain text, so check every entry before trusting it.
function parseCollection(saved: string | null): Interest[] {
  if (!saved) return [];
  try {
    const data: unknown = JSON.parse(saved);
    return Array.isArray(data) ? data.filter(isInterest) : [];
  } catch {
    return [];
  }
}

function isInterest(value: unknown): value is Interest {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.name === 'string' &&
    (item.comment === undefined || typeof item.comment === 'string') &&
    (item.rating === undefined || isRating(item.rating)) &&
    (item.postedAt === undefined || typeof item.postedAt === 'string') &&
    (item.artwork === undefined || isHttpsUrl(item.artwork)) &&
    (item.url === undefined || isHttpsUrl(item.url)) &&
    (item.replies === undefined || (Array.isArray(item.replies) && item.replies.every(isReply))) &&
    CATEGORY_IDS.includes(item.category as Category)
  );
}

// Saved text is only trusted as an image or link when it is a plain https address.
function isHttpsUrl(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('https://');
}

function isRating(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

function isReply(value: unknown): value is Reply {
  if (typeof value !== 'object' || value === null) return false;
  const reply = value as Record<string, unknown>;
  return (
    typeof reply.id === 'string' &&
    typeof reply.authorId === 'string' &&
    typeof reply.authorName === 'string' &&
    typeof reply.text === 'string' &&
    typeof reply.postedAt === 'string'
  );
}
