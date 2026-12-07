import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { notify } from '../../services/dialog';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useHeaderHeight } from '@react-navigation/elements';
import { api } from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { Agreement, ConversationDetails, Message } from '../../types';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import LuxeBackground from '../../components/ui/LuxeBackground';
import { gradients } from '../../constants/theme';

export default function ChatScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const headerHeight = useHeaderHeight();
  const [messages, setMessages] = useState<Message[]>([]);
  const [details, setDetails] = useState<ConversationDetails | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList<Message>>(null);

  const loadDetails = useCallback(async () => {
    try { setDetails(await api.getConversation(conversationId!)); } catch (e: any) { setError(e.message); }
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId) return;
    let active = true;
    const socket = getSocket();

    const onMessage = (msg: Message) => {
      if (msg.conversation_id !== conversationId) return;
      // Ignore a message we already have (e.g. our own, added after sending).
      setMessages((prev) => (prev.some((m) => m.message_id === msg.message_id) ? prev : [...prev, msg]));
      if (msg.sender_id !== user?.user_id) api.markRead(conversationId).catch(() => {});
    };
    const onRead = (e: { conversationId: string; readerId: string }) => {
      if (e.conversationId !== conversationId || e.readerId === user?.user_id) return;
      const now = new Date().toISOString();
      setMessages((prev) => prev.map((m) => (m.sender_id === user?.user_id && !m.read_at ? { ...m, read_at: now } : m)));
    };
    const onAgreement = (a: Agreement) => { if (a.conversation_id === conversationId) loadDetails(); };
    const loadMessages = async () => {
      try {
        const data: Message[] = await api.getMessages(conversationId);
        if (active) { setMessages(data); setError(null); }
        api.markRead(conversationId).catch(() => {});
      } catch (e: any) {
        if (active) setError(e.message);
      }
    };
    let connectedBefore = socket.connected;
    const join = () => {
      socket.emit('conversation:join', conversationId);
      // After a reconnect, fetch again so messages sent while offline appear.
      if (connectedBefore) loadMessages();
      connectedBefore = true;
    };

    socket.on('message:new', onMessage);
    socket.on('messages:read', onRead);
    socket.on('agreement:updated', onAgreement);
    socket.on('connection:updated', loadDetails);
    socket.on('connect', join); // re-join after a reconnect
    if (socket.connected) socket.emit('conversation:join', conversationId);

    loadMessages();
    loadDetails();

    return () => {
      active = false;
      socket.off('message:new', onMessage);
      socket.off('messages:read', onRead);
      socket.off('agreement:updated', onAgreement);
      socket.off('connection:updated', loadDetails);
      socket.off('connect', join);
      socket.emit('conversation:leave', conversationId);
    };
  }, [conversationId, user?.user_id, loadDetails]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setText('');
    try {
      const msg: Message = await api.sendMessage(conversationId!, body);
      setMessages((prev) => (prev.some((m) => m.message_id === msg.message_id) ? prev : [...prev, msg]));
    } catch (e: any) {
      setText(body); // give the text back so it isn't lost
      notify('Message not sent', e.message);
    } finally {
      setSending(false);
    }
  };

  const respond = async (status: 'Accepted' | 'Declined') => {
    if (!details?.connection) return;
    try { await api.respondToConnection(details.connection.connection_id, status); loadDetails(); }
    catch (e: any) { notify('Error', e.message); }
  };

  const connection = details?.connection;
  const iReceivedRequest = connection?.status === 'Pending' && connection.provider_id === user?.user_id;
  const declined = connection?.status === 'Declined';
  const lastMine = [...messages].reverse().find((m) => m.sender_id === user?.user_id);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, minHeight: 0 }}
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
      keyboardVerticalOffset={headerHeight}
    >
      <Stack.Screen options={{ title: details?.other_user?.full_name ?? 'Chat' }} />
      <LuxeBackground>
        {iReceivedRequest && (
          <View style={s.banner}>
            <Text style={s.bannerText}>{details?.other_user?.full_name} wants to connect with you.</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={s.smallBtn} onPress={() => respond('Accepted')}><Text style={s.smallBtnText}>Accept</Text></TouchableOpacity>
              <TouchableOpacity style={s.smallBtnOutline} onPress={() => respond('Declined')}><Text style={s.smallBtnOutlineText}>Decline</Text></TouchableOpacity>
            </View>
          </View>
        )}
        {connection?.status === 'Pending' && !iReceivedRequest && (
          <View style={s.banner}><Text style={s.bannerText}>Request sent. You can still chat while they decide.</Text></View>
        )}

        {/* Agreements made in this chat */}
        <ScrollView horizontal style={s.agreements} contentContainerStyle={{ gap: 8, padding: 8 }} showsHorizontalScrollIndicator={false}>
          {!declined && (
            <TouchableOpacity style={s.chipPrimary} onPress={() => router.push({ pathname: '/agreements/create', params: { conversationId } })}>
              <Ionicons name="add" size={16} color="#0A0A0A" />
              <Text style={s.chipPrimaryText}>Propose agreement</Text>
            </TouchableOpacity>
          )}
          {details?.agreements.map((a) => (
            <TouchableOpacity key={a.agreement_id} style={s.chip} onPress={() => router.push(`/agreements/${a.agreement_id}`)}>
              <Text style={s.chipText} numberOfLines={1}>{a.service_description}</Text>
              <Text style={s.chipStatus}>{a.status}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <FlatList
          ref={listRef}
          style={{ flex: 1, minHeight: 0 }}
          data={messages}
          keyExtractor={(m) => m.message_id}
          contentContainerStyle={{ padding: 16, paddingBottom: 20 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={<Text style={s.empty}>{error ?? 'No messages yet. Say hello!'}</Text>}
          renderItem={({ item }) => {
            const mine = item.sender_id === user?.user_id;
            return (
              <View>
                {mine ? (
                  <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.bubble, s.mine]}>
                    <Text style={s.textMine}>{item.message_text}</Text>
                  </LinearGradient>
                ) : (
                  <View style={[s.bubble, s.theirs]}>
                    <Text style={s.sender}>{item.sender_name}</Text>
                    <Text style={s.textTheirs}>{item.message_text}</Text>
                  </View>
                )}
                <Text style={[s.time, mine && { alignSelf: 'flex-end' }]}>
                  {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
                {mine && item.message_id === lastMine?.message_id && (
                  <Text style={s.seen}>{item.read_at ? 'Seen' : 'Sent'}</Text>
                )}
              </View>
            );
          }}
        />
        {declined ? (
          <Text style={s.declined}>This connection request was declined.</Text>
        ) : (
          <View style={s.composer}>
            <TextInput keyboardAppearance="dark"
              style={s.input}
              placeholder="Type a message..."
              value={text}
              onChangeText={setText}
              placeholderTextColor="#7A766B"
              maxLength={4000}
              multiline
              blurOnSubmit={false}
              onKeyPress={(e: any) => {
                // On a computer keyboard: Enter sends, Shift+Enter adds a new line.
                if (Platform.OS === 'web' && e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            <TouchableOpacity onPress={send} disabled={!text.trim() || sending} style={(!text.trim() || sending) && { opacity: 0.5 }}>
              <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.send}>
                <Ionicons name="send" size={18} color="#0A0A0A" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </LuxeBackground>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  background: { flex: 1, backgroundColor: '#0A0A0A' },
  banner: { backgroundColor: '#2A2410', padding: 12, gap: 8 },
  bannerText: { color: '#E8CF7A' },
  smallBtn: { backgroundColor: '#D4AF37', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  smallBtnText: { color: '#0A0A0A', fontWeight: '600' },
  smallBtnOutline: { borderWidth: 1, borderColor: '#D4AF37', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8 },
  smallBtnOutlineText: { color: '#D4AF37', fontWeight: '600' },
  agreements: { flexGrow: 0, backgroundColor: 'rgba(16,16,16,0.95)', borderBottomWidth: 1, borderBottomColor: '#2C2A24' },
  chipPrimary: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#D4AF37', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  chipPrimaryText: { color: '#0A0A0A', fontWeight: '600', fontSize: 13 },
  chip: { borderWidth: 1, borderColor: '#5C4A1A', backgroundColor: '#2A2410', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, maxWidth: 200 },
  chipText: { color: '#F3F0E6', fontSize: 13 },
  chipStatus: { color: '#D4AF37', fontSize: 11, fontWeight: '600' },
  bubble: { padding: 12, borderRadius: 16, marginVertical: 4, maxWidth: '80%' },
  mine: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  time: { fontSize: 10, color: '#7A766B', marginHorizontal: 6, marginBottom: 2 },
  theirs: { backgroundColor: '#1A1814', alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#3A3120' },
  sender: { fontSize: 11, color: '#D4AF37', marginBottom: 4, fontWeight: '600' },
  textMine: { color: '#0A0A0A', fontSize: 15, fontWeight: '500' },
  textTheirs: { color: '#F3F0E6', fontSize: 15 },
  seen: { alignSelf: 'flex-end', fontSize: 11, color: '#A39E8F', marginRight: 4 },
  empty: { textAlign: 'center', color: '#A39E8F', marginTop: 30 },
  declined: { textAlign: 'center', color: '#A39E8F', padding: 16, backgroundColor: '#161616' },
  composer: { flexDirection: 'row', padding: 12, backgroundColor: 'rgba(16,16,16,0.97)', borderTopWidth: 1, borderTopColor: '#2C2A24', alignItems: 'center' },
  input: { color: '#F3F0E6', flex: 1, backgroundColor: '#0A0A0A', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12, marginRight: 10, fontSize: 15, maxHeight: 120 },
  send: { backgroundColor: '#D4AF37', width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
});
