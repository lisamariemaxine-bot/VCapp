import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { avatarGradient, type AvatarInterests } from '@/utils/avatar-gradient';

import { ColorFlow } from './color-flow';

type Props = { size: number; interests: AvatarInterests; photoUri?: string };

/** One dominant color per mood, blended according to the person's favorites. */
export function Avatar({ size, interests, photoUri }: Props) {
  const gradient = avatarGradient(interests);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  return (
    <View aria-hidden style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {photoUri && failedUri !== photoUri ? (
        <Image source={{ uri: photoUri }} contentFit="cover"
          style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]}
          recyclingKey={photoUri} onError={() => setFailedUri(photoUri)} />
      ) : <ColorFlow
        paper={gradient.backgroundColor}
        aura={gradient.backgroundImage}
        flow={[]}
        borderRadius={size / 2}
        motionScale={size / 160}
        animateBase
        speed={5.5}
      />}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    flexShrink: 0,
    boxShadow: '0px 14px 34px -10px rgba(17, 17, 17, 0.22)',
  },
});
