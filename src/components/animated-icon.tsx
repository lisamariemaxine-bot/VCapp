import * as Device from 'expo-device';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useState } from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const DURATION = 600;

// Devices with little RAM or an old year class get a cheaper version of the effect.
const LOW_MEMORY_BYTES = 3 * 1024 * 1024 * 1024;
const IS_LOW_END_DEVICE =
  (Device.totalMemory != null && Device.totalMemory <= LOW_MEMORY_BYTES) ||
  (Device.deviceYearClass != null && Device.deviceYearClass <= 2018);

// The blue tile starts out covering the screen and shrinks into the icon. Cap the start scale so
// large screens don't have to composite an enormous layer.
const INITIAL_SCALE_FACTOR = Math.min(Dimensions.get('screen').height / 90, 12);

// Decelerating curves without overshoot: no bounce, so dropped frames are far less visible.
const EASE_OUT = Easing.out(Easing.cubic);
const EASE_IN_OUT = Easing.inOut(Easing.quad);

const splashKeyframe = new Keyframe({
  0: {
    opacity: 1,
  },
  20: {
    opacity: 1,
  },
  70: {
    opacity: 0,
    easing: EASE_IN_OUT,
  },
  100: {
    opacity: 0,
  },
});

export function AnimatedSplashOverlay() {
  const [animate, setAnimate] = useState(false);
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  const image = <Image style={styles.image} source={require('@/assets/images/expo-logo.png')} />;

  return animate ? (
    <Animated.View
      pointerEvents="none"
      entering={splashKeyframe.duration(DURATION).withCallback((finished) => {
        'worklet';
        if (finished) {
          scheduleOnRN(setVisible, false);
        }
      })}
      style={styles.splashOverlay}>
      {image}
    </Animated.View>
  ) : (
    <View
      onLayout={() => {
        SplashScreen.hideAsync().finally(() => {
          setAnimate(true);
        });
      }}
      style={styles.splashOverlay}>
      {image}
    </View>
  );
}

const keyframe = new Keyframe({
  0: {
    transform: [{ scale: INITIAL_SCALE_FACTOR }],
  },
  100: {
    transform: [{ scale: 1 }],
    easing: EASE_OUT,
  },
});

const logoKeyframe = new Keyframe({
  0: {
    transform: [{ scale: 1.15 }],
    opacity: 0,
  },
  40: {
    transform: [{ scale: 1.15 }],
    opacity: 0,
  },
  100: {
    opacity: 1,
    transform: [{ scale: 1 }],
    easing: EASE_OUT,
  },
});

const glowKeyframe = new Keyframe({
  0: {
    transform: [{ rotateZ: '0deg' }],
  },
  100: {
    transform: [{ rotateZ: '7200deg' }],
  },
});

export function AnimatedIcon() {
  const glowImage = <Image style={styles.glow} source={require('@/assets/images/logo-glow.png')} />;

  return (
    <View style={styles.iconContainer}>
      {IS_LOW_END_DEVICE ? (
        // A four minute rotation keeps the UI thread animating every frame; show the glow static.
        <View style={styles.glow}>{glowImage}</View>
      ) : (
        <Animated.View
          entering={glowKeyframe.duration(60 * 1000 * 4)}
          renderToHardwareTextureAndroid
          style={styles.glow}>
          {glowImage}
        </Animated.View>
      )}

      <Animated.View
        entering={keyframe.duration(DURATION)}
        renderToHardwareTextureAndroid
        style={styles.background}
      />
      <Animated.View
        entering={logoKeyframe.duration(DURATION)}
        renderToHardwareTextureAndroid
        style={styles.imageContainer}>
        <Image style={styles.image} source={require('@/assets/images/expo-logo.png')} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  glow: {
    width: 201,
    height: 201,
    position: 'absolute',
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 128,
    height: 128,
    zIndex: 100,
  },
  image: {
    width: 76,
    height: 71,
  },
  background: {
    borderRadius: 40,
    experimental_backgroundImage: `linear-gradient(180deg, #3C9FFE, #0274DF)`,
    width: 128,
    height: 128,
    position: 'absolute',
  },
  splashOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#208AEF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
