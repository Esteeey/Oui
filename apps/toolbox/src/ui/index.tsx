import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,
  type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, radius, space } from '@/core/theme';

type IconName = keyof typeof Ionicons.glyphMap;

/** Écran standard : en-tête (titre + retour + action), contenu défilant. */
export function Screen({ title, back = true, right, children }: { title: string; back?: boolean; right?: ReactNode; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.header}>
        {back ? (
          <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.headerBtn} accessibilityLabel="Retour">
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
        ) : null}
        <Text style={[s.headerTitle, !back && { fontSize: font.h1 }]} numberOfLines={1}>{title}</Text>
        {right}
      </View>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space.xxl }]} keyboardShouldPersistTaps="handled">
        <View style={s.inner}>{children}</View>
      </ScrollView>
    </View>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { backgroundColor: colors.surfaceHigh }]}>
      {children}
    </Pressable>
  );
}

export const Section = ({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) => (
  <View style={{ gap: space.sm }}>
    <View style={s.sectionHead}>
      <Text style={s.sectionTitle}>{title}</Text>
      {action}
    </View>
    {children}
  </View>
);

export function Button({ label, onPress, icon, kind = 'primary', disabled }: {
  label: string; onPress: () => void; icon?: IconName; kind?: 'primary' | 'secondary' | 'danger' | 'ghost'; disabled?: boolean;
}) {
  const bg = { primary: colors.accent, secondary: colors.surfaceHigh, danger: 'transparent', ghost: 'transparent' }[kind];
  const fg = { primary: '#0B0C0F', secondary: colors.text, danger: colors.danger, ghost: colors.accent }[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 }, kind === 'danger' && { borderWidth: 1, borderColor: colors.danger }]}
    >
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[s.btnLabel, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, hint, suffix, ...props }: TextInputProps & { label: string; hint?: string; suffix?: string }) {
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <Text style={s.label}>{label}</Text>
      <View style={s.inputWrap}>
        <TextInput placeholderTextColor={colors.textFaint} style={s.input} {...props} />
        {suffix ? <Text style={s.suffix}>{suffix}</Text> : null}
      </View>
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <View style={s.seg}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segItem, o.value === value && s.segActive]}>
          <Text style={[s.segLabel, o.value === value && { color: colors.text }]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={s.row}>
      <View style={{ flex: 1 }}>
        <Text style={s.rowLabel}>{label}</Text>
        {hint ? <Text style={s.hint}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.border }} thumbColor={colors.text} />
    </View>
  );
}

export function LinkRow({ icon, label, value, onPress }: { icon?: IconName; label: string; value?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}>
      {icon ? <Ionicons name={icon} size={20} color={colors.accent} /> : null}
      <Text style={[s.rowLabel, { flex: 1 }]}>{label}</Text>
      {value ? <Text style={s.rowValue}>{value}</Text> : null}
      <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
    </Pressable>
  );
}

export const Stat = ({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) => (
  <View style={{ flex: 1, gap: 2 }}>
    <Text style={s.statLabel}>{label}</Text>
    <Text style={[s.statValue, accent && { color: colors.accent }]}>{value}</Text>
    {sub ? <Text style={s.hint}>{sub}</Text> : null}
  </View>
);

export const Divider = () => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
export const Muted = ({ children }: { children: ReactNode }) => <Text style={s.muted}>{children}</Text>;

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  headerBtn: { marginLeft: -6 },
  headerTitle: { flex: 1, color: colors.text, fontSize: font.h2, fontWeight: '700' },
  content: { paddingHorizontal: space.lg },
  inner: { gap: space.xl, maxWidth: 640, width: '100%', alignSelf: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: colors.textMuted, fontSize: font.small, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, minHeight: 48, paddingHorizontal: space.lg, borderRadius: radius.md },
  btnLabel: { fontSize: font.body, fontWeight: '600' },
  label: { color: colors.textMuted, fontSize: font.small },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceHigh, borderRadius: radius.sm, paddingHorizontal: space.md },
  input: { flex: 1, minWidth: 0, color: colors.text, fontSize: font.title, paddingVertical: space.md, minHeight: 48, outlineStyle: 'none' } as any,
  suffix: { color: colors.textMuted, fontSize: font.body },
  hint: { color: colors.textFaint, fontSize: font.small },
  seg: { flexDirection: 'row', backgroundColor: colors.surfaceHigh, borderRadius: radius.sm, padding: 3 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.sm - 3 },
  segActive: { backgroundColor: colors.border },
  segLabel: { color: colors.textMuted, fontSize: font.body, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 },
  rowLabel: { color: colors.text, fontSize: font.body },
  rowValue: { color: colors.textMuted, fontSize: font.body },
  statLabel: { color: colors.textMuted, fontSize: font.small },
  statValue: { color: colors.text, fontSize: font.h2, fontWeight: '700', fontVariant: ['tabular-nums'] },
  muted: { color: colors.textMuted, fontSize: font.body, lineHeight: 21 },
});
