import React, { useEffect, useState } from 'react';
import { attendancesApi } from '../services/api';
import { AcademicDossier } from '../types';
import { X, BookOpen, Clock, FileText, GraduationCap, Shield } from 'lucide-react';

interface Props {
  studentId: number | null;
  onClose: () => void;
}

export const StudentDossierModal: React.FC<Props> = ({ studentId, onClose }) => {
  const [dossier, setDossier] = useState<AcademicDossier | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!studentId) return;
    setLoading(true);
    setError(null);
    attendancesApi
      .getDossier(studentId)
      .then((res) => setDossier(res.data))
      .catch((err) => setError(err.response?.data?.detail || "Impossible de charger le dossier académique."))
      .finally(() => setLoading(false));
  }, [studentId]);

  if (!studentId) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-slate-200 space-y-5">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-royal-50 border border-royal-200 flex items-center justify-center text-royal-600">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Dossier Académique de l'Étudiant (Lecture Seule)
              </h3>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-emerald-600" />
                <span>Accès confidentiel — Aide à la notation finale (aucune alerte ni blocage)</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="w-8 h-8 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        ) : dossier ? (
          <div className="space-y-6">
            {/* Identité & Moyenne */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 sm:col-span-2">
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Étudiant</div>
                <div className="text-base font-extrabold text-slate-900 mt-0.5">{dossier.student.full_name}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {dossier.level || 'Licence'} · {dossier.filiere} · CNE {dossier.student.cne || 'N/A'}
                </div>
                {dossier.project_title && (
                  <div className="text-xs text-royal-700 font-semibold mt-1 truncate">
                    PFE : {dossier.project_title}
                  </div>
                )}
              </div>
              <div className="p-4 bg-royal-50 rounded-2xl border border-royal-200 text-center">
                <div className="text-[11px] font-semibold text-royal-700 uppercase">Moyenne Modules</div>
                <div className="text-2xl font-black text-royal-900 mt-1">
                  {dossier.overall_average !== null && dossier.overall_average !== undefined
                    ? `${dossier.overall_average}/20`
                    : 'N/A'}
                </div>
              </div>
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-center">
                <div className="text-[11px] font-semibold text-emerald-700 uppercase">Présence Modules</div>
                <div className="text-2xl font-black text-emerald-800 mt-1">
                  {dossier.global_module_attendance_rate}%
                </div>
              </div>
            </div>

            {/* Tableau Modules & Notes & Présence */}
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-royal-600" />
                <span>Notes & Taux de présence par module</span>
              </h4>
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Code</th>
                      <th className="py-2.5 px-3">Module</th>
                      <th className="py-2.5 px-3">Sem.</th>
                      <th className="py-2.5 px-3">Note / 20</th>
                      <th className="py-2.5 px-3">Présences</th>
                      <th className="py-2.5 px-3">Taux</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dossier.modules.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-400">
                          Aucun module académique enregistré.
                        </td>
                      </tr>
                    ) : (
                      dossier.modules.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-700">{m.module_code}</td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{m.module_name}</td>
                          <td className="py-2.5 px-3 text-slate-500">{m.semester}</td>
                          <td className="py-2.5 px-3 font-bold text-royal-700">{m.grade.toFixed(2)}</td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {m.present_count}/{m.total_sessions} ({m.absent_count} abs.)
                          </td>
                          <td className="py-2.5 px-3 font-bold text-emerald-700">{m.attendance_rate}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Séances de suivi PFE */}
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-azure-600" />
                <span>Séances d'encadrement PFE & Justificatifs joints</span>
              </h4>
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Séance</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Statut</th>
                      <th className="py-2.5 px-3">Justificatif joint</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dossier.pfe_sessions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-400">
                          Aucune séance PFE enregistrée.
                        </td>
                      </tr>
                    ) : (
                      dossier.pfe_sessions.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{s.course_name}</td>
                          <td className="py-2.5 px-3 text-slate-500">
                            {new Date(s.session_date).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="py-2.5 px-3">
                            {s.status === 'present' && <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">Présent</span>}
                            {s.status === 'late' && <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">En retard</span>}
                            {s.status === 'absent' && <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-bold text-[10px]">Absent</span>}
                            {s.status === 'justified' && <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-bold text-[10px]">Justifié (pièce jointe)</span>}
                          </td>
                          <td className="py-2.5 px-3">
                            {s.justification_file ? (
                              <div className="space-y-0.5">
                                <div className="text-slate-700 font-medium">{s.justification_reason || 'Justificatif déposé'}</div>
                                <a
                                  href={attendancesApi.getJustificationUrl(s.id)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-royal-600 hover:underline font-bold"
                                >
                                  <FileText className="w-3 h-3" />
                                  <span>Consulter la pièce</span>
                                </a>
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
