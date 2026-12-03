import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-600">Chargement de votre session SmartPFE...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.account_status === 'pending') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl border border-slate-200 text-center space-y-4">
          <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-2xl mx-auto flex items-center justify-center font-bold text-2xl">
            ⏳
          </div>
          <h2 className="text-xl font-bold text-slate-900">Compte en cours de validation</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Votre inscription a bien été enregistrée. L'administrateur universitaire doit valider votre profil avant que vous puissiez accéder à la plateforme.
          </p>
          <div className="p-3 bg-slate-50 rounded-xl text-xs text-slate-500 border border-slate-200">
            Email : <span className="font-semibold text-slate-700">{user.email}</span>
          </div>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to their respective dashboard
    const target = user.role === 'student' ? '/student' : user.role === 'supervisor' ? '/supervisor' : '/admin';
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
};
