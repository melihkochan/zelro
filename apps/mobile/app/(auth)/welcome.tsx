import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Button, Card, Chip } from 'heroui-native';
import { ArrowLeft, MailCheck, ShieldCheck, Sparkles } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { useUniwind } from 'uniwind';
import { BrandMark } from '@/components/ui/BrandMark';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { ZText } from '@/components/ui/ZText';

export default function WelcomeAuthScreen() {
  const { theme } = useUniwind();
  const isLight = theme === 'light';

  return (
    <ScreenContainer className="justify-between pb-10">
      <View className="flex-row items-center justify-between pt-1">
        <Button variant="ghost" size="sm" onPress={() => router.back()}>
          <ArrowLeft size={16} color="#8A93A6" />
          <Button.Label>Kapat</Button.Label>
        </Button>
        <Chip variant="soft" color="success" size="sm" className="self-center">
          <Chip.Label>DOĞRULANMIŞ GİRİŞ</Chip.Label>
        </Chip>
      </View>

      <View className="gap-5">
        <View className="rounded-4xl overflow-hidden border border-border-strong">
          <LinearGradient
            colors={isLight ? ['#ECFDF5', '#FFFFFF'] : ['#0B281F', '#10131A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 28, alignItems: 'center', gap: 12 }}
          >
            <BrandMark size={60} />
            <ZText weight="extrabold" className="text-3xl text-foreground tracking-tight text-center">
              Zelro&apos;ya Hoş Geldin
            </ZText>
            <ZText weight="medium" className="text-sm text-muted text-center leading-5">
              Ev, tatil ve arkadaş grupların için sıfır karmaşa, otomatik borç sadeleştirme, ortak rota ve şeffaf ortak kasa.
            </ZText>
          </LinearGradient>
        </View>

        <Card className="bg-surface border border-border rounded-3xl p-4 gap-2.5">
          <View className="flex-row items-center gap-2.5">
            <ShieldCheck size={17} color="#10B981" />
            <ZText weight="medium" className="flex-1 text-xs text-muted leading-4">
              Anti-troll hesap koruması: Gerçek Ad-Soyad + @kullaniciadi zorunlu, geçici e-postalar engellenir.
            </ZText>
          </View>
          <View className="flex-row items-center gap-2.5">
            <Sparkles size={17} color="#F59E0B" />
            <ZText weight="medium" className="flex-1 text-xs text-muted leading-4">
              Bulut PostgreSQL + Cloudflare Edge üzerinde çalışan gerçek zamanlı grup izolasyonu.
            </ZText>
          </View>
        </Card>
      </View>

      <View className="gap-2.5">
        <Button variant="primary" size="lg" onPress={() => router.replace('/(tabs)')}>
          <MailCheck size={18} color="#03150E" />
          <Button.Label>E-posta + 6 Haneli Kod ile Devam Et</Button.Label>
        </Button>
        <Button variant="secondary" size="lg" onPress={() => router.replace('/(tabs)')}>
          <Button.Label>Google ile Devam Et</Button.Label>
        </Button>
        <Button variant="outline" size="lg" onPress={() => router.replace('/(tabs)')}>
          <Button.Label>Apple ile Devam Et</Button.Label>
        </Button>
      </View>
    </ScreenContainer>
  );
}
