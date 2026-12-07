import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useAuth } from '../context/AuthContext';
import AnimatedSplash from '../components/ui/AnimatedSplash';

// Pages anyone can open without being signed in.
const PUBLIC = new Set(['', '(auth)', 'login', 'register', 'forgot-password', 'verify-email']);

/** Sends signed-out visitors of members-only pages to the start screen. */
function AuthGate() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  useEffect(() => {
    if (loading || user) return;
    const first = (segments[0] ?? '') as string;
    if (!PUBLIC.has(first)) router.replace('/');
  }, [user, loading, segments]);
  return null;
}

/** Animated splash that stays until we know whether the user is signed in. */
function Splash() {
  const { loading } = useAuth();
  return <AnimatedSplash ready={!loading} />;
}

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  // Load the icon font before showing anything, so icons never appear as boxes.
  const [fontsLoaded, fontError] = useFonts(Ionicons.font);
  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);
  if (!fontsLoaded && !fontError) return null;

  return (
    <AuthProvider>
      <StatusBar style="light" />
      <AuthGate />
      <Stack screenOptions={{
        headerShown: false,
        headerBackTitle: 'Back',
        headerTintColor: '#D4AF37',
        headerStyle: { backgroundColor: '#0A0A0A' },
        headerTitleStyle: { color: '#D4AF37', fontWeight: '700' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: '#0A0A0A' },
      }}>
        <Stack.Screen name="(auth)/login" options={{ headerShown: true, title: 'Log in' }} />
        <Stack.Screen name="(auth)/register" options={{ headerShown: true, title: 'Sign up' }} />
        <Stack.Screen name="chat/[conversationId]" options={{ headerShown: true, title: 'Chat' }} />
        <Stack.Screen name="users/[userId]" options={{ headerShown: true, title: 'Profile' }} />
        <Stack.Screen name="agreements/create" options={{ headerShown: true, title: 'New agreement' }} />
        <Stack.Screen name="agreements/[id]" options={{ headerShown: true, title: 'Agreement' }} />
        <Stack.Screen name="skills/add" options={{ headerShown: true, title: 'Add skill' }} />
        <Stack.Screen name="forgot-password" options={{ headerShown: true, title: 'Forgot password' }} />
        <Stack.Screen name="account/edit" options={{ headerShown: true, title: 'Edit profile' }} />
        <Stack.Screen name="account/password" options={{ headerShown: true, title: 'Change password' }} />
        <Stack.Screen name="account/delete" options={{ headerShown: true, title: 'Delete account' }} />
      </Stack>
      <Splash />
    </AuthProvider>
  );
}
