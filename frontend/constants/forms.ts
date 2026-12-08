import { StyleSheet } from 'react-native';
import { colors } from './theme';

/** Shared look for the sign-in and account forms. */
export const form = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 24 },
  title: { fontSize: 26, fontWeight: '800', color: colors.gold, marginBottom: 6 },
  subtitle: { color: colors.muted, marginBottom: 24, lineHeight: 20 },
  label: { fontSize: 12, color: colors.muted, marginBottom: 6, marginTop: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, marginBottom: 12, color: colors.text, backgroundColor: colors.card },
  btn: { backgroundColor: colors.gold, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: colors.onGold, fontWeight: '700', fontSize: 16 },
  btnOutline: { borderWidth: 1, borderColor: colors.gold, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  btnOutlineText: { color: colors.gold, fontWeight: '700' },
  btnDanger: { backgroundColor: colors.danger, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  link: { color: colors.gold, fontWeight: '600', textAlign: 'center', marginTop: 18 },
  error: { color: colors.danger, marginBottom: 12 },
  note: { color: colors.goldText, backgroundColor: colors.goldSoft, padding: 12, borderRadius: 10, marginBottom: 16, lineHeight: 20 },
});
