import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { addMonths, fmtMonth, isoDay, monthKey, todayKey } from '@/core/dates';
import { useStore } from '@/core/store';
import { colors, font, space } from '@/core/theme';
import { monthBreakdown, monthSummary } from '@/modules/work-hours/calc';
import { DayRow, SummaryCard } from '@/modules/work-hours/components';
import { entriesStore, settingsStore } from '@/modules/work-hours/store';
import { Card, Divider, Muted, Screen } from '@/ui';

export default function History() {
  const entries = useStore(entriesStore);
  const s = useStore(settingsStore);
  const current = monthKey(todayKey());
  const [month, setMonth] = useState(current);
  const rows = monthBreakdown(entries, month, s).slice().reverse();
  const visible = rows.filter((r) => entries[r.date] || (s.workDays.includes(isoDay(r.date)) && r.date <= todayKey()));

  return (
    <Screen title="Historique">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable hitSlop={12} onPress={() => setMonth(addMonths(month, -1))} accessibilityLabel="Mois précédent"><Ionicons name="chevron-back-circle-outline" size={30} color={colors.textMuted} /></Pressable>
        <Text style={{ color: colors.text, fontSize: font.title, fontWeight: '600' }}>{fmtMonth(month)}</Text>
        <Pressable hitSlop={12} disabled={month >= current} onPress={() => setMonth(addMonths(month, 1))} accessibilityLabel="Mois suivant">
          <Ionicons name="chevron-forward-circle-outline" size={30} color={month >= current ? colors.border : colors.textMuted} />
        </Pressable>
      </View>

      <SummaryCard title="Récapitulatif du mois" sum={monthSummary(entries, month, s)} s={s} />

      <Card style={{ gap: 0, paddingVertical: space.sm }}>
        {visible.length ? visible.map((r, i) => (
          <View key={r.date}>
            {i ? <Divider /> : null}
            <DayRow date={r.date} entry={entries[r.date]} split={r} expected={s.workDays.includes(isoDay(r.date))} />
          </View>
        )) : <Muted>Aucune journée ce mois-ci.</Muted>}
      </Card>
      <Muted>Touche une journée pour la modifier ou la supprimer.</Muted>
    </Screen>
  );
}
