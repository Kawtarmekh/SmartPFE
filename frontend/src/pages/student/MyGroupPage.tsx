import React, { useState, useEffect } from 'react';
import { groupsApi, proposalsApi } from '../../services/api';
import { StudentGroup, SubjectProposal } from '../../types';
import { Users, BookOpen, Plus, MessageSquare, AlertCircle, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { UnassignedStudentPortal } from '../../components/UnassignedStudentPortal';

export const MyGroupPage: React.FC = () => {
  const [group, setGroup] = useState<StudentGroup | null>(null);
  const [proposals, setProposals] = useState<SubjectProposal[]>([]);
  const [loading, setLoading] = useState(true);

  // New Proposal Form Modal
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [objectives, setObjectives] = useState('');
  const [techs, setTechs] = useState('');
  const [company, setCompany] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchData = async () => {
    try {
      const gRes = await groupsApi.getMyGroup();
      if (gRes.data) {
        setGroup(gRes.data);
        const pRes = await proposalsApi.getByGroup(gRes.data.id);
        setProposals(pRes.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group) return;
    setSubmitting(true);
    setFeedbackMsg(null);

    try {
      const res = await proposalsApi.create(group.id, {
        title,
        description: desc,
        objectives,
        technologies: techs,
        company_name: company
      });
      setProposals([...proposals, res.data]);
      setShowModal(false);
      setTitle('');
      setDesc('');
      setObjectives('');
      setTechs('');
      setCompany('');
      setFeedbackMsg({ type: 'success', text: 'Proposition soumise avec succès dans l’espace du groupe.' });
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.detail || "Erreur lors de la création de la proposition."
      });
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

  if (!group) {
    return <UnassignedStudentPortal />;
  }

  const supervisor = group.assignments?.find(a => a.status === 'active')?.supervisor;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex flex-wrap items-center gap-2">
            <span>{group.name}</span>
            <span className="text-xs bg-royal-100 text-royal-700 font-semibold px-2.5 py-0.5 rounded-full border border-royal-200">
              {group.level || 'Licence'}
            </span>
            <span className="text-xs bg-primary-100 text-primary-700 font-semibold px-2.5 py-0.5 rounded-full border border-primary-200">
              {group.filiere}
            </span>
            {group.solo_derogation && (
              <span className="text-xs bg-amber-100 text-amber-800 font-semibold px-2.5 py-0.5 rounded-full border border-amber-200">
                Dérogation Solo
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-1">Espace privé du groupe · Année académique {group.academic_year}</p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-primary-600/20 transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Proposer un sujet</span>
        </button>
      </div>

      {feedbackMsg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          feedbackMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {feedbackMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Group Members & Supervisor Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Members */}
        <div className="md:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 text-sm font-bold text-slate-900">
            <Users className="w-4 h-4 text-primary-600" />
            <span>{group.members.length === 1 ? 'Étudiant individuel (1)' : `Membres du binôme / trinôme (${group.members.length})`}</span>
          </div>

          <div className="divide-y divide-slate-100">
            {group.members.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-primary-700 text-xs">
                    {m.student.full_name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">{m.student.full_name}</div>
                    <div className="text-[11px] text-slate-400">{m.student.email}</div>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-mono text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                    CNE: {m.student.cne || 'N/A'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Supervisor */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 text-sm font-bold text-slate-900">
            <BookOpen className="w-4 h-4 text-emerald-600" />
            <span>Professeur Encadrant</span>
          </div>

          {supervisor ? (
            <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-2">
              <div className="text-sm font-bold text-emerald-950">Pr. {supervisor.full_name}</div>
              <div className="text-xs text-emerald-700">{supervisor.grade || "Enseignant-Chercheur"}</div>
              <div className="text-xs text-slate-600">Département : <span className="font-semibold">{supervisor.department}</span></div>
              <div className="text-[11px] text-slate-500">Spécialités : {supervisor.specialties || "Informatique"}</div>
              <div className="pt-2">
                <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                  ✓ Encadrant Officiel Affecté
                </span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-50 text-xs text-slate-500 text-center">
              En attente d'affectation d'un encadrant par l'administration.
            </div>
          )}
        </div>
      </div>

      {/* Subject Proposals List */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h2 className="text-base font-bold text-slate-900">Propositions de Sujets de PFE</h2>
            <p className="text-xs text-slate-500">Les étudiants et l'encadrant proposent des sujets, discutent et l'encadrant tranche.</p>
          </div>
          <span className="text-xs font-semibold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200">
            {proposals.length} proposition{proposals.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="space-y-4">
          {proposals.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
              Aucun sujet proposé pour l'instant. Cliquez sur "Proposer un sujet" ci-dessus pour lancer la réflexion.
            </div>
          ) : (
            proposals.map((prop) => (
              <div
                key={prop.id}
                className={`p-5 rounded-2xl border transition space-y-3 ${
                  prop.status === 'approved'
                    ? 'bg-emerald-50/40 border-emerald-300 ring-1 ring-emerald-300'
                    : prop.status === 'rejected'
                    ? 'bg-red-50/30 border-red-200'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900">{prop.title}</h3>
                    <div className="text-[11px] text-slate-500 flex items-center gap-2">
                      <span>Proposé par {prop.proposer?.full_name || 'Utilisateur'}</span>
                      <span>·</span>
                      <span>{new Date(prop.created_at).toLocaleDateString('fr-FR')}</span>
                      {prop.company_name && (
                        <>
                          <span>·</span>
                          <span className="text-primary-600 font-semibold">Entreprise : {prop.company_name}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    {prop.status === 'approved' && (
                      <span className="bg-emerald-100 text-emerald-800 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Sujet Validé
                      </span>
                    )}
                    {prop.status === 'rejected' && (
                      <span className="bg-red-100 text-red-800 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1 border border-red-200">
                        <XCircle className="w-3.5 h-3.5" /> Sujet Refusé
                      </span>
                    )}
                    {prop.status === 'proposed' && (
                      <span className="bg-sky-100 text-sky-800 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1 border border-sky-200">
                        <Clock className="w-3.5 h-3.5" /> Proposé
                      </span>
                    )}
                    {prop.status === 'in_discussion' && (
                      <span className="bg-amber-100 text-amber-800 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1 border border-amber-200">
                        <MessageSquare className="w-3.5 h-3.5" /> En discussion
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{prop.description}</p>

                {prop.objectives && (
                  <div className="text-xs text-slate-600 bg-slate-50/70 p-2.5 rounded-xl border border-slate-100">
                    <span className="font-semibold text-slate-800">Objectifs : </span>
                    {prop.objectives}
                  </div>
                )}

                {prop.technologies && (
                  <div className="text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">Technologies : </span>
                    {prop.technologies}
                  </div>
                )}

                {prop.rejection_reason && (
                  <div className="p-3 bg-red-100/60 text-red-900 rounded-xl text-xs border border-red-200 space-y-0.5">
                    <div className="font-bold flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> Motif du refus par l'encadrant :
                    </div>
                    <div>{prop.rejection_reason}</div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create Proposal Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-100">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Proposer un sujet de PFE dans l'espace du groupe
            </h3>
            <form onSubmit={handleCreateProposal} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Titre du sujet *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Conception d'une plateforme de télémédecine sécurisée"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description détaillée *</label>
                <textarea
                  rows={3}
                  required
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="Contexte, problématique et livrables attendus..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Objectifs académiques & techniques</label>
                <input
                  type="text"
                  value={objectives}
                  onChange={(e) => setObjectives(e.target.value)}
                  placeholder="Ex: Modélisation, architecture microservices, benchmark"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Technologies prévues</label>
                  <input
                    type="text"
                    value={techs}
                    onChange={(e) => setTechs(e.target.value)}
                    placeholder="Ex: React, FastAPI, Docker"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Entreprise d'accueil (optionnel)</label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Ex: Société Générale, Capgemini"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow transition disabled:opacity-50"
                >
                  {submitting ? 'Envoi...' : 'Soumettre la proposition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
