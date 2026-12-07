import { useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, TouchableOpacity, LayoutAnimation, Platform, UIManager } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import LuxeBackground from '../components/ui/LuxeBackground';
import GoldButton from '../components/ui/GoldButton';
import Crest from '../components/ui/Crest';
import { colors } from '../constants/theme';

if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

const FEATURES = [
  {
    icon: 'search', title: 'Find skilled people', text: 'Search by skill, category or location.',
    steps: ['Type a skill like "guitar" or "Python"', 'Filter by category: Music, Design, Programming...', 'Open a profile to see skills, experience and ratings'],
  },
  {
    icon: 'chatbubbles', title: 'Chat in real time', text: 'Ask questions and agree on lessons.',
    steps: ['Tap "Connect & chat" on someone’s profile', 'Messages arrive instantly, with "Seen" receipts', 'Propose an agreement: service, price and duration'],
  },
  {
    icon: 'ribbon', title: 'Build your reputation', text: 'Get reviewed after every session.',
    steps: ['Add your skills and experience to your profile', 'Complete agreements with learners', 'Earn star ratings that show on your profile'],
  },
] as const;

export default function Onboarding() {
  const router = useRouter();
  const { user, loading, needsVerification } = useAuth();
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (title: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpen((o) => (o === title ? null : title));
  };

  if (loading) {
    return <LuxeBackground style={{ justifyContent: 'center' }}><ActivityIndicator size="large" color={colors.gold} /></LuxeBackground>;
  }
  if (user) return <Redirect href="/(tabs)" />;
  if (needsVerification) return <Redirect href="/verify-email" />;

  return (
    <LuxeBackground>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.hero}>
          <Crest size={120} />
          <Text style={s.kicker}>LEARN  ·  TEACH  ·  GROW</Text>
          <Text style={s.title}>Skill Up <Text style={s.titleGold}>Chat</Text></Text>
          <Text style={s.subtitle}>Find skills. Get help. Grow together.</Text>
        </View>

        <View style={s.features}>
          {FEATURES.map((f) => {
            const isOpen = open === f.title;
            return (
              <View key={f.title} style={[s.feature, isOpen && s.featureOpen]}>
                <TouchableOpacity activeOpacity={0.8} onPress={() => toggle(f.title)} style={s.featureRow}
                  accessibilityRole="button" accessibilityState={{ expanded: isOpen }}>
                  <View style={s.featureIcon}><Ionicons name={f.icon} size={20} color={colors.gold} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.featureTitle}>{f.title}</Text>
                    <Text style={s.featureText}>{f.text}</Text>
                  </View>
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.gold} />
                </TouchableOpacity>
                {isOpen && (
                  <View style={s.steps}>
                    {f.steps.map((step, i) => (
                      <View key={step} style={s.step}>
                        <View style={s.stepNum}><Text style={s.stepNumText}>{i + 1}</Text></View>
                        <Text style={s.stepText}>{step}</Text>
                      </View>
                    ))}
                    <GoldButton title="Get started" icon="arrow-forward" small onPress={() => router.push('/(auth)/register')} style={{ alignSelf: 'flex-start', marginTop: 12 }} />
                  </View>
                )}
              </View>
            );
          })}
        </View>

        <View>
          <GoldButton title="Create account" icon="sparkles" onPress={() => router.push('/(auth)/register')} />
          <GoldButton title="I already have an account" variant="outline" onPress={() => router.push('/(auth)/login')} />
        </View>
      </ScrollView>
    </LuxeBackground>
  );
}

const s = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'space-between', padding: 24, paddingTop: 70, paddingBottom: 40, width: '100%', maxWidth: 520, alignSelf: 'center' },
  hero: { alignItems: 'center' },
  kicker: { color: colors.gold, letterSpacing: 4, fontSize: 11, fontWeight: '700', marginTop: 24 },
  title: { fontSize: 38, fontWeight: '900', color: colors.text, marginTop: 8 },
  titleGold: { color: colors.gold },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 6 },
  features: { gap: 12, marginVertical: 32 },
  feature: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.goldBorder, backgroundColor: 'rgba(22,22,22,0.8)' },
  featureOpen: { borderColor: colors.gold, backgroundColor: 'rgba(30,26,16,0.95)' },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  steps: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.goldBorder, gap: 10 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: colors.onGold, fontWeight: '800', fontSize: 12 },
  stepText: { flex: 1, color: colors.text, fontSize: 14 },
  featureIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.goldLine },
  featureTitle: { color: colors.text, fontWeight: '700', fontSize: 15 },
  featureText: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
