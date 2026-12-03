import React, { useState, useEffect } from 'react';
import { groupsApi, proposalsApi } from '../../services/api';
import { StudentGroup, SubjectProposal } from '../../types';
import { Layers, CheckCircle2, XCircle, Plus, AlertTriangle, Clock, MessageSquare, Info } from 'lucide-react';

export const SubjectProposalsPage: React.FC = () => {
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [proposals, setProposals] = useState<SubjectProposal[]>([]);
  const [loading, setLoading] = useState(true);

  // Proposal modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newObjectives, setNewObjectives] = useState('');
  const [newTechs, setNewTechs] = useState('');

  // Decision Modal
  const [decisionModalProp, setDecisionModalProp] = useState<SubjectProposal | null>(null);
  const [decisionType, setDecisionType] = useState<'approved' | 'rejected'>('approved');
  const [rejectionReason, setRejectionReason] = useState('');
  const [differenceNote, setDifferenceNote] = useState('');

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    try {
      const gRes = await groupsApi.getMySupervisedGroups();
      setGroups(gRes.data);
      if (gRes.data.length > 0) {
        const firstId = gRes.data[0].id;
        setSelectedGroupId(firstId);
        const pRes = await proposalsApi.getByGroup(firstId);
        setProposals(pRes.data);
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

  const handleSelectGroup = async (groupId: number) => {
    setSelectedGroupId(groupId);
    try {
      const pRes = await proposalsApi.getByGroup(groupId);
      setProposals(pRes.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupId) return;
    setStatusMsg(null);

    try {
      const res = await proposalsApi.create(selectedGroupId, {
        title: newTitle,
        description: newDesc,
        objectives: newObjectives,
        technologies: newTechs,
      });
      setProposals([...proposals, res.data]);
      setShowAddModal(false);
      setNewTitle('');
      setNewDesc('');
      setNewObjectives('');
      setNewTechs('');
      setStatusMsg({ type: 'success', text: "Sujet proposé par l'encadrant ajouté avec succès." });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de la proposition." });
    }
  };

  const handleDecisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupId || !decisionModalProp) return;
    setStatusMsg(null);

    try {
      const res = await proposalsApi.decide(selectedGroupId, decisionModalProp.id, {
        status: decisionType,
        rejection_reason: rejectionReason,
        difference_note: differenceNote,
      });

      setProposals(proposals.map(p => p.id === decisionModalProp.id ? res.data : p));
      setDecisionModalProp(null);
      setRejectionReason('');
      setDifferenceNote('');
      setStatusMsg({
        type: 'success',
        text: decisionType === 'approved'
          ? "Sujet validé ! Le projet PFE est maintenant officiellement créé et verrouillé."
          : "Sujet refusé avec motif enregistré."
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de la décision." });
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Propositions & Validation des Sujets</h1>
          <p className="text-xs text-slate-500 mt-1">
            Règles R2, R6 & R10 : Décision exclusive de l'encadrant, motif obligatoire en cas de refus et détection de similarité
          </p>
        </div>

        {selectedGroupId && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow transition self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Proposer un sujet à ce groupe</span>
          </button>
        )}
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Group Selector Tabs */}
      <div className="flex flex-wrap gap-2 pb-2 border-b border-slate-200">
        {groups.map((g) => (
          <button
            key={g.id}
            onClick={() => handleSelectGroup(g.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              selectedGroupId === g.id
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {g.name} ({g.members.length} étudiants)
          </button>
        ))}
      </div>

      {/* Proposals List */}
      <div className="space-y-4">
        {proposals.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-400 text-xs">
            Aucune proposition de sujet pour ce groupe.
          </div>
        ) : (
          proposals.map((prop) => (
            <div
              key={prop.id}
              className={`p-6 bg-white rounded-3xl border transition space-y-4 ${
                prop.status === 'approved' ? 'border-emerald-300 ring-1 ring-emerald-300 bg-emerald-50/20' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-900">{prop.title}</h3>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>Proposé par {prop.proposer?.full_name || 'Étudiant'}</span>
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

                <div className="flex items-center gap-2">
                  {prop.similarity_flag && (
                    <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-1 rounded-full border border-amber-300 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Thématique similaire détectée (R10)
                    </span>
                  )}

                  {prop.status === 'approved' && (
                    <span className="bg-emerald-100 text-emerald-800 text-xs px-3 py-1 rounded-full font-bold">
                      ✓ Sujet Validé
                    </span>
                  )}
                  {prop.status === 'rejected' && (
                    <span className="bg-red-100 text-red-800 text-xs px-3 py-1 rounded-full font-bold">
                      ✕ Refusé
                    </span>
                  )}
                  {prop.status === 'proposed' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setDecisionModalProp(prop);
                          setDecisionType('approved');
                        }}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
                      >
                        Valider ce sujet
                      </button>
                      <button
                        onClick={() => {
                          setDecisionModalProp(prop);
                          setDecisionType('rejected');
                        }}
                        className="px-3.5 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl text-xs font-semibold transition"
                      >
                        Refuser...
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{prop.description}</p>

              {prop.objectives && (
                <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <span className="font-semibold text-slate-900">Objectifs : </span>
                  {prop.objectives}
                </div>
              )}

              {prop.similarity_flag && (
                <div className="p-3.5 bg-amber-50 text-amber-900 rounded-2xl text-xs border border-amber-200 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>Cas de Sujet Partagé / Similaire Détecté (Règle R10)</span>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Une thématique proche existe déjà dans un autre groupe{prop.similar_to_id ? ` (Proposition #${prop.similar_to_id})` : ''}. Deux groupes peuvent travailler sur le même sujet uniquement avec une note de différenciation claire.
                  </p>
                  {prop.difference_note && (
                    <div className="bg-white/80 p-2 rounded-xl border border-amber-200 text-navy-900">
                      <span className="font-bold">Justification / Axe distinct validé : </span>
                      {prop.difference_note}
                    </div>
                  )}
                </div>
              )}

              {prop.rejection_reason && (
                <div className="p-3 bg-red-50 text-red-800 rounded-xl text-xs border border-red-200">
                  <span className="font-bold">Motif du refus : </span>
                  {prop.rejection_reason}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Decision Modal */}
      {decisionModalProp && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              {decisionType === 'approved' ? 'Valider le sujet de PFE' : 'Refuser la proposition'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">{decisionModalProp.title}</p>

            <form onSubmit={handleDecisionSubmit} className="space-y-4">
              {decisionType === 'rejected' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Motif obligatoire du refus (R6) *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Expliquez clairement les raisons (périmètre trop flou, faisabilité, hors sujet)..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 bg-emerald-50 rounded-xl text-xs text-emerald-800 border border-emerald-200">
                    En validant ce sujet, le projet officiel sera créé et verrouillé pour l'ensemble des membres du groupe.
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Note de justification / différenciation (en cas de sujet similaire R10)
                    </label>
                    <input
                      type="text"
                      value={differenceNote}
                      onChange={(e) => setDifferenceNote(e.target.value)}
                      placeholder="Ex: Différenciation technologique ou cas d'usage distinct"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDecisionModalProp(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-xs font-semibold text-white rounded-xl shadow ${
                    decisionType === 'approved' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {decisionType === 'approved' ? 'Confirmer la validation' : 'Confirmer le rejet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Proposal Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-4">Proposer un sujet au groupe</h3>
            <form onSubmit={handleAddProposal} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Titre du sujet *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex: Optimisation de la planification logistique via Algorithmes Génétiques"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Contexte et cahier des charges..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Objectifs</label>
                <input
                  type="text"
                  value={newObjectives}
                  onChange={(e) => setNewObjectives(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Technologies</label>
                <input
                  type="text"
                  value={newTechs}
                  onChange={(e) => setNewTechs(e.target.value)}
                  placeholder="Ex: Python, OR-Tools, React"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow"
                >
                  Créer la proposition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
