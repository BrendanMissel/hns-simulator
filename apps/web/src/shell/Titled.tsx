import { useEffect, type ReactNode } from 'react';
import { appName } from '../app-name.ts';

export function Titled({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · ${appName}`;
  }, [title]);
  return children;
}
