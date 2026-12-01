import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { fmtHours, fmtMoney, fromKey, isoDay, shortDayNames, todayKey, type DateKey } from '@/core/dates';
import { colors, font, space } from '@/core/theme';
import { Card, Divider, Stat } from '@/ui';
import type { DayBreakdown, Summary } from './calc';
import type { WorkDay, WorkSettings } from './types';

/** Ligne d'une journée (historique, semaine). Toucher = modifier. */
export function DayRow({ date, entry, split, expected }: { date: DateKey; entry?: WorkDay; split?: DayBreakdown; expected: boolean }) {
  const missing = !entry && expected && date <= todayKey();
  const ot = split ? split.ot1 + split.ot2 : 0;
  return (
    <Pressable onPress={() => router.push(`/work-hours/entry?date=${date}`)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 44, alignItems: 'center' }}>
        <Text style={{ color: colors.textMuted, fontSize: font.small }}>{shortDayNames[isoDay(date) - 1]}</Text>
        <Text style={{ color: date === todayKey() ? colors.accent : colors.text, fontSize: font.title, fontWeight: '700' }}>{fromKey(date).getDate()}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {entry ? (
          entry.off ? <Text style={{ color: colors.textMuted }}>Non travaillé</Text> : (
            <Text style={{ color: colors.text, fontSize: font.body }}>
              {entry.mode === 'range' ? `${entry.start} → ${entry.end}` : 'Saisie directe'}
              {entry.breakMin ? `  ·  pause ${entry.breakMin} min` : ''}
            </Text>
          )
        ) : (
          <Text style={{ color: missing ? colors.warning : colors.textFaint }}>{missing ? 'À saisir' : '—'}</Text>
        )}
        {entry?.comment ? <Text style={{ color: colors.textFaint, fontSize: font.small }} numberOfLines={1}>{entry.comment}</Text> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        {split && split.total > 0 ? <Text style={{ color: colors.text, fontSize: font.title, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{fmtHours(split.total)}</Text> : null}
        {ot > 0 ? <Text style={{ color: colors.warning, fontSize: font.small }}>+{fmtHours(ot)} sup</Text> : null}
      </View>
      {missing ? <Ionicons name="add-circle" size={22} color={colors.warning} /> : null}
    </Pressable>
  );
}

/** Récapitulatif : heures, majorations et salaire estimé. */
export function SummaryCard({ title, sum, s }: { title: string; sum: Summary; s: WorkSettings }) {
  const r = s.hourlyRate;
  const line = (label: string, h: number, amount: number) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ color: colors.textMuted, fontSize: font.body }}>{label}</Text>
      <Text style={{ color: colors.text, fontSize: font.body, fontVariant: ['tabular-nums'] }}>{fmtHours(h)}  ·  {fmtMoney(amount)}</Text>
    </View>
  );
  return (
    <Card>
      <Text style={{ color: colors.text, fontSize: font.title, fontWeight: '700' }}>{title}</Text>
      <View style={{ flexDirection: 'row' }}>
        <Stat label="Total" value={fmtHours(sum.total)} sub={`${sum.days} jour${sum.days > 1 ? 's' : ''}`} />
        <Stat label="Brut estimé" value={fmtMoney(sum.gross)} />
        <Stat label="Net estimé" value={fmtMoney(sum.net)} accent />
      </View>
      <Divider />
      {line('Heures normales', sum.regular, sum.regular * r)}
      {line(`Sup majorées ${s.tier1Rate} %`, sum.ot1, sum.ot1 * r * (1 + s.tier1Rate / 100))}
      {line(`Sup majorées ${s.tier2Rate} %`, sum.ot2, sum.ot2 * r * (1 + s.tier2Rate / 100))}
    </Card>
  );
}
