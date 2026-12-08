import { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { notify, confirmAction } from '../../services/dialog';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { getSocket } from '../../services/socket';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Agreement } from '../../types';
import ShareButton from '../../components/ShareButton';
import { shareAgreement } from '../../services/share';

export default function AgreementScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [agreement, setAgreement] = useState<Agreement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(0);

  const load = useCallback(async () => {
    try {
      const a: Agreement = await api.getAgreement(id!);
      setAgreement(a);
      if (a.my_rating) setRating(a.my_rating);
    } catch (e: any) { setError(e.message); }
  }, [id]);
  // Reload whenever the screen is opened again.
  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Live updates when the other person confirms, completes or cancels.
  const conversationId = agreement?.conversation_id;
  useEffect(() => {
    if (!conversationId) return;
    const socket = getSocket();
    const join = () => socket.emit('conversation:join', conversationId);
    const onUpdate = (a: Agreement) => { if (a.agreement_id === id) load(); };
    socket.on('agreement:updated', onUpdate);
    socket.on('connect', join);
    if (socket.connected) join();
    return () => {
      socket.off('agreement:updated', onUpdate);
      socket.off('connect', join);
    };
  }, [conversationId, id, load]);

  const update = async (status: string) => {
    setBusy(true);
    try { await api.updateAgreementStatus(id!, status); await load(); }
    catch (e: any) { notify('Error', e.message); }
    finally { setBusy(false); }
  };

  const cancel = async () => {
    if (await confirmAction('Cancel agreement?', 'This cannot be undone.', 'Cancel agreement', 'Keep it')) update('Cancelled');
  };

  const submitReview = async () => {
    if (!rating) return;
    setBusy(true);
    try { await api.submitReview(id!, rating); await load(); notify('Thanks for your review'); }
    catch (e: any) { notify('Error', e.message); }
    finally { setBusy(false); }
  };

  if (error) return <Text style={{ padding: 24, color: '#F87171' }}>{error}</Text>;
  if (!agreement) return <ActivityIndicator style={{ marginTop: 40 }} color="#D4AF37" />;

  const iCreatedIt = agreement.created_by === user?.user_id;
  const reviewed = !!agreement.my_rating;

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={s.title}>Agreement</Text>
        <ShareButton onPress={() => shareAgreement(id!)} />
      </View>
      <Text style={s.desc}>{agreement.service_description}</Text>
      <Text style={s.meta}>{agreement.currency} {Number(agreement.agreed_price).toFixed(2)} · {agreement.duration_minutes} min</Text>
      <Text style={s.status}>Status: {agreement.status}</Text>

      {agreement.status === 'Proposed' && iCreatedIt && (
        <Text style={s.hint}>Waiting for the other person to confirm.</Text>
      )}
      {agreement.status === 'Proposed' && !iCreatedIt && (
        <TouchableOpacity style={s.btn} onPress={() => update('Confirmed')} disabled={busy}>
          <Text style={s.btnText}>Confirm</Text>
        </TouchableOpacity>
      )}
      {agreement.status === 'Confirmed' && (
        <TouchableOpacity style={s.btn} onPress={() => update('Completed')} disabled={busy}>
          <Text style={s.btnText}>Mark completed</Text>
        </TouchableOpacity>
      )}
      {(agreement.status === 'Proposed' || agreement.status === 'Confirmed') && (
        <TouchableOpacity style={s.btnOutline} onPress={cancel} disabled={busy}>
          <Text style={s.btnOutlineText}>Cancel agreement</Text>
        </TouchableOpacity>
      )}

      {agreement.status === 'Completed' && (
        <View style={{ marginTop: 20 }}>
          <Text style={s.label}>{reviewed ? 'Your review' : 'Leave a review'}</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[1, 2, 3, 4, 5].map((r) => (
              <TouchableOpacity key={r} onPress={() => setRating(r)} disabled={reviewed || busy} accessibilityLabel={`${r} star${r > 1 ? 's' : ''}`}>
                <Text style={[s.star, r <= rating && s.starOn]}>★</Text>
              </TouchableOpacity>
            ))}
          </View>
          {!reviewed && (
            <TouchableOpacity style={[s.btn, !rating && { opacity: 0.5 }]} onPress={submitReview} disabled={!rating || busy}>
              <Text style={s.btnText}>Submit review</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  title: { fontSize: 20, fontWeight: '700', color: '#D4AF37' },
  desc: { fontSize: 16, color: '#F3F0E6', marginVertical: 12 },
  meta: { color: '#A39E8F', marginBottom: 4 },
  status: { color: '#D4AF37', fontWeight: '600', marginTop: 8 },
  hint: { color: '#A39E8F', marginTop: 16 },
  label: { fontSize: 12, color: '#A39E8F', marginBottom: 6 },
  star: { fontSize: 34, color: '#3A372F' },
  starOn: { color: '#D4AF37' },
  btn: { backgroundColor: '#D4AF37', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  btnText: { color: '#0A0A0A', fontWeight: '700' },
  btnOutline: { borderWidth: 1, borderColor: '#F87171', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 12 },
  btnOutlineText: { color: '#F87171', fontWeight: '700' },
});
