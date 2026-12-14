import type { User } from '@supabase/supabase-js';
import { createContext, use, type ReactNode } from 'react';

import { useProfileAvatar } from '@/hooks/use-profile-avatar';
import { useCollection } from '@/hooks/use-collection';
import { useFriends } from '@/hooks/use-friends';

type Account = {
  user: User;
  avatar: ReturnType<typeof useProfileAvatar>;
  collection: ReturnType<typeof useCollection>;
  friends: ReturnType<typeof useFriends>;
};

const AccountContext = createContext<Account | null>(null);

/**
 * Shares the signed-in user and their collection with every tab, so adding something
 * under "interesses" shows up right away on "profiel" too.
 * Give it `key={user.id}`, so a different account always starts from a clean slate.
 */
export function AccountProvider({ user, children }: { user: User; children: ReactNode }) {
  const collection = useCollection(user.id);
  const avatar = useProfileAvatar(user.id);
  const friends = useFriends(user.id);
  return <AccountContext value={{ user, collection, friends, avatar }}>{children}</AccountContext>;
}

export function useAccount(): Account {
  const account = use(AccountContext);
  if (!account) throw new Error('useAccount needs an AccountProvider above it');
  return account;
}

export { profileOf } from '@/utils/profile';
