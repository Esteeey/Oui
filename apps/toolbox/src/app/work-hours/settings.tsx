import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { parseTime, shortDayNames } from '@/core/dates';
import { ensurePermission } from '@/core/notifications';
import { useStore } from '@/core/store';
import { colors, font, radius, space } from '@/core/theme';
import { numText, parseNum } from '@/modules/work-hours/parse';
import { rescheduleReminders } from '@/modules/work-hours/reminders';
import { settingsStore } from '@/modules/work-hours/store';
import { defaultSettings, type WorkSettings } from '@/modules/work-hours/types';
import { Button, Card, Divider, Field, Muted, Screen, Section, ToggleRow } from '@/ui';
import { confirm } from '@/ui/dialogs';

type NumKey = { [K in keyof WorkSettings]: WorkSettings[K] extends number ? K : never }[keyof WorkSettings];
type TimeKey = 'usualStart' | 'usualEnd' | 'reminderTime';

/** Champ numérique : la valeur est enregistrée dès qu'elle est valide (sauvegarde automatique). */
function NumField({ k, label, suffix, hint }: { k: NumKey; label: string; suffix?: string; hint?: string }) {
  const value = useStore(settingsStore)[k];
  const [text, setText] = useState(numText(value));
  const bad = parseNum(text) == null;
  return (
    <Field label={label} suffix={suffix} hint={bad ? 'Valeur invalide' : hint} value={text} keyboardType="decimal-pad"
      onChangeText={(t) => { setText(t); const n = parseNum(t); if (n != null) settingsStore.set((p) => ({ ...p, [k]: n })); }} />
  );
}
function TimeField({ k, label }: { k: TimeKey; label: string }) {
  const value = useStore(settingsStore)[k];
  const [text, setText] = useState(value);
  return (
    <Field label={label} value={text} placeholder="HH:MM" keyboardType="numbers-and-punctuation" hint={parseTime(text) == null ? 'Format HH:MM' : undefined}
      onChangeText={(t) => { setText(t); if (parseTime(t) != null) settingsStore.set((p) => ({ ...p, [k]: t.replace(/[hH]/, ':').padStart(5, '0') })); }} />
  );
}

export default function WorkSettingsScreen() {
  const s = useStore(settingsStore);
  const [key, setKey] = useState(0); // remonte les champs après une réinitialisation
  const set = (patch: Partial<WorkSettings>) => settingsStore.set((p) => ({ ...p, ...patch }));

  return (
    <Screen title="Réglages des heures">
      <View key={key} style={{ gap: space.xl }}>
        <Section title="Rémunération">
          <Card>
            <NumField k="hourlyRate" label="Taux horaire brut" suffix="€ / h" />
            <NumField k="chargesRate" label="Charges salariales (estimation du net)" suffix="%" hint="En France, environ 22 % pour un salarié du privé" />
          </Card>
        </Section>

        <Section title="Heures supplémentaires">
          <Card>
            <ToggleRow label="Calcul automatique" hint={`Au-delà de ${numText(s.weeklyThreshold)} h dans la semaine (lundi → dimanche)`} value={s.autoOvertime} onChange={(autoOvertime) => set({ autoOvertime })} />
            <NumField k="weeklyThreshold" label="Durée hebdomadaire normale" suffix="h" />
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <NumField k="tier1Rate" label="1ʳᵉ majoration" suffix="%" />
              <NumField k="tier1Hours" label="Pendant" suffix="h sup" />
            </View>
            <NumField k="tier2Rate" label="Majoration au-delà" suffix="%" />
            <Muted>Par défaut : les 8 premières heures sup de la semaine à +25 %, les suivantes à +50 %. Les heures sup déclarées à la main dans une journée comptent toujours comme heures sup.</Muted>
          </Card>
        </Section>

        <Section title="Horaires habituels">
          <Card>
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <TimeField k="usualStart" label="Début" />
              <TimeField k="usualEnd" label="Fin" />
            </View>
            <NumField k="usualBreakMin" label="Pause non payée" suffix="min" />
            <Text style={{ color: colors.textMuted, fontSize: font.small }}>Jours travaillés</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {shortDayNames.map((name, i) => {
                const on = s.workDays.includes(i + 1);
                return (
                  <Pressable key={name} onPress={() => set({ workDays: on ? s.workDays.filter((d) => d !== i + 1) : [...s.workDays, i + 1].sort() })}
                    style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.sm, backgroundColor: on ? colors.accentSoft : colors.surfaceHigh, borderWidth: 1, borderColor: on ? colors.accent : 'transparent' }}>
                    <Text style={{ color: on ? colors.text : colors.textFaint, fontSize: font.small, fontWeight: '600' }}>{name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        </Section>

        <Section title="Rappel quotidien">
          <Card>
            <ToggleRow label="M'envoyer un rappel" hint="Uniquement les jours travaillés, tant que la journée n'est pas saisie" value={s.reminderEnabled}
              onChange={async (reminderEnabled) => { set({ reminderEnabled }); if (reminderEnabled && (await ensurePermission(true))) rescheduleReminders(); }} />
            <Divider />
            <TimeField k="reminderTime" label="Heure du rappel" />
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <NumField k="followUpCount" label="Relances" suffix="max" />
              <NumField k="followUpEveryMin" label="Toutes les" suffix="min" />
            </View>
          </Card>
        </Section>

        <Button label="Rétablir les réglages par défaut" kind="ghost"
          onPress={() => confirm('Rétablir les réglages ?', 'Tes journées saisies ne sont pas touchées.', () => { settingsStore.set(defaultSettings); setKey((k) => k + 1); })} />
      </View>
    </Screen>
  );
}
