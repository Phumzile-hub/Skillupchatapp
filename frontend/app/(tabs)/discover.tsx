import { useEffect, useState } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import LuxeBackground from '../../components/ui/LuxeBackground';
import GoldCard from '../../components/ui/GoldCard';
import Avatar from '../../components/ui/Avatar';
import { colors, gradients } from '../../constants/theme';

// Categories seeded by the database migration.
const FILTERS: { label: string; value?: string }[] = [
  { label: 'All' },
  { label: 'Programming', value: 'Programming' },
  { label: 'Design', value: 'Design' },
  { label: 'Music', value: 'Music' },
  { label: 'Languages', value: 'Languages' },
  { label: 'Business', value: 'Business' },
  { label: 'Fitness', value: 'Fitness' },
  { label: 'Mathematics', value: 'Mathematics' },
  { label: 'Cooking', value: 'Cooking' },
  { label: 'Photography', value: 'Photography' },
  { label: 'Writing', value: 'Writing' },
  { label: 'Technology', value: 'Technology' },
];

export default function Discover() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const [q, setQ] = useState('');
  const [providers, setProviders] = useState<any[]>([]);
  const [category, setCategory] = useState<string | undefined>(params.category);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = async (cat = category) => {
    try {
      setError(null);
      setProviders(await api.searchProviders({ skill: q.trim() || undefined, category: cat }));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoaded(true);
    }
  };

  // Opening from a Home category
  useEffect(() => { setCategory(params.category); load(params.category); }, [params.category]);

  const pick = (cat?: string) => { setCategory(cat); load(cat); };

  return (
    <LuxeBackground>
      <View style={s.content}>
        <Text style={s.title}>Discover</Text>
        <Text style={s.subtitle}>Find the right person for what you want to learn.</Text>

        <View style={s.search}>
          <Ionicons name="search" size={20} color={colors.gold} />
          <TextInput
            style={s.searchInput}
            placeholder="Search a skill, e.g. guitar"
            placeholderTextColor={colors.faint}
            keyboardAppearance="dark"
            value={q}
            onChangeText={setQ}
            onSubmitEditing={() => load()}
            returnKeyType="search"
          />
          {q.length > 0 && (
            <TouchableOpacity onPress={() => { setQ(''); }}><Ionicons name="close-circle" size={18} color={colors.faint} /></TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.filters}>
          {FILTERS.map((f) => {
            const active = category === f.value;
            return (
              <TouchableOpacity key={f.label} onPress={() => pick(f.value)} activeOpacity={0.85}>
                {active ? (
                  <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.pill}>
                    <Text style={s.pillTextActive}>{f.label}</Text>
                  </LinearGradient>
                ) : (
                  <View style={[s.pill, s.pillIdle]}><Text style={s.pillText}>{f.label}</Text></View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <FlatList
          data={providers}
          keyExtractor={(i) => i.user_id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <TouchableOpacity activeOpacity={0.85} onPress={() => router.push(`/users/${item.user_id}`)}>
              <GoldCard style={s.card}>
                <Avatar name={item.full_name} size={54} />
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{item.full_name}</Text>
                  {item.bio ? <Text style={s.bio} numberOfLines={1}>{item.bio}</Text> : null}
                  <View style={s.metaRow}>
                    <Ionicons name="star" size={12} color={colors.gold} />
                    <Text style={s.rating}>{Number(item.average_rating || 0).toFixed(1)}</Text>
                    <Text style={s.meta}>· {item.skill_count || 0} skill{item.skill_count === 1 ? "" : "s"} · {item.location || 'Remote'}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.gold} />
              </GoldCard>
            </TouchableOpacity>
          )}
          ListEmptyComponent={loaded ? (
            <View style={s.emptyBox}>
              <Ionicons name={error ? 'cloud-offline-outline' : 'search-outline'} size={40} color={colors.goldLine} />
              <Text style={error ? s.error : s.empty}>{error ?? 'No one matches yet. Try another skill.'}</Text>
            </View>
          ) : null}
        />
      </View>
    </LuxeBackground>
  );
}

const s = StyleSheet.create({
  content: { flex: 1, padding: 20, paddingTop: 56, width: '100%', maxWidth: 720, alignSelf: 'center' },
  title: { color: colors.text, fontSize: 28, fontWeight: '900' },
  subtitle: { color: colors.muted, marginTop: 4, marginBottom: 16 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 16, height: 52, borderWidth: 1, borderColor: colors.goldBorder },
  searchInput: { flex: 1, fontSize: 16, color: colors.text },
  filters: { gap: 8, paddingVertical: 14 },
  pill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  pillIdle: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  pillText: { color: colors.muted, fontWeight: '600' },
  pillTextActive: { color: colors.onGold, fontWeight: '800' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { color: colors.text, fontSize: 16, fontWeight: '800' },
  bio: { color: colors.muted, fontSize: 13, marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  rating: { color: colors.gold, fontWeight: '800', fontSize: 12 },
  meta: { color: colors.faint, fontSize: 12 },
  emptyBox: { alignItems: 'center', marginTop: 40, gap: 10 },
  empty: { color: colors.muted, textAlign: 'center' },
  error: { color: colors.danger, textAlign: 'center' },
});
