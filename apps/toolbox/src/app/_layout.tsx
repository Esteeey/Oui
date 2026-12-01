import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { listenTaps } from '@/core/notifications';
import { loadAllStores } from '@/core/store';
import { startSync } from '@/core/sync';
import { colors } from '@/core/theme';
import { modules } from '@/modules/registry';

SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    loadAllStores().then(async () => {
      startSync();
      setReady(true);
      for (const m of modules) await m.init?.();
    });
  }, []);
  useEffect(() => (ready ? listenTaps((url) => router.push(url as any)) : undefined), [ready]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {ready ? (
        <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: colors.bg } }} />
      ) : (
        <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={colors.accent} />
        </View>
      )}
    </SafeAreaProvider>
  );
}
