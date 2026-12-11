import { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '../../context/AuthContext';  
import { api } from '../../services/api';              
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import LuxeBackground from '../../components/ui/LuxeBackground';
import GoldCard from '../../components/ui/GoldCard';
import GoldButton from '../../components/ui/GoldButton';
import Avatar from '../../components/ui/Avatar';
import { colors, gradients } from '../../constants/theme';

export default function Profile() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [skills, setSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState<{ avg: number; count: number } | null>(null);

  // This will re-fetch skills every time you navigate to this screen
  useFocusEffect(
    useCallback(() => {
      // Signed out (e.g. just tapped Log out): nothing to load.
      if (!user) return;
      const loadSkills = async () => {
        try {
          const data = await api.getMySkills();
          setSkills(data as any[]);
          const pub: any = await api.getPublicProfile(user.user_id);
          setRating({ avg: Number(pub.averageRating ?? 0), count: Number(pub.reviewCount ?? 0) });
        } catch (e) {
          console.warn('Could not load profile skills', e);
        } finally {
          setLoading(false);
        }
      };
      loadSkills();
    }, [user?.user_id])
  );

  return (
    <LuxeBackground>
    <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <GoldCard style={s.header}>
        <LinearGradient colors={gradients.goldSoft} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.banner}>
          <Ionicons name="diamond-outline" size={90} color="rgba(212,175,55,0.12)" style={{ position: 'absolute', right: 10, top: -10 }} />
        </LinearGradient>
        <View style={s.avatarWrap}><Avatar name={user?.full_name} size={96} /></View>
        <Text style={s.name}>{user?.full_name || 'Your Profile'}</Text>
        <View style={s.locRow}>
          <Ionicons name="location-outline" size={14} color={colors.faint} />
          <Text style={s.title}>{user?.location || 'Add your location'}</Text>
        </View>
        <View style={s.stats}>
          <View style={s.stat}>
            <Text style={s.statValue}>{rating && rating.count > 0 ? rating.avg.toFixed(1) : '–'}</Text>
            <Text style={s.statLabel}>Rating</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.stat}>
            <Text style={s.statValue}>{rating?.count ?? 0}</Text>
            <Text style={s.statLabel}>Reviews</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.stat}>
            <Text style={s.statValue}>{skills.length}</Text>
            <Text style={s.statLabel}>Skills</Text>
          </View>
        </View>
        <GoldButton title="Edit profile" icon="create-outline" variant="outline" small onPress={() => router.push('/account/edit')} style={{ alignSelf: 'center', marginTop: 14 }} />
      </GoldCard>

      {/* My Skills */}
      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>My Skills</Text>
        <TouchableOpacity onPress={() => router.push('/skills/add')}>
          <Text style={s.viewAll}>Add +</Text>
        </TouchableOpacity>
      </View>
      
      <View style={s.skillsGrid}>
        {skills.length === 0 ? (
          <Text style={s.emptyText}>No skills added yet. Tap "Add +" to create one.</Text>
        ) : (
          skills.map((sk, index) => (
            <View key={sk.user_skill_id ?? index} style={s.skillBadge}>
              <Text style={s.skillText}>{sk.skill_name}</Text>
            </View>
          ))
        )}
      </View>

      {/* Experience */}
      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>About me</Text>
      </View>
      <View style={s.experienceBox}>
        <Ionicons name="information-circle" size={20} color="#A39E8F" />
        <Text style={s.experienceText}>{user?.bio || 'No bio yet.'}</Text>
      </View>

      <GoldButton title="Add a new skill" icon="add-circle-outline" onPress={() => router.push('/skills/add')} style={{ marginBottom: 20 }} />

      {/* Account */}
      <Text style={[s.sectionTitle, { marginTop: 12, marginBottom: 8 }]}>Account</Text>
      <View style={s.menu}>
        {[
          { icon: 'create-outline', label: 'Edit profile', href: '/account/edit' },
          { icon: 'key-outline', label: 'Change password', href: '/account/password' },
          { icon: 'trash-outline', label: 'Delete account', href: '/account/delete' },
        ].map((item, i) => (
          <TouchableOpacity key={item.href} style={[s.menuRow, i > 0 && s.menuDivider]} onPress={() => router.push(item.href as any)}>
            <Ionicons name={item.icon as any} size={20} color="#D4AF37" />
            <Text style={s.menuText}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={18} color="#7A766B" />
          </TouchableOpacity>
        ))}
      </View>
      <Text style={s.emailText}>Signed in as {user?.email}</Text>

      <TouchableOpacity style={s.logoutBtn} onPress={signOut}>
        <Text style={s.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
    </LuxeBackground>
  );
}

const s = StyleSheet.create({
  menu: { backgroundColor: '#161616', borderRadius: 12, borderWidth: 1, borderColor: '#2C2A24', marginBottom: 12 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  menuDivider: { borderTopWidth: 1, borderTopColor: '#2C2A24' },
  menuText: { flex: 1, color: '#F3F0E6', fontSize: 15 },
  emailText: { color: '#7A766B', fontSize: 12, textAlign: 'center', marginBottom: 4 },
  content: { padding: 20, paddingTop: 56, width: '100%', maxWidth: 720, alignSelf: 'center' },
  header: { alignItems: 'center', padding: 0, paddingBottom: 18, overflow: 'hidden', marginBottom: 24 },
  banner: { alignSelf: 'stretch', height: 90 },
  avatarWrap: { marginTop: -48, padding: 4, borderRadius: 60, backgroundColor: '#121212' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 14 },
  stats: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', marginHorizontal: 16, paddingVertical: 12, borderRadius: 14, backgroundColor: 'rgba(212,175,55,0.07)', borderWidth: 1, borderColor: '#3A3120' },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { color: '#D4AF37', fontSize: 20, fontWeight: '900' },
  statLabel: { color: '#A39E8F', fontSize: 12, marginTop: 2 },
  statDivider: { width: 1, height: 30, backgroundColor: '#3A3120' },
  avatarContainer: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#2A2410', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  name: { fontSize: 24, fontWeight: '900', color: '#F3F0E6', marginTop: 10, marginBottom: 4 },
  title: { fontSize: 13, color: '#A39E8F' },
  ratingBox: { backgroundColor: '#2A2410', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  ratingText: { color: '#D4AF37', fontWeight: '600', fontSize: 13 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#F3F0E6' },
  viewAll: { color: '#D4AF37', fontWeight: '600', fontSize: 14 },
  skillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  skillBadge: { borderWidth: 1, borderColor: '#5C4A1A', backgroundColor: '#2A2410', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  skillText: { color: '#D4AF37', fontWeight: '600' },
  emptyText: { color: '#A39E8F', fontStyle: 'italic' },
  experienceBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#161616', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#2C2A24', marginBottom: 30, gap: 10 },
  experienceText: { fontSize: 15, color: '#F3F0E6', flex: 1 },
  primaryBtn: { backgroundColor: '#D4AF37', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 12 },
  primaryBtnText: { color: '#0A0A0A', fontSize: 16, fontWeight: '700' },
  logoutBtn: { padding: 16, alignItems: 'center', marginBottom: 40 },
  logoutText: { color: '#F87171', fontWeight: '600' },
});