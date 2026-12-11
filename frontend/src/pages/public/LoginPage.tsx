import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SmartPfeLogo } from '../../components/SmartPfeLogo';
import { Eye, EyeOff, Lock, Mail, ArrowRight, AlertCircle, CheckCircle, Shield } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const user = await login({ email, password, remember_me: rememberMe });
      if (user.role === 'admin') {
        navigate('/admin');
      } else if (user.role === 'supervisor') {
        navigate('/supervisor');
      } else if (user.role === 'student') {
        navigate('/student');
      }
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.detail) {
        setErrorMsg(err.response.data.detail);
      } else {
        setErrorMsg("Identifiants incorrects ou serveur indisponible.");
      }
    } finally {
      setLoading(false);
    }
  };

  const setQuickCreds = (e: string, p: string) => {
    setEmail(e);
    setPassword(p);
  };

  return (
    <div className="min-h-screen bg-navy-950 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden selection:bg-coral-500 selection:text-white">
      {/* Halo d'ambiance */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-royal-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full space-y-6 relative z-10">
        {/* Header avec Logo */}
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <SmartPfeLogo variant="light" size="lg" />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">Authentification Sécurisée</h2>
          <p className="text-xs text-slate-300">
            Accédez à votre espace institutionnel SmartPFE
          </p>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-coral-500/10 border border-coral-500/30 text-coral-300 text-xs flex items-start space-x-2.5 animate-in fade-in duration-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-coral-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="bg-navy-900/90 p-7 sm:p-8 rounded-3xl shadow-2xl border border-navy-800 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-cream-200 mb-1">Email académique</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@smartpfe.ma"
                  className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none placeholder:text-slate-500"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-cream-200 mb-1">Mot de passe</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none placeholder:text-slate-500"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center space-x-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-navy-700 bg-navy-950 text-coral-500 focus:ring-coral-500"
                />
                <span>Se souvenir de moi</span>
              </label>
              <Link to="/forgot-password" className="text-azure-400 hover:underline font-semibold">
                Mot de passe oublié ?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-royal-600 via-royal-500 to-azure-500 hover:from-royal-700 hover:to-azure-600 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-royal-600/30 transition flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <span>{loading ? 'Connexion en cours...' : 'Se connecter'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Login Test Pills (Mot de passe commun : Test@2026) */}
          <div className="pt-4 border-t border-navy-800 space-y-2.5">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider text-center">
              Comptes Démo Rapides (Test@2026)
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              <button type="button" onClick={() => setQuickCreds('admin@smartpfe.ma', 'Test@2026')} className="p-1.5 bg-navy-950 hover:bg-navy-800 border border-navy-700 rounded-lg text-coral-400 font-semibold truncate">Admin</button>
              <button type="button" onClick={() => setQuickCreds('coordinateur@smartpfe.ma', 'Test@2026')} className="p-1.5 bg-navy-950 hover:bg-navy-800 border border-navy-700 rounded-lg text-coral-300 font-semibold truncate">Coordinateur</button>
              <button type="button" onClick={() => setQuickCreds('prof.multi@smartpfe.ma', 'Test@2026')} className="p-1.5 bg-navy-950 hover:bg-navy-800 border border-navy-700 rounded-lg text-azure-300 font-semibold truncate">Pr. Multi</button>
              <button type="button" onClick={() => setQuickCreds('prof.licence@smartpfe.ma', 'Test@2026')} className="p-1.5 bg-navy-950 hover:bg-navy-800 border border-navy-700 rounded-lg text-azure-300 font-semibold truncate">Pr. Licence</button>
              <button type="button" onClick={() => setQuickCreds('prof.master@smartpfe.ma', 'Test@2026')} className="p-1.5 bg-navy-950 hover:bg-navy-800 border border-navy-700 rounded-lg text-azure-300 font-semibold truncate">Pr. Master</button>
              <button type="button" onClick={() => setQuickCreds('prof.jury@smartpfe.ma', 'Test@2026')} className="p-1.5 bg-navy-950 hover:bg-navy-800 border border-navy-700 rounded-lg text-azure-300 font-semibold truncate">Pr. Jury</button>
              <button type="button" onClick={() => setQuickCreds('etu.licence3@smartpfe.ma', 'Test@2026')} className="p-1.5 bg-navy-950 hover:bg-navy-800 border border-navy-700 rounded-lg text-cream-200 font-semibold truncate">Étu. Lic. 3</button>
              <button type="button" onClick={() => setQuickCreds('etu.master3@smartpfe.ma', 'Test@2026')} className="p-1.5 bg-navy-950 hover:bg-navy-800 border border-navy-700 rounded-lg text-cream-200 font-semibold truncate">Étu. Mas. 3</button>
              <button type="button" onClick={() => setQuickCreds('etu.doctorat2@smartpfe.ma', 'Test@2026')} className="p-1.5 bg-navy-950 hover:bg-navy-800 border border-navy-700 rounded-lg text-cream-200 font-semibold truncate">Étu. Doc. 2</button>
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400">
          Vous n'avez pas encore d'accès ?{' '}
          <Link to="/register" className="text-coral-400 font-bold hover:underline">
            Créer un compte
          </Link>
        </div>
      </div>
    </div>
  );
};
