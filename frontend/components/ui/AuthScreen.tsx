import { ReactNode } from 'react';
import { ScrollView, View, Text, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import LuxeBackground from './LuxeBackground';
import Crest from './Crest';
import { colors } from '../../constants/theme';

/** Shared frame for sign-in and account forms: glow background, crest, title. */
export default function AuthScreen({ title, subtitle, children, crest = true }: { title?: string; subtitle?: ReactNode; children: ReactNode; crest?: boolean }) {
  return (
    <LuxeBackground>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          {crest && <View style={s.crest}><Crest size={72} /></View>}
          {title && <Text style={s.title}>{title}</Text>}
          {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
          <View style={s.panel}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LuxeBackground>
  );
}

const s = StyleSheet.create({
  content: { padding: 24, paddingBottom: 48, width: '100%', maxWidth: 480, alignSelf: 'center' },
  crest: { alignItems: 'center', marginTop: 8, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '900', color: colors.text, textAlign: 'center' },
  subtitle: { color: colors.muted, textAlign: 'center', marginTop: 6, marginBottom: 4, lineHeight: 20 },
  panel: { marginTop: 20, padding: 20, borderRadius: 20, borderWidth: 1, borderColor: colors.goldBorder, backgroundColor: 'rgba(18,18,18,0.92)' },
});
