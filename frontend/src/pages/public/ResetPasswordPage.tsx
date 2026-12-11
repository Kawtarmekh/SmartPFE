import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { authApi } from '../../services/api';
import { SmartPfeLogo } from '../../components/SmartPfeLogo';
import { Lock, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setErrorMsg("Jeton de réinitialisation manquant dans l'URL.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Les mots de passe ne correspondent pas.");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await authApi.resetPassword(token, newPassword);
      setSuccessMsg(res.data.message);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || "Lien invalide ou expiré.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex flex-col justify-center items-center px-4 py-12">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <SmartPfeLogo variant="light" size="lg" />
          </div>
          <h2 className="text-2xl font-black text-white">Nouveau Mot de Passe</h2>
          <p className="text-xs text-slate-300">Définissez votre nouveau mot de passe d'accès SmartPFE.</p>
        </div>

        <div className="bg-navy-900/90 p-7 sm:p-8 rounded-3xl shadow-2xl border border-navy-800 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-coral-500/10 border border-coral-500/30 text-coral-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg ? (
            <div className="space-y-4 text-center">
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
              <Link to="/login" className="inline-flex items-center gap-2 px-5 py-2.5 bg-royal-600 text-white rounded-xl text-xs font-bold">
                <span>Aller à la connexion</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-cream-200 mb-1">Nouveau mot de passe *</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 caractères"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-cream-200 mb-1">Confirmer le mot de passe *</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Retapez le mot de passe"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-coral-500 to-coral-600 hover:from-coral-600 hover:to-coral-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg transition disabled:opacity-50"
              >
                {loading ? 'Mise à jour...' : 'Valider le nouveau mot de passe'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
