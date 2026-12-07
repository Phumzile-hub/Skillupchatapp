import { ReactNode } from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients } from '../../constants/theme';

/** Black screen with a warm gold glow and thin gold rings in the corners. */
export default function LuxeBackground({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={s.root}>
      <LinearGradient colors={gradients.screen} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <View style={[s.glow, { top: -160, right: -120 }]} />
        <View style={[s.ring, { top: -90, right: -90, width: 260, height: 260, borderRadius: 130 }]} />
        <View style={[s.ring, { top: -40, right: -40, width: 160, height: 160, borderRadius: 80, opacity: 0.18 }]} />
        <View style={[s.ring, { bottom: -140, left: -110, width: 300, height: 300, borderRadius: 150, opacity: 0.12 }]} />
        <View style={[s.line, { top: 120, left: -40, transform: [{ rotate: '-35deg' }] }]} />
      </View>
      <View style={[s.content, style]}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, minHeight: 0, backgroundColor: colors.bg, overflow: 'hidden' },
  content: { flex: 1, minHeight: 0 },
  glow: { position: 'absolute', width: 380, height: 380, borderRadius: 190, backgroundColor: colors.gold, opacity: 0.07 },
  ring: { position: 'absolute', borderWidth: 1, borderColor: colors.gold, opacity: 0.25 },
  line: { position: 'absolute', width: 220, height: 1, backgroundColor: colors.gold, opacity: 0.15 },
});
