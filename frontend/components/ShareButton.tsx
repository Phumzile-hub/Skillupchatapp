import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { notify } from '../services/dialog';

interface Props { onPress: () => Promise<void> | void; label?: string }

export default function ShareButton({ onPress, label = 'Share' }: Props) {
  const handle = async () => {
    try { await onPress(); }
    catch (e: any) { notify('Sharing failed', e?.message ?? 'Unable to open share sheet'); }
  };
  return (
    <TouchableOpacity style={s.btn} onPress={handle} accessibilityRole="button">
      <Text style={s.text}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  btn: { borderWidth: 1, borderColor: '#D4AF37', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14 },
  text: { color: '#D4AF37', fontWeight: '600' },
});