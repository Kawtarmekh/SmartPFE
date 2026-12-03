import React, { useState, useEffect } from 'react';
import { defensesApi, groupsApi, roomsApi } from '../../services/api';
import { StudentGroup, RoomRequest, Room } from '../../types';
import { DoorOpen, Calendar, Clock, CheckCircle2, AlertCircle, Plus } from 'lucide-react';

export const RoomRequestPage: React.FC = () => {
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [requests, setRequests] = useState<RoomRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Form
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [duration, setDuration] = useState(60);
  const [preferredRoomId, setPreferredRoomId] = useState<number | null>(null);
  const [needsProj, setNeedsProj] = useState(true);
  const [needsVideo, setNeedsVideo] = useState(false);
  const [needsSound, setNeedsSound] = useState(false);
  const [comments, setComments] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadData = async () => {
    try {
      const [gRes, rRes, reqRes] = await Promise.all([
        groupsApi.getMySupervisedGroups(),
        roomsApi.getAll(),
        defensesApi.getRoomRequests(),
      ]);
      setGroups(gRes.data);
      if (gRes.data.length > 0) setSelectedGroupId(gRes.data[0].id);
      setRooms(rRes.data);
      setRequests(reqRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupId) return;
    setSubmitting(true);
    setStatusMsg(null);

    const group = groups.find(g => g.id === selectedGroupId);
    if (!group || !group.project_id) {
      setStatusMsg({ type: 'error', text: "Le groupe sélectionné n'a pas encore de projet avec Quitus accordé." });
      setSubmitting(false);
      return;
    }

    try {
      const res = await defensesApi.requestRoom(group.project_id, {
        preferred_room_id: preferredRoomId || undefined,
        date,
        start_time: startTime,
        duration_minutes: Number(duration),
        min_capacity: 20,
        needs_projector: needsProj,
        needs_videoconf: needsVideo,
        needs_sound: needsSound,
        comments,
      });

      setRequests([res.data, ...requests]);
      setStatusMsg({ type: 'success', text: "Demande de salle transmise à l'administrateur avec succès." });
      setComments('');
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.detail || "Erreur lors de la demande. Assurez-vous que le Quitus est accordé (R7)."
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

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Demandes de Salles de Soutenance</h1>
        <p className="text-xs text-slate-500 mt-1">
          Phase 6 : Réservation de salle et d'équipements pour les projets validés avec Quitus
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Request Form */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 text-sm font-bold text-slate-900">
            <DoorOpen className="w-4 h-4 text-primary-600" />
            <span>Formuler une demande de salle</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Groupe PFE concerné *</label>
              <select
                value={selectedGroupId || ''}
                onChange={(e) => setSelectedGroupId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>{g.name} ({g.filiere})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date souhaitée *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Créneau horaire *</label>
                <select
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
                >
                  <option value="08:30">08:30</option>
                  <option value="09:30">09:30</option>
                  <option value="10:30">10:30</option>
                  <option value="11:30">11:30</option>
                  <option value="14:00">14:00</option>
                  <option value="15:00">15:00</option>
                  <option value="16:00">16:00</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Durée (minutes)</label>
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Salle préférée</label>
              <select
                value={preferredRoomId || ''}
                onChange={(e) => setPreferredRoomId(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none bg-white"
              >
                <option value="">Indifférent (Selon disponibilité)</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>{r.name} (Capacité: {r.capacity})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 pt-1">
              <label className="block text-xs font-semibold text-slate-700">Équipements requis</label>
              <div className="space-y-1 text-xs text-slate-600">
                <label className="flex items-center space-x-2">
                  <input type="checkbox" checked={needsProj} onChange={(e) => setNeedsProj(e.target.checked)} className="rounded text-primary-600" />
                  <span>Vidéoprojecteur HD</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input type="checkbox" checked={needsVideo} onChange={(e) => setNeedsVideo(e.target.checked)} className="rounded text-primary-600" />
                  <span>Visioconférence pour membre jury distant</span>
                </label>
                <label className="flex items-center space-x-2">
                  <input type="checkbox" checked={needsSound} onChange={(e) => setNeedsSound(e.target.checked)} className="rounded text-primary-600" />
                  <span>Sonorisation / Micros de salle</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Remarques</label>
              <textarea
                rows={2}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Disponibilité spécifique, invités extérieurs..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-xs shadow-md shadow-primary-600/20 transition disabled:opacity-50"
            >
              {submitting ? 'Envoi...' : 'Transmettre la demande'}
            </button>
          </form>
        </div>

        {/* Requests History */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">Historique des demandes formulées</h2>

          <div className="space-y-3">
            {requests.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                Aucune demande de salle effectuée pour l'instant.
              </div>
            ) : (
              requests.map((req) => (
                <div key={req.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">
                      Demande pour Projet #{req.project_id}
                    </span>
                    <div>
                      {req.status === 'approved' && (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                          ✓ Approuvée
                        </span>
                      )}
                      {req.status === 'rejected' && (
                        <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                          ✕ Refusée
                        </span>
                      )}
                      {req.status === 'pending' && (
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                          ⏳ En cours d'examen
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 flex items-center gap-4">
                    <span>Date souhaitée : <b className="text-slate-800">{req.date}</b></span>
                    <span>Horaire : <b className="text-slate-800">{req.start_time}</b> ({req.duration_minutes} min)</span>
                  </div>

                  {req.preferred_room && (
                    <div className="text-xs text-slate-500">
                      Salle demandée : {req.preferred_room.name}
                    </div>
                  )}

                  {req.rejection_reason && (
                    <div className="p-2.5 bg-red-50 text-red-800 text-xs rounded-xl border border-red-200">
                      <b>Motif du refus :</b> {req.rejection_reason}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
