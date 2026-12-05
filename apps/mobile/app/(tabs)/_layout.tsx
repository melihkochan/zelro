import { Tabs } from 'expo-router';
import React from 'react';
import { LiquidGlassTabBar } from '@/components/navigation/LiquidGlassTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <LiquidGlassTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa' }} />
      <Tabs.Screen name="explore" options={{ title: 'Keşfet' }} />
      <Tabs.Screen name="groups" options={{ title: 'Gruplar' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
      <Tabs.Screen name="analytics" options={{ title: 'Analiz' }} />
    </Tabs>
  );
}
