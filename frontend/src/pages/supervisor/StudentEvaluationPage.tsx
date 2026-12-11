/**
 * Grille d'évaluation finale des étudiants côté encadrant.
 * Propose des filtres combinés (Nom/CNE, Niveau, Filière, Code Projet, Titre), affiche le bilan
 * des séances et livrables, donne accès au dossier académique et permet d'enregistrer la note finale sur 20.
 */
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { projectsApi } from '../../services/api';
import { StudentDossierModal } from '../../components/StudentDossierModal';
import {
  Award, Search, CheckCircle2, Clock,
  FileText, ShieldCheck, Star, BookOpen, RotateCcw, Info, ArrowRight, GraduationCap
} from 'lucide-react';

interface StudentEvaluation {
  student_id: number;
  student_name: string;
  student_email: string;
  cne: string;
  filiere: string;
  level?: string;
  group_id: number;
  group_name: string;
  academic_year: string;
  project_id: number | null;
  project_title: string;
  project_code: string;
  quitus_granted: boolean;
  attendances_summary: {
    total: number;
    present: number;
    absent: number;
    excused: number;
    late?: number;
    unexcused: number;
  };
  deliverables: Array<{
    id: number;
    type: string;
    version: number;
    status: string;
    score: number | null;
    feedback: string | null;
  }>;
  supervisor_grade: number | null;
  supervisor_feedback: string | null;
  graded_at: string | null;
}

