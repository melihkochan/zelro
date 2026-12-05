import '../src/lib/web-polyfills';
import '../src/global.css';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClientProvider } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { HeroUINativeProvider } from 'heroui-native';
import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';
import { BiometricLockOverlay } from '@/components/motion/BiometricLockOverlay';
import { DynamicIslandToast } from '@/components/motion/DynamicIslandToast';
import { ProPaywallCard } from '@/features/billing/components/ProPaywallCard';
import { AddExpenseSheet } from '@/features/expenses/components/AddExpenseSheet';
import { ExtractPlaceSheet } from '@/features/explore/components/ExtractPlaceSheet';
import { QuickActionSheet } from '@/features/explore/components/QuickActionSheet';
import { CreateGroupSheet } from '@/features/groups/components/CreateGroupSheet';
import { JoinGroupSheet } from '@/features/groups/components/JoinGroupSheet';
import { AddMemorySheet } from '@/features/memories/components/AddMemorySheet';
import { NotificationsSheet } from '@/features/notifications/components/NotificationsSheet';
import { GlobalSearchSheet } from '@/features/search/components/GlobalSearchSheet';
import { AddFriendSheet } from '@/features/social/components/AddFriendSheet';
import { useDemoWorkspaceStore } from '@/features/groups/store/useDemoWorkspaceStore';
import { queryClient } from '@/lib/query-client';

function GlobalOverlays() {
  const {
    paywallOpen,
    setPaywallOpen,
    currentUser,
    togglePlanTierForPreview,
    openSheet,
    showToast,
  } = useDemoWorkspaceStore();

  const incomingUrl = Linking.useURL();

  // Receive external zelro://share?url=... links directly into AI Place Extractor
  useEffect(() => {
    if (!incomingUrl) return;
    const parsed = Linking.parse(incomingUrl);
    const sharedLink = parsed.queryParams?.url;
    if (
      parsed.path === 'share' &&
      typeof sharedLink === 'string' &&
      sharedLink.trim().length > 5
    ) {
      openSheet({ type: 'extract-place', initialUrl: sharedLink.trim() });
    }
  }, [incomingUrl, openSheet]);

  return (
    <>
      <QuickActionSheet />
      <GlobalSearchSheet />
      <NotificationsSheet />
      <AddExpenseSheet />
      <AddMemorySheet />
      <CreateGroupSheet />
      <JoinGroupSheet />
      <ExtractPlaceSheet />
      <AddFriendSheet />
      <DynamicIslandToast />
      <BiometricLockOverlay />
      <ProPaywallCard
        visible={paywallOpen}
        onClose={() => setPaywallOpen(false)}
        onUpgradePreview={() => {
          if (currentUser.planTier !== 'pro') {
            togglePlanTierForPreview();
          }
          showToast('Zelro Pro önizleme aktif — sınırsız grup açabilirsin!', 'info');
        }}
      />
    </>
  );
}

export default function RootLayout() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  const appShell = (
    <View className="flex-1 bg-background">
      <Stack
        screenOptions={{
          headerShown: false,
          animation: Platform.OS === 'web' ? 'fade' : 'ios_from_right',
          contentStyle: {
            backgroundColor: isLight ? '#F4F6F9' : '#000000',
          },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="analytics" />
        <Stack.Screen name="ai" />
        <Stack.Screen name="memories" />
        <Stack.Screen name="widgets" />
        <Stack.Screen name="trip/[id]" />
        <Stack.Screen name="user/[id]" />
        <Stack.Screen name="group/[id]/index" />
        <Stack.Screen name="place/[id]" />
        <Stack.Screen
          name="scan/index"
          options={{
            animation: Platform.OS === 'web' ? 'fade' : 'slide_from_bottom',
          }}
        />
        <Stack.Screen name="invite/[code]" />
        <Stack.Screen
          name="(auth)/welcome"
          options={{
            animation: Platform.OS === 'web' ? 'fade' : 'slide_from_bottom',
          }}
        />
      </Stack>
      <GlobalOverlays />
    </View>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <HeroUINativeProvider
            config={{
              devInfo: { stylingPrinciples: false },
            }}
          >
            <StatusBar style={isLight ? 'dark' : 'light'} />
            {Platform.OS === 'web' ? (
              <View
                className={`flex-1 items-center ${
                  isLight ? 'bg-[#E6E9F0]' : 'bg-[#030406]'
                }`}
              >
                <View className="w-full max-w-[430px] flex-1 bg-background border-x border-border overflow-hidden">
                  {appShell}
                </View>
              </View>
            ) : (
              appShell
            )}
          </HeroUINativeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
