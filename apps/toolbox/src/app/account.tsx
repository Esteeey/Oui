import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { useStore } from '@/core/store';
import { supabase } from '@/core/supabase';
import { pendingCount, signOut, syncMeta, syncNow, syncStatus } from '@/core/sync';
import { colors, font, space } from '@/core/theme';
import { Button, Card, Field, Muted, Screen, Section } from '@/ui';
import { confirm, notify } from '@/ui/dialogs';

const authError = (m: string) =>
  /invalid login/i.test(m) ? 'E-mail ou mot de passe incorrect.'
  : /already registered/i.test(m) ? 'Un compte existe déjà avec cet e-mail : connecte-toi.'
  : /not confirmed/i.test(m) ? 'Confirme d’abord ton adresse avec le lien reçu par e-mail.'
  : /password/i.test(m) && /6/.test(m) ? 'Mot de passe trop court (6 caractères minimum).'
  : m;

/** Compte en ligne : connexion e-mail + mot de passe, état de la synchronisation. */
export default function Account() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const status = useStore(syncStatus);
  const meta = useStore(syncMeta);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) {
    return (
      <Screen title="Compte et synchronisation">
        <Card><Muted>La base en ligne n'est pas encore configurée dans cette version de l'app. Tes données sont enregistrées sur cet appareil uniquement.</Muted></Card>
      </Screen>
    );
  }

  async function auth(kind: 'in' | 'up') {
    if (!email.includes('@') || password.length < 6) return notify('Indique ton e-mail et un mot de passe d’au moins 6 caractères.');
    setBusy(true);
    const res = kind === 'in'
      ? await supabase!.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase!.auth.signUp({ email: email.trim(), password });
    setBusy(false);
    if (res.error) return notify(authError(res.error.message));
    if (kind === 'up' && !res.data.session) notify('Compte créé. Ouvre le lien de confirmation reçu par e-mail, puis connecte-toi.');
    setPassword('');
  }

  if (!session) {
    return (
      <Screen title="Compte et synchronisation">
        <Muted>Connecte-toi pour enregistrer tes données dans ta base en ligne et les retrouver sur tous tes appareils (Android, iPhone…).</Muted>
        <Card>
          <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="toi@exemple.fr" />
          <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder="6 caractères minimum" />
          <Button label="Se connecter" icon="log-in-outline" disabled={busy} onPress={() => auth('in')} />
          <Button label="Créer mon compte" kind="ghost" disabled={busy} onPress={() => auth('up')} />
          <Button label="Mot de passe oublié" kind="ghost" disabled={busy}
            onPress={async () => {
              if (!email.includes('@')) return notify('Indique d’abord ton e-mail.');
              const { error } = await supabase!.auth.resetPasswordForEmail(email.trim());
              notify(error ? authError(error.message) : 'E-mail de réinitialisation envoyé.');
            }} />
        </Card>
      </Screen>
    );
  }

  const pending = pendingCount();
  const label = { off: 'Hors ligne', idle: 'À jour', syncing: 'Synchronisation…', error: 'Erreur' }[status.state];
  const color = { off: colors.textMuted, idle: colors.success, syncing: colors.accent, error: colors.danger }[status.state];

  return (
    <Screen title="Compte et synchronisation">
      <Section title="Compte">
        <Card>
          <Text style={{ color: colors.text, fontSize: font.title }}>{session.user.email}</Text>
          <Button label="Se déconnecter" kind="ghost" icon="log-out-outline"
            onPress={() => confirm('Se déconnecter ?', 'Tes données restent sur cet appareil et dans ta base en ligne.', () => signOut())} />
        </Card>
      </Section>
      <Section title="Synchronisation">
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color, fontSize: font.title, fontWeight: '600' }}>{label}</Text>
            {pending ? <Text style={{ color: colors.warning }}>{pending} en attente</Text> : null}
          </View>
          {status.state === 'error' ? <Muted>{status.message}</Muted> : null}
          <Muted>{meta.lastSync ? `Dernière synchronisation : ${new Date(meta.lastSync).toLocaleString('fr-FR')}` : 'Jamais synchronisé'}</Muted>
          <Muted>Chaque modification est envoyée automatiquement. Sans réseau, tout reste enregistré sur l'appareil et part dès le retour de la connexion.</Muted>
          <Button label="Synchroniser maintenant" icon="sync-outline" kind="secondary" disabled={status.state === 'syncing'} onPress={() => syncNow()} />
        </Card>
      </Section>
    </Screen>
  );
}
