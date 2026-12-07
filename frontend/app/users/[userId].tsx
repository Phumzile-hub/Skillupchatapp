import { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { notify } from '../../services/dialog';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import ShareButton from '../../components/ShareButton';
import Avatar from '../../components/ui/Avatar';
import GoldButton from '../../components/ui/GoldButton';
import LuxeBackground from '../../components/ui/LuxeBackground';
import { shareProfile, shareSkill } from '../../services/share';

export default function ProviderDetails() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [provider, setProvider] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.getPublicProfile(userId!).then(setProvider).catch((e) => setError(e.message)); }, [userId]);

  const connect = async () => {
    setBusy(true);
    try { const res: any = await api.createConnection(userId!); router.push(`/chat/${res.conversationId}`); }
    catch (e: any) { notify('Connection error', e.message); }
    finally { setBusy(false); }
  };

  if (error) return <Text style={{ padding: 24, color: '#F87171' }}>{error}</Text>;
  if (!provider) return <Text style={{ padding: 24, color: '#A39E8F' }}>Loading...</Text>;
  const isMe = user?.user_id === userId;

  return (
    <LuxeBackground>
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
      <View style={s.headerRow}>
        <Avatar name={provider.full_name} size={72} />
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{provider.full_name}</Text>
          <Text style={s.meta}>{provider.location ?? '-'} - {Number(provider.averageRating ?? 0).toFixed(1)} ({provider.reviewCount} review{provider.reviewCount === 1 ? "" : "s"})</Text>
        </View>
        <ShareButton onPress={() => shareProfile(userId!, provider.full_name)} />
      </View>
      <Text style={s.bio}>{provider.bio ?? 'No bio yet.'}</Text>
      <Text style={s.sectionTitle}>Skills</Text>
      {provider.skills.length === 0 && <Text style={s.meta}>No skills listed yet.</Text>}
      {provider.skills.map((sk: any) => (
        <View key={sk.user_skill_id} style={s.card}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={s.skillName}>{sk.skill_name}</Text>
              <Text style={s.skillMeta}>{sk.category_name} - {sk.proficiency} - {sk.experience_years}y</Text>
            </View>
            <ShareButton label="Share skill" onPress={() => shareSkill(userId!, sk.skill_name)} />
          </View>
          {sk.description ? <Text style={s.skillDesc}>{sk.description}</Text> : null}
        </View>
      ))}
      {!isMe && <GoldButton title="Connect & chat" icon="chatbubbles" onPress={connect} loading={busy} style={{ marginTop: 20 }} />}

      {/* Services rendered and reviews */}
      <View style={s.statsRow}>
        <View style={s.statBox}>
          <Text style={s.statValue}>{provider.completedServices ?? 0}</Text>
          <Text style={s.statLabel}>Sessions completed</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statValue}>{provider.reviewCount > 0 ? Number(provider.averageRating).toFixed(1) : '–'}</Text>
          <Text style={s.statLabel}>Average rating</Text>
        </View>
      </View>
      <Text style={s.sectionTitle}>Reviews</Text>
      {(provider.reviews ?? []).length === 0 && <Text style={s.meta}>No reviews yet.</Text>}
      {(provider.reviews ?? []).map((r: any) => (
        <View key={r.review_id} style={s.review}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={s.reviewer}>{r.reviewer_name}</Text>
            <Text style={s.stars}>{'★'.repeat(r.rating)}<Text style={{ color: '#3A372F' }}>{'★'.repeat(5 - r.rating)}</Text></Text>
          </View>
          <Text style={s.reviewService}>{r.service_description} · {new Date(r.created_at).toLocaleDateString()}</Text>
          {r.comment ? <Text style={s.reviewText}>{r.comment}</Text> : null}
        </View>
      ))}
    </ScrollView>
    </LuxeBackground>
  );
}

const s = StyleSheet.create({
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 24 },
  statBox: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: '#3A3120', backgroundColor: 'rgba(212,175,55,0.07)' },
  statValue: { color: '#D4AF37', fontSize: 22, fontWeight: '900' },
  statLabel: { color: '#A39E8F', fontSize: 12, marginTop: 2 },
  review: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: '#2C2A24', backgroundColor: 'rgba(22,22,22,0.9)', marginBottom: 10 },
  reviewer: { color: '#F3F0E6', fontWeight: '700' },
  stars: { color: '#D4AF37', fontSize: 14, letterSpacing: 1 },
  reviewService: { color: '#7A766B', fontSize: 12, marginTop: 2 },
  reviewText: { color: '#F3F0E6', marginTop: 6, lineHeight: 20 },
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: '#3A3120', backgroundColor: 'rgba(22,22,22,0.9)' },
  name: { fontSize: 24, fontWeight: '700', color: '#D4AF37' },
  meta: { color: '#A39E8F', marginVertical: 4 },
  bio: { marginVertical: 12, color: '#F3F0E6' },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#F3F0E6', marginTop: 12, marginBottom: 12 },
  card: { padding: 14, backgroundColor: 'rgba(22,22,22,0.9)', borderWidth: 1, borderColor: '#3A3120', borderLeftWidth: 3, borderLeftColor: '#D4AF37', borderRadius: 14, marginBottom: 10 },
  skillName: { fontWeight: '700', color: '#D4AF37' },
  skillMeta: { color: '#A39E8F', fontSize: 12 },
  skillDesc: { marginTop: 6, color: '#F3F0E6' },
  btn: { backgroundColor: '#D4AF37', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  btnText: { color: '#0A0A0A', fontWeight: '700' },
});