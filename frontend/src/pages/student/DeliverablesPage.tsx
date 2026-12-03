import React, { useState, useEffect } from 'react';
import { projectsApi } from '../../services/api';
import { Project, Deliverable } from '../../types';
import { FileText, Upload, CheckCircle2, XCircle, Clock, AlertCircle, ArrowUpRight, Award } from 'lucide-react';

export const DeliverablesPage: React.FC = () => {
  const [project, setProject] = useState<Project | null>(null);
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [loading, setLoading] = useState(true);

  // Upload Form
  const [selectedMilestone, setSelectedMilestone] = useState<'cadrage' | 'intermediaire' | 'final'>('cadrage');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchData = async () => {
    try {
      const projRes = await projectsApi.getMyProject();
      if (projRes.data) {
        setProject(projRes.data);
        const delivRes = await projectsApi.getDeliverables(projRes.data.id);
        setDeliverables(delivRes.data);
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

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !file) return;
    setStatusMsg(null);

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setStatusMsg({ type: 'error', text: 'Seuls les fichiers PDF sont acceptés.' });
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setStatusMsg({ type: 'error', text: 'La taille maximale autorisée est de 20 Mo.' });
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('milestone', selectedMilestone);
    formData.append('file', file);

    try {
      const res = await projectsApi.uploadDeliverable(project.id, formData);
      setDeliverables([res.data, ...deliverables]);
      setFile(null);
      setStatusMsg({ type: 'success', text: `Livrable "${selectedMilestone}" déposé avec succès (v${res.data.version_number}).` });
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.detail || "Erreur lors du dépôt du livrable."
      });
    } finally {
      setUploading(false);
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
          Votre sujet de PFE doit d'abord être validé avant de pouvoir déposer des livrables.
        </div>
      </div>
    );
  }

  const milestonesConfig = [
    { key: 'cadrage', label: '1. Fiche de cadrage', desc: 'Objectifs, périmètre et planning prévisionnel' },
    { key: 'intermediaire', label: '2. Rapport intermédiaire', desc: 'Conception, architecture et état d\'avancement technique' },
    { key: 'final', label: '3. Mémoire final', desc: 'Rapport complet finalisé ouvrant droit au Quitus de soutenance' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Dépôt & Suivi des Livrables</h1>
        <p className="text-xs text-slate-500 mt-1">
          Cycle de suivi en 3 jalons universitaires obligatoires · Contrôle de version et avis d'encadrement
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

      {/* Quitus Banner */}
      <div className={`p-5 rounded-3xl border flex items-center justify-between gap-4 ${
        project.quitus_granted
          ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
          : 'bg-amber-50/60 border-amber-200 text-amber-950'
      }`}>
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-lg ${
            project.quitus_granted ? 'bg-emerald-200 text-emerald-800' : 'bg-amber-200 text-amber-800'
          }`}>
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold">
              {project.quitus_granted ? 'Quitus Accordé par l’Encadrant' : 'En attente du Quitus de Soutenance'}
            </div>
            <div className="text-xs text-slate-600">
              {project.quitus_granted
                ? 'Le mémoire final est approuvé. Votre projet est éligible à la planification automatique de soutenance.'
                : 'Règle R7 : Aucun projet ne peut passer en soutenance sans l\'accord formel du Quitus par l\'encadrant.'}
            </div>
          </div>
        </div>

        <div className="text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap bg-white border border-slate-200 shadow-sm">
          {project.quitus_granted ? '✓ Validé' : 'Verrou Actif'}
        </div>
      </div>

      {/* Upload Box & Milestones Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Form */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 text-sm font-bold text-slate-900">
            <Upload className="w-4 h-4 text-primary-600" />
            <span>Déposer une nouvelle version</span>
          </div>

          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Jalon concerné *</label>
              <select
                value={selectedMilestone}
                onChange={(e) => setSelectedMilestone(e.target.value as any)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
              >
                <option value="cadrage">1. Fiche de cadrage</option>
                <option value="intermediaire">2. Rapport intermédiaire</option>
                <option value="final">3. Mémoire final</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fichier PDF officiel *</label>
              <input
                type="file"
                required
                accept=".pdf"
                onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 cursor-pointer"
              />
              <p className="text-[10px] text-slate-400 mt-1">Format PDF uniquement (Max 20 Mo). Chaque nouveau dépôt incrémente la version.</p>
            </div>

            <button
              type="submit"
              disabled={uploading || !file}
              className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-bold shadow-md shadow-primary-600/20 transition flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <span>{uploading ? 'Téléversement en cours...' : 'Déposer le livrable'}</span>
            </button>
          </form>
        </div>

        {/* 3 Milestones Status */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Statut des 3 Jalons</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {milestonesConfig.map((m) => {
              const latest = deliverables.find(d => d.milestone === m.key);
              return (
                <div key={m.key} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">{m.label}</span>
                    {latest?.review_status === 'approved' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                    {latest?.review_status === 'rejected' && <XCircle className="w-4 h-4 text-red-500" />}
                    {latest?.review_status === 'revision_needed' && <AlertCircle className="w-4 h-4 text-amber-500" />}
                    {latest?.review_status === 'pending' && <Clock className="w-4 h-4 text-sky-500" />}
                    {!latest && <span className="text-[10px] text-slate-400">Non déposé</span>}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{m.desc}</p>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{latest ? `v${latest.version_number}` : '—'}</span>
                    <span className="font-semibold text-slate-700">
                      {latest?.review_status === 'approved' && 'Validé'}
                      {latest?.review_status === 'rejected' && 'Refusé'}
                      {latest?.review_status === 'revision_needed' && 'À corriger'}
                      {latest?.review_status === 'pending' && 'En examen'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Complete Deliverables History Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-0">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Historique complet des versions déposées</h3>
          <span className="text-xs text-slate-400">{deliverables.length} version{deliverables.length > 1 ? 's' : ''} archivée{deliverables.length > 1 ? 's' : ''}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Jalon & Version</th>
                <th className="py-3 px-4">Nom du fichier</th>
                <th className="py-3 px-4">Date de dépôt</th>
                <th className="py-3 px-4">Taille</th>
                <th className="py-3 px-4">Statut d'évaluation</th>
                <th className="py-3 px-4">Avis & Annotations Encadrant</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {deliverables.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Aucun livrable déposé pour le moment.
                  </td>
                </tr>
              ) : (
                deliverables.map((deliv) => (
                  <tr key={deliv.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <span className="uppercase text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono mr-1.5 border border-slate-200">
                        {deliv.milestone}
                      </span>
                      v{deliv.version_number}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{deliv.file_name}</td>
                    <td className="py-3 px-4 text-slate-500">
                      {new Date(deliv.created_at).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3 px-4 text-slate-500">
                      {Math.round(deliv.file_size / 1024)} Ko
                    </td>
                    <td className="py-3 px-4">
                      {deliv.review_status === 'approved' && (
                        <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold">
                          ✓ Validé
                        </span>
                      )}
                      {deliv.review_status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 bg-red-100 text-red-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold">
                          ✕ Refusé
                        </span>
                      )}
                      {deliv.review_status === 'revision_needed' && (
                        <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold">
                          ⚠ À modifier
                        </span>
                      )}
                      {deliv.review_status === 'pending' && (
                        <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-800 text-[11px] px-2.5 py-0.5 rounded-full font-bold">
                          ⏳ En attente
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      {deliv.review_reason && (
                        <div className="text-red-700 font-semibold mb-0.5">{deliv.review_reason}</div>
                      )}
                      {deliv.review_notes && (
                        <div className="text-slate-600 italic">"{deliv.review_notes}"</div>
                      )}
                      {!deliv.review_reason && !deliv.review_notes && (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
