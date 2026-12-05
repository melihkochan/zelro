import React from 'react';
import { NotFoundGlitch } from '@/components/motion/NotFoundGlitch';
import { ScreenContainer } from '@/components/ui/ScreenContainer';

export default function NotFoundScreen() {
  return (
    <ScreenContainer className="justify-center px-4">
      <NotFoundGlitch />
    </ScreenContainer>
  );
}
