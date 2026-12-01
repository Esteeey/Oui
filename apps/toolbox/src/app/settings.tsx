import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { dashboardStore, move, orderedIds } from '@/core/dashboard';
import { exportJson, exportXlsx } from '@/core/export';
import { restoreAll, snapshotAll, useStore } from '@/core/store';
import { colors, font, space } from '@/core/theme';
import { getModule, modules } from '@/modules/registry';
import { router } from 'expo-router';
import { Button, Card, Divider, LinkRow, Muted, Screen, Section, ToggleRow } from '@/ui';
import { confirm, notify } from '@/ui/dialogs';

export default function Settings() {
  const prefs = useStore(dashboardStore);
  const all = modules.map((m) => m.id);
  const ids = orderedIds(all, prefs.order);
  const [busy, setBusy] = useState(false);

  async function importBackup() {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true });
    if (res.canceled) return;
    const asset = res.assets[0];
    try {
      const text = Platform.OS === 'web' ? await asset.file!.text() : await new File(asset.uri).text();
      const json = JSON.parse(text);
      if (json?.app !== 'toolbox' || typeof json.data !== 'object') throw new Error('format');
      confirm('Restaurer la sauvegarde ?', 'Les données actuelles seront remplacées par celles du fichier.', () => {
        const n = restoreAll(json.data);
        notify(`Sauvegarde restaurée (${n} ensembles de données).`);
      });
    } catch {
      notify("Ce fichier n'est pas une sauvegarde Toolbox valide.");
    }
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try { await fn(); } catch (e) { notify(`Échec : ${String(e)}`); } finally { setBusy(false); }
  }

  return (
    <Screen title="Réglages">
      <Section title="Compte">
        <Card style={{ paddingVertical: space.xs }}>
          <LinkRow icon="cloud-outline" label="Compte et synchronisation" onPress={() => router.push('/account')} />
        </Card>
      </Section>

      <Section title="Accueil">
        <Card>
          <ToggleRow label="Afficher les modules à venir" value={prefs.showPlanned} onChange={(v) => dashboardStore.set((p) => ({ ...p, showPlanned: v }))} />
          <Divider />
          {ids.map((id, i) => {
            const m = getModule(id)!;
            const hidden = prefs.hidden.includes(id);
            return (
              <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
                <Ionicons name={m.icon} size={20} color={hidden ? colors.textFaint : colors.accent} />
                <Text style={{ flex: 1, color: hidden ? colors.textFaint : colors.text, fontSize: font.body }}>
                  {m.title}{m.status === 'planned' ? ' · bientôt' : ''}
                </Text>
                <Pressable hitSlop={8} disabled={i === 0} onPress={() => move(all, id, -1)}><Ionicons name="arrow-up" size={20} color={i === 0 ? colors.border : colors.textMuted} /></Pressable>
                <Pressable hitSlop={8} disabled={i === ids.length - 1} onPress={() => move(all, id, 1)}><Ionicons name="arrow-down" size={20} color={i === ids.length - 1 ? colors.border : colors.textMuted} /></Pressable>
                <Pressable hitSlop={8} onPress={() => dashboardStore.set((p) => ({ ...p, hidden: hidden ? p.hidden.filter((x) => x !== id) : [...p.hidden, id] }))}>
                  <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
                </Pressable>
              </View>
            );
          })}
        </Card>
      </Section>

      <Section title="Données">
        <Card>
          <Muted>Tout est enregistré automatiquement à chaque modification, sur l'appareil et, si tu es connecté, dans ta base en ligne. Le fichier de sauvegarde reste utile comme copie de secours.</Muted>
          <Button label="Exporter tout en Excel" icon="grid-outline" kind="secondary" disabled={busy}
            onPress={() => run(() => exportXlsx('toolbox', modules.flatMap((m) => (m.exportTables?.() ?? []).map((t) => ({ ...t, name: `${m.id}-${t.name}` })))))} />
          <Button label="Créer une sauvegarde (JSON)" icon="cloud-download-outline" kind="secondary" disabled={busy} onPress={() => run(() => exportJson(snapshotAll()))} />
          <Button label="Restaurer une sauvegarde" icon="cloud-upload-outline" kind="ghost" disabled={busy} onPress={() => run(importBackup)} />
        </Card>
      </Section>
    </Screen>
  );
}
