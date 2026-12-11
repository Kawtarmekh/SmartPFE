/**
 * Espace consolidé d'un groupe côté encadrant (4 onglets).
 * Regroupe : messagerie liée aux versions de code GitHub, avancement Kanban & journal,
 * revue des livrables + octroi du Quitus (R7), et notation continue + assiduité (R13).
 */
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { projectsApi, attendancesApi } from '../../services/api';
import {
  ArrowLeft, MessageSquare, Github, CheckSquare, FileText, Award,
  Clock, Send, Star, CheckCircle2, AlertTriangle, Calendar, Sparkles,
  ExternalLink, Plus, UserCheck, ShieldCheck
} from 'lucide-react';

export const SupervisorGroupWorkspacePage: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'messages' | 'progress' | 'deliverables' | 'grading'>('messages');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Messaging state
  const [msgText, setMsgText] = useState('');
  const [selectedVersionId, setSelectedVersionId] = useState<string>('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // New Task state
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Grading state per student
  const [gradesMap, setGradesMap] = useState<{ [studentId: number]: { grade: string; feedback: string } }>({});

  // Review deliverable modal
  const [reviewDeliv, setReviewDeliv] = useState<any>(null);
  const [reviewStatus, setReviewStatus] = useState<'approved' | 'rejected' | 'revision_needed'>('approved');
  const [reviewReason, setReviewReason] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');

  const loadWorkspace = async () => {
    if (!groupId) return;
    try {
      const res = await projectsApi.getSupervisorGroupWorkspace(Number(groupId));
      setWorkspace(res.data);

      const gMap: any = {};
      (res.data.student_attendances || []).forEach((item: any) => {
        gMap[item.student.id] = {
          grade: item.supervisor_grade !== null && item.supervisor_grade !== undefined ? String(item.supervisor_grade) : '',
          feedback: item.supervisor_feedback || '',
        };
      });
      setGradesMap(gMap);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [groupId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.project || !msgText.trim()) return;
    setSendingMsg(true);
    try {
      await projectsApi.postMessage(workspace.project.id, {
        text: msgText,
        related_version_id: selectedVersionId ? Number(selectedVersionId) : null,
      });
      setMsgText('');
      setSelectedVersionId('');
      await loadWorkspace();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de l'envoi du message." });
    } finally {
      setSendingMsg(false);
    }
  };

  const handleApproveTask = async (taskId: number, currentStatus: string) => {
    if (!workspace?.project) return;
    try {
      await projectsApi.updateTask(workspace.project.id, taskId, { is_approved: true, status: currentStatus });
      await loadWorkspace();
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.project || !newTaskTitle.trim()) return;
    try {
      await projectsApi.createTask(workspace.project.id, { title: newTaskTitle });
      setNewTaskTitle('');
      await loadWorkspace();
    } catch (e) {
      console.error(e);
    }
  };

  const handleGradeStudent = async (studentId: number) => {
    const entry = gradesMap[studentId];
    if (!entry) return;
    const val = parseFloat(entry.grade);
    if (isNaN(val) || val < 0 || val > 20) {
      setStatusMsg({ type: 'error', text: "Veuillez saisir une note valide entre 0 et 20." });
      return;
    }
    try {
      await projectsApi.gradeStudentPfe(studentId, val, entry.feedback);
      setStatusMsg({ type: 'success', text: `Note de ${val}/20 enregistrée avec succès.` });
      await loadWorkspace();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de l'enregistrement de la note." });
    }
  };

  const handleMarkAttendance = async (studentId: number, status: 'present' | 'absent' | 'justified') => {
    try {
      await attendancesApi.markAttendance({
        student_id: studentId,
        course_name: `Réunion d'encadrement — ${workspace.group.name}`,
        status,
      });
      setStatusMsg({ type: 'success', text: "Pointage d'assiduité enregistré." });
      await loadWorkspace();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors du pointage." });
    }
  };

  const handleReviewJustification = async (attId: number, decision: 'approved' | 'rejected') => {
    try {
      await attendancesApi.reviewJustification(attId, decision);
      setStatusMsg({
        type: 'success',
        text: decision === 'approved' ? "Justificatif accepté." : "Justificatif refusé.",
      });
      await loadWorkspace();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors du traitement du justificatif." });
    }
  };

  const handleQuitusToggle = async () => {
    if (!workspace?.project) return;
    try {
      await projectsApi.updateQuitus(workspace.project.id, !workspace.project.quitus_granted);
      setStatusMsg({
        type: 'success',
        text: !workspace.project.quitus_granted ? "Quitus accordé avec succès !" : "Quitus révoqué.",
      });
      await loadWorkspace();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur Quitus." });
    }
  };

  const handleReviewDelivSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.project || !reviewDeliv) return;
    try {
      await projectsApi.reviewDeliverable(workspace.project.id, reviewDeliv.id, {
        review_status: reviewStatus,
        review_reason: reviewReason,
        review_notes: reviewNotes,
      });
      setReviewDeliv(null);
      setReviewReason('');
      setReviewNotes('');
      setStatusMsg({ type: 'success', text: "Évaluation du livrable enregistrée." });
      await loadWorkspace();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de l'évaluation." });
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-10 h-10 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-slate-500">Chargement de l'espace de travail du groupe...</span>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="p-6 max-w-4xl mx-auto text-center space-y-4">
        <p className="text-sm text-slate-500">Groupe introuvable ou accès non autorisé.</p>
        <Link to="/supervisor/groups" className="text-royal-600 text-xs font-bold hover:underline">
          ← Retour à mes groupes
        </Link>
      </div>
    );
  }

  const { group, project, project_code, progress_percent, tasks, deliverables, code_versions, messages, journal_entries, student_attendances } = workspace;

  const findVersionLabel = (versionId?: number | null) => {
    if (!versionId) return null;
    const cv = code_versions.find((v: any) => v.id === versionId);
    return cv ? cv.version_number : `Version #${versionId}`;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Back Link */}
      <div className="flex items-center justify-between">
        <Link
          to="/supervisor/groups"
          className="inline-flex items-center space-x-1.5 text-xs font-bold text-royal-600 hover:text-royal-800 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à Mes Groupes</span>
        </Link>
        <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-azure-50 text-azure-800 border border-azure-200">
          Code Projet : {project_code}
        </span>
      </div>

      {/* Group Header Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-royal-900 to-navy-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-royal-500/20 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-azure-500/20 text-azure-300 text-xs font-bold border border-azure-400/30">
                {group.filiere} · {group.academic_year}
              </span>
              {project?.shared_subject_group && (
                <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-400/30">
                  Sujet partagé (R10) avec {project.shared_subject_group}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">{group.name}</h1>
            <p className="text-xs sm:text-sm text-slate-300">
              {project ? project.title : "Sujet de projet en cours de validation"}
            </p>
          </div>

          {/* Barre de progression & Quitus */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="bg-navy-900/90 px-4 py-3 rounded-2xl border border-navy-700 min-w-[140px]">
              <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                <span>Avancement Kanban</span>
                <strong className="text-azure-300">{progress_percent}%</strong>
              </div>
              <div className="w-full h-2 bg-navy-950 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-royal-500 to-azure-400 rounded-full transition-all duration-500"
                  style={{ width: `${progress_percent}%` }}
                />
              </div>
            </div>

            {project && (
              <button
                onClick={handleQuitusToggle}
                className={`px-4 py-3 rounded-2xl text-xs font-bold shadow transition flex items-center gap-1.5 ${
                  project.quitus_granted
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-coral-500 hover:bg-coral-600 text-white'
                }`}
              >
                <Award className="w-4 h-4" />
                <span>{project.quitus_granted ? 'Quitus Accordé ✓' : 'Accorder Quitus (R7)'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-coral-50 text-coral-700 border border-coral-200'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-cream-300 pb-3">
        <button
          onClick={() => setActiveTab('messages')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'messages'
              ? 'bg-royal-600 text-white shadow-md shadow-royal-600/20'
              : 'bg-white text-slate-600 hover:bg-cream-100 border border-cream-300'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Messagerie & Versions ({messages.length} msg · {code_versions.length} ver.)</span>
        </button>

        <button
          onClick={() => setActiveTab('progress')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'progress'
              ? 'bg-azure-600 text-white shadow-md shadow-azure-600/20'
              : 'bg-white text-slate-600 hover:bg-cream-100 border border-cream-300'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>État d'Avancement & Journal ({progress_percent}%)</span>
        </button>

        <button
          onClick={() => setActiveTab('deliverables')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'deliverables'
              ? 'bg-navy-900 text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-cream-100 border border-cream-300'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Livrables & Jalons ({deliverables.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('grading')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'grading'
              ? 'bg-coral-500 text-white shadow-md shadow-coral-500/20'
              : 'bg-white text-slate-600 hover:bg-cream-100 border border-cream-300'
          }`}
        >
          <Star className="w-4 h-4" />
          <span>Notes PFE & Absentéisme ({student_attendances.length} étudiants)</span>
        </button>
      </div>

      {/* TAB 1: MESSAGERIE & DERNIÈRES VERSIONS DE CODE */}
      {activeTab === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Messagerie du Groupe */}
          <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-cream-300 shadow-sm flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between border-b border-cream-200 pb-3">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-royal-600" />
                <div>
                  <h2 className="text-sm font-extrabold text-navy-900">Espace de Discussion du Groupe</h2>
                  <p className="text-[11px] text-slate-500">Échanges privés sur les versions du projet et les livrables (R5)</p>
                </div>
              </div>
            </div>

            <div className="bg-cream-50/70 p-4 rounded-2xl border border-cream-200 max-h-[380px] overflow-y-auto space-y-3">
              {messages.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Aucun message pour l'instant. Lancez la discussion avec ce groupe !
                </div>
              ) : (
                messages.map((m: any) => {
                  const vLabel = findVersionLabel(m.related_version_id);
                  const isSupervisor = m.sender?.role === 'supervisor';
                  return (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-2xl border space-y-1.5 ${
                        isSupervisor
                          ? 'bg-royal-50/80 border-royal-200 ml-6'
                          : 'bg-white border-cream-300 mr-6'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-extrabold ${isSupervisor ? 'text-royal-800' : 'text-navy-900'}`}>
                          {isSupervisor ? `Pr. ${m.sender?.full_name}` : m.sender?.full_name || 'Étudiant'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(m.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {vLabel && (
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-navy-900 text-azure-300 text-[10px] font-mono font-bold">
                          <Github className="w-3 h-3" />
                          <span>À propos de la version {vLabel}</span>
                        </div>
                      )}
                      <p className="text-xs text-slate-700 leading-relaxed">{m.text}</p>
                    </div>
                  );
                })
              )}
            </div>

            {project ? (
              <form onSubmit={handleSendMessage} className="space-y-2 pt-2 border-t border-cream-200">
                {code_versions.length > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">Référencer une version (optionnel) :</span>
                    <select
                      value={selectedVersionId}
                      onChange={(e) => setSelectedVersionId(e.target.value)}
                      className="text-xs px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-navy-900 focus:ring-2 focus:ring-royal-500 focus:outline-none"
                    >
                      <option value="">Message général</option>
                      {code_versions.map((cv: any) => (
                        <option key={cv.id} value={cv.id}>
                          {cv.version_number} — {cv.description.slice(0, 35)}...
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Répondre au groupe, commenter la dernière version..."
                    className="flex-1 px-4 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg}
                    className="px-5 py-2.5 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>Envoyer</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl border border-amber-200">
                La messagerie de projet complète s'activera dès la validation du sujet.
              </div>
            )}
          </div>

          {/* Dernières Versions de Code envoyées par le groupe */}
          <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-cream-300 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-cream-200 pb-3">
              <div className="flex items-center space-x-2">
                <Github className="w-5 h-5 text-navy-900" />
                <div>
                  <h2 className="text-sm font-extrabold text-navy-900">Dernières Versions du Projet</h2>
                  <p className="text-[11px] text-slate-500">Historique GitHub et livraisons techniques</p>
                </div>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-royal-100 text-royal-800">
                {code_versions.length}
              </span>
            </div>

            <div className="space-y-3 max-h-[450px] overflow-y-auto">
              {code_versions.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-cream-300 rounded-2xl">
                  Aucune version de code soumise pour le moment.
                </div>
              ) : (
                code_versions.map((cv: any, idx: number) => (
                  <div
                    key={cv.id}
                    className={`p-4 rounded-2xl border space-y-2 ${
                      idx === 0 ? 'bg-azure-50/60 border-azure-300' : 'bg-cream-50/70 border-cream-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded-lg bg-navy-900 text-white">
                          {cv.version_number}
                        </span>
                        {idx === 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-coral-500 text-white">
                            Dernière version
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {new Date(cv.created_at).toLocaleDateString('fr-FR')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">{cv.description}</p>

                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="text-slate-500">
                        Par <strong>{cv.uploader?.full_name || 'Membre'}</strong>
                      </span>
                      {cv.repo_url && (
                        <a
                          href={cv.repo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-royal-600 hover:underline font-bold inline-flex items-center gap-1"
                        >
                          <span>Dépôt GitHub</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ÉTAT D'AVANCEMENT KANBAN & JOURNAL DE BORD */}
      {activeTab === 'progress' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Kanban Tasks */}
          <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-cream-300 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-cream-200 pb-3">
              <div>
                <h2 className="text-sm font-extrabold text-navy-900">Tâches Kanban & État d'Avancement ({progress_percent}%)</h2>
                <p className="text-[11px] text-slate-500">Suivez les tâches effectuées ou assignez une nouvelle directive</p>
              </div>
            </div>

            {project && (
              <form onSubmit={handleAddTask} className="flex gap-2">
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Assigner une nouvelle tâche au groupe..."
                  className="flex-1 px-3.5 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter</span>
                </button>
              </form>
            )}

            <div className="space-y-2.5 max-h-[400px] overflow-y-auto">
              {tasks.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">Aucune tâche Kanban enregistrée.</div>
              ) : (
                tasks.map((t: any) => (
                  <div key={t.id} className="p-3.5 rounded-2xl bg-cream-50 border border-cream-200 flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-navy-900">{t.title}</div>
                      <div className="text-[10px] text-slate-500">
                        Créée le {new Date(t.created_at).toLocaleDateString('fr-FR')}
                        {t.proposed_by_student && !t.is_approved && (
                          <span className="ml-2 text-coral-600 font-bold">· En attente validation encadrant</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!t.is_approved && (
                        <button
                          onClick={() => handleApproveTask(t.id, t.status)}
                          className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold hover:bg-emerald-700"
                        >
                          Approuver
                        </button>
                      )}
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                        t.status === 'done'
                          ? 'bg-emerald-100 text-emerald-800'
                          : t.status === 'in_progress'
                          ? 'bg-azure-100 text-azure-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}>
                        {t.status === 'done' ? 'Terminée' : t.status === 'in_progress' ? 'En cours' : 'À faire'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Journal de Bord Hebdomadaire */}
          <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-cream-300 shadow-sm space-y-4">
            <div className="border-b border-cream-200 pb-3">
              <h2 className="text-sm font-extrabold text-navy-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-azure-600" />
                <span>Journal de Bord Hebdomadaire</span>
              </h2>
              <p className="text-[11px] text-slate-500">Comptes rendus rédigés par les étudiants</p>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto">
              {journal_entries.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">Aucune entrée dans le journal de bord.</div>
              ) : (
                journal_entries.map((j: any) => (
                  <div key={j.id} className="p-4 rounded-2xl bg-cream-50 border border-cream-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-royal-700">Semaine {j.week_number}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(j.created_at).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{j.text}</p>
                    {j.student && (
                      <div className="text-[10px] text-slate-400 pt-1">Rédigé par {j.student.full_name}</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LIVRABLES & QUITUS */}
      {activeTab === 'deliverables' && (
        <div className="bg-white rounded-3xl border border-cream-300 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-cream-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-navy-900">Livrables des 3 Jalons (CDCF, Intermédiaire, Final)</h2>
              <p className="text-[11px] text-slate-500">Évaluez les rapports déposés avant d'accorder le Quitus</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-cream-50 text-navy-900 font-bold border-b border-cream-200">
                <tr>
                  <th className="py-3 px-4">Jalon & Version</th>
                  <th className="py-3 px-4">Fichier</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4">Note / Annotations</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {deliverables.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400">
                      Aucun livrable déposé pour l'instant.
                    </td>
                  </tr>
                ) : (
                  deliverables.map((d: any) => (
                    <tr key={d.id} className="hover:bg-cream-50/70">
                      <td className="py-3 px-4 font-bold text-navy-900 uppercase">
                        {d.milestone} v{d.version_number}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">{d.file_name}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          d.review_status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : d.review_status === 'rejected'
                            ? 'bg-coral-100 text-coral-800'
                            : d.review_status === 'revision_needed'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-azure-100 text-azure-800'
                        }`}>
                          {d.review_status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-xs">
                        {d.score !== null && d.score !== undefined && (
                          <span className="font-bold text-royal-700 mr-2">{d.score}/20</span>
                        )}
                        {d.review_notes || d.review_reason || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setReviewDeliv(d);
                            setReviewStatus(d.review_status === 'pending' ? 'approved' : d.review_status);
                            setReviewReason(d.review_reason || '');
                            setReviewNotes(d.review_notes || '');
                          }}
                          className="px-3 py-1.5 bg-royal-600 hover:bg-royal-700 text-white rounded-lg text-xs font-bold transition"
                        >
                          Évaluer
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: NOTES FINALES PFE & ABSENTÉISME PAR ÉTUDIANT */}
      {activeTab === 'grading' && (
        <div className="space-y-4">
          {student_attendances.map((item: any) => {
            const st = item.student;
            const gState = gradesMap[st.id] || { grade: '', feedback: '' };
            const hasAlert = item.unexcused_absences >= 3;

            return (
              <div key={st.id} className="bg-white p-6 rounded-3xl border border-cream-300 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-cream-200 pb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-11 h-11 rounded-2xl bg-royal-100 text-royal-800 font-black flex items-center justify-center border border-royal-200">
                      {st.full_name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-navy-900">{st.full_name}</h3>
                        <span className="text-[11px] font-mono bg-cream-100 px-2 py-0.5 rounded-full text-slate-600 border border-cream-300">
                          {st.cne || 'CNE N/A'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">{st.filiere} · {st.email}</div>
                    </div>
                  </div>

                  {/* Boutons de pointage rapide d'assiduité */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-500 mr-1">Pointer aujourd'hui :</span>
                    <button
                      onClick={() => handleMarkAttendance(st.id, 'present')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition"
                    >
                      + Présent
                    </button>
                    <button
                      onClick={() => handleMarkAttendance(st.id, 'absent')}
                      className="px-3 py-1.5 rounded-xl bg-coral-50 hover:bg-coral-100 text-coral-700 border border-coral-200 text-xs font-bold transition"
                    >
                      + Absent
                    </button>
                  </div>
                </div>

                {/* Assiduité & Justificatifs */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-5 p-4 rounded-2xl bg-cream-50 border border-cream-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-navy-900">
                      <span>Bilan d'Assiduité (R13)</span>
                      {hasAlert ? (
                        <span className="px-2 py-0.5 rounded-full bg-coral-100 text-coral-800 text-[10px] font-bold border border-coral-300">
                          ⚠ Alerte : {item.unexcused_absences} absences injustifiées
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                          Assiduité Conforme
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                      <div className="bg-white p-2 rounded-xl border border-cream-200">
                        <div className="font-black text-emerald-600">{item.present_count}</div>
                        <div className="text-[10px] text-slate-400">Présences</div>
                      </div>
                      <div className="bg-white p-2 rounded-xl border border-cream-200">
                        <div className="font-black text-azure-600">{item.justified_count}</div>
                        <div className="text-[10px] text-slate-400">Justifiées</div>
                      </div>
                      <div className="bg-white p-2 rounded-xl border border-cream-200">
                        <div className={`font-black ${hasAlert ? 'text-coral-600' : 'text-slate-700'}`}>{item.unexcused_absences}</div>
                        <div className="text-[10px] text-slate-400">Injustifiées</div>
                      </div>
                    </div>

                    {/* Justificatifs en attente */}
                    {item.records.filter((r: any) => r.justification_status === 'pending').map((r: any) => (
                      <div key={r.id} className="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] space-y-1.5">
                        <div className="font-bold text-amber-900">Justificatif en attente ({new Date(r.session_date).toLocaleDateString('fr-FR')})</div>
                        <p className="text-amber-800 italic">"{r.justification_reason}"</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleReviewJustification(r.id, 'approved')}
                            className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-bold"
                          >
                            Accepter
                          </button>
                          <button
                            onClick={() => handleReviewJustification(r.id, 'rejected')}
                            className="px-2.5 py-1 bg-coral-600 text-white rounded-lg font-bold"
                          >
                            Refuser
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Notation PFE de l'étudiant */}
                  <div className="lg:col-span-7 p-4 rounded-2xl bg-navy-50/60 border border-royal-200/70 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-navy-900 flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-coral-500" />
                        <span>Noter l'étudiant (Note d'encadrement PFE / 20)</span>
                      </span>
                      {item.supervisor_grade !== null && item.supervisor_grade !== undefined && (
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Note enregistrée : {item.supervisor_grade} / 20
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Note / 20 *</label>
                        <input
                          type="number"
                          min="0"
                          max="20"
                          step="0.25"
                          value={gState.grade}
                          onChange={(e) => setGradesMap({
                            ...gradesMap,
                            [st.id]: { ...gState, grade: e.target.value }
                          })}
                          placeholder="16.5"
                          className="w-full px-3 py-2 text-sm font-bold border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-royal-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-6">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Appréciation & Remarques</label>
                        <input
                          type="text"
                          value={gState.feedback}
                          onChange={(e) => setGradesMap({
                            ...gradesMap,
                            [st.id]: { ...gState, feedback: e.target.value }
                          })}
                          placeholder="Travail sérieux, bonne autonomie..."
                          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-royal-500 focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <button
                          onClick={() => handleGradeStudent(st.id)}
                          className="w-full py-2.5 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold shadow transition"
                        >
                          Enregistrer Note
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal d'évaluation de livrable */}
      {reviewDeliv && (
        <div className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-cream-300 space-y-4">
            <h3 className="text-base font-extrabold text-navy-900">
              Évaluer {reviewDeliv.milestone} v{reviewDeliv.version_number}
            </h3>
            <form onSubmit={handleReviewDelivSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Décision *</label>
                <select
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value="approved">Validé</option>
                  <option value="revision_needed">À corriger</option>
                  <option value="rejected">Refusé (R6)</option>
                </select>
              </div>
              {reviewStatus === 'rejected' && (
                <div>
                  <label className="block text-xs font-bold text-coral-700 mb-1">Motif obligatoire du refus (R6) *</label>
                  <textarea
                    rows={2}
                    required
                    value={reviewReason}
                    onChange={(e) => setReviewReason(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Annotations pédagogiques</label>
                <textarea
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewDeliv(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-royal-600 hover:bg-royal-700 rounded-xl"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
