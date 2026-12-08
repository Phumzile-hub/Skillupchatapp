import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { notify } from '../../services/dialog';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { form } from '../../constants/forms';
import GoldButton from '../../components/ui/GoldButton';
import AuthScreen from '../../components/ui/AuthScreen';
import { colors } from '../../constants/theme';

export default function EditProfile() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [location, setLocation] = useState(user?.location ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!fullName.trim()) return notify('Missing details', 'Enter your name.');
    setBusy(true);
    try {
      await api.updateMe({ fullName: fullName.trim(), location: location.trim(), bio: bio.trim() });
      await refresh();
      if (router.canGoBack()) router.back(); else router.replace('/(tabs)/profile');
    } catch (e: any) {
      notify('Could not save', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen crest={false}>
      <Text style={form.label}>Full name</Text>
      <TextInput style={form.input} value={fullName} onChangeText={setFullName} maxLength={120}
        placeholderTextColor={colors.faint} keyboardAppearance="dark" />
      <Text style={form.label}>Location</Text>
      <TextInput style={form.input} value={location} onChangeText={setLocation} maxLength={120} placeholder="e.g. Cape Town"
        placeholderTextColor={colors.faint} keyboardAppearance="dark" />
      <Text style={form.label}>About me ({bio.length}/1000)</Text>
      <TextInput style={[form.input, { height: 120, textAlignVertical: 'top' }]} value={bio} onChangeText={setBio} maxLength={1000}
        multiline placeholder="What do you teach or want to learn?" placeholderTextColor={colors.faint} keyboardAppearance="dark" />
      <GoldButton title={busy ? 'Saving...' : 'Save'} onPress={save} disabled={busy} />
    </AuthScreen>
  );
}
