import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { takeResetEmail } from '../services/handoff';
import { useAuth } from '../context/AuthContext';
import { friendlyAuthError } from '../services/firebase';
import { emailLooksValid } from '../services/password';
import { form } from '../constants/forms';
import GoldButton from '../components/ui/GoldButton';
import AuthScreen from '../components/ui/AuthScreen';
import { colors } from '../constants/theme';

export default function ForgotPassword() {
  const router = useRouter();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState(() => takeResetEmail());
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!emailLooksValid(email)) return setError('Enter a valid email address.');
    setBusy(true);
    try { await resetPassword(email.trim()); setSent(true); }
    catch (e: any) { setError(friendlyAuthError(e)); }
    finally { setBusy(false); }
  };

  return (
    <AuthScreen>
      <Text style={form.title}>Reset password</Text>
      <Text style={form.subtitle}>Enter your email and we will send you a link to choose a new password.</Text>
      {sent ? (
        <>
          <Text style={form.note}>If an account exists for {email.trim()}, a reset link is on its way. Check your spam folder too.</Text>
          <GoldButton title="Back to log in" onPress={() => router.replace('/(auth)/login')} />
        </>
      ) : (
        <>
          {error && <Text style={form.error}>{error}</Text>}
          <TextInput style={form.input} placeholder="Email" placeholderTextColor={colors.faint} keyboardAppearance="dark"
            autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} />
          <GoldButton title={busy ? 'Sending...' : 'Send reset link'} onPress={submit} disabled={busy} />
        </>
      )}
    </AuthScreen>
  );
}
