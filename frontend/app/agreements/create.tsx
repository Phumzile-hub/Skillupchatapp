import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { notify } from '../../services/dialog';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../services/api';

export default function CreateAgreement() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  const router = useRouter();
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [duration, setDuration] = useState('60');

  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const priceNum = Number(price.replace(',', '.'));
    const durationNum = Number(duration);
    if (!description.trim()) return notify('Missing details', 'Describe the service.');
    if (!price.trim() || !Number.isFinite(priceNum) || priceNum < 0) return notify('Missing details', 'Enter a valid price.');
    if (!/^[A-Za-z]{3}$/.test(currency.trim())) return notify('Missing details', 'Currency must be 3 letters, like USD or ZAR.');
    if (!Number.isInteger(durationNum) || durationNum <= 0) return notify('Missing details', 'Duration must be a whole number of minutes.');
    if (!conversationId) return notify('Error', 'Open this from a chat.');
    setBusy(true);
    try {
      const res: any = await api.createAgreement({
        conversationId, serviceDescription: description.trim(),
        agreedPrice: priceNum, currency: currency.trim().toUpperCase(), durationMinutes: durationNum,
      });
      router.replace(`/agreements/${res.agreement_id}`);
    } catch (e: any) { notify('Error', e.message); }
    finally { setBusy(false); }
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={s.title}>Propose an agreement</Text>
      <Text style={s.label}>Service description</Text>
      <TextInput placeholderTextColor="#7A766B" keyboardAppearance="dark" style={[s.input, { height: 90 }]} multiline value={description} onChangeText={setDescription} />
      <Text style={s.label}>Agreed price</Text>
      <TextInput placeholderTextColor="#7A766B" keyboardAppearance="dark" style={s.input} keyboardType="decimal-pad" value={price} onChangeText={setPrice} />
      <Text style={s.label}>Currency</Text>
      <TextInput placeholderTextColor="#7A766B" keyboardAppearance="dark" style={s.input} autoCapitalize="characters" maxLength={3} value={currency} onChangeText={setCurrency} />
      <Text style={s.label}>Duration (minutes)</Text>
      <TextInput placeholderTextColor="#7A766B" keyboardAppearance="dark" style={s.input} keyboardType="numeric" value={duration} onChangeText={setDuration} />
      <TouchableOpacity style={[s.btn, busy && { opacity: 0.6 }]} onPress={submit} disabled={busy}>
        <Text style={s.btnText}>{busy ? 'Sending...' : 'Propose agreement'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  title: { fontSize: 20, fontWeight: '700', color: '#D4AF37', marginBottom: 16 },
  label: { fontSize: 12, color: '#A39E8F', marginTop: 12, marginBottom: 6 },
  input: { color: '#F3F0E6', borderWidth: 1, borderColor: '#2C2A24', borderRadius: 12, padding: 12 },
  btn: { backgroundColor: '#D4AF37', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  btnText: { color: '#0A0A0A', fontWeight: '700' },
});