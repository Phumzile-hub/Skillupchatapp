import { useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, AppState, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { friendlyAuthError } from '../services/firebase';
import { suggestEmailFix } from '../services/password';
import { confirmAction } from '../services/dialog';
import { form } from '../constants/forms';
import { colors } from '../constants/theme';
import GoldButton from '../components/ui/GoldButton';
import AuthScreen from '../components/ui/AuthScreen';

type Status = { kind: 'info' | 'error' | 'ok'; text: string } | null;

export default function VerifyEmail() {
  const router = useRouter();
  const { sent } = useLocalSearchParams<{ sent?: string }>();
  const { user, needsVerification, pendingEmail, resendVerification, checkVerified, discardUnverified, signOut } = useAuth();
  // Coming straight from sign-up an email was just sent; from log-in, allow a resend right away.
  const [cooldown, setCooldown] = useState(sent ? 60 : 0);
  const [busy, setBusy] = useState<'check' | 'resend' | 'discard' | null>(null);
  const [status, setStatus] = useState<Status>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Check automatically when the user comes back from their email app,
  // and every 5 seconds while this screen is open.
  // (The countdown re-renders every second, so keep the latest function in a ref
  // instead of restarting the timer each time.)
  const checkRef = useRef(checkVerified);
  checkRef.current = checkVerified;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkRef.current().catch(() => {});
    });
    const timer = setInterval(() => { checkRef.current().catch(() => {}); }, 5000);
    return () => { sub.remove(); clearInterval(timer); };
  }, []);

  if (user) return <Redirect href="/(tabs)" />;
  if (!needsVerification) return <Redirect href="/" />;

  const typoFix = pendingEmail ? suggestEmailFix(pendingEmail) : null;

  const check = async () => {
    setBusy('check'); setStatus(null);
    try {
      const ok = await checkVerified();
      if (ok) router.replace('/(tabs)');
      else setStatus({ kind: 'error', text: 'Not verified yet. Open the link in the email, then tap this button again.' });
    } catch (e: any) {
      setStatus({ kind: 'error', text: friendlyAuthError(e) });
    } finally {
      setBusy(null);
    }
  };

  const resend = async () => {
    setBusy('resend'); setStatus(null);
    try {
      await resendVerification();
      setCooldown(60);
      setStatus({ kind: 'ok', text: `New link sent to ${pendingEmail}. It can take a minute. Check your spam or promotions folder too.` });
    } catch (e: any) {
      setStatus({ kind: 'error', text: friendlyAuthError(e) });
    } finally {
      setBusy(null);
    }
  };

  const startAgain = async () => {
    const ok = await confirmAction(
      'Start again?',
      `This removes the unverified account for ${pendingEmail} so you can sign up with the right email.`,
      'Start again',
    );
    if (!ok) return;
    setBusy('discard'); setStatus(null);
    try {
      await discardUnverified();
      router.replace('/(auth)/register');
    } catch (e: any) {
      setStatus({ kind: 'error', text: e?.message ?? 'Could not remove the account.' });
      setBusy(null);
    }
  };

  const statusColor = status?.kind === 'error' ? colors.danger : status?.kind === 'ok' ? colors.goldText : colors.muted;

  return (
    <AuthScreen crest={false}>
      <Ionicons name="mail-unread" size={56} color={colors.gold} style={{ alignSelf: 'center', marginBottom: 16 }} />
      <Text style={[form.title, { textAlign: 'center' }]}>Check your email</Text>
      <Text style={[form.subtitle, { textAlign: 'center' }]}>
        We sent a verification link to{'\n'}
        <Text style={{ color: colors.text, fontWeight: '700' }}>{pendingEmail}</Text>
        {'\n'}Open it, then come back here.
      </Text>

      {typoFix && (
        <View style={[form.note, { borderWidth: 1, borderColor: colors.danger, backgroundColor: 'rgba(248,113,113,0.08)' }]}>
          <Text style={{ color: colors.danger, fontWeight: '700' }}>This email looks mistyped.</Text>
          <Text style={{ color: colors.text, marginTop: 4 }}>Did you mean {typoFix}? Emails can't reach the address above. Tap "Wrong email? Start again" below.</Text>
        </View>
      )}

      {status && <Text style={{ color: statusColor, textAlign: 'center', marginBottom: 8, lineHeight: 20 }}>{status.text}</Text>}

      <GoldButton title="I've verified my email" onPress={check} loading={busy === 'check'} disabled={!!busy} />
      <GoldButton
        title={cooldown > 0 ? `Resend email in ${cooldown}s` : 'Resend email'}
        variant="outline"
        onPress={resend}
        loading={busy === 'resend'}
        disabled={cooldown > 0 || !!busy}
      />
      <TouchableOpacity onPress={startAgain} disabled={!!busy}>
        <Text style={form.link}>Wrong email? Start again</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={async () => { await signOut(); router.replace('/'); }} disabled={!!busy}>
        <Text style={[form.link, { color: colors.muted, fontWeight: '500' }]}>Log out</Text>
      </TouchableOpacity>
    </AuthScreen>
  );
}
