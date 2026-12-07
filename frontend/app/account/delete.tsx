import { useState } from 'react';
import { Text, TouchableOpacity, ScrollView } from 'react-native';
import { notify, confirmAction } from '../../services/dialog';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { friendlyAuthError } from '../../services/firebase';
import PasswordInput from '../../components/PasswordInput';
import { form } from '../../constants/forms';
import GoldButton from '../../components/ui/GoldButton';
import AuthScreen from '../../components/ui/AuthScreen';

export default function DeleteAccount() {
  const router = useRouter();
  const { deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password);
      router.replace('/');
    } catch (e: any) {
      setError(e?.code === 'auth/invalid-credential' || e?.code === 'auth/wrong-password' ? 'That password is wrong.' : friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!password) return setError('Enter your password.');
    const ok = await confirmAction('Delete your account?', 'Your profile, skills, chats and reviews will be removed for good. This cannot be undone.', 'Delete forever', 'Keep my account');
    if (ok) doDelete();
  };

  return (
    <AuthScreen crest={false}>
      <Text style={form.note}>Deleting your account removes your profile, skills, messages, agreements and reviews. It cannot be undone.</Text>
      {error && <Text style={form.error}>{error}</Text>}
      <Text style={form.label}>Enter your password to confirm</Text>
      <PasswordInput value={password} onChangeText={setPassword} autoComplete="password" />
      <GoldButton title={busy ? 'Deleting...' : 'Delete my account'} onPress={confirm} disabled={busy} />
    </AuthScreen>
  );
}
