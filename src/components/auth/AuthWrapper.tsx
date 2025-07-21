'use client';

interface AuthWrapperProps {
  children: React.ReactNode;
}

// AuthWrapper simplificado - sem lógica de refresh token
export function AuthWrapper({ children }: AuthWrapperProps) {
  // Sem useEffect, sem timers, sem renovação automática
  return <>{children}</>;
}
