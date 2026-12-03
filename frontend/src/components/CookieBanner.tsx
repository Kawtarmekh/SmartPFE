import React, { useState, useEffect } from 'react';
import { Cookie, ShieldCheck, Settings, X } from 'lucide-react';

interface CookieBannerProps {
  forceOpen?: boolean;
  onClose?: () => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({ forceOpen = false, onClose }) => {
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [prefsEnabled, setPrefsEnabled] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('smartpfe_cookie_consent');
    if (!saved || forceOpen) {
      setVisible(true);
    }
  }, [forceOpen]);

  if (!visible) return null;

  const saveConsent = (mode: 'all' | 'essential' | 'custom') => {
    const payload = {
      essential: true,
      preferences: mode === 'all' ? true : mode === 'essential' ? false : prefsEnabled,
      analytics: mode === 'all' ? true : mode === 'essential' ? false : analyticsEnabled,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem('smartpfe_cookie_consent', JSON.stringify(payload));
    setVisible(false);
    setShowPrefs(false);
    if (onClose) onClose();
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="bg-navy-900/95 backdrop-blur-xl border border-royal-500/40 rounded-3xl p-5 sm:p-6 shadow-2xl shadow-navy-950/90 text-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-2xl bg-coral-500/20 text-coral-400 flex items-center justify-center shrink-0 border border-coral-500/30">
              <Cookie className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-extrabold text-white">Gestion des Cookies & Protection des Données (CNDP / RGPD)</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                SmartPFE utilise des cookies strictement nécessaires à l'authentification sécurisée (jetons JWT), à la confidentialité des groupes (R5) et à l'amélioration de l'expérience universitaire. Aucune donnée n'est revendue à des tiers.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPrefs(!showPrefs)}
              className="px-3.5 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-xs font-semibold text-azure-300 border border-navy-700 transition flex items-center gap-1.5"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Personnaliser</span>
            </button>
            <button
              type="button"
              onClick={() => saveConsent('essential')}
              className="px-3.5 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-xs font-semibold text-slate-200 border border-navy-700 transition"
            >
              Essentiels uniquement
            </button>
            <button
              type="button"
              onClick={() => saveConsent('all')}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-coral-500 to-coral-600 hover:from-coral-600 hover:to-coral-700 text-xs font-bold text-white shadow-lg shadow-coral-500/25 transition"
            >
              Tout accepter
            </button>
          </div>
        </div>

        {/* Panneau de personnalisation */}
        {showPrefs && (
          <div className="mt-4 pt-4 border-t border-navy-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-navy-950/70 border border-navy-800 flex items-center justify-between">
              <div>
                <div className="font-bold text-white flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Cookies Essentiels</span>
                </div>
                <div className="text-[11px] text-slate-400">Session JWT, sécurité RBAC</div>
              </div>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">Toujours actif</span>
            </div>

            <label className="p-3 rounded-2xl bg-navy-950/70 border border-navy-800 flex items-center justify-between cursor-pointer">
              <div>
                <div className="font-bold text-white">Préférences d'affichage</div>
                <div className="text-[11px] text-slate-400">Filtres et options 3D</div>
              </div>
              <input
                type="checkbox"
                checked={prefsEnabled}
                onChange={(e) => setPrefsEnabled(e.target.checked)}
                className="rounded border-navy-700 bg-navy-900 text-coral-500 focus:ring-coral-500"
              />
            </label>

            <div className="p-3 rounded-2xl bg-navy-950/70 border border-navy-800 flex items-center justify-between">
              <label className="flex items-center justify-between w-full cursor-pointer">
                <div>
                  <div className="font-bold text-white">Statistiques internes</div>
                  <div className="text-[11px] text-slate-400">Performance du serveur</div>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="rounded border-navy-700 bg-navy-900 text-coral-500 focus:ring-coral-500"
                />
              </label>
            </div>

            <div className="sm:col-span-3 flex justify-end">
              <button
                type="button"
                onClick={() => saveConsent('custom')}
                className="px-4 py-2 rounded-xl bg-royal-600 hover:bg-royal-700 text-white text-xs font-bold transition"
              >
                Enregistrer mes choix
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
