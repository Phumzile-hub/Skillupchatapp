import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { friendlyAuthError } from '../../services/firebase';
import { emailLooksValid } from '../../services/password';
import PasswordInput from '../../components/PasswordInput';
import { form } from '../../constants/forms';
import { setResetEmail } from '../../services/handoff';
import GoldButton from '../../components/ui/GoldButton';
import AuthScreen from '../../components/ui/AuthScreen';
import { colors } from '../../constants/theme';

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    if (!emailLooksValid(email)) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');
    setBusy(true);
    try {
      const inApp = await login(email.trim(), password);
      router.replace(inApp ? '/(tabs)' : '/verify-email');
    } catch (e: any) {
      setError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen>
      <Text style={form.title}>Welcome back</Text>
      <Text style={form.subtitle}>Log in to continue.</Text>
      {error && <Text style={form.error}>{error}</Text>}
      <TextInput style={form.input} placeholder="Email" placeholderTextColor={colors.faint} keyboardAppearance="dark"
        autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <PasswordInput placeholder="Password" autoComplete="password" value={password} onChangeText={setPassword} onSubmitEditing={onSubmit} />
      <GoldButton title={busy ? 'Signing in...' : 'Log In'} onPress={onSubmit} disabled={busy} />
      <TouchableOpacity onPress={() => { setResetEmail(email.trim()); router.push('/forgot-password'); }}>
        <Text style={form.link}>Forgot password?</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => router.replace('/(auth)/register')}>
        <Text style={form.link}>New here? Create an account</Text>
      </TouchableOpacity>
    </AuthScreen>
  );
}
