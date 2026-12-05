import React from 'react';
import { ScrollView, View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenContainerProps extends ViewProps {
  scrollable?: boolean;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

export function ScreenContainer({
  scrollable = false,
  className = '',
  contentClassName = '',
  style,
  children,
  ...rest
}: ScreenContainerProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className={`flex-1 bg-background ${className}`}
      style={[{ flex: 1, paddingTop: insets.top }, style]}
      {...rest}
    >
      {scrollable ? (
        <ScrollView
          className="flex-1"
          style={{ flex: 1 }}
          contentContainerClassName={`px-4 pb-32 pt-3 gap-4 ${contentClassName}`}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View className={`flex-1 px-5 pt-3 ${contentClassName}`} style={{ flex: 1 }}>
          {children}
        </View>
      )}
    </View>
  );
}
