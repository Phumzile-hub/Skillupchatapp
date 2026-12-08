import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, View } from 'react-native';
import { notify } from '../../services/dialog';
import { useRouter } from 'expo-router';
import { api } from '../../services/api';
import { IT_CATEGORIES } from '../../constants/skills';

export default function AddSkill() {
  const router = useRouter();
  const [skillName, setSkillName] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [experienceYears, setExperienceYears] = useState('0');
  const [proficiency, setProficiency] = useState<'Beginner'|'Intermediate'|'Advanced'|'Expert'>('Beginner');
  const [description, setDescription] = useState('');

  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    if (!skillName.trim() || !categoryName.trim()) return notify('Missing details', 'Enter a skill name and pick a category.');
    setBusy(true);
    try {
      await api.addMySkill({
        skillName: skillName.trim(), categoryName: categoryName.trim(),
        experienceYears: Math.max(0, Math.floor(Number(experienceYears) || 0)), proficiency,
        description: description.trim() || undefined,
      });
      if (router.canGoBack()) router.back(); else router.replace('/(tabs)/profile');
    } catch (e: any) { notify('Error', e.message); }
    finally { setBusy(false); }
  };

  return (
    <ScrollView style={s.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={s.label}>Skill name</Text>
      <TextInput placeholderTextColor="#7A766B" keyboardAppearance="dark" style={s.input} value={skillName} onChangeText={setSkillName} placeholder={`e.g. ${IT_CATEGORIES.find((c) => c.label === categoryName)?.example ?? 'Python'}`} />
      <Text style={s.label}>Category</Text>
      <View style={s.row}>
        {IT_CATEGORIES.map((c) => (
          <TouchableOpacity key={c.label} style={[s.pill, categoryName === c.label && s.pillActive]} onPress={() => setCategoryName(c.label)}>
            <Text style={[s.pillText, categoryName === c.label && s.pillTextActive]}>{c.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={s.label}>Years of experience</Text>
      <TextInput placeholderTextColor="#7A766B" keyboardAppearance="dark" style={s.input} value={experienceYears} onChangeText={setExperienceYears} keyboardType="numeric" />
      <Text style={s.label}>Proficiency</Text>
      <View style={s.row}>
        {(['Beginner','Intermediate','Advanced','Expert'] as const).map((p) => (
          <TouchableOpacity key={p} style={[s.pill, proficiency === p && s.pillActive]} onPress={() => setProficiency(p)}>
            <Text style={[s.pillText, proficiency === p && s.pillTextActive]}>{p}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={s.label}>Description</Text>
      <TextInput placeholderTextColor="#7A766B" keyboardAppearance="dark" style={[s.input, { height: 100 }]} value={description} onChangeText={setDescription} placeholder="Describe your experience" multiline />
      <TouchableOpacity style={[s.btn, busy && { opacity: 0.6 }]} onPress={onSubmit} disabled={busy}>
        <Text style={s.btnText}>Save skill</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0A0A' },
  label: { fontSize: 12, color: '#A39E8F', marginBottom: 6, marginTop: 12 },
  input: { color: '#F3F0E6', borderWidth: 1, borderColor: '#2C2A24', borderRadius: 12, padding: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderWidth: 1, borderColor: '#D4AF37', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20 },
  pillActive: { backgroundColor: '#D4AF37' },
  pillText: { color: '#D4AF37' },
  pillTextActive: { color: '#0A0A0A' },
  btn: { backgroundColor: '#D4AF37', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  btnText: { color: '#0A0A0A', fontWeight: '700' },
});