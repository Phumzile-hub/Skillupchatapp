import { ReactNode } from 'react';
import { StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, gradients, shadow } from '../../constants/theme';

/** Dark card with a soft gradient and thin gold edge. `highlight` makes it gold. */
export default function GoldCard({ children, style, highlight }: { children: ReactNode; style?: StyleProp<ViewStyle>; highlight?: boolean }) {
  return (
    <LinearGradient
      colors={highlight ? gradients.gold : gradients.card}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[s.card, highlight ? shadow.gold : shadow.soft, highlight && { borderColor: 'transparent' }, style]}
    >
      {children}
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, borderColor: colors.goldBorder, padding: 16, marginBottom: 12 },
});
