import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { addDays, fmtDateLong, fmtHours, parseTime, todayKey } from '@/core/dates';
import { useStore } from '@/core/store';
import { colors, font, space } from '@/core/theme';
import { baseHours } from '@/modules/work-hours/calc';
import { numText, parseHours, parseNum } from '@/modules/work-hours/parse';
import { deleteDay, entriesStore, saveDay, settingsStore } from '@/modules/work-hours/store';
import type { WorkDay, WorkSettings } from '@/modules/work-hours/types';
import { Button, Card, Field, Muted, Screen, Segmented, ToggleRow } from '@/ui';
import { confirm } from '@/ui/dialogs';

type Form = { mode: WorkDay['mode']; hours: string; start: string; end: string; breakMin: string; extra: string; comment: string; off: boolean };

function usualForm(s: WorkSettings): Form {
  const h = baseHours({ mode: 'range', hours: 0, start: s.usualStart, end: s.usualEnd, breakMin: s.usualBreakMin });
  return { mode: 'total', hours: numText(h), start: s.usualStart, end: s.usualEnd, breakMin: String(s.usualBreakMin), extra: '', comment: '', off: false };
}
function toForm(e: WorkDay): Form {
  return {
    mode: e.mode, hours: numText(e.hours), start: e.start ?? '', end: e.end ?? '', breakMin: String(e.breakMin || 0),
    extra: e.extraHours ? numText(e.extraHours) : '', comment: e.comment, off: !!e.off,
  };
}

/** Saisie ou modification d'une journée. */
export default function Entry() {
  const params = useLocalSearchParams<{ date?: string }>();
  const [date, setDate] = useState(/^\d{4}-\d{2}-\d{2}$/.test(params.date ?? '') ? params.date! : todayKey());
  const entries = useStore(entriesStore);
  const settings = useStore(settingsStore);
  const existing = entries[date];
  const [f, setF] = useState<Form>(() => (existing ? toForm(existing) : { ...usualForm(settings), hours: '' }));
  useEffect(() => setF(existing ? toForm(existing) : { ...usualForm(settings), hours: '' }), [date]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch: Partial<Form>) => setF((p) => ({ ...p, ...patch }));

  // validation
  const hours = parseHours(f.hours);
  const extra = parseHours(f.extra);
  const brk = parseNum(f.breakMin);
  const rangeOk = parseTime(f.start) != null && parseTime(f.end) != null;
  const errors: string[] = [];
  if (!f.off) {
    if (f.mode === 'total' && (hours == null || !f.hours.trim())) errors.push('Indique un nombre d’heures (ex. 7,5 ou 7h30).');
    if (f.mode === 'range' && !rangeOk) errors.push('Heures de début et de fin au format HH:MM.');
    if (brk == null) errors.push('Pause en minutes.');
    if (extra == null) errors.push('Heures sup illisibles.');
  }
  const draft = {
    mode: f.mode, hours: hours ?? 0, start: f.start, end: f.end, breakMin: brk ?? 0, off: f.off,
  };
  const base = baseHours(draft);
  const total = base + (extra ?? 0);

  function save() {
    if (errors.length) return;
    saveDay({
      date, mode: f.mode, hours: f.mode === 'total' ? hours ?? 0 : base,
      start: f.mode === 'range' ? f.start : undefined, end: f.mode === 'range' ? f.end : undefined,
      breakMin: brk ?? 0, extraHours: f.off ? 0 : extra ?? 0, comment: f.comment.trim(), off: f.off || undefined, updatedAt: Date.now(),
    });
    router.canGoBack() ? router.back() : router.replace('/work-hours');
  }

  return (
    <Screen title={existing ? 'Modifier la journée' : 'Saisir la journée'}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable hitSlop={12} onPress={() => setDate(addDays(date, -1))} accessibilityLabel="Jour précédent"><Ionicons name="chevron-back-circle-outline" size={30} color={colors.textMuted} /></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: colors.text, fontSize: font.title, fontWeight: '600' }}>{fmtDateLong(date)}</Text>
          {date === todayKey() ? <Text style={{ color: colors.accent, fontSize: font.small }}>Aujourd'hui</Text> : null}
        </View>
        <Pressable hitSlop={12} disabled={date >= todayKey()} onPress={() => setDate(addDays(date, 1))} accessibilityLabel="Jour suivant">
          <Ionicons name="chevron-forward-circle-outline" size={30} color={date >= todayKey() ? colors.border : colors.textMuted} />
        </Pressable>
      </View>

      <Card>
        <ToggleRow label="Jour non travaillé" hint="Repos, congé, maladie… (aucun rappel ce jour-là)" value={f.off} onChange={(off) => set({ off })} />
      </Card>

      {!f.off ? (
        <>
          <Card>
            <Segmented value={f.mode} onChange={(mode) => set({ mode })} options={[{ value: 'total', label: 'Nombre d’heures' }, { value: 'range', label: 'Début / fin' }]} />
            {f.mode === 'total' ? (
              <Field label="Heures travaillées (pauses déduites)" value={f.hours} onChangeText={(hours) => set({ hours })} placeholder="ex. 7,5 ou 7h30" keyboardType="decimal-pad" autoFocus={!existing} suffix="h" />
            ) : (
              <View style={{ flexDirection: 'row', gap: space.md }}>
                <Field label="Début" value={f.start} onChangeText={(start) => set({ start })} placeholder="09:00" keyboardType="numbers-and-punctuation" />
                <Field label="Fin" value={f.end} onChangeText={(end) => set({ end })} placeholder="17:00" keyboardType="numbers-and-punctuation" />
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <Field label="Pause non payée" value={f.breakMin} onChangeText={(breakMin) => set({ breakMin })} keyboardType="number-pad" suffix="min"
                hint={f.mode === 'total' ? 'Pour info' : 'Déduite'} />
              <Field label="Heures sup" value={f.extra} onChangeText={(x) => set({ extra: x })} placeholder="0" keyboardType="decimal-pad" suffix="h" hint="En plus des heures" />
            </View>
            <Button label="Journée habituelle" icon="flash-outline" kind="ghost" onPress={() => setF((p) => ({ ...usualForm(settings), comment: p.comment, mode: p.mode }))} />
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={{ color: colors.textMuted, fontSize: font.body }}>Total de la journée</Text>
              <Text style={{ color: colors.text, fontSize: font.h1, fontWeight: '700' }}>{fmtHours(total)}</Text>
            </View>
            {settings.autoOvertime ? <Muted>Les heures au-delà de {settings.weeklyThreshold} h dans la semaine sont comptées en heures sup automatiquement.</Muted> : null}
          </Card>
        </>
      ) : null}

      <Card>
        <Field label="Commentaire" value={f.comment} onChangeText={(comment) => set({ comment })} placeholder="Facultatif" multiline />
      </Card>

      {errors.length ? <Text style={{ color: colors.warning, fontSize: font.small }}>{errors[0]}</Text> : null}
      <View style={{ gap: space.sm }}>
        <Button label="Enregistrer" icon="checkmark" onPress={save} disabled={errors.length > 0} />
        {existing ? (
          <Button label="Supprimer cette journée" icon="trash-outline" kind="danger"
            onPress={() => confirm('Supprimer cette journée ?', fmtDateLong(date), () => { deleteDay(date); router.canGoBack() ? router.back() : router.replace('/work-hours'); })} />
        ) : null}
      </View>
    </Screen>
  );
}
