import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients } from '../../constants/theme';

/** Initials inside a gold gradient ring. */
export default function Avatar({ name, size = 48 }: { name?: string | null; size?: number }) {
  const initials = (name ?? '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?';
  const ring = Math.max(2, Math.round(size / 22));
  return (
    <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size / 2, padding: ring }}>
      <View style={[s.inner, { borderRadius: size / 2 }]}>
        <Text style={[s.text, { fontSize: size * 0.36 }]}>{initials}</Text>
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  inner: { flex: 1, backgroundColor: colors.cardHigh, alignItems: 'center', justifyContent: 'center' },
  text: { color: colors.goldLight, fontWeight: '800', letterSpacing: 0.5 },
});
