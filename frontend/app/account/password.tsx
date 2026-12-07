import { useState } from 'react';
import { Text, TouchableOpacity, ScrollView } from 'react-native';
import { notify } from '../../services/dialog';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { friendlyAuthError } from '../../services/firebase';
import { passwordIsStrong } from '../../services/password';
import PasswordInput from '../../components/PasswordInput';
import PasswordChecklist from '../../components/PasswordChecklist';
import { form } from '../../constants/forms';
import GoldButton from '../../components/ui/GoldButton';
import AuthScreen from '../../components/ui/AuthScreen';

export default function ChangePassword() {
  const router = useRouter();
  const { user, changePassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const email = user?.email ?? '';

  const submit = async () => {
    setError(null);
    if (!current) return setError('Enter your current password.');
    if (!passwordIsStrong(next, email)) return setError('Your new password does not meet all the rules.');
    if (next !== confirm) return setError('The new passwords do not match.');
    if (next === current) return setError('Choose a password you have not used here.');
    setBusy(true);
    try {
      await changePassword(current, next);
      notify('Password changed', 'Use your new password next time you log in.');
      if (router.canGoBack()) router.back(); else router.replace('/(tabs)/profile');
    } catch (e: any) {
      setError(e?.code === 'auth/invalid-credential' || e?.code === 'auth/wrong-password' ? 'That password is wrong.' : friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen crest={false}>
      {error && <Text style={form.error}>{error}</Text>}
      <Text style={form.label}>Current password</Text>
      <PasswordInput value={current} onChangeText={setCurrent} autoComplete="password" />
      <Text style={form.label}>New password</Text>
      <PasswordInput value={next} onChangeText={setNext} autoComplete="new-password" maxLength={128} />
      <PasswordChecklist password={next} email={email} />
      <Text style={form.label}>Confirm new password</Text>
      <PasswordInput value={confirm} onChangeText={setConfirm} autoComplete="new-password" maxLength={128} />
      <GoldButton title={busy ? 'Saving...' : 'Change password'} onPress={submit} disabled={busy} />
    </AuthScreen>
  );
}
