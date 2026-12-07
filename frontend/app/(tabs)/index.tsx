import { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import LuxeBackground from '../../components/ui/LuxeBackground';
import GoldCard from '../../components/ui/GoldCard';
import Avatar from '../../components/ui/Avatar';
import SectionTitle from '../../components/ui/SectionTitle';
import { colors } from '../../constants/theme';

const CATEGORIES = [
  { label: 'Programming', icon: 'code-slash' },
  { label: 'Design', icon: 'color-palette' },
  { label: 'Music', icon: 'musical-notes' },
  { label: 'Languages', icon: 'language' },
  { label: 'Business', icon: 'briefcase' },
  { label: 'Fitness', icon: 'barbell' },
  { label: 'Mathematics', icon: 'calculator' },
  { label: 'Cooking', icon: 'restaurant' },
  { label: 'Photography', icon: 'camera' },
  { label: 'Writing', icon: 'create' },
  { label: 'Technology', icon: 'hardware-chip' },
] as const;

export default function Home() {
  const { user } = useAuth();
  const router = useRouter();
  const [providers, setProviders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data: any[] = await api.searchProviders({});
      setProviders(data.slice(0, 6));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const firstName = user?.full_name?.split(' ')[0] || 'there';

  return (
    <LuxeBackground>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.gold} colors={[colors.gold]} />}>
        <View style={s.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.hello}>Welcome back,</Text>
            <Text style={s.name}>{firstName}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/profile')}><Avatar name={user?.full_name} size={48} /></TouchableOpacity>
        </View>

        <GoldCard highlight style={s.hero}>
          <Text style={s.heroKicker}>SKILL UP TODAY</Text>
          <Text style={s.heroTitle}>Find someone who can teach you anything.</Text>
          <TouchableOpacity style={s.heroBtn} onPress={() => router.push('/(tabs)/discover')}>
            <Ionicons name="search" size={16} color={colors.gold} />
            <Text style={s.heroBtnText}>Browse skills</Text>
          </TouchableOpacity>
          <Ionicons name="school" size={110} color="rgba(10,10,10,0.12)" style={s.heroIcon} />
        </GoldCard>

        <SectionTitle title="Categories" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 6 }}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity key={c.label} style={s.cat} onPress={() => router.push({ pathname: '/(tabs)/discover', params: { category: c.label } })}>
              <View style={s.catIcon}><Ionicons name={c.icon} size={22} color={colors.gold} /></View>
              <Text style={s.catText}>{c.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <SectionTitle title="Top providers" action="See all" onAction={() => router.push('/(tabs)/discover')} />
        {loading ? (
          <ActivityIndicator size="large" color={colors.gold} style={{ marginTop: 20 }} />
        ) : error ? (
          <Text style={s.error}>{error}</Text>
        ) : providers.length === 0 ? (
          <Text style={s.empty}>No providers yet. Be the first: add a skill on your profile.</Text>
        ) : (
          providers.map((p) => (
            <TouchableOpacity key={p.user_id} activeOpacity={0.85} onPress={() => router.push(`/users/${p.user_id}`)}>
              <GoldCard style={s.provider}>
                <Avatar name={p.full_name} size={52} />
                <View style={{ flex: 1 }}>
                  <Text style={s.pName}>{p.full_name}</Text>
                  <View style={s.metaRow}>
                    <Ionicons name="location-outline" size={13} color={colors.faint} />
                    <Text style={s.pMeta}>{p.location || 'Remote'}</Text>
                    <Text style={s.dot}>•</Text>
                    <Text style={s.pMeta}>{p.skill_count || 0} skill{p.skill_count === 1 ? "" : "s"}</Text>
                  </View>
                </View>
                <View style={s.ratingPill}>
                  <Ionicons name="star" size={12} color={colors.onGold} />
                  <Text style={s.ratingText}>{Number(p.average_rating || 0).toFixed(1)}</Text>
                </View>
              </GoldCard>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </LuxeBackground>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 56, paddingBottom: 30, width: '100%', maxWidth: 720, alignSelf: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  hello: { color: colors.muted, fontSize: 14 },
  name: { color: colors.text, fontSize: 28, fontWeight: '900' },
  hero: { padding: 22, overflow: 'hidden', marginBottom: 20 },
  heroKicker: { color: 'rgba(10,10,10,0.6)', fontWeight: '800', letterSpacing: 2, fontSize: 11 },
  heroTitle: { color: colors.onGold, fontSize: 22, fontWeight: '900', marginTop: 6, marginBottom: 16, maxWidth: '80%' },
  heroBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.onGold, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  heroBtnText: { color: colors.gold, fontWeight: '800' },
  heroIcon: { position: 'absolute', right: -14, bottom: -18 },
  cat: { width: 92, alignItems: 'center', paddingVertical: 14, borderRadius: 16, borderWidth: 1, borderColor: colors.goldBorder, backgroundColor: colors.card },
  catIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.goldSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  catText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  provider: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pName: { color: colors.text, fontSize: 16, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  pMeta: { color: colors.muted, fontSize: 12 },
  dot: { color: colors.faint, marginHorizontal: 2 },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.gold, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 },
  ratingText: { color: colors.onGold, fontWeight: '800', fontSize: 12 },
  error: { color: colors.danger, textAlign: 'center', marginTop: 20 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 20 },
});
