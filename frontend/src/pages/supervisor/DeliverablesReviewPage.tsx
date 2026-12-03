import React, { useState, useEffect } from 'react';
import { groupsApi, projectsApi } from '../../services/api';
import { StudentGroup, Project, Deliverable } from '../../types';
import { FileText, Award, CheckCircle2, XCircle, AlertCircle, Clock, ExternalLink } from 'lucide-react';

export const DeliverablesReviewPage: React.FC = () => {
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [loading, setLoading] = useState(true);

  // Review modal
  const [reviewModalDeliv, setReviewModalDeliv] = useState<Deliverable | null>(null);
  const [reviewStatus, setReviewStatus] = useState<'approved' | 'rejected' | 'revision_needed'>('approved');
  const [reviewReason, setReviewReason] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    try {
      const gRes = await groupsApi.getMySupervisedGroups();
      setGroups(gRes.data);
      if (gRes.data.length > 0) {
        handleSelectGroup(gRes.data[0]);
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

  const handleSelectGroup = async (group: StudentGroup) => {
    setSelectedGroupId(group.id);
    setProject(null);
    setDeliverables([]);
    try {
      const gDetail = await groupsApi.getById(group.id);
      if (gDetail.data.project) {
        setProject(gDetail.data.project as any);
        const dRes = await projectsApi.getDeliverables(gDetail.data.project.id);
        setDeliverables(dRes.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleQuitusToggle = async () => {
    if (!project) return;
    setStatusMsg(null);
    try {
      const updated = await projectsApi.updateQuitus(project.id, !project.quitus_granted);
      setProject(updated.data);
      setStatusMsg({
        type: 'success',
        text: updated.data.quitus_granted
          ? "Quitus accordé avec succès ! Ce projet est maintenant déverrouillé pour la planification."
          : "Quitus révoqué."
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de la mise à jour du Quitus." });
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !reviewModalDeliv) return;
    setStatusMsg(null);

    try {
      const res = await projectsApi.reviewDeliverable(project.id, reviewModalDeliv.id, {
        review_status: reviewStatus,
        review_reason: reviewReason,
        review_notes: reviewNotes,
      });

      setDeliverables(deliverables.map(d => d.id === reviewModalDeliv.id ? res.data : d));
      setReviewModalDeliv(null);
      setReviewReason('');
      setReviewNotes('');
      setStatusMsg({ type: 'success', text: "Évaluation du livrable enregistrée avec succès." });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de l'évaluation." });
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
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Validation des Livrables & Quitus</h1>
        <p className="text-xs text-slate-500 mt-1">
          Phase 5 : Évaluation des 3 jalons et délivrance du Quitus obligatoire avant soutenance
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

      {/* Group Selector */}
      <div className="flex flex-wrap gap-2 pb-2 border-b border-slate-200">
        {groups.map((g) => (
          <button
            key={g.id}
            onClick={() => handleSelectGroup(g)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              selectedGroupId === g.id
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {g.name}
          </button>
        ))}
      </div>

      {project ? (
        <div className="space-y-6">
          {/* Quitus Management Box */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <Award className={`w-5 h-5 ${project.quitus_granted ? 'text-emerald-600' : 'text-amber-500'}`} />
                <h2 className="text-base font-bold text-slate-900">
                  Quitus de Soutenance pour "{project.title}"
                </h2>
              </div>
              <p className="text-xs text-slate-500 max-w-xl">
                Règle R7 : L'attribution du Quitus certifie que le travail de recherche et le mémoire final sont recevables. Sans ce verrou, le moteur de planification ignore le projet.
              </p>
            </div>

            <button
              onClick={handleQuitusToggle}
              className={`px-6 py-3 rounded-2xl text-xs font-bold shadow-md transition flex items-center space-x-2 whitespace-nowrap self-start sm:self-auto ${
                project.quitus_granted
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                  : 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>{project.quitus_granted ? 'Quitus Accordé (Cliquer pour révoquer)' : 'Accorder le Quitus Officiel'}</span>
            </button>
          </div>

          {/* Deliverables Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Livrables déposés par le groupe</h3>
              <span className="text-xs text-slate-400">{deliverables.length} document{deliverables.length > 1 ? 's' : ''}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Jalon & Version</th>
                    <th className="py-3 px-4">Document</th>
                    <th className="py-3 px-4">Date de dépôt</th>
                    <th className="py-3 px-4">Statut actuel</th>
                    <th className="py-3 px-4">Annotations encadrant</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {deliverables.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        Aucun livrable déposé par les étudiants pour l'instant.
                      </td>
                    </tr>
                  ) : (
                    deliverables.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3 px-4 font-bold text-slate-900 uppercase">
                          {d.milestone} v{d.version_number}
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600">{d.file_name}</td>
                        <td className="py-3 px-4 text-slate-500">
                          {new Date(d.created_at).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="py-3 px-4">
                          {d.review_status === 'approved' && (
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                              Validé
                            </span>
                          )}
                          {d.review_status === 'rejected' && (
                            <span className="bg-red-100 text-red-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                              Refusé
                            </span>
                          )}
                          {d.review_status === 'revision_needed' && (
                            <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                              À corriger
                            </span>
                          )}
                          {d.review_status === 'pending' && (
                            <span className="bg-sky-100 text-sky-800 text-[10px] px-2 py-0.5 rounded-full font-bold">
                              En attente avis
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 max-w-xs text-slate-600">
                          {d.review_reason && <div className="text-red-700 font-bold">{d.review_reason}</div>}
                          {d.review_notes && <div>{d.review_notes}</div>}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setReviewModalDeliv(d);
                              setReviewStatus(d.review_status === 'pending' ? 'approved' : d.review_status as any);
                              setReviewReason(d.review_reason || '');
                              setReviewNotes(d.review_notes || '');
                            }}
                            className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                          >
                            Évaluer...
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-400 text-xs">
          Ce groupe n'a pas encore de sujet validé.
        </div>
      )}

      {/* Review Modal */}
      {reviewModalDeliv && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">
              Évaluation du livrable ({reviewModalDeliv.milestone} v{reviewModalDeliv.version_number})
            </h3>
            <p className="text-xs text-slate-500 mb-4">{reviewModalDeliv.file_name}</p>

            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Décision d'évaluation *</label>
                <select
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                >
                  <option value="approved">Validé (Conforme aux attentes)</option>
                  <option value="revision_needed">À modifier (Corrections requises)</option>
                  <option value="rejected">Refusé (Non conforme)</option>
                </select>
              </div>

              {reviewStatus === 'rejected' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Motif obligatoire du refus (R6) *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reviewReason}
                    onChange={(e) => setReviewReason(e.target.value)}
                    placeholder="Précisez pourquoi le livrable est rejeté..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Remarques & Annotations pédagogiques</label>
                <textarea
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Points forts, pistes d'amélioration..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewModalDeliv(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow"
                >
                  Enregistrer l'évaluation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
