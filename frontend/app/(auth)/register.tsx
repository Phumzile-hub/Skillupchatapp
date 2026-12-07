import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { friendlyAuthError } from '../../services/firebase';
import { emailLooksValid, passwordIsStrong, suggestEmailFix } from '../../services/password';
import { useLocalSearchParams } from 'expo-router';
import PasswordInput from '../../components/PasswordInput';
import PasswordChecklist from '../../components/PasswordChecklist';
import { form } from '../../constants/forms';
import GoldButton from '../../components/ui/GoldButton';
import AuthScreen from '../../components/ui/AuthScreen';
import { colors } from '../../constants/theme';

export default function Register() {
  const router = useRouter();
  const { register } = useAuth();
  const params = useLocalSearchParams() as { name?: string };
  const [fullName, setFullName] = useState(params.name ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strong = passwordIsStrong(password, email);
  const emailFix = suggestEmailFix(email);
  const matches = password.length > 0 && password === confirm;

  const onSubmit = async () => {
    setError(null);
    if (!fullName.trim()) return setError('Enter your name.');
    if (!emailLooksValid(email)) return setError('Enter a valid email address.');
    if (emailFix) return setError(`Check your email address. Did you mean ${emailFix}?`);
    if (!strong) return setError('Your password does not meet all the rules below.');
    if (!matches) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      await register(email.trim(), password, fullName.trim());
      router.replace({ pathname: '/verify-email', params: { sent: '1' } });
    } catch (e: any) {
      setError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen>
      <Text style={form.title}>Create your account</Text>
      <Text style={form.subtitle}>We will send you an email to confirm it is really you.</Text>
      {error && <Text style={form.error}>{error}</Text>}
      <TextInput style={form.input} placeholder="Full name" placeholderTextColor={colors.faint} keyboardAppearance="dark"
        autoComplete="name" maxLength={120} value={fullName} onChangeText={setFullName} />
      <TextInput style={form.input} placeholder="Email" placeholderTextColor={colors.faint} keyboardAppearance="dark"
        autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
      {emailFix && (
        <TouchableOpacity onPress={() => setEmail(emailFix)} style={{ marginTop: -6, marginBottom: 12 }}>
          <Text style={{ color: colors.goldText }}>Did you mean <Text style={{ fontWeight: '800', textDecorationLine: 'underline' }}>{emailFix}</Text>? Tap to fix.</Text>
        </TouchableOpacity>
      )}
      <PasswordInput placeholder="Password" autoComplete="new-password" value={password} onChangeText={setPassword} maxLength={128} />
      <PasswordChecklist password={password} email={email} />
      <PasswordInput placeholder="Confirm password" autoComplete="new-password" value={confirm} onChangeText={setConfirm} maxLength={128} />
      {confirm.length > 0 && !matches && <Text style={form.error}>Passwords do not match.</Text>}
      <GoldButton title={busy ? 'Creating...' : 'Sign Up'} onPress={onSubmit} disabled={busy} />
      <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
        <Text style={form.link}>Already have an account? Log in</Text>
      </TouchableOpacity>
    </AuthScreen>
  );
}
