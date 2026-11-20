import { ReactNode } from 'react';

// Re-keyed on every navigation, so each page gets the same soft entrance.
export default function AppTemplate({ children }: { children: ReactNode }) {
  return <div className="animate-fade-in-up">{children}</div>;
}
