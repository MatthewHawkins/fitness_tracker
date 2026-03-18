import type { ReactNode } from 'react';

interface PageWrapperProps {
  children: ReactNode;
  className?: string;
}

export default function PageWrapper({ children, className = '' }: PageWrapperProps) {
  return (
    <main className={`px-4 py-6 pb-24 max-w-lg mx-auto ${className}`}>
      {children}
    </main>
  );
}
