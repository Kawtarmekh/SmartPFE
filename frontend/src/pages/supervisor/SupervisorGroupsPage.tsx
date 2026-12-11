import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { groupsApi } from '../../services/api';
import { StudentGroup } from '../../types';
import { StudentDossierModal } from '../../components/StudentDossierModal';
import {
  AlertTriangle, CheckCircle2, MessageSquare, ArrowRight, GraduationCap
} from 'lucide-react';

export const SupervisorGroupsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialLevel = searchParams.get('level') || 'Tous';
  const [selectedLevel, setSelectedLevel] = useState<string>(initialLevel);

  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [conflictModalGroupId, setConflictModalGroupId] = useState<number | null>(null);
  const [conflictReason, setConflictReason] = useState('');
  const [dossierStudentId, setDossierStudentId] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const paramLvl = searchParams.get('level') || 'Tous';
    setSelectedLevel(paramLvl);
  }, [searchParams]);

  const loadGroups = async (levelFilter: string) => {
    setLoading(true);
    try {
      const apiLevel = levelFilter && levelFilter !== 'Tous' ? levelFilter : undefined;
      const res = await groupsApi.getMySupervisedGroups(apiLevel);
      setGroups(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups(selectedLevel);
  }, [selectedLevel]);

  const handleLevelChange = (lvl: string) => {
    setSelectedLevel(lvl);
    if (lvl === 'Tous') {
      setSearchParams({});
    } else {
      setSearchParams({ level: lvl });
    }
  };

  const handleReportConflict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conflictModalGroupId || !conflictReason.trim()) return;

    try {
      await groupsApi.reportConflict(conflictModalGroupId, conflictReason);
      setStatusMsg({ type: 'success', text: "Conflit/indisponibilité signalé à l'administration. Le groupe sera réaffecté." });
      setConflictModalGroupId(null);
      setConflictReason('');
      loadGroups(selectedLevel);
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors du signalement." });
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-royal-900 to-navy-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-royal-500/20 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white">
              Mes Groupes sous Encadrement {selectedLevel !== 'Tous' ? `— ${selectedLevel}` : ''}
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Accédez à l'espace de chaque groupe, consultez le dossier académique de vos étudiants et suivez l'avancement par niveau.
            </p>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-navy-900 border border-navy-700 text-xs font-bold text-azure-300 shrink-0">
            {groups.length} groupe{groups.length > 1 ? 's' : ''} actif{groups.length > 1 ? 's' : ''}
          </div>
        </div>

        {/* Level Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {['Tous', 'Licence', 'Master', 'Doctorat'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => handleLevelChange(lvl)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                selectedLevel === lvl
                  ? 'bg-coral-500 text-white shadow'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {lvl === 'Tous' ? 'Tous les niveaux' : lvl}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-coral-50 text-coral-700 border border-coral-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="space-y-5">
        {groups.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-cream-300 text-center text-slate-400 text-xs">
            Aucun groupe assigné {selectedLevel !== 'Tous' ? `en ${selectedLevel}` : ''} pour l'instant.
          </div>
        ) : (
          groups.map((grp) => (
            <div key={grp.id} className="bg-white p-6 rounded-3xl border border-cream-300 shadow-sm space-y-4 hover:border-royal-400 transition">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-cream-200">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-navy-900">{grp.name}</h2>
                    <span className="text-xs bg-royal-50 text-royal-700 font-bold px-2.5 py-0.5 rounded-full border border-royal-200">
                      {grp.level || 'Licence'}
                    </span>
                    <span className="text-xs bg-azure-50 text-azure-800 font-bold px-2.5 py-0.5 rounded-full border border-azure-200">
                      {grp.filiere}
                    </span>
                    {grp.solo_derogation && (
                      <span className="text-[11px] bg-amber-50 text-amber-800 font-bold px-2.5 py-0.5 rounded-full border border-amber-200">
                        Dérogation Solo
                      </span>
                    )}
                    <span className="text-[11px] font-mono bg-cream-100 text-navy-900 font-bold px-2.5 py-0.5 rounded-full border border-cream-300">
                      PFE-2026-{String(grp.id).padStart(3, '0')}
                    </span>
                    {grp.project?.shared_subject_group && (
                      <span className="text-[11px] bg-amber-50 text-amber-800 font-bold px-2.5 py-0.5 rounded-full border border-amber-200">
                        Sujet similaire / partagé avec {grp.project.shared_subject_group}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {grp.project ? (
                      <span>
                        Sujet : <strong className="text-navy-900">{grp.project.title}</strong>
                      </span>
                    ) : (
                      <span>Promotion {grp.academic_year} · Sujet en cours de validation</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/supervisor/groups/${grp.id}`}
                    className="px-4 py-2 bg-gradient-to-r from-royal-600 to-azure-600 hover:from-royal-700 hover:to-azure-700 text-white rounded-xl text-xs font-bold shadow-md shadow-royal-600/20 transition flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Ouvrir Espace Groupe (Messages, Versions, Notes)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  <button
                    onClick={() => setConflictModalGroupId(grp.id)}
                    className="px-3.5 py-2 bg-coral-50 hover:bg-coral-100 text-coral-700 border border-coral-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Signaler conflit</span>
                  </button>
                </div>
              </div>

              {/* Members Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-cream-50 text-navy-900 font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Étudiant</th>
                      <th className="py-2.5 px-3">Email institutionnel</th>
                      <th className="py-2.5 px-3">CNE / Apogée</th>
                      <th className="py-2.5 px-3">Note PFE Encadrant</th>
                      <th className="py-2.5 px-3 text-right">Dossier Académique</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-200 text-slate-700">
                    {grp.members.map((m) => (
                      <tr key={m.id}>
                        <td className="py-3 px-3 font-bold text-navy-900">{m.student.full_name}</td>
                        <td className="py-3 px-3 text-slate-500">{m.student.email}</td>
                        <td className="py-3 px-3 font-mono">{m.student.cne || 'N/A'}</td>
                        <td className="py-3 px-3">
                          {m.supervisor_grade !== null && m.supervisor_grade !== undefined ? (
                            <span className="font-extrabold text-royal-700 bg-royal-50 px-2.5 py-0.5 rounded-full border border-royal-200">
                              {m.supervisor_grade} / 20
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Non noté</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => setDossierStudentId(m.student_id)}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-royal-50 hover:bg-royal-100 text-royal-700 border border-royal-200 rounded-xl text-[11px] font-bold transition"
                          >
                            <GraduationCap className="w-3.5 h-3.5" />
                            <span>Consulter dossier</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Conflict Modal */}
      {conflictModalGroupId && (
        <div className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-cream-300">
            <h3 className="text-base font-bold text-navy-900 mb-2">Signaler une indisponibilité ou un conflit</h3>
            <p className="text-xs text-slate-500 mb-4">
              En cas d'indisponibilité ou conflit d'intérêt, l'administration sera notifiée et procédera à une réaffectation tout en conservant l'historique (R3).
            </p>
            <form onSubmit={handleReportConflict} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Motif précis du conflit / indisponibilité *</label>
                <textarea
                  rows={3}
                  required
                  value={conflictReason}
                  onChange={(e) => setConflictReason(e.target.value)}
                  placeholder="Ex: Surcharge horaire imprévue, thématique hors champ d'expertise..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-coral-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setConflictModalGroupId(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-coral-600 hover:bg-coral-700 rounded-xl shadow"
                >
                  Confirmer le signalement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <StudentDossierModal studentId={dossierStudentId} onClose={() => setDossierStudentId(null)} />
    </div>
  );
};
