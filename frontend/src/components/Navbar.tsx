import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { NotificationBell } from './NotificationBell';
import { SmartPfeLogo } from './SmartPfeLogo';
import { LogOut } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isLanding = location.pathname === '/';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleBadge = () => {
    if (!user) return null;
    switch (user.role) {
      case 'admin':
        return (
          <span className="bg-coral-100 text-coral-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-coral-200">
            Administrateur / Chef Dépt
          </span>
        );
      case 'supervisor':
        return (
          <span className="bg-azure-100 text-azure-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-azure-200">
            Professeur Encadrant & Jury
          </span>
        );
      case 'student':
        return (
          <span className="bg-royal-100 text-royal-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-royal-200">
            Élève Ingénieur PFE
          </span>
        );
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-cream-300 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 py-2">
          {/* Logo SmartPFE + Plateforme d'Excellence uniquement */}
          <Link to="/" className="flex items-center">
            <SmartPfeLogo size="md" variant="dark" showTagline={true} />
          </Link>

          {/* Navigation publique sur la page d'accueil */}
          {!user && isLanding && (
            <nav className="hidden lg:flex items-center space-x-7 text-xs font-bold text-navy-900">
              <a href="#presentation" className="hover:text-royal-600 transition">À quoi sert SmartPFE</a>
              <a href="#benefices" className="hover:text-royal-600 transition">Bénéfices</a>
              <a href="#utilisation" className="hover:text-royal-600 transition">Utilisation & Cycle</a>
              <a href="#about-contact" className="hover:text-coral-600 transition">À propos & Contact</a>
            </nav>
          )}

          {/* User Section */}
          <div className="flex items-center space-x-4">
            {user ? (
              <>
                <NotificationBell />
                <div className="h-6 w-px bg-slate-200 mx-1" />
                <div className="flex items-center space-x-3">
                  <Link to="/profile" className="text-right hidden sm:block hover:opacity-80 transition">
                    <div className="text-sm font-extrabold text-navy-900 leading-tight">{user.full_name}</div>
                    <div className="mt-0.5 flex items-center justify-end gap-1.5">
                      {user.level && user.role === 'student' && (
                        <span className="bg-cream-100 text-navy-800 text-[10px] px-2 py-0.5 rounded-full font-bold border border-cream-300">
                          {user.level}
                        </span>
                      )}
                      {roleBadge()}
                    </div>
                  </Link>
                  <Link
                    to="/profile"
                    title="Mon Profil & Sécurité"
                    className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-navy-900 via-royal-700 to-azure-500 border border-royal-400 flex items-center justify-center text-cream-50 font-black shadow-sm overflow-hidden hover:scale-105 transition"
                  >
                    {user.photo ? (
                      <img
                        src={`http://127.0.0.1:8000${user.photo}`}
                        alt={user.full_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      user.full_name.charAt(0)
                    )}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="p-2 text-slate-400 hover:text-coral-600 hover:bg-coral-50 rounded-xl transition"
                    title="Déconnexion"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link
                  to="/login"
                  className="px-4 py-2 text-xs sm:text-sm font-bold text-navy-900 hover:text-royal-600 transition"
                >
                  Se connecter
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-xs sm:text-sm font-bold text-white bg-coral-500 hover:bg-coral-600 rounded-xl shadow-md shadow-coral-500/20 transition hover:shadow-lg"
                >
                  Créer un compte
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
