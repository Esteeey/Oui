import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { addDays, fmtMonth, fromKey, isoDay, monthKey, todayKey, weekStart } from '@/core/dates';
import { exportCsv, exportXlsx } from '@/core/export';
import { ensurePermission } from '@/core/notifications';
import { useStore } from '@/core/store';
import { colors, font, space } from '@/core/theme';
import { monthSummary, weekBreakdown, weekSummary } from '@/modules/work-hours/calc';
import { DayRow, SummaryCard } from '@/modules/work-hours/components';
import { workHoursModule } from '@/modules/work-hours/module';
import { rescheduleReminders } from '@/modules/work-hours/reminders';
import { entriesStore, settingsStore } from '@/modules/work-hours/store';
import { Button, Card, Divider, LinkRow, Muted, Screen, Section } from '@/ui';
import { notify } from '@/ui/dialogs';

export default function WorkHours() {
  const entries = useStore(entriesStore);
  const s = useStore(settingsStore);
  const today = todayKey();
  const [week, setWeek] = useState(weekStart(today));
  const [notifOk, setNotifOk] = useState(true);
  useEffect(() => { ensurePermission(false).then(setNotifOk); }, []);

  const rows = weekBreakdown(entries, week, s);
  const wSum = weekSummary(entries, week, s);
  const month = monthKey(today);
  const mSum = monthSummary(entries, month, s);
  const d0 = fromKey(week), d6 = fromKey(addDays(week, 6));
  const weekLabel = week === weekStart(today) ? 'Cette semaine' : `Du ${d0.getDate()}/${d0.getMonth() + 1} au ${d6.getDate()}/${d6.getMonth() + 1}`;

  async function doExport(kind: 'csv' | 'xlsx') {
    try {
      const tables = workHoursModule.exportTables!();
      if (!tables[0].rows.length) return notify('Aucune journée à exporter pour le moment.');
      if (kind === 'csv') await exportCsv('heures', tables[0]);
      else await exportXlsx('heures', tables);
    } catch (e) {
      notify(`Export impossible : ${String(e)}`);
    }
  }

  return (
    <Screen title="Heures de travail" right={<Pressable hitSlop={12} onPress={() => router.push('/work-hours/settings')} accessibilityLabel="Réglages des heures"><Ionicons name="options-outline" size={24} color={colors.textMuted} /></Pressable>}>
      {!entries[today] && s.workDays.includes(isoDay(today)) ? (
        <Card style={{ borderColor: colors.accent }}>
          <Text style={{ color: colors.text, fontSize: font.title, fontWeight: '600' }}>Combien d'heures as-tu travaillé aujourd'hui ?</Text>
          <Button label="Saisir ma journée" icon="add" onPress={() => router.push(`/work-hours/entry?date=${today}`)} />
        </Card>
      ) : null}

      {!notifOk && s.reminderEnabled ? (
        <Card>
          <Muted>{Platform.OS === 'web'
            ? 'Sur le web, les rappels ne s’affichent que si la page est ouverte. Pour des rappels fiables, utilise l’app Android.'
            : 'Autorise les notifications pour recevoir le rappel quotidien.'}</Muted>
          <Button label="Activer les notifications" icon="notifications-outline" kind="secondary"
            onPress={async () => { const ok = await ensurePermission(true); setNotifOk(ok); if (ok) rescheduleReminders(); }} />
        </Card>
      ) : null}

      <Section
        title={weekLabel}
        action={
          <View style={{ flexDirection: 'row', gap: space.lg }}>
            <Pressable hitSlop={10} onPress={() => setWeek(addDays(week, -7))} accessibilityLabel="Semaine précédente"><Ionicons name="chevron-back" size={20} color={colors.textMuted} /></Pressable>
            <Pressable hitSlop={10} disabled={week >= weekStart(today)} onPress={() => setWeek(addDays(week, 7))} accessibilityLabel="Semaine suivante">
              <Ionicons name="chevron-forward" size={20} color={week >= weekStart(today) ? colors.border : colors.textMuted} />
            </Pressable>
          </View>
        }
      >
        <Card style={{ gap: 0, paddingVertical: space.sm }}>
          {rows.map((r, i) => (
            <View key={r.date}>
              {i ? <Divider /> : null}
              <DayRow date={r.date} entry={entries[r.date]} split={r} expected={s.workDays.includes(isoDay(r.date))} />
            </View>
          ))}
        </Card>
        <SummaryCard title="Total de la semaine" sum={wSum} s={s} />
      </Section>

      <Section title="Mois en cours">
        <SummaryCard title={fmtMonth(month)} sum={mSum} s={s} />
      </Section>

      <Card style={{ gap: 0, paddingVertical: space.xs }}>
        <LinkRow icon="calendar-outline" label="Historique" onPress={() => router.push('/work-hours/history')} />
        <Divider />
        <LinkRow icon="document-outline" label="Exporter en CSV" onPress={() => doExport('csv')} />
        <Divider />
        <LinkRow icon="grid-outline" label="Exporter en Excel" onPress={() => doExport('xlsx')} />
        <Divider />
        <LinkRow icon="options-outline" label="Taux, horaires et rappels" onPress={() => router.push('/work-hours/settings')} />
      </Card>
    </Screen>
  );
}
