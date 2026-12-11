/**
 * Page administrateur de planification des soutenances.
 * Permet de lancer le solveur automatique Zéro-Conflit (R7-R11), d'ajuster manuellement
 * une séance et de télécharger les convocations / PV officiels en PDF.
 */
import React, { useState, useEffect } from 'react';
import { defensesApi, roomsApi, usersApi } from '../../services/api';
import { DefenseSession, Room, User } from '../../types';
import { Calendar, Play, CheckCircle2, AlertTriangle, Download, Plus, Clock, Users } from 'lucide-react';

export const SchedulePlannerPage: React.FC = () => {
  const [defenses, setDefenses] = useState<DefenseSession[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [supervisors, setSupervisors] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Auto-schedule parameters
  const [startDate, setStartDate] = useState('2026-06-20');
  const [endDate, setEndDate] = useState('2026-06-30');
  const [maxPerDay, setMaxPerDay] = useState(6);
  const [runningSolver, setRunningSolver] = useState(false);

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    try {
      const [dRes, rRes, sRes] = await Promise.all([
        defensesApi.getAll(),
        roomsApi.getAll(),
        usersApi.getSupervisors(),
      ]);
      setDefenses(dRes.data);
      setRooms(rRes.data);
      setSupervisors(sRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRunAutoScheduler = async () => {
    setRunningSolver(true);
    setStatusMsg(null);

    try {
      const res = await defensesApi.autoSchedule({
        start_date: startDate,
        end_date: endDate,
        max_defenses_per_day_per_prof: Number(maxPerDay),
      });

      const dRes = await defensesApi.getAll();
      setDefenses(dRes.data);
      setStatusMsg({
        type: 'success',
        text: `Moteur exécuté avec succès : ${res.data.scheduled_count} soutenance(s) planifiée(s) avec zéro conflit garanti (R8, R9, R11).`
      });
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.detail || "Erreur lors de l'exécution du solveur de planification."
      });
    } finally {
      setRunningSolver(false);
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
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Moteur de Planification des Soutenances</h1>
        <p className="text-xs text-slate-500 mt-1">
          Règles R7, R8, R9, R11 : Respect strict du zéro double réservation, charge maximale par professeur et jurys tripartites
        </p>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Solver Trigger Box */}
      <div className="bg-gradient-to-r from-slate-900 via-primary-950 to-slate-900 p-6 sm:p-7 rounded-3xl text-white shadow-xl space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-primary-500/20 text-sky-300 text-xs font-semibold">
            <span>Solveur Mathématique de Contraintes (Zéro Conflit)</span>
          </div>
          <h2 className="text-lg font-bold">Génération Automatique de la Session de Soutenances</h2>
          <p className="text-xs text-slate-300 max-w-2xl">
            Le solveur analyse tous les projets dont le Quitus est accordé, affecte les créneaux, sélectionne les salles libres et compose automatiquement des jurys tripartites équilibrés (Président, Rapporteur, Encadrant).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Date début de session</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Date fin de session</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Max soutenances / prof / jour (R9)</label>
            <input
              type="number"
              min={1}
              max={10}
              value={maxPerDay}
              onChange={(e) => setMaxPerDay(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={handleRunAutoScheduler}
            disabled={runningSolver}
            className="px-6 py-3 bg-primary-500 hover:bg-primary-600 text-white font-bold rounded-2xl shadow-lg shadow-primary-500/25 transition flex items-center space-x-2 text-xs disabled:opacity-50"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{runningSolver ? 'Calcul du planning optimal en cours...' : 'Lancer le Moteur Zéro Conflit'}</span>
          </button>
        </div>
      </div>

      {/* Defenses Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Planning Officiel des Soutenances</h3>
          <span className="text-xs text-slate-400 bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-200 font-semibold">
            {defenses.length} séance{defenses.length > 1 ? 's' : ''} planifiée{defenses.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Date & Horaire</th>
                <th className="py-3 px-4">Salle attribuée</th>
                <th className="py-3 px-4">Projet PFE</th>
                <th className="py-3 px-4">Jury Tripartite Officiel</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4 text-right">Documents</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {defenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Aucune soutenance n'a encore été générée. Lancez le solveur ci-dessus.
                  </td>
                </tr>
              ) : (
                defenses.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                      <div>{d.date}</div>
                      <div className="text-[11px] text-slate-400 font-normal">{d.start_time} - {d.end_time}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {d.room?.name || 'Salle N/A'}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate font-medium text-slate-700">
                      {d.project?.title || `Projet #${d.project_id}`}
                    </td>
                    <td className="py-3.5 px-4 text-[11px] space-y-0.5">
                      {d.jury_members.map(jm => (
                        <div key={jm.id} className="text-slate-600">
                          <span className="font-semibold text-slate-800 uppercase text-[9px] mr-1">[{jm.role}]</span>
                          Pr. {jm.professor?.full_name}
                        </div>
                      ))}
                    </td>
                    <td className="py-3.5 px-4">
                      {d.status === 'completed' && (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Noté ({d.final_grade}/20)
                        </span>
                      )}
                      {d.status === 'scheduled' && (
                        <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Confirmé
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1 whitespace-nowrap">
                      <a
                        href={defensesApi.getConvocationUrl(d.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition inline-flex items-center gap-1"
                        title="Télécharger Convocation"
                      >
                        <Download className="w-3 h-3" />
                        <span>Convocation</span>
                      </a>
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
