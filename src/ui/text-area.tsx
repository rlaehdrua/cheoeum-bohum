// 여러 줄 글 입력
import { StyleSheet, TextInput } from 'react-native';

import { color, font, radius } from './theme';

export function TextArea({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  maxLength: number;
  disabled?: boolean;
}) {
  return (
    <TextInput
      accessibilityLabel={label}
      multiline
      editable={!disabled}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={color.textMuted}
      maxLength={maxLength}
      style={s.input}
    />
  );
}

const s = StyleSheet.create({
  input: {
    minHeight: 96,
    padding: 14,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: color.borderStrong,
    backgroundColor: color.surface,
    color: color.text,
    fontFamily: font.regular,
    fontSize: 16,
    lineHeight: 24,
    textAlignVertical: 'top',
  },
});
