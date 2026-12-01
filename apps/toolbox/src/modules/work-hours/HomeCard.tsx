import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { fmtHours, fmtMoney, monthKey, todayKey } from '@/core/dates';
import { useStore } from '@/core/store';
import { colors, font } from '@/core/theme';
import { Button, Stat } from '@/ui';
import { dayTotal, monthSummary, weekSummary } from './calc';
import { entriesStore, settingsStore } from './store';

/** Carte « Heures » de l'accueil : invite du jour + semaine / mois / salaire. */
export function WorkHoursCard() {
  const entries = useStore(entriesStore);
  const settings = useStore(settingsStore);
  const today = todayKey();
  const e = entries[today];
  const week = weekSummary(entries, today, settings);
  const month = monthSummary(entries, monthKey(today), settings);
  return (
    <View style={{ gap: 14 }}>
      {e ? (
        <Text style={{ color: colors.success, fontSize: font.body }}>
          Aujourd'hui : {e.off ? 'jour non travaillé' : fmtHours(dayTotal(e))} ✓
        </Text>
      ) : (
        <View style={{ gap: 10 }}>
          <Text style={{ color: colors.text, fontSize: font.title, fontWeight: '600' }}>Combien d'heures as-tu travaillé aujourd'hui ?</Text>
          <Button label="Saisir ma journée" icon="add" onPress={() => router.push(`/work-hours/entry?date=${today}`)} />
        </View>
      )}
      <View style={{ flexDirection: 'row' }}>
        <Stat label="Semaine" value={fmtHours(week.total)} sub={week.ot1 + week.ot2 ? `dont ${fmtHours(week.ot1 + week.ot2)} sup` : undefined} />
        <Stat label="Mois" value={fmtHours(month.total)} />
        <Stat label="Net estimé" value={fmtMoney(month.net)} accent />
      </View>
    </View>
  );
}
