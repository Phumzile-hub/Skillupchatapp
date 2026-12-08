import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Crest from './Crest';
import { colors } from '../../constants/theme';

const MIN_SHOW_MS = 1600;
/** Never cover the app for longer than this, even if sign-in is still checking. */
const MAX_SHOW_MS = 8000;

/**
 * Branded splash shown over the app on launch. It picks up where the native
 * splash (same crest, same black background) leaves off, animates the logo in,
 * and fades away once `ready` is true and it has been on screen long enough.
 */
export default function AnimatedSplash({ ready }: { ready: boolean }) {
  const [visible, setVisible] = useState(true);
  const [minTimePassed, setMinTimePassed] = useState(false);
  const logo = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.spring(logo, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }),
      Animated.timing(text, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    Animated.loop(
      Animated.timing(bar, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ).start();
    const t = setTimeout(() => setMinTimePassed(true), MIN_SHOW_MS);
    return () => clearTimeout(t);
  }, []);

  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), MAX_SHOW_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!timedOut && (!ready || !minTimePassed)) return;
    Animated.timing(fade, { toValue: 0, duration: 400, easing: Easing.in(Easing.quad), useNativeDriver: true })
      .start(() => setVisible(false));
  }, [ready, minTimePassed, timedOut]);

  if (!visible) return null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.root, { opacity: fade }]} pointerEvents={(ready && minTimePassed) || timedOut ? 'none' : 'auto'}>
      <Animated.View style={{
        opacity: logo,
        transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
      }}>
        <Crest size={150} />
      </Animated.View>
      <Animated.View style={{
        alignItems: 'center',
        opacity: text,
        transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
      }}>
        <Text style={s.title}>Skill Up <Text style={{ color: colors.gold }}>Chat</Text></Text>
        <Text style={s.kicker}>LEARN  ·  TEACH  ·  GROW</Text>
      </Animated.View>
      <View style={s.track}>
        <Animated.View style={[s.thumb, {
          transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-60, 140] }) }],
        }]} />
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', zIndex: 1000, elevation: 1000 },
  title: { fontSize: 34, fontWeight: '900', color: colors.text, marginTop: 28 },
  kicker: { color: colors.gold, letterSpacing: 4, fontSize: 11, fontWeight: '700', marginTop: 10 },
  track: { position: 'absolute', bottom: 90, width: 140, height: 3, borderRadius: 2, backgroundColor: colors.goldSoft, overflow: 'hidden' },
  thumb: { width: 60, height: 3, borderRadius: 2, backgroundColor: colors.gold },
});
