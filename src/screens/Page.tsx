import type { ReactNode } from 'react';
import { BackToFront } from '../room/Sign';
import { toFrontDesk } from '../route';

/** A sheet of paper on the factory wall, for everything that isn't the office. */
export function Page({ title, className = '', children }: { readonly title: string; readonly className?: string; readonly children: ReactNode }) {
  return (
    <main className={`page wall-tiles ${className}`}>
      <BackToFront onLeave={toFrontDesk} />
      <h1>{title}</h1>
      {children}
    </main>
  );
}
