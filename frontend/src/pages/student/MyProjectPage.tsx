import React, { useState, useEffect } from 'react';
import { projectsApi } from '../../services/api';
import { Project, CodeVersion, Message } from '../../types';
import { FolderGit2, Github, Send, Plus, Calendar, Clock, MessageSquare, CheckCircle2 } from 'lucide-react';

export const MyProjectPage: React.FC = () => {
  const [project, setProject] = useState<Project | null>(null);
  const [codeVersions, setCodeVersions] = useState<CodeVersion[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [journal, setJournal] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Code Version Modal
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [versionNum, setVersionNum] = useState('');
  const [codeDesc, setCodeDesc] = useState('');

  // New Journal Entry Modal
  const [showJournalModal, setShowJournalModal] = useState(false);
  const [weekNum, setWeekNum] = useState(1);
  const [journalText, setJournalText] = useState('');

  // Messaging input
  const [msgText, setMsgText] = useState('');

  const loadData = async () => {
    try {
      const pRes = await projectsApi.getMyProject();
      if (pRes.data) {
        setProject(pRes.data);
        const [cvRes, mRes, jRes] = await Promise.all([
          projectsApi.getCodeVersions(pRes.data.id),
          projectsApi.getMessages(pRes.data.id),
          projectsApi.getJournal(pRes.data.id),
        ]);
        setCodeVersions(cvRes.data);
        setMessages(mRes.data);
        setJournal(jRes.data);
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

  const handleAddJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    try {
      const res = await projectsApi.addJournalEntry(project.id, {
        week_number: Number(weekNum),
        text: journalText,
      });
      setJournal([...journal, res.data]);
      setShowJournalModal(false);
      setJournalText('');
    } catch (e) {
      console.error(e);
    }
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
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary-600 bg-primary-50 px-2.5 py-1 rounded-full border border-primary-200">
            Projet PFE Verrouillé #{project.id}
          </span>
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

        {/* Weekly Journal Entries */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-sm font-bold text-slate-900">
              <Calendar className="w-4 h-4 text-primary-600" />
              <span>Journal de Bord Hebdomadaire</span>
            </div>
            <button
              onClick={() => setShowJournalModal(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter semaine</span>
            </button>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto">
            {journal.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                Remplissez votre compte rendu chaque semaine comme preuve de suivi pour l'encadrant.
              </div>
            ) : (
              journal.map((j: any) => (
                <div key={j.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-primary-700">Semaine {j.week_number}</span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(j.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{j.text}</p>
                </div>
              ))
            )}
          </div>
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
              <div key={m.id} className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs space-y-1">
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

      {/* Code Version Modal */}
      {showCodeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-100">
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lien du dépôt GitHub</label>
                <input
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/mon-groupe/projet-pfe"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description des modifications *</label>
                <textarea
                  rows={3}
                  required
                  value={codeDesc}
                  onChange={(e) => setCodeDesc(e.target.value)}
                  placeholder="Changements majeurs, fonctionnalités ajoutées, tags..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCodeModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow transition"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Journal Modal */}
      {showJournalModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-100">
            <h3 className="text-base font-bold text-slate-900 mb-4">Ajouter un compte-rendu hebdomadaire</h3>
            <form onSubmit={handleAddJournal} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Numéro de la semaine *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={20}
                  value={weekNum}
                  onChange={(e) => setWeekNum(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Travail effectué & Blocages *</label>
                <textarea
                  rows={4}
                  required
                  value={journalText}
                  onChange={(e) => setJournalText(e.target.value)}
                  placeholder="Résumé des avancées, difficultés rencontrées, prochaines étapes..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowJournalModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow transition"
                >
                  Publier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
