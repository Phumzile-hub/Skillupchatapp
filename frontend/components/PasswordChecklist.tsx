import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { passwordRules } from '../services/password';
import { colors } from '../constants/theme';

export default function PasswordChecklist({ password, email }: { password: string; email?: string }) {
  return (
    <View style={s.box}>
      {passwordRules(password, email).map((r) => (
        <View key={r.label} style={s.row}>
          <Ionicons name={r.ok ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={r.ok ? colors.gold : colors.faint} />
          <Text style={[s.text, r.ok && s.ok]}>{r.label}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  box: { marginBottom: 12, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  text: { color: colors.faint, fontSize: 13 },
  ok: { color: colors.goldText },
});
