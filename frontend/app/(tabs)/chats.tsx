import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../services/api';
import { getSocket } from '../../services/socket';
import { Conversation } from '../../types';
import LuxeBackground from '../../components/ui/LuxeBackground';
import Avatar from '../../components/ui/Avatar';
import { Ionicons } from '@expo/vector-icons';

export default function Chats() {
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      setConversations(await api.listConversations());
    } catch (e: any) {
      setError(e.message);
    }
  }, []);

  // Reload whenever the tab is opened (e.g. after reading a chat).
  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Live updates when a new message or chat arrives.
  useEffect(() => {
    const socket = getSocket();
    socket.on('conversation:updated', load);
    return () => { socket.off('conversation:updated', load); };
  }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  return (
    <LuxeBackground>
    <View style={s.container}>
      <Text style={s.heading}>Chats</Text>
      <Text style={s.sub}>Your conversations and agreements</Text>
      <FlatList
        data={conversations}
        keyExtractor={(i) => i.conversation_id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#D4AF37" colors={['#D4AF37']} />}
        renderItem={({ item }) => (
          <TouchableOpacity style={s.row} activeOpacity={0.85} onPress={() => router.push(`/chat/${item.conversation_id}`)}>
            <Avatar name={item.other_name} size={50} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[s.name, item.unread_count > 0 && s.bold]}>{item.other_name ?? 'Chat'}</Text>
              <Text style={[s.preview, item.unread_count > 0 && s.bold]} numberOfLines={1}>
                {item.last_message ?? 'Say hello'}
              </Text>
              <Text style={s.time}>{new Date(item.updated_at).toLocaleDateString()}</Text>
            </View>
            {item.unread_count > 0 && (
              <View style={s.badge}><Text style={s.badgeText}>{item.unread_count}</Text></View>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={{ alignItems: 'center', marginTop: 40, gap: 10 }}>
            <Ionicons name={error ? 'cloud-offline-outline' : 'chatbubbles-outline'} size={44} color="#5C4A1A" />
            <Text style={s.empty}>{error ?? 'No conversations yet. Find someone on Discover and tap Connect.'}</Text>
          </View>
        }
      />
    </View>
    </LuxeBackground>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingTop: 56, width: '100%', maxWidth: 720, alignSelf: 'center' },
  heading: { fontSize: 28, fontWeight: '900', color: '#F3F0E6', paddingHorizontal: 20 },
  sub: { color: '#A39E8F', paddingHorizontal: 20, marginTop: 4, marginBottom: 12 },
  row: { marginHorizontal: 16, marginBottom: 10, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: '#3A3120', backgroundColor: 'rgba(22,22,22,0.9)', flexDirection: 'row', alignItems: 'center' },
  name: { color: '#F3F0E6', fontSize: 16, fontWeight: '600', marginBottom: 2 },
  preview: { color: '#A39E8F', fontSize: 14 },
  bold: { fontWeight: '700', color: '#F3F0E6' },
  time: { color: '#7A766B', fontSize: 11, marginTop: 4 },
  badge: { backgroundColor: '#D4AF37', shadowColor: '#D4AF37', shadowOpacity: 0.5, shadowRadius: 6, elevation: 3, minWidth: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, marginLeft: 8 },
  badgeText: { color: '#0A0A0A', fontSize: 12, fontWeight: '700' },
  empty: { textAlign: 'center', color: '#A39E8F', paddingHorizontal: 30 },
});
