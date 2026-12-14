import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

type Props = {
  /** The static gradient; it always fills the tile exactly. */
  paper: string;
  aura: string;
  /** Colours of the soft spots that drift over it. */
  flow: readonly string[];
  /** Matches the tile, so the moving colours keep its rounded shape. */
  borderRadius: number;
  /** Seconds for one sway. Give each tile its own number so they never move in step. */
  speed?: number;
  /** Scale the travel distance for small avatars and preview strips. */
  motionScale?: number;
  /** Move the complete palette, preserving its weighted colors without extra spots. */
  animateBase?: boolean;
};

type Path = {
  /** Where the spot sits at rest. */
  left: DimensionValue;
  top: DimensionValue;
  /** How far it wanders, in points, from one side to the other. */
  dx: number;
  dy: number;
  /** Smallest and largest size, as a scale of the spot. */
  scale: [number, number];
};

const PATHS: Path[] = [
  { left: '-35%', top: '30%', dx: 110, dy: -90, scale: [0.55, 1.6] },
  { left: '35%', top: '-40%', dx: -100, dy: 110, scale: [1.5, 0.6] },
  { left: '10%', top: '50%', dx: 90, dy: -120, scale: [0.7, 1.45] },
];

/**
 * A gradient whose colours flow boldly. The tile's frame never moves: the gradient stays put,
 * and bright colour spots sweep across it, swelling and shrinking as they go, clipped to the
 * tile's own rounded shape. Stands still when the device asks for reduced motion.
 */
export function ColorFlow({ paper, aura, flow, borderRadius, speed = 5, motionScale = 1, animateBase = false }: Props) {
  const reduceMotion = useReducedMotion();
  const a = useSharedValue(0);
  const b = useSharedValue(0);
  const c = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    const easing = Easing.inOut(Easing.sin);
    // Three loops of different lengths, so the movement never repeats the same way.
    a.value = withRepeat(withTiming(1, { duration: speed * 1000, easing }), -1, true);
    b.value = withRepeat(withTiming(1, { duration: speed * 1370, easing }), -1, true);
    c.value = withRepeat(withTiming(1, { duration: speed * 830, easing }), -1, true);
    return () => {
      cancelAnimation(a);
      cancelAnimation(b);
      cancelAnimation(c);
    };
  }, [reduceMotion, speed, a, b, c]);

  const movingBase = useAnimatedStyle(() => ({
    transform: animateBase && !reduceMotion ? [
      { translateX: interpolate(a.value, [0, 1], [-12, 12]) * motionScale },
      { translateY: interpolate(b.value, [0, 1], [-10, 10]) * motionScale },
      { rotate: `${interpolate(c.value, [0, 1], [-16, 16])}deg` },
      { scale: interpolate(b.value, [0, 1], [1.35, 1.55]) },
    ] : [],
  }));

  const loops = [a, b, c];
  return (
    <View aria-hidden pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip, { borderRadius }]}>
      {animateBase && <View style={[StyleSheet.absoluteFill, { backgroundColor: paper, backgroundImage: aura }]} />}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: paper, backgroundImage: aura }, movingBase]} />
      {flow.slice(0, PATHS.length).map((color, index) => (
        <Spot
          key={color + index}
          color={color}
          motionScale={motionScale}
          path={PATHS[index]}
          x={loops[index % 3]}
          y={loops[(index + 1) % 3]}
          size={loops[(index + 2) % 3]}
        />
      ))}
    </View>
  );
}

type SpotProps = {
  motionScale: number;
  color: string;
  path: Path;
  x: SharedValue<number>;
  y: SharedValue<number>;
  size: SharedValue<number>;
};

function Spot({ color, motionScale, path: { left, top, dx, dy, scale }, x, y, size }: SpotProps) {
  const moving = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(x.value, [0, 1], [-dx * motionScale / 2, dx * motionScale / 2]) },
      { translateY: interpolate(y.value, [0, 1], [-dy * motionScale / 2, dy * motionScale / 2]) },
      { scale: interpolate(size.value, [0, 1], scale) },
    ],
  }));
  return (
    <Animated.View
      style={[
        styles.spot,
        { left, top, backgroundImage: `radial-gradient(circle at 50% 50%, ${color}F2 0%, ${color}99 35%, ${color}00 70%)` },
        moving,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  // Its own clipping layer, so the moving spots never touch the tile's edge or shadow.
  clip: {
    overflow: 'hidden',
  },
  spot: {
    position: 'absolute',
    width: '100%',
    aspectRatio: 1,
  },
});
