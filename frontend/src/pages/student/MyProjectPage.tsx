import React, { useState, useEffect } from 'react';
import { projectsApi } from '../../services/api';
import { Project, CodeVersion, Message, WeeklyLog } from '../../types';
import {
  Github, Send, Plus, Calendar, MessageSquare, CheckCircle2,
  Paperclip, Lock, FileText, AlertCircle, Upload
} from 'lucide-react';

export const MyProjectPage: React.FC = () => {
  const [project, setProject] = useState<Project | null>(null);
  const [codeVersions, setCodeVersions] = useState<CodeVersion[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [weeklyLogs, setWeeklyLogs] = useState<WeeklyLog[]>([]);
  const [loading, setLoading] = useState(true);

  // New Code Version Modal
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [versionNum, setVersionNum] = useState('');
  const [codeDesc, setCodeDesc] = useState('');

  // Structured Weekly Log Modal
  const [showLogModal, setShowLogModal] = useState(false);
  const [weekNum, setWeekNum] = useState(1);
  const [logDate, setLogDate] = useState(new Date().toISOString().slice(0, 10));
  const [doneContent, setDoneContent] = useState('');
  const [difficulties, setDifficulties] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [logFile, setLogFile] = useState<File | null>(null);

  // Weekly Absence Justification Modal
  const [justifWeek, setJustifWeek] = useState<number | null>(null);
  const [justifReason, setJustifReason] = useState('');
  const [justifFile, setJustifFile] = useState<File | null>(null);

  // Messaging input
  const [msgText, setMsgText] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    try {
      const pRes = await projectsApi.getMyProject();
      if (pRes.data) {
        setProject(pRes.data);
        const [cvRes, mRes, wlRes] = await Promise.all([
          projectsApi.getCodeVersions(pRes.data.id),
          projectsApi.getMessages(pRes.data.id),
          projectsApi.getWeeklyLogs(pRes.data.id),
        ]);
        setCodeVersions(cvRes.data || []);
        setMessages(mRes.data || []);
        setWeeklyLogs(wlRes.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddCodeVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    try {
      const res = await projectsApi.addCodeVersion(project.id, {
        repo_url: repoUrl,
        version_number: versionNum,
        description: codeDesc,
      });
      setCodeVersions([res.data, ...codeVersions]);
      setShowCodeModal(false);
      setRepoUrl('');
      setVersionNum('');
      setCodeDesc('');
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveWeeklyLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    setFeedbackMsg(null);
    try {
      await projectsApi.upsertWeeklyLog(project.id, {
        week_number: Number(weekNum),
        log_date: logDate,
        done_content: doneContent,
        difficulties,
        next_steps: nextSteps,
      });
      if (logFile) {
        const fd = new FormData();
        fd.append('file', logFile);
        await projectsApi.uploadWeeklyAttachment(project.id, Number(weekNum), fd);
      }
      setShowLogModal(false);
      setDoneContent('');
      setDifficulties('');
      setNextSteps('');
      setLogFile(null);
      setFeedbackMsg({ type: 'success', text: `Journal de la semaine ${weekNum} enregistré avec succès.` });
      loadData();
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de l'enregistrement du journal." });
    }
  };

  const handleUploadWeekJustification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || justifWeek === null || !justifFile) return;
    setFeedbackMsg(null);
    const fd = new FormData();
    fd.append('reason', justifReason);
    fd.append('file', justifFile);
    try {
      await projectsApi.attachWeeklyJustification(project.id, justifWeek, fd);
      setJustifWeek(null);
      setJustifReason('');
      setJustifFile(null);
      setFeedbackMsg({
        type: 'success',
        text: `Justificatif d'absence joint pour la Semaine ${justifWeek} et transmis à votre encadrant.`,
      });
    } catch (err: any) {
      setFeedbackMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors du dépôt du justificatif." });
    }
  };

  const openEditWeek = (log?: WeeklyLog, defaultWeek = 1) => {
    if (log) {
      setWeekNum(log.week_number);
      setLogDate(log.log_date || new Date().toISOString().slice(0, 10));
      setDoneContent(log.done_content);
      setDifficulties(log.difficulties || '');
      setNextSteps(log.next_steps || '');
    } else {
      const nextWeek = weeklyLogs.length > 0 ? Math.max(...weeklyLogs.map((w) => w.week_number)) + 1 : defaultWeek;
      setWeekNum(nextWeek);
      setLogDate(new Date().toISOString().slice(0, 10));
      setDoneContent('');
      setDifficulties('');
      setNextSteps('');
    }
    setLogFile(null);
    setShowLogModal(true);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !msgText.trim()) return;
    try {
      const res = await projectsApi.postMessage(project.id, { text: msgText });
      setMessages([...messages, res.data]);
      setMsgText('');
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-slate-600">
          Votre sujet de PFE n'est pas encore validé.
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Project Banner */}
      <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary-600 bg-primary-50 px-2.5 py-1 rounded-full border border-primary-200">
              Projet PFE #{project.id}
            </span>
            {project.level && (
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-royal-50 text-royal-700 border border-royal-200">
                {project.level}
              </span>
            )}
          </div>
          <span className="text-xs text-slate-400">Démarré le {new Date(project.start_date).toLocaleDateString('fr-FR')}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">{project.title}</h1>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{project.description}</p>
        {project.technologies && (
          <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            <span className="font-semibold text-slate-700">Technologies : </span>
            {project.technologies}
          </div>
        )}
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {feedbackMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Structured Weekly Logbook (Full width for clarity) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2 text-base font-extrabold text-slate-900">
              <Calendar className="w-5 h-5 text-primary-600" />
              <span>Journal de Bord Hebdomadaire Structuré</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Consignez semaine par semaine vos réalisations, difficultés et prochaines étapes, et joignez vos justificatifs d'absence si besoin.
            </p>
          </div>
          <button
            onClick={() => openEditWeek()}
            className="flex items-center space-x-1.5 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-sm transition self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter une semaine</span>
          </button>
        </div>

        {weeklyLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
            Aucune semaine saisie pour le moment. Cliquez sur "Ajouter une semaine" pour démarrer le suivi.
          </div>
        ) : (
          <div className="space-y-3">
            {weeklyLogs.map((wl) => (
              <div key={wl.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-royal-600 text-white text-xs font-extrabold">
                      Semaine {wl.week_number}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">{wl.log_date}</span>
                    {wl.is_locked && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center gap-1">
                        <Lock className="w-3 h-3" /> Validée & commentée
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!wl.is_locked && (
                      <button
                        onClick={() => openEditWeek(wl)}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-[11px] font-semibold"
                      >
                        Modifier
                      </button>
                    )}
                    <button
                      onClick={() => setJustifWeek(wl.week_number)}
                      className="px-2.5 py-1 bg-coral-50 hover:bg-coral-100 text-coral-700 border border-coral-200 rounded-lg text-[11px] font-bold flex items-center gap-1"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Joindre justificatif d'absence (S{wl.week_number})</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Travail effectué</div>
                    <p className="text-slate-700 leading-relaxed">{wl.done_content}</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Difficultés rencontrées</div>
                    <p className="text-slate-600 leading-relaxed">{wl.difficulties || 'Aucune difficulté signalée'}</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-200/70">
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Prochaines étapes</div>
                    <p className="text-slate-600 leading-relaxed">{wl.next_steps || '—'}</p>
                  </div>
                </div>

                {wl.attachment_path && (
                  <div className="text-[11px] text-royal-600 font-semibold flex items-center gap-1">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>Pièce jointe associée : {wl.attachment_path.split(/[/\\]/).pop()}</span>
                  </div>
                )}

                {wl.supervisor_comment && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900">
                    <span className="font-bold">Commentaire de l'encadrant : </span>
                    {wl.supervisor_comment}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Code Versions + Messaging */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Code Versions */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-sm font-bold text-slate-900">
              <Github className="w-4 h-4 text-slate-700" />
              <span>Versions du Code & Dépôts</span>
            </div>
            <button
              onClick={() => setShowCodeModal(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Publier version</span>
            </button>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto">
            {codeVersions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                Aucun lien GitHub ou version archivée.
              </div>
            ) : (
              codeVersions.map((cv) => (
                <div key={cv.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                      {cv.version_number}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(cv.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{cv.description}</p>
                  {cv.repo_url && (
                    <a
                      href={cv.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary-600 hover:underline flex items-center gap-1 font-semibold pt-1"
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>{cv.repo_url}</span>
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Project Messaging Thread */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 text-sm font-bold text-slate-900">
            <MessageSquare className="w-4 h-4 text-primary-600" />
            <span>Messagerie Privée Étudiants ↔ Encadrant</span>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 max-h-80 overflow-y-auto space-y-3">
            {messages.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Aucun message échangé pour l'instant. Posez vos questions à votre encadrant ici.
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{m.sender?.full_name || 'Utilisateur'}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(m.created_at).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{m.text}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              required
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Écrire un message à l'encadrant ou au groupe..."
              className="flex-1 px-4 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Envoyer</span>
            </button>
          </form>
        </div>
      </div>

      {/* Code Version Modal */}
      {showCodeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-4">Publier une version de code</h3>
            <form onSubmit={handleAddCodeVersion} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Numéro de version *</label>
                <input
                  type="text"
                  required
                  value={versionNum}
                  onChange={(e) => setVersionNum(e.target.value)}
                  placeholder="Ex: v1.0.0-rc2"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lien du dépôt GitHub</label>
                <input
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/mon-groupe/projet-pfe"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description des modifications *</label>
                <textarea
                  rows={3}
                  required
                  value={codeDesc}
                  onChange={(e) => setCodeDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCodeModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Structured Weekly Log Modal */}
      {showLogModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-4">Compte-rendu Hebdomadaire (Semaine {weekNum})</h3>
            <form onSubmit={handleSaveWeeklyLog} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Semaine n° *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={30}
                    value={weekNum}
                    onChange={(e) => setWeekNum(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ce qui a été fait *</label>
                <textarea
                  rows={3}
                  required
                  value={doneContent}
                  onChange={(e) => setDoneContent(e.target.value)}
                  placeholder="Tâches réalisées, modules codés, expériences effectuées..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Difficultés / Blocages</label>
                <textarea
                  rows={2}
                  value={difficulties}
                  onChange={(e) => setDifficulties(e.target.value)}
                  placeholder="Points bloquants, besoins de clarification..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Prochaines étapes</label>
                <input
                  type="text"
                  value={nextSteps}
                  onChange={(e) => setNextSteps(e.target.value)}
                  placeholder="Objectifs de la semaine suivante"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pièce jointe (PDF, image, zip — optionnel)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.zip"
                  onChange={(e) => setLogFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-royal-50 file:text-royal-700 file:font-semibold"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow"
                >
                  Enregistrer la semaine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Weekly Absence Justification Modal */}
      {justifWeek !== null && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Justificatif d'absence — Semaine {justifWeek}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Votre justificatif est directement rattaché à votre relevé d'assiduité et notifié à votre encadrant (PDF / JPG / PNG max 5 Mo).
            </p>
            <form onSubmit={handleUploadWeekJustification} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Motif *</label>
                <input
                  type="text"
                  required
                  value={justifReason}
                  onChange={(e) => setJustifReason(e.target.value)}
                  placeholder="Ex: Certificat médical..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pièce justificative *</label>
                <input
                  type="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setJustifFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-coral-50 file:text-coral-700 file:font-semibold"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setJustifWeek(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-coral-600 hover:bg-coral-700 rounded-xl shadow"
                >
                  Joindre le justificatif
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
