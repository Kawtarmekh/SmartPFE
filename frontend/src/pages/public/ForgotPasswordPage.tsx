import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../services/api';
import { SmartPfeLogo } from '../../components/SmartPfeLogo';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Send, ExternalLink } from 'lucide-react';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [devResetLink, setDevResetLink] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSubmittedMsg(null);
    setDevResetLink(null);

    try {
      const res = await authApi.forgotPassword(email);
      setSubmittedMsg(res.data.message);
      if (res.data.dev_reset_link) {
        setDevResetLink(res.data.dev_reset_link);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || "Impossible d'envoyer la demande pour le moment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      <div className="max-w-md w-full space-y-6 relative z-10">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <SmartPfeLogo variant="light" size="lg" />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">Mot de passe oublié</h2>
          <p className="text-xs text-slate-300">
            Saisissez votre e-mail universitaire pour recevoir un lien unique de réinitialisation (valable 45 minutes).
          </p>
        </div>

        <div className="bg-navy-900/90 p-7 sm:p-8 rounded-3xl shadow-2xl border border-navy-800 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-coral-500/10 border border-coral-500/30 text-coral-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {submittedMsg ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submittedMsg}</span>
              </div>
              {devResetLink && (
                <div className="p-4 rounded-2xl bg-navy-950 border border-azure-500/40 space-y-2 text-xs">
                  <div className="text-azure-300 font-bold">Mode Démonstration Locale (SMTP non configuré) :</div>
                  <p className="text-slate-400">Cliquez directement sur le lien sécurisé généré pour ce compte :</p>
                  <Link
                    to={devResetLink.replace(/^https?:\/\/[^/]+/, '')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-royal-600 hover:bg-royal-700 text-white rounded-xl font-bold transition"
                  >
                    <span>Ouvrir le lien de réinitialisation</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-cream-200 mb-1">Email académique *</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="prenom.nom@smartpfe.ma"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-royal-600 to-azure-500 hover:from-royal-700 hover:to-azure-600 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{loading ? 'Envoi en cours...' : 'Envoyer le lien de réinitialisation'}</span>
              </button>
            </form>
          )}

          <div className="pt-2 text-center">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-azure-400 hover:underline font-semibold">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Retour à la connexion</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
