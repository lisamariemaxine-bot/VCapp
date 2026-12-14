import { useLocalSearchParams } from 'expo-router';

import { PersonScreen } from '@/components/interests/person-screen';

// A friend's profile, pushed over the tabs from the friends feed, a search result or your followers.
export default function PersonRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PersonScreen id={id ?? ''} />;
}
