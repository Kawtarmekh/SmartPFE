import React, { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { LevelRule } from '../../types';
import { Sliders, Save, CheckCircle2, AlertCircle, GraduationCap } from 'lucide-react';

export const AdminLevelRulesPage: React.FC = () => {
  const [rules, setRules] = useState<LevelRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingLevel, setSavingLevel] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    adminApi
      .getLevelRules()
      .then((res) => setRules(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const updateLocal = (level: string, patch: Partial<LevelRule>) => {
    setRules((prev) => prev.map((r) => (r.level === level ? { ...r, ...patch } : r)));
  };

  const handleSave = async (rule: LevelRule) => {
    setSavingLevel(rule.level);
    setMsg(null);
    try {
      const res = await adminApi.updateLevelRule(rule.level, {
        min_group_size: Number(rule.min_group_size),
        max_group_size: Number(rule.max_group_size),
        allow_solo_derogation: rule.allow_solo_derogation,
        deliverables_label: rule.deliverables_label,
        jury_size: Number(rule.jury_size),
        defense_duration_minutes: Number(rule.defense_duration_minutes),
      });
      setRules((prev) => prev.map((r) => (r.level === rule.level ? res.data : r)));
      setMsg({ type: 'success', text: `Règles académiques mises à jour pour le niveau ${rule.level}.` });
    } catch (err: any) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Erreur de sauvegarde.' });
    } finally {
      setSavingLevel(null);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex justify-center">
        <div className="w-8 h-8 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <Sliders className="w-6 h-6 text-royal-600" />
          <span>Règles Paramétrables par Niveau (Licence / Master / Doctorat)</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Configurez la taille de groupe autorisée, les dérogations individuelles, la taille du jury, la durée de soutenance et les livrables attendus.
        </p>
      </div>

      {msg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center gap-2.5 ${
          msg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {rules.map((r) => (
          <div key={r.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-royal-600" />
                  <h2 className="text-lg font-extrabold text-slate-900">{r.level}</h2>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {r.min_group_size === 1 && r.max_group_size === 1 ? 'Projet seul' : `${r.min_group_size} à ${r.max_group_size} étud.`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Taille min</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={r.min_group_size}
                    onChange={(e) => updateLocal(r.level, { min_group_size: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Taille max</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={r.max_group_size}
                    onChange={(e) => updateLocal(r.level, { max_group_size: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Membres jury</label>
                  <input
                    type="number"
                    min={2}
                    max={7}
                    value={r.jury_size}
                    onChange={(e) => updateLocal(r.level, { jury_size: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Durée (min)</label>
                  <input
                    type="number"
                    min={20}
                    max={180}
                    step={5}
                    value={r.defense_duration_minutes}
                    onChange={(e) => updateLocal(r.level, { defense_duration_minutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="text-xs">
                <label className="block font-semibold text-slate-600 mb-1">Livrables exigés</label>
                <textarea
                  rows={2}
                  value={r.deliverables_label}
                  onChange={(e) => updateLocal(r.level, { deliverables_label: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={r.allow_solo_derogation}
                  onChange={(e) => updateLocal(r.level, { allow_solo_derogation: e.target.checked })}
                  className="rounded text-royal-600"
                />
                <span>Autoriser la dérogation individuelle admin</span>
              </label>
            </div>

            <button
              type="button"
              onClick={() => handleSave(r)}
              disabled={savingLevel === r.level}
              className="w-full py-2.5 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingLevel === r.level ? 'Sauvegarde...' : `Enregistrer (${r.level})`}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