export const StudentEvaluationPage: React.FC = () => {
  const [students, setStudents] = useState<StudentEvaluation[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtres explicites de recherche
  const [searchName, setSearchName] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('ALL');
  const [selectedFiliere, setSelectedFiliere] = useState('ALL');
  const [selectedProjectCode, setSelectedProjectCode] = useState('ALL');
  const [searchProjectText, setSearchProjectText] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNGRADED'>('ALL');
  const [dossierStudentId, setDossierStudentId] = useState<number | null>(null);

  // Formulaire d'édition de note par étudiant
  const [gradingState, setGradingState] = useState<{
    [studentId: number]: { grade: string; feedback: string; saving: boolean; message?: string };
  }>({});

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await projectsApi.getSupervisorStudentEvaluations();
      setStudents(res.data || []);

      const initialMap: typeof gradingState = {};
      (res.data || []).forEach((s: StudentEvaluation) => {
        initialMap[s.student_id] = {
          grade: s.supervisor_grade !== null ? s.supervisor_grade.toString() : '',
          feedback: s.supervisor_feedback || '',
          saving: false,
        };
      });
      setGradingState(initialMap);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetFilters = () => {
    setSearchName('');
    setSelectedLevel('ALL');
    setSelectedFiliere('ALL');
    setSelectedProjectCode('ALL');
    setSearchProjectText('');
    setStatusFilter('ALL');
  };

  const handleGradeSubmit = async (studentId: number) => {
    const item = gradingState[studentId];
    if (!item) return;

    const numGrade = parseFloat(item.grade);
    if (isNaN(numGrade) || numGrade < 0 || numGrade > 20) {
      alert('Veuillez saisir une note valide comprise entre 0 et 20.');
      return;
    }

    try {
      setGradingState((prev) => ({
        ...prev,
        [studentId]: { ...prev[studentId], saving: true, message: undefined },
      }));

      await projectsApi.gradeStudentPfe(studentId, numGrade, item.feedback);

      setGradingState((prev) => ({
        ...prev,
        [studentId]: { ...prev[studentId], saving: false, message: 'Note enregistrée avec succès !' },
      }));

      setTimeout(() => {
        loadData();
      }, 600);
    } catch (err: any) {
      alert(err.response?.data?.detail || "Erreur lors de l'enregistrement de la note.");
      setGradingState((prev) => ({
        ...prev,
        [studentId]: { ...prev[studentId], saving: false },
      }));
    }
  };

  const uniqueFilieres = Array.from(new Set(students.map((s) => s.filiere).filter(Boolean)));
  const uniqueProjectCodes = Array.from(new Set(students.map((s) => s.project_code).filter(Boolean)));

  const filteredStudents = students.filter((s) => {
    const matchName =
      !searchName.trim() ||
      s.student_name.toLowerCase().includes(searchName.toLowerCase()) ||
      s.cne.toLowerCase().includes(searchName.toLowerCase());
    const matchLevel = selectedLevel === 'ALL' || (s.level || 'Licence') === selectedLevel;
    const matchFiliere = selectedFiliere === 'ALL' || s.filiere === selectedFiliere;
    const matchCodeDropdown = selectedProjectCode === 'ALL' || s.project_code === selectedProjectCode;
    const matchProjectText =
      !searchProjectText.trim() ||
      s.project_code.toLowerCase().includes(searchProjectText.toLowerCase()) ||
      s.project_title.toLowerCase().includes(searchProjectText.toLowerCase()) ||
      s.group_name.toLowerCase().includes(searchProjectText.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || (statusFilter === 'UNGRADED' && s.supervisor_grade === null);

    return matchName && matchLevel && matchFiliere && matchCodeDropdown && matchProjectText && matchStatus;
  });

  const gradedCount = students.filter((s) => s.supervisor_grade !== null).length;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-royal-900 to-navy-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-royal-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-coral-500/20 text-coral-300 text-xs font-bold border border-coral-500/30">
            <Award className="w-3.5 h-3.5" />
            <span>Évaluation Continue & Notation Finale PFE</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Filtrer un Étudiant & Attribuer la Note PFE
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Consultez le dossier académique de chaque étudiant, ses séances de suivi, ses livrables et saisissez sa note finale.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-navy-900/80 px-4 py-3 rounded-2xl border border-navy-700 text-center">
            <div className="text-2xl font-black text-coral-400">{students.length}</div>
            <div className="text-[10px] text-slate-300">Étudiants Encadrés</div>
          </div>
          <div className="bg-navy-900/80 px-4 py-3 rounded-2xl border border-navy-700 text-center">
            <div className="text-2xl font-black text-azure-400">{gradedCount} / {students.length}</div>
            <div className="text-[10px] text-slate-300">Notes Saisies</div>
          </div>
        </div>
      </div>

      {/* Guide d'utilisation */}
      <div className="bg-azure-50 border border-azure-200 rounded-2xl p-4 flex items-start space-x-3 text-xs text-azure-900">
        <Info className="w-4 h-4 text-azure-600 shrink-0 mt-0.5" />
        <div>
          <strong>Filtres combinés :</strong> Filtrez par <strong>Nom / CNE</strong>, <strong>Niveau (Licence / Master / Doctorat)</strong>, <strong>Filière</strong> ou <strong>Code Projet</strong> (ex : <code className="font-mono bg-white px-1.5 py-0.5 rounded border border-azure-200">PFE-2026-001</code>).
        </div>
      </div>

      {/* Barre de Recherche Multi-critères */}
      <div className="bg-white p-5 rounded-3xl border border-cream-300 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5 uppercase tracking-wide">
            <Search className="w-4 h-4 text-royal-600" />
            <span>Filtres de recherche ({filteredStudents.length} résultat{filteredStudents.length > 1 ? 's' : ''})</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-bold text-coral-600 hover:text-coral-700 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser les filtres</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">1. Nom ou CNE</label>
            <div className="relative">
              <input
                type="text"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                placeholder="Ex: Kawtar, G1345..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">2. Niveau</label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl bg-white text-slate-700"
            >
              <option value="ALL">Tous les niveaux</option>
              <option value="Licence">Licence</option>
              <option value="Master">Master</option>
              <option value="Doctorat">Doctorat</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">3. Filière</label>
            <select
              value={selectedFiliere}
              onChange={(e) => setSelectedFiliere(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl bg-white text-slate-700"
            >
              <option value="ALL">Toutes les filières</option>
              {uniqueFilieres.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">4. Code Projet</label>
            <select
              value={selectedProjectCode}
              onChange={(e) => setSelectedProjectCode(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl bg-white text-slate-700 font-mono"
            >
              <option value="ALL">Tous les codes</option>
              {uniqueProjectCodes.map((code) => (
                <option key={code} value={code}>{code}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">5. Titre / Groupe</label>
            <div className="relative">
              <input
                type="text"
                value={searchProjectText}
                onChange={(e) => setSearchProjectText(e.target.value)}
                placeholder="Ex: SmartPFE..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
              />
              <BookOpen className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>
          </div>
        </div>

        {/* Filtres rapides */}
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { id: 'ALL', label: 'Tous les étudiants' },
            { id: 'UNGRADED', label: 'En attente de note' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === pill.id ? 'bg-navy-900 text-white' : 'bg-cream-100 text-slate-600 hover:bg-cream-200'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Liste des Fiches Étudiants */}
      {loading ? (
        <div className="p-12 flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-slate-500">Chargement des fiches d'évaluation...</span>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-cream-300 text-slate-400 space-y-2">
          <Award className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">Aucun étudiant ne correspond à vos critères de recherche.</p>
          <button onClick={resetFilters} className="text-xs text-royal-600 font-bold hover:underline">
            Afficher tous mes étudiants
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredStudents.map((st) => {
            const state = gradingState[st.student_id] || { grade: '', feedback: '', saving: false };

            return (
              <div
                key={st.student_id}
                className="bg-white rounded-3xl border border-cream-300 p-6 shadow-sm hover:shadow-md transition space-y-5"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-cream-200">
                  <div className="flex items-start space-x-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-royal-100 text-royal-700 font-black text-lg flex items-center justify-center shrink-0 border border-royal-200">
                      {st.student_name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-navy-900">{st.student_name}</h3>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-royal-50 text-royal-700 border border-royal-200">
                          {st.level || 'Licence'}
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cream-100 text-slate-600 border border-cream-300">
                          {st.cne}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        <span className="font-semibold text-royal-600">{st.filiere}</span> · {st.academic_year} · {st.student_email}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setDossierStudentId(st.student_id)}
                      className="px-3 py-1.5 rounded-xl bg-royal-600 hover:bg-royal-700 text-white font-bold flex items-center gap-1.5 shadow-sm transition"
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Voir dossier</span>
                    </button>
                    <Link
                      to={`/supervisor/groups/${st.group_id}`}
                      className="px-3 py-1.5 rounded-xl bg-navy-50 hover:bg-navy-100 border border-navy-200 text-navy-900 font-semibold flex items-center gap-1 transition"
                    >
                      <span>Groupe : <strong className="text-royal-600">{st.group_name}</strong></span>
                      <ArrowRight className="w-3 h-3 text-royal-600" />
                    </Link>
                    <div className="px-3 py-1.5 rounded-xl bg-azure-50 border border-azure-200 text-azure-800 font-mono font-bold">
                      {st.project_code}
                    </div>
                  </div>
                </div>

                <div className="text-xs">
                  <span className="text-slate-400 font-semibold">Sujet du Projet : </span>
                  <span className="font-bold text-navy-900">{st.project_title}</span>
                </div>

                {/* Grille : Assiduité & Livrables */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-cream-50 border border-cream-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-navy-900">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-royal-600" />
                        <span>Bilan des Séances PFE</span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {st.attendances_summary.total} séance(s)
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center pt-1">
                      <div className="p-2 bg-white rounded-xl border border-cream-200">
                        <div className="text-sm font-black text-emerald-600">{st.attendances_summary.present}</div>
                        <div className="text-[10px] text-slate-400">Présences</div>
                      </div>
                      <div className="p-2 bg-white rounded-xl border border-cream-200">
                        <div className="text-sm font-black text-amber-600">{st.attendances_summary.late || 0}</div>
                        <div className="text-[10px] text-slate-400">Retards</div>
                      </div>
                      <div className="p-2 bg-white rounded-xl border border-cream-200">
                        <div className="text-sm font-black text-azure-600">{st.attendances_summary.excused}</div>
                        <div className="text-[10px] text-slate-400">Justifiées</div>
                      </div>
                      <div className="p-2 bg-white rounded-xl border border-cream-200">
                        <div className="text-sm font-black text-slate-700">{st.attendances_summary.unexcused}</div>
                        <div className="text-[10px] text-slate-400">Absences</div>
                      </div>
                    </div>
                  </div>

                  {/* Livrables & Quitus */}
                  <div className="p-4 rounded-2xl bg-cream-50 border border-cream-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-navy-900">
                      <div className="flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-azure-600" />
                        <span>Statut des Livrables & Quitus</span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          st.quitus_granted
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : 'bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      >
                        {st.quitus_granted ? 'Quitus Accordé' : 'Quitus En Attente'}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                      {st.deliverables.length === 0 ? (
                        <div className="text-[11px] text-slate-400 italic">Aucun livrable déposé pour le moment.</div>
                      ) : (
                        st.deliverables.map((d) => (
                          <div key={d.id} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-xl border border-cream-200 text-[11px]">
                            <span className="font-semibold text-slate-700 uppercase">{d.type} (v{d.version})</span>
                            <div className="flex items-center gap-2">
                              <span className="text-slate-400">{d.status}</span>
                              {d.score !== null && (
                                <strong className="text-navy-900 bg-cream-100 px-1.5 py-0.5 rounded">{d.score} / 20</strong>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Section Saisie de Note & Évaluation Finale */}
                <div className="p-4 rounded-2xl bg-navy-50/70 border border-royal-200/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-coral-500" />
                      <span>Note Finale d'Encadrement Continu PFE (Note / 20)</span>
                    </div>
                    {st.supervisor_grade !== null && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Note actuelle : {st.supervisor_grade} / 20
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Note / 20 *</label>
                      <input
                        type="number"
                        min="0"
                        max="20"
                        step="0.25"
                        value={state.grade}
                        onChange={(e) =>
                          setGradingState((prev) => ({
                            ...prev,
                            [st.student_id]: { ...prev[st.student_id], grade: e.target.value },
                          }))
                        }
                        placeholder="Ex: 16.5"
                        className="w-full px-3 py-2 text-sm font-bold text-navy-900 border border-slate-300 rounded-xl bg-white"
                      />
                    </div>

                    <div className="sm:col-span-6">
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">Appréciation de l'encadrant & remarques</label>
                      <input
                        type="text"
                        value={state.feedback}
                        onChange={(e) =>
                          setGradingState((prev) => ({
                            ...prev,
                            [st.student_id]: { ...prev[st.student_id], feedback: e.target.value },
                          }))
                        }
                        placeholder="Travail d'ingénierie rigoureux, autonomie..."
                        className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl bg-white"
                      />
                    </div>

                    <div className="sm:col-span-3 pt-4 sm:pt-4">
                      <button
                        type="button"
                        onClick={() => handleGradeSubmit(st.student_id)}
                        disabled={state.saving}
                        className="w-full py-2.5 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold shadow-md shadow-royal-600/20 transition disabled:opacity-50 flex items-center justify-center space-x-1.5"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>{state.saving ? 'Enregistrement...' : 'Enregistrer la Note'}</span>
                      </button>
                    </div>
                  </div>

                  {state.message && (
                    <div className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{state.message}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <StudentDossierModal studentId={dossierStudentId} onClose={() => setDossierStudentId(null)} />
    </div>
  );
};
