import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { ColorValue, View } from 'react-native';

function TabIcon({ name, color, focused }: { name: any; color: ColorValue; focused: boolean }) {
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 4, borderRadius: 14, backgroundColor: focused ? 'rgba(212,175,55,0.16)' : 'transparent' }}>
      <Ionicons name={focused ? name : `${name}-outline`} size={22} color={color as string} />
    </View>
  );
}
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { user, loading } = useAuth();

  // Signed out (or session expired): back to the start screen.
  if (loading) return null; // the splash covers this moment
  if (!user) return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: '#0A0A0A' },
        tabBarStyle: {
          backgroundColor: '#0A0A0A',
          borderTopWidth: 1,
          borderTopColor: '#3A3120',
          paddingTop: 6,
          paddingBottom: insets.bottom + 6, // room for the phone's home bar
          height: 66 + insets.bottom,
        },
        tabBarActiveTintColor: '#D4AF37',
        tabBarInactiveTintColor: '#7A766B',
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: ({ color, focused }) => <TabIcon name="home" color={color} focused={focused} /> }} />
      <Tabs.Screen name="discover" options={{ title: 'Search', tabBarIcon: ({ color, focused }) => <TabIcon name="search" color={color} focused={focused} /> }} />
      <Tabs.Screen name="chats" options={{ title: 'Chat', tabBarIcon: ({ color, focused }) => <TabIcon name="chatbubbles" color={color} focused={focused} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color, focused }) => <TabIcon name="person" color={color} focused={focused} /> }} />
    </Tabs>
  );
}