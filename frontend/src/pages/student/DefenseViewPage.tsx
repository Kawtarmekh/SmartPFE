import React, { useState, useEffect } from 'react';
import { defensesApi } from '../../services/api';
import { DefenseSession } from '../../types';
import { Calendar, Clock, MapPin, Award, Users, Download, FileText, CheckCircle2, Lock, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';

export const DefenseViewPage: React.FC = () => {
  const [defense, setDefense] = useState<DefenseSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDefense = async () => {
      try {
        const res = await defensesApi.getMyDefense();
        setDefense(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchDefense();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!defense) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center space-y-3">
          <div className="w-14 h-14 bg-sky-50 text-sky-600 rounded-2xl mx-auto flex items-center justify-center text-2xl">
            📅
          </div>
          <h2 className="text-lg font-bold text-slate-800">Aucune soutenance programmée pour l'instant</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            La planification automatique attribue les créneaux, les salles et les jurys dès que votre mémoire final est validé et que le Quitus est accordé par votre encadrant.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Ma Soutenance de Fin d'Études</h1>
          <p className="text-xs text-slate-500 mt-1">Séance officielle d'évaluation et délibération devant le jury</p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={defensesApi.getConvocationUrl(defense.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-primary-600/20 transition"
          >
            <Download className="w-4 h-4" />
            <span>Télécharger Convocation (PDF)</span>
          </a>

          {defense.status === 'completed' && defense.grades_published && (
            <a
              href={defensesApi.getPvUrl(defense.id)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-600/20 transition"
            >
              <FileText className="w-4 h-4" />
              <span>Télécharger PV Officiel (PDF)</span>
            </a>
          )}
        </div>
      </div>

      {/* Date, Time & Room Overview */}
      <div className="bg-gradient-to-tr from-slate-900 via-primary-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-xs text-sky-400 font-semibold uppercase tracking-wider">
            <Calendar className="w-4 h-4" />
            <span>Date Officielle</span>
          </div>
          <div className="text-2xl font-black">{defense.date}</div>
          <div className="text-xs text-slate-300">Séance confirmée par l'administration</div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-xs text-sky-400 font-semibold uppercase tracking-wider">
            <Clock className="w-4 h-4" />
            <span>Horaire de Passage</span>
          </div>
          <div className="text-2xl font-black">{defense.start_time} - {defense.end_time}</div>
          <div className="text-xs text-slate-300">Durée 60 minutes (20 min exposé + débat)</div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-xs text-sky-400 font-semibold uppercase tracking-wider">
            <MapPin className="w-4 h-4" />
            <span>Lieu de Soutenance</span>
          </div>
          <div className="text-2xl font-black">{defense.room?.name}</div>
          <Link to="/student/room-3d" className="text-xs text-sky-300 hover:underline flex items-center gap-1 mt-1 font-semibold">
            <span>Visiter la salle en 3D</span> →
          </Link>
        </div>
      </div>

      {/* Grading Results: Controlled Publication */}
      {defense.status === 'completed' && !defense.grades_published && (
        <div className="bg-amber-50 p-6 rounded-3xl border border-amber-200 flex items-start space-x-3.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-extrabold text-amber-950">Délibération terminée — Publication en attente</h2>
            <p className="text-xs text-amber-800">
              Votre soutenance a été évaluée par le jury. La note finale, la mention, les commentaires de l'encadrant et le PV officiel seront visibles ici dès leur publication officielle.
            </p>
          </div>
        </div>
      )}

      {defense.status === 'completed' && defense.grades_published && (
        <div className="bg-white p-6 rounded-3xl border border-emerald-300 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center space-x-2">
              <Award className="w-5 h-5 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">Résultats & Délibération Officielle du Jury</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-slate-100 text-slate-600 text-[10px] px-2.5 py-1 rounded-full font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3" /> Archive officielle (lecture seule)
              </span>
              <span className="bg-emerald-100 text-emerald-800 text-xs px-3 py-1 rounded-full font-bold">
                Mention {defense.mention}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center">
              <div className="text-xs text-slate-500">Présentation (25%)</div>
              <div className="text-xl font-bold text-slate-800 mt-1">{defense.notes_presentation} / 20</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center">
              <div className="text-xs text-slate-500">Travail & Réalisation (45%)</div>
              <div className="text-xl font-bold text-slate-800 mt-1">{defense.notes_work} / 20</div>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center">
              <div className="text-xs text-slate-500">Rapport & Mémoire (30%)</div>
              <div className="text-xl font-bold text-slate-800 mt-1">{defense.notes_report} / 20</div>
            </div>
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-center">
              <div className="text-xs text-emerald-700 font-bold">NOTE GLOBALE</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">{defense.final_grade} / 20</div>
            </div>
          </div>

          {(defense.supervisor_comments || defense.jury_comments) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {defense.supervisor_comments && (
                <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-1">
                  <div className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> Commentaire de l'encadrant
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{defense.supervisor_comments}</p>
                </div>
              )}
              {defense.jury_comments && (
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                  <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> Appréciation générale du jury
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{defense.jury_comments}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tripartite Jury Members (President, Rapporteur, Supervisor) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 text-sm font-bold text-slate-900">
          <Users className="w-4 h-4 text-primary-600" />
          <span>Composition du Jury Tripartite Officiel</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {defense.jury_members.map((jm) => {
            const roleLabels: Record<string, { label: string; color: string }> = {
              president: { label: 'Président du Jury', color: 'bg-purple-100 text-purple-800 border-purple-200' },
              rapporteur: { label: 'Rapporteur', color: 'bg-blue-100 text-blue-800 border-blue-200' },
              supervisor: { label: 'Encadrant / Tuteur', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
            };
            const roleInfo = roleLabels[jm.role] || { label: jm.role, color: 'bg-slate-100 text-slate-800 border-slate-200' };

            return (
              <div key={jm.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border ${roleInfo.color}`}>
                  {roleInfo.label}
                </span>
                <div className="text-sm font-bold text-slate-900">Pr. {jm.professor?.full_name}</div>
                <div className="text-xs text-slate-500">{jm.professor?.department || 'Enseignement Supérieur'}</div>
                <div className="text-[11px] text-slate-400">{jm.professor?.grade}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
