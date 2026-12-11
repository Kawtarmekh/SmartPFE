import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { groupsApi, proposalsApi } from '../services/api';
import { StudentGroup, SubjectProposal } from '../types';
import {
  CheckCircle2, Clock, BookOpen, Users, Heart, Send, Sparkles, AlertCircle, Lock, Info
} from 'lucide-react';

export const UnassignedStudentPortal: React.FC = () => {
  const { user } = useAuth();
  const [catalog, setCatalog] = useState<SubjectProposal[]>([]);
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [soloProposals, setSoloProposals] = useState<SubjectProposal[]>([]);
  const [interests, setInterests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'catalog' | 'groups' | 'solo'>('catalog');

  // Solo proposal form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [objectives, setObjectives] = useState('');
  const [technologies, setTechnologies] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Interest modal
  const [interestTarget, setInterestTarget] = useState<SubjectProposal | null>(null);
  const [interestMsg, setInterestMsg] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    try {
      const level = user?.level || undefined;
      const [catRes, grpRes, soloRes, intRes] = await Promise.allSettled([
        proposalsApi.getCatalog(level),
        groupsApi.getByLevel(level),
        proposalsApi.getMySoloProposals(),
        proposalsApi.getMyInterests(),
      ]);
      if (catRes.status === 'fulfilled') setCatalog(catRes.value.data || []);
      if (grpRes.status === 'fulfilled') setGroups(grpRes.value.data || []);
      if (soloRes.status === 'fulfilled') setSoloProposals(soloRes.value.data || []);
      if (intRes.status === 'fulfilled') setInterests(intRes.value.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.level]);

  const handleInterestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interestTarget) return;
    setFeedback(null);
    try {
      await proposalsApi.expressInterest(interestTarget.id, interestMsg);
      setInterestTarget(null);
      setInterestMsg('');
      setFeedback({ type: 'success', text: `Votre intérêt pour "${interestTarget.title}" a été transmis au coordinateur.` });
      loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || "Impossible d'enregistrer votre intérêt." });
    }
  };

  const handleSoloSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await proposalsApi.submitSoloProposal({
        title,
        description,
        objectives,
        technologies,
        company_name: companyName,
      });
      setTitle('');
      setDescription('');
      setObjectives('');
      setTechnologies('');
      setCompanyName('');
      setFeedback({ type: 'success', text: 'Votre proposition de sujet individuel a été transmise au coordinateur.' });
      loadData();
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Erreur lors de la soumission.' });
    } finally {
      setSubmitting(false);
    }
  };

  const interestedIds = new Set(interests.map((i: any) => i.proposal_id));

  const steps = [
    { label: 'Compte créé & validé', done: true },
    { label: user?.level === 'Licence' ? 'Affectation groupe (binôme/trinôme ou dérogation solo)' : `Parcours individuel (${user?.level})`, done: false, current: true },
    { label: 'Affectation encadrant', done: false },
    { label: 'Validation du sujet', done: false },
    { label: 'Projet PFE actif', done: false },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Banner & Timeline */}
      <div className="bg-gradient-to-r from-navy-950 via-royal-900 to-navy-950 rounded-3xl p-6 sm:p-7 text-white shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-azure-500/20 border border-azure-400/30 text-azure-200 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-coral-400" />
              <span>Niveau {user?.level || 'Licence'} · Filière {user?.filiere || 'Informatique'}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              Bienvenue {user?.full_name} — En attente d'affectation PFE
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              En attendant votre affectation officielle, consultez le catalogue des sujets de votre niveau, exprimez votre intérêt, proposez votre propre idée de sujet ou consultez les groupes déjà constitués (lecture seule).
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-navy-900/80 border border-navy-700 text-xs space-y-1 shrink-0">
            <div><span className="text-slate-400">CNE :</span> <strong className="font-mono text-white">{user?.cne || '—'}</strong></div>
            <div><span className="text-slate-400">Niveau :</span> <strong className="text-azure-300">{user?.level || 'Licence'}</strong></div>
            {user?.level === 'Doctorat' && user?.laboratory && (
              <div><span className="text-slate-400">Labo :</span> <strong className="text-emerald-300">{user.laboratory}</strong></div>
            )}
          </div>
        </div>

        {/* Visual procedure timeline */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
          {steps.map((st, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-2xl border text-xs flex items-start gap-2 ${
                st.done
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-100'
                  : st.current
                  ? 'bg-coral-500/20 border-coral-400/50 text-white'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              {st.done ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              ) : st.current ? (
                <Clock className="w-4 h-4 text-coral-300 shrink-0 mt-0.5" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              )}
              <span className="font-semibold leading-snug">{idx + 1}. {st.label}</span>
            </div>
          ))}
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          feedback.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-coral-50 text-coral-700 border border-coral-200'
        }`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition ${
            activeTab === 'catalog' ? 'bg-royal-600 text-white shadow' : 'bg-white text-slate-600 border border-cream-300 hover:bg-cream-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Catalogue des sujets ({catalog.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('solo')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition ${
            activeTab === 'solo' ? 'bg-royal-600 text-white shadow' : 'bg-white text-slate-600 border border-cream-300 hover:bg-cream-50'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Proposer mon propre sujet ({soloProposals.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('groups')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition ${
            activeTab === 'groups' ? 'bg-royal-600 text-white shadow' : 'bg-white text-slate-600 border border-cream-300 hover:bg-cream-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Groupes de niveau {user?.level} ({groups.length})</span>
        </button>
      </div>

      {loading ? (
        <div className="p-10 flex justify-center">
          <div className="w-8 h-8 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Tab 1: Catalog */}
          {activeTab === 'catalog' && (
            <div className="space-y-4">
              <div className="bg-azure-50 border border-azure-200 p-3.5 rounded-2xl text-xs text-azure-900 flex items-center gap-2">
                <Info className="w-4 h-4 text-azure-600 shrink-0" />
                <span>Consultation en lecture seule des sujets proposés par les encadrants pour le niveau <strong>{user?.level}</strong>. Manifestez votre intérêt pour être priorisé lors de l'affectation.</span>
              </div>

              {catalog.length === 0 ? (
                <div className="bg-white p-10 rounded-3xl border border-cream-300 text-center text-xs text-slate-400">
                  Aucun sujet publié dans le catalogue pour le niveau {user?.level} pour le moment.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {catalog.map((item) => {
                    const alreadyInterested = interestedIds.has(item.id);
                    return (
                      <div key={item.id} className="bg-white p-5 rounded-3xl border border-cream-300 shadow-sm flex flex-col justify-between space-y-3">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-royal-50 text-royal-700 border border-royal-200">
                              {item.level}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Pr. {item.proposer?.full_name || 'Enseignant'}
                            </span>
                          </div>
                          <h3 className="text-sm font-extrabold text-navy-900">{item.title}</h3>
                          <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
                          {item.technologies && (
                            <div className="text-[11px] text-slate-500">
                              <span className="font-semibold text-slate-700">Technologies :</span> {item.technologies}
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t border-cream-200 flex items-center justify-between">
                          {alreadyInterested ? (
                            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Intérêt enregistré
                            </span>
                          ) : (
                            <button
                              onClick={() => setInterestTarget(item)}
                              className="px-4 py-2 bg-coral-500 hover:bg-coral-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                            >
                              <Heart className="w-3.5 h-3.5" />
                              <span>Je suis intéressé</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Solo Subject Proposal */}
          {activeTab === 'solo' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleSoloSubmit} className="bg-white p-6 rounded-3xl border border-cream-300 shadow-sm space-y-3.5">
                <h2 className="text-base font-extrabold text-navy-900">Proposer mon propre sujet au coordinateur</h2>
                <p className="text-xs text-slate-500">
                  Votre proposition sera examinée par le coordinateur qui pourra constituer votre groupe/parcours ({user?.level}) et vous affecter un encadrant.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Titre du sujet *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Plateforme IA d'aide au diagnostic..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Description détaillée *</label>
                  <textarea
                    rows={3}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Problématique, contexte et livrables envisagés..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Objectifs</label>
                  <input
                    type="text"
                    value={objectives}
                    onChange={(e) => setObjectives(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Technologies</label>
                    <input
                      type="text"
                      value={technologies}
                      onChange={(e) => setTechnologies(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Entreprise (optionnel)</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold shadow transition disabled:opacity-50"
                >
                  {submitting ? 'Envoi...' : 'Soumettre ma proposition'}
                </button>
              </form>

              <div className="bg-white p-6 rounded-3xl border border-cream-300 shadow-sm space-y-3">
                <h2 className="text-base font-extrabold text-navy-900">Mes propositions soumises ({soloProposals.length})</h2>
                {soloProposals.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                    Aucune proposition individuelle envoyée pour le moment.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {soloProposals.map((sp) => (
                      <div key={sp.id} className="p-4 rounded-2xl bg-cream-50 border border-cream-200 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-navy-900">{sp.title}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                            {sp.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{sp.description}</p>
                        <div className="text-[10px] text-slate-400">
                          Soumis le {new Date(sp.created_at).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 3: Read-only groups of level */}
          {activeTab === 'groups' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl text-xs text-amber-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Vue en lecture seule : les messageries privées et fichiers internes de chaque groupe restent strictement confidentiels.</span>
              </div>

              {groups.length === 0 ? (
                <div className="bg-white p-10 rounded-3xl border border-cream-300 text-center text-xs text-slate-400">
                  Aucun groupe constitué pour le niveau {user?.level}.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {groups.map((g) => {
                    const sup = g.assignments?.find((a) => a.status === 'active')?.supervisor;
                    return (
                      <div key={g.id} className="bg-white p-5 rounded-3xl border border-cream-300 shadow-sm space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-extrabold text-navy-900">{g.name}</h3>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-azure-50 text-azure-700 border border-azure-200">
                            {g.level || 'Licence'} · {g.filiere}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 space-y-1">
                          <div>
                            <span className="font-semibold text-slate-700">Membres :</span>{' '}
                            {g.members.map((m) => m.student.full_name).join(', ')}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-700">Encadrant :</span>{' '}
                            {sup ? `Pr. ${sup.full_name}` : 'En attente'}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-700">Statut :</span>{' '}
                            {g.project ? `Projet lancé (${g.project.title})` : 'Sujet en cours de cadrage'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Interest Modal */}
      {interestTarget && (
        <div className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-cream-300 space-y-4">
            <h3 className="text-base font-extrabold text-navy-900">Exprimer mon intérêt</h3>
            <p className="text-xs text-slate-500">Sujet : <strong>{interestTarget.title}</strong></p>
            <form onSubmit={handleInterestSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Motivation / Précision (optionnel)</label>
                <textarea
                  rows={3}
                  value={interestMsg}
                  onChange={(e) => setInterestMsg(e.target.value)}
                  placeholder="Expliquez brièvement pourquoi ce sujet vous intéresse..."
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInterestTarget(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-coral-500 hover:bg-coral-600 rounded-xl shadow"
                >
                  Confirmer mon intérêt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
