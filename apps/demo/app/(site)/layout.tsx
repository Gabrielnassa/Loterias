import type { ReactNode } from 'react';
import { FaixaDemo } from '@demo/FaixaDemo';

export default function LayoutSiteDemo({ children }: { children: ReactNode }) {
  return (
    <>
      <FaixaDemo />
      {children}
    </>
  );
}
