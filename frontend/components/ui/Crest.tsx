import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, gradients, shadow } from '../../constants/theme';

/** The app logo: a gold diamond with a graduation cap, inside a thin ring. */
export default function Crest({ size = 96 }: { size?: number }) {
  const d = size * 0.62;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[s.ring, { width: size, height: size, borderRadius: size / 2 }]} />
      <View style={[s.ring, { width: size * 0.82, height: size * 0.82, borderRadius: size, opacity: 0.25 }]} />
      <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[{ width: d, height: d, borderRadius: d * 0.22, transform: [{ rotate: '45deg' }], alignItems: 'center', justifyContent: 'center' }, shadow.gold]}>
        <View style={{ transform: [{ rotate: '-45deg' }] }}>
          <Ionicons name="school" size={d * 0.5} color={colors.onGold} />
        </View>
      </LinearGradient>
    </View>
  );
}

const s = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1, borderColor: colors.gold, opacity: 0.45 },
});
