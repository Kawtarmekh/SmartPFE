import React, { useState, useEffect } from 'react';
import { groupsApi, usersApi, adminApi } from '../../services/api';
import { StudentGroup, User, SubjectProposal } from '../../types';
import { Plus, CheckCircle2, AlertCircle, BookOpen, Users } from 'lucide-react';

export const GroupAssignmentPage: React.FC = () => {
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [unassignedStudents, setUnassignedStudents] = useState<User[]>([]);
  const [supervisors, setSupervisors] = useState<User[]>([]);
  const [soloProposals, setSoloProposals] = useState<SubjectProposal[]>([]);
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<string>('Tous');
  const [activeTab, setActiveTab] = useState<'groups' | 'solo_proposals'>('groups');
  const [loading, setLoading] = useState(true);

  // Group creation modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [filiere, setFiliere] = useState('Génie Informatique');
  const [groupLevel, setGroupLevel] = useState<'Licence' | 'Master' | 'Doctorat'>('Licence');
  const [soloDerogation, setSoloDerogation] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);

  // Assign supervisor modal
  const [assignModalGroup, setAssignModalGroup] = useState<StudentGroup | null>(null);
  const [selectedSupervisorId, setSelectedSupervisorId] = useState<number | null>(null);

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async (lvl = selectedLevelFilter) => {
    setLoading(true);
    try {
      const apiLvl = lvl !== 'Tous' ? lvl : undefined;
      const [gRes, sRes, supRes, soloRes] = await Promise.all([
        groupsApi.getAll(apiLvl),
        usersApi.getUnassignedStudents(),
        usersApi.getSupervisors(),
        adminApi.getSoloProposals(apiLvl),
      ]);
      setGroups(gRes.data || []);
      setUnassignedStudents(sRes.data || []);
      setSupervisors(supRes.data || []);
      setSoloProposals(soloRes.data || []);
      if (supRes.data?.length > 0 && !selectedSupervisorId) setSelectedSupervisorId(supRes.data[0].id);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedLevelFilter);
  }, [selectedLevelFilter]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0) {
      setStatusMsg({ type: 'error', text: 'Veuillez sélectionner au moins un étudiant.' });
      return;
    }
    setStatusMsg(null);

    try {
      const res = await groupsApi.create({
        name: groupName,
        filiere,
        level: groupLevel,
        solo_derogation: groupLevel === 'Licence' && soloDerogation,
        student_ids: selectedStudentIds,
      });

      setGroups([...groups, res.data]);
      setShowCreateModal(false);
      setGroupName('');
      setSoloDerogation(false);
      setSelectedStudentIds([]);
      setStatusMsg({ type: 'success', text: `Groupe "${res.data.name}" (${res.data.level}) constitué avec succès.` });
      const sRes = await usersApi.getUnassignedStudents();
      setUnassignedStudents(sRes.data || []);
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || 'Erreur lors de la constitution du groupe.' });
    }
  };

  const handleAssignSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalGroup || !selectedSupervisorId) return;
    setStatusMsg(null);

    try {
      const res = await groupsApi.assignSupervisor(assignModalGroup.id, selectedSupervisorId);
      setGroups(groups.map((g) => (g.id === assignModalGroup.id ? res.data : g)));
      setAssignModalGroup(null);
      setStatusMsg({ type: 'success', text: 'Encadrant affecté avec succès au groupe.' });
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.detail || "Erreur lors de l'affectation. Vérifiez le quota maximal (R4).",
      });
    }
  };

  const modalCandidates = unassignedStudents.filter((st) => (st.level || 'Licence') === groupLevel);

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
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Constitution des Groupes & Affectations</h1>
          <p className="text-xs text-slate-500 mt-1">
            Règles par niveau (Licence 2–3 ou dérogation solo, Master/Doctorat 1 étudiant) et affectation des encadrants (R1–R4)
          </p>
        </div>

        <button
          onClick={() => {
            setSelectedStudentIds([]);
            setShowCreateModal(true);
          }}
          className="flex items-center space-x-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Constituer un groupe / parcours</span>
        </button>
      </div>

      {/* Tabs & Level Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('groups')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeTab === 'groups' ? 'bg-royal-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Groupes constitués ({groups.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('solo_proposals')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeTab === 'solo_proposals' ? 'bg-royal-600 text-white shadow' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Propositions d'étudiants sans groupe ({soloProposals.length})</span>
          </button>
        </div>

        <div className="flex gap-1.5">
          {['Tous', 'Licence', 'Master', 'Doctorat'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevelFilter(lvl)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                selectedLevelFilter === lvl ? 'bg-navy-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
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
          {statusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {activeTab === 'groups' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((grp) => {
            const supervisor = grp.assignments?.find((a) => a.status === 'active')?.supervisor;
            return (
              <div key={grp.id} className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{grp.name}</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-royal-50 text-royal-700 border border-royal-200">
                        {grp.level || 'Licence'}
                      </span>
                      {grp.solo_derogation && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          Dérogation Solo
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {grp.filiere} · {grp.academic_year}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setAssignModalGroup(grp);
                      if (supervisor) setSelectedSupervisorId(supervisor.id);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition shrink-0"
                  >
                    {supervisor ? 'Changer encadrant' : 'Affecter encadrant'}
                  </button>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="font-semibold text-slate-700">Membres ({grp.members.length}) :</div>
                  <div className="space-y-1">
                    {grp.members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-xl">
                        <span className="font-medium text-slate-800">{m.student.full_name}</span>
                        <span className="text-[11px] font-mono text-slate-500">CNE: {m.student.cne || '—'}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Encadrant :</span>
                  <span className="font-bold text-emerald-700">
                    {supervisor ? `Pr. ${supervisor.full_name} (${supervisor.department})` : 'Non affecté'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {soloProposals.length === 0 ? (
            <div className="md:col-span-2 bg-white p-12 rounded-3xl border border-slate-200 text-center text-xs text-slate-400">
              Aucune proposition individuelle soumise par des étudiants sans groupe.
            </div>
          ) : (
            soloProposals.map((sp) => (
              <div key={sp.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-royal-50 text-royal-700 border border-royal-200">
                    {sp.level || 'Licence'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Par <strong>{sp.proposer?.full_name || `Étudiant #${sp.proposed_by_id}`}</strong>
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{sp.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{sp.description}</p>
                {sp.technologies && (
                  <div className="text-[11px] text-slate-500">
                    <strong>Technologies :</strong> {sp.technologies}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Create Group Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-4">Constituer un nouveau groupe PFE</h3>
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Niveau académique *</label>
                  <select
                    value={groupLevel}
                    onChange={(e) => {
                      setGroupLevel(e.target.value as any);
                      setSelectedStudentIds([]);
                      setSoloDerogation(false);
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="Licence">Licence (2–3 étudiants)</option>
                    <option value="Master">Master (1 étudiant solo)</option>
                    <option value="Doctorat">Doctorat (1 doctorant solo)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Filière *</label>
                  <select
                    value={filiere}
                    onChange={(e) => setFiliere(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="Génie Informatique">Génie Informatique</option>
                    <option value="Réseaux & Télécoms">Réseaux & Télécoms</option>
                    <option value="Génie Industriel">Génie Industriel</option>
                    <option value="Génie Civil">Génie Civil</option>
                    <option value="Data Science & IA">Data Science & IA</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nom du groupe / projet *</label>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Ex: Groupe G4 - Big Data Analytics ou Thèse M2"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              {groupLevel === 'Licence' && (
                <label className="flex items-center space-x-2 text-xs text-amber-900 bg-amber-50 p-3 rounded-xl border border-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={soloDerogation}
                    onChange={(e) => setSoloDerogation(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <span className="font-semibold">
                    Accorder une dérogation exceptionnelle "Travail individuel (1 étudiant)" en Licence
                  </span>
                </label>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Étudiants disponibles de niveau {groupLevel} ({modalCandidates.length}) *
                </label>
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-xl p-2 space-y-1">
                  {modalCandidates.length === 0 ? (
                    <div className="text-xs text-slate-400 p-2 text-center">
                      Aucun étudiant sans groupe en {groupLevel}
                    </div>
                  ) : (
                    modalCandidates.map((st) => (
                      <label key={st.id} className="flex items-center space-x-2 p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer text-xs">
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(st.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedStudentIds([...selectedStudentIds, st.id]);
                            } else {
                              setSelectedStudentIds(selectedStudentIds.filter((id) => id !== st.id));
                            }
                          }}
                          className="rounded text-primary-600"
                        />
                        <span className="font-semibold text-slate-800">{st.full_name}</span>
                        <span className="text-slate-400">({st.cne} · {st.filiere})</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow"
                >
                  Constituer le groupe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Supervisor Modal */}
      {assignModalGroup && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Affectation d'un encadrant</h3>
            <p className="text-xs text-slate-500 mb-4">{assignModalGroup.name}</p>

            <form onSubmit={handleAssignSupervisor} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Professeur Encadrant (Peut appartenir à une autre filière - R3) *
                </label>
                <select
                  value={selectedSupervisorId || ''}
                  onChange={(e) => setSelectedSupervisorId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {supervisors.map((sp) => (
                    <option key={sp.id} value={sp.id}>
                      Pr. {sp.full_name} ({sp.department} · max: {sp.max_groups} groupes)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignModalGroup(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow"
                >
                  Valider l'affectation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
