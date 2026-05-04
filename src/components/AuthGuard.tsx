import React from 'react';
import { Navigate } from 'react-router-dom';
import { getUser } from '@/lib/auth';

export const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const user = getUser();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};
