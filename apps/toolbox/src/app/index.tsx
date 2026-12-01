import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { dashboardStore, orderedIds } from '@/core/dashboard';
import { fmtDateLong, todayKey } from '@/core/dates';
import { useStore } from '@/core/store';
import { colors, font, radius, space } from '@/core/theme';
import { getModule, modules } from '@/modules/registry';
import { Card, Screen } from '@/ui';

/** Accueil : tableau de bord en cartes. Les modules prêts ont une grande carte, les autres des raccourcis. */
export default function Home() {
  const prefs = useStore(dashboardStore);
  const ids = orderedIds(modules.map((m) => m.id), prefs.order).filter((id) => !prefs.hidden.includes(id));
  const list = ids.map((id) => getModule(id)!);
  const ready = list.filter((m) => m.status === 'ready');
  const planned = prefs.showPlanned ? list.filter((m) => m.status === 'planned') : [];

  return (
    <Screen
      title="Toolbox"
      back={false}
      right={
        <Pressable hitSlop={12} onPress={() => router.push('/settings')} accessibilityLabel="Réglages">
          <Ionicons name="settings-outline" size={24} color={colors.textMuted} />
        </Pressable>
      }
    >
      <Text style={{ color: colors.textMuted, fontSize: font.body }}>{fmtDateLong(todayKey())}</Text>

      {ready.map((m) => (
        <Card key={m.id} onPress={m.href ? () => router.push(m.href as any) : undefined}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Ionicons name={m.icon} size={20} color={colors.accent} />
            <Text style={{ color: colors.text, fontSize: font.title, fontWeight: '700', flex: 1 }}>{m.title}</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
          </View>
          {m.Card ? <m.Card /> : <Text style={{ color: colors.textMuted }}>{m.description}</Text>}
        </Card>
      ))}

      {planned.length ? (
        <View style={{ gap: space.sm }}>
          <Text style={{ color: colors.textMuted, fontSize: font.small, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8 }}>Bientôt</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {planned.map((m) => (
              <View key={m.id} style={{ width: '31.5%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, gap: 6, opacity: 0.55 }}>
                <Ionicons name={m.icon} size={22} color={colors.textMuted} />
                <Text style={{ color: colors.text, fontSize: font.small, fontWeight: '600' }} numberOfLines={1}>{m.title}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
