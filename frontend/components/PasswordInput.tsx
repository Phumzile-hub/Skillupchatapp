import { useState } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet, TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';

/** Password box with a show/hide eye button. */
export default function PasswordInput(props: TextInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={s.wrap}>
      <TextInput
        {...props}
        style={s.input}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={colors.faint}
        keyboardAppearance="dark"
      />
      <TouchableOpacity onPress={() => setVisible((v) => !v)} style={s.eye} accessibilityLabel={visible ? 'Hide password' : 'Show password'}>
        <Ionicons name={visible ? 'eye-off' : 'eye'} size={20} color={colors.muted} />
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 12, marginBottom: 12, backgroundColor: colors.card },
  input: { flex: 1, padding: 14, color: colors.text },
  eye: { paddingHorizontal: 14, paddingVertical: 10 },
});
