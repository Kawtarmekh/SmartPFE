import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { groupsApi, proposalsApi } from '../../services/api';
import { StudentGroup, SubjectProposal } from '../../types';
import { CheckCircle2, Plus, AlertTriangle, BookOpen, Layers } from 'lucide-react';

export const SubjectProposalsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [selectedLevel, setSelectedLevel] = useState<string>(searchParams.get('level') || 'Tous');
  const [activeMode, setActiveMode] = useState<'groups' | 'catalog'>('groups');

  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [proposals, setProposals] = useState<SubjectProposal[]>([]);
  const [catalog, setCatalog] = useState<SubjectProposal[]>([]);
  const [loading, setLoading] = useState(true);

  // Group Proposal modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newObjectives, setNewObjectives] = useState('');
  const [newTechs, setNewTechs] = useState('');

  // Catalog publish modal
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [catLevel, setCatLevel] = useState<'Licence' | 'Master' | 'Doctorat'>('Licence');
  const [catTitle, setCatTitle] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catObj, setCatObj] = useState('');
  const [catTechs, setCatTechs] = useState('');

  // Decision Modal
  const [decisionModalProp, setDecisionModalProp] = useState<SubjectProposal | null>(null);
  const [decisionType, setDecisionType] = useState<'approved' | 'rejected'>('approved');
  const [rejectionReason, setRejectionReason] = useState('');
  const [differenceNote, setDifferenceNote] = useState('');

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async (lvl = selectedLevel) => {
    setLoading(true);
    try {
      const apiLvl = lvl !== 'Tous' ? lvl : undefined;
      const [gRes, cRes] = await Promise.all([
        groupsApi.getMySupervisedGroups(apiLvl),
        proposalsApi.getCatalog(apiLvl),
      ]);
      const loadedGroups = gRes.data || [];
      setGroups(loadedGroups);
      setCatalog(cRes.data || []);

      if (loadedGroups.length > 0) {
        const firstId = loadedGroups[0].id;
        setSelectedGroupId(firstId);
        const pRes = await proposalsApi.getByGroup(firstId);
        setProposals(pRes.data || []);
      } else {
        setSelectedGroupId(null);
        setProposals([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedLevel);
  }, [selectedLevel]);

  const handleSelectGroup = async (groupId: number) => {
    setSelectedGroupId(groupId);
    try {
      const pRes = await proposalsApi.getByGroup(groupId);
      setProposals(pRes.data || []);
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

  const handlePublishCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      await proposalsApi.publishCatalog({
        level: catLevel,
        title: catTitle,
        description: catDesc,
        objectives: catObj,
        technologies: catTechs,
      });
      setShowCatalogModal(false);
      setCatTitle('');
      setCatDesc('');
      setCatObj('');
      setCatTechs('');
      setStatusMsg({ type: 'success', text: `Sujet publié dans le catalogue public (${catLevel}).` });
      loadData(selectedLevel);
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de la publication au catalogue." });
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

      setProposals(proposals.map((p) => (p.id === decisionModalProp.id ? res.data : p)));
      setDecisionModalProp(null);
      setRejectionReason('');
      setDifferenceNote('');
      setStatusMsg({
        type: 'success',
        text:
          decisionType === 'approved'
            ? "Sujet validé ! Le projet PFE est maintenant officiellement créé et verrouillé."
            : "Sujet refusé avec motif enregistré.",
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
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Propositions, Validation & Catalogue de Sujets</h1>
          <p className="text-xs text-slate-500 mt-1">
            Validez les sujets de vos groupes (R2, R6, R10) ou publiez des thèmes ouverts dans le catalogue par niveau
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          {activeMode === 'groups' && selectedGroupId && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center space-x-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow transition"
            >
              <Plus className="w-4 h-4" />
              <span>Proposer un sujet à ce groupe</span>
            </button>
          )}
          <button
            onClick={() => setShowCatalogModal(true)}
            className="flex items-center space-x-2 px-4 py-2.5 bg-navy-900 hover:bg-navy-800 text-white rounded-xl text-xs font-semibold shadow transition"
          >
            <BookOpen className="w-4 h-4" />
            <span>Publier au catalogue</span>
          </button>
        </div>
      </div>

      {/* Mode & Level Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveMode('groups')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeMode === 'groups' ? 'bg-royal-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Sujets de mes groupes ({groups.length})</span>
          </button>
          <button
            onClick={() => setActiveMode('catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeMode === 'catalog' ? 'bg-royal-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Catalogue public ({catalog.length})</span>
          </button>
        </div>

        <div className="flex gap-1.5">
          {['Tous', 'Licence', 'Master', 'Doctorat'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                selectedLevel === lvl ? 'bg-navy-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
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

      {activeMode === 'catalog' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {catalog.length === 0 ? (
            <div className="md:col-span-2 bg-white p-12 rounded-3xl border border-slate-200 text-center text-xs text-slate-400">
              Aucun sujet publié dans le catalogue pour ce filtre.
            </div>
          ) : (
            catalog.map((c) => (
              <div key={c.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-royal-50 text-royal-700 border border-royal-200">
                    {c.level}
                  </span>
                  <span className="text-[11px] text-slate-400">Pr. {c.proposer?.full_name || 'Enseignant'}</span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{c.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{c.description}</p>
                {c.technologies && (
                  <div className="text-[11px] text-slate-500">
                    <strong>Technologies :</strong> {c.technologies}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <>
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
                {g.name} ({g.level || 'Licence'})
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
        </>
      )}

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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Motif obligatoire du refus (R6) *</label>
                  <textarea
                    rows={3}
                    required
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Expliquez clairement les raisons..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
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
                      placeholder="Ex: Différenciation technologique..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Objectifs</label>
                <input
                  type="text"
                  value={newObjectives}
                  onChange={(e) => setNewObjectives(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Technologies</label>
                <input
                  type="text"
                  value={newTechs}
                  onChange={(e) => setNewTechs(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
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

      {/* Publish Catalog Modal */}
      {showCatalogModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-4">Publier un sujet au catalogue public</h3>
            <form onSubmit={handlePublishCatalog} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Niveau cible *</label>
                <select
                  value={catLevel}
                  onChange={(e) => setCatLevel(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value="Licence">Licence</option>
                  <option value="Master">Master</option>
                  <option value="Doctorat">Doctorat</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Titre du sujet *</label>
                <input
                  type="text"
                  required
                  value={catTitle}
                  onChange={(e) => setCatTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Objectifs</label>
                <input
                  type="text"
                  value={catObj}
                  onChange={(e) => setCatObj(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Technologies</label>
                <input
                  type="text"
                  value={catTechs}
                  onChange={(e) => setCatTechs(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCatalogModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-xl shadow"
                >
                  Publier dans le catalogue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
