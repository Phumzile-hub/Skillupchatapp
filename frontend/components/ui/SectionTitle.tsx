import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../../constants/theme';

/** Heading with a short gold bar, and an optional action on the right. */
export default function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.row}>
      <View style={s.bar} />
      <Text style={s.title}>{title}</Text>
      {action && <TouchableOpacity onPress={onAction}><Text style={s.action}>{action}</Text></TouchableOpacity>}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 12, gap: 10 },
  bar: { width: 4, height: 18, borderRadius: 2, backgroundColor: colors.gold },
  title: { flex: 1, fontSize: 18, fontWeight: '800', color: colors.text, letterSpacing: 0.3 },
  action: { color: colors.gold, fontWeight: '700' },
});
