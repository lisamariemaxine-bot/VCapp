import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import type { Interest, Reply } from '@/constants/categories';
import { FAKE_PEOPLE, type Person } from '@/data/fake-people';

type Saved = {
  following: string[];
  /** Your own comments on friends' posts, per post id. */
  replies: Record<string, Reply[]>;
};

export type FeedPost = { person: Person; item: Interest };

/**
 * Who you follow, who follows you, and what they posted. The people are fake for now
 * (see src/data/fake-people.ts); who you follow and your comments are saved on this device.
 */
export function useFriends(userId: string) {
  const storageKey = `vrienden:v1:${userId}`;
  const [state, setState] = useState<Saved>(() => ({
    following: FAKE_PEOPLE.filter((person) => person.followedAtStart).map((person) => person.id),
    replies: {},
  }));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey)
      .then((saved) => {
        const parsed = parseSaved(saved);
        if (active && parsed) setState(parsed);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(storageKey, JSON.stringify(state)).catch(() => {});
  }, [state, loaded, storageKey]);

  const followingIds = new Set(state.following);

  function isFollowing(personId: string) {
    return followingIds.has(personId);
  }

  function toggleFollow(personId: string) {
    setState((current) => ({
      ...current,
      following: current.following.includes(personId)
        ? current.following.filter((id) => id !== personId)
        : [...current.following, personId],
    }));
  }

  /** Someone's posts, with your own comments added under them. */
  function postsOf(person: Person): Interest[] {
    return person.posts.filter((item) => item.category === 'muziek').map((item) => ({
      ...item,
      replies: [...(item.replies ?? []), ...(state.replies[item.id] ?? [])],
    }));
  }

  function addReply(postId: string, author: { id: string; name: string }, text: string) {
    const body = text.trim();
    if (!body) return;
    const reply: Reply = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      authorId: author.id,
      authorName: author.name,
      text: body,
      postedAt: new Date().toISOString(),
    };
    setState((current) => ({
      ...current,
      replies: { ...current.replies, [postId]: [...(current.replies[postId] ?? []), reply] },
    }));
  }

  /** Matches on name or username, ignoring accents, capitals and a leading @. */
  function search(query: string): Person[] {
    const needle = normalize(query.replace(/^@/, ''));
    if (!needle) return [];
    return FAKE_PEOPLE.filter(
      (person) => normalize(person.name).includes(needle) || normalize(person.handle).includes(needle),
    );
  }

  const followers = FAKE_PEOPLE.filter((person) => person.followsYou);
  const following = FAKE_PEOPLE.filter((person) => followingIds.has(person.id));
  const suggestions = FAKE_PEOPLE.filter((person) => !followingIds.has(person.id));

  // Newest first, only from people you follow.
  const feed: FeedPost[] = following
    .flatMap((person) => postsOf(person).map((item) => ({ person, item })))
    .sort((a, b) => (b.item.postedAt ?? '').localeCompare(a.item.postedAt ?? ''));

  return { loaded, followers, following, suggestions, feed, isFollowing, toggleFollow, postsOf, addReply, search };
}

function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

function parseSaved(saved: string | null): Saved | null {
  if (!saved) return null;
  try {
    const data = JSON.parse(saved) as Partial<Saved>;
    if (!Array.isArray(data.following) || !data.following.every((id) => typeof id === 'string')) return null;
    const replies = typeof data.replies === 'object' && data.replies !== null ? data.replies : {};
    return { following: data.following, replies };
  } catch {
    return null;
  }
}
