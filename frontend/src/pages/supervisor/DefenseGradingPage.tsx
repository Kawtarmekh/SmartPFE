import React, { useState, useEffect } from 'react';
import { defensesApi } from '../../services/api';
import { DefenseSession } from '../../types';
import { Award, Calendar, Clock, FileText, CheckCircle2, Download, AlertCircle } from 'lucide-react';

export const DefenseGradingPage: React.FC = () => {
  const [sessions, setSessions] = useState<DefenseSession[]>([]);
  const [loading, setLoading] = useState(true);

  // Grading Modal
  const [selectedDefense, setSelectedDefense] = useState<DefenseSession | null>(null);
  const [notePres, setNotePres] = useState(16);
  const [noteWork, setNoteWork] = useState(17);
  const [noteReport, setNoteReport] = useState(16.5);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadSessions = async () => {
    try {
      const res = await defensesApi.getMyJurySessions();
      setSessions(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const calculatePreview = () => {
    const total = (notePres * 0.25) + (noteWork * 0.45) + (noteReport * 0.30);
    const rounded = Math.round(total * 100) / 100;
    let mention = 'Ajourné';
    if (rounded >= 16) mention = 'Très Bien';
    else if (rounded >= 14) mention = 'Bien';
    else if (rounded >= 12) mention = 'Assez Bien';
    else if (rounded >= 10) mention = 'Passable';
    return { rounded, mention };
  };

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDefense) return;
    setSubmitting(true);
    setStatusMsg(null);

    try {
      const res = await defensesApi.submitGrades(selectedDefense.id, {
        notes_presentation: Number(notePres),
        notes_work: Number(noteWork),
        notes_report: Number(noteReport),
      });

      setSessions(sessions.map(s => s.id === selectedDefense.id ? res.data : s));
      setSelectedDefense(null);
      setStatusMsg({
        type: 'success',
        text: `Délibération enregistrée avec succès : Note ${res.data.final_grade}/20 (${res.data.mention}). Le PV officiel a été généré en PDF.`
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de la saisie des notes." });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { rounded, mention } = calculatePreview();

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Soutenances & Délibération du Jury</h1>
        <p className="text-xs text-slate-500 mt-1">
          Phase 7 : Évaluation tripartite officielle, calcul de la mention et édition du Procès-Verbal (PV)
        </p>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="space-y-4">
        {sessions.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-400 text-xs">
            Aucune séance de soutenance programmée pour vos groupes ou en tant que membre du jury.
          </div>
        ) : (
          sessions.map((def) => (
            <div key={def.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-primary-600 bg-primary-50 px-2.5 py-0.5 rounded-full border border-primary-200">
                      Soutenance #{def.id}
                    </span>
                    <h2 className="text-base font-bold text-slate-900">{def.project?.title || `Projet #${def.project_id}`}</h2>
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-3">
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {def.date}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {def.start_time} - {def.end_time}</span>
                    <span>Salle : <b className="text-slate-700">{def.room?.name}</b></span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {def.status === 'completed' ? (
                    <div className="flex items-center gap-2">
                      <span className="bg-emerald-100 text-emerald-800 text-xs px-3 py-1 rounded-full font-bold">
                        Noté ({def.final_grade}/20 - {def.mention})
                      </span>
                      <a
                        href={defensesApi.getPvUrl(def.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Télécharger PV (PDF)</span>
                      </a>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setSelectedDefense(def);
                        setNotePres(def.notes_presentation || 15);
                        setNoteWork(def.notes_work || 16);
                        setNoteReport(def.notes_report || 15);
                      }}
                      className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                    >
                      <Award className="w-4 h-4" />
                      <span>Saisir la délibération du jury</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Jury composition */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {def.jury_members.map((jm) => (
                  <div key={jm.id} className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs space-y-0.5">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{jm.role}</span>
                    <div className="font-bold text-slate-800">Pr. {jm.professor?.full_name}</div>
                    <div className="text-[11px] text-slate-500">{jm.professor?.department}</div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Grading Modal */}
      {selectedDefense && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              Grille d'Évaluation & Délibération Officielle
            </h3>
            <p className="text-xs text-slate-500 mb-4">{selectedDefense.project?.title}</p>

            <form onSubmit={handleGradeSubmit} className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>1. Présentation Orale & Clarté (25%)</span>
                    <span className="font-bold text-primary-600">{notePres} / 20</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="0.5"
                    value={notePres}
                    onChange={(e) => setNotePres(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>2. Qualité du Travail & Réalisation Technique (45%)</span>
                    <span className="font-bold text-primary-600">{noteWork} / 20</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="0.5"
                    value={noteWork}
                    onChange={(e) => setNoteWork(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>3. Rapport Écrit & Mémoire (30%)</span>
                    <span className="font-bold text-primary-600">{noteReport} / 20</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="20"
                    step="0.5"
                    value={noteReport}
                    onChange={(e) => setNoteReport(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Instant Average & Mention preview */}
              <div className="p-4 bg-primary-50 rounded-2xl border border-primary-200 flex items-center justify-between">
                <div>
                  <div className="text-xs text-primary-700 font-semibold">Moyenne Pondérée Calculée</div>
                  <div className="text-2xl font-black text-primary-950">{rounded} / 20</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-primary-700 font-semibold">Mention du Jury</div>
                  <div className="text-lg font-bold text-primary-900">"{mention}"</div>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedDefense(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow transition disabled:opacity-50"
                >
                  {submitting ? 'Enregistrement...' : 'Valider la délibération & Générer PV'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
