import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, gradients, shadow } from '../../constants/theme';

interface Props {
  title: string;
  onPress: () => void;
  variant?: 'solid' | 'outline' | 'danger' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function GoldButton({ title, onPress, variant = 'solid', icon, disabled, loading, small, style }: Props) {
  const pad = small ? { paddingVertical: 9, paddingHorizontal: 16 } : { paddingVertical: 16, paddingHorizontal: 20 };
  const textColor = variant === 'solid' || variant === 'danger' ? colors.onGold : colors.gold;
  const content = (
    <View style={[s.row, pad]}>
      {loading ? <ActivityIndicator color={textColor} /> : (
        <>
          {icon && <Ionicons name={icon} size={small ? 16 : 18} color={textColor} />}
          <Text style={[s.text, small && s.textSmall, { color: textColor }]}>{title}</Text>
        </>
      )}
    </View>
  );

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      accessibilityRole="button"
      style={[s.base, variant === 'solid' && shadow.gold, (disabled || loading) && s.disabled, style]}
    >
      {variant === 'solid' ? (
        <LinearGradient colors={gradients.gold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.fill}>{content}</LinearGradient>
      ) : variant === 'danger' ? (
        <View style={[s.fill, { backgroundColor: colors.danger }]}>{content}</View>
      ) : variant === 'outline' ? (
        <View style={[s.fill, s.outline]}>{content}</View>
      ) : (
        content
      )}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  base: { borderRadius: 14, marginTop: 10 },
  fill: { borderRadius: 14 },
  outline: { borderWidth: 1.5, borderColor: colors.gold, backgroundColor: 'rgba(212,175,55,0.06)' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  text: { fontWeight: '800', fontSize: 16, letterSpacing: 0.3 },
  textSmall: { fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.45 },
});
