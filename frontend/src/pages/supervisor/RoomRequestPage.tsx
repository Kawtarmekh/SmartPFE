import React, { useState, useEffect } from 'react';
import { defensesApi, groupsApi, roomsApi } from '../../services/api';
import { StudentGroup, RoomRequest, Room, OccupiedSlot } from '../../types';
import { DoorOpen, Calendar, Clock, CheckCircle2, AlertCircle, Lock } from 'lucide-react';

const CANDIDATE_SLOTS = ['08:30', '09:00', '09:30', '10:00', '11:00', '13:30', '14:00', '15:00', '16:00'];

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function addMinutes(hhmm: string, duration: number): string {
  const total = toMinutes(hhmm) + duration;
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const RoomRequestPage: React.FC = () => {
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [requests, setRequests] = useState<RoomRequest[]>([]);
  const [occupiedSlots, setOccupiedSlots] = useState<OccupiedSlot[]>([]);
  const [loading, setLoading] = useState(true);

  // Form
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [date, setDate] = useState('2026-06-25');
  const [startTime, setStartTime] = useState('11:00');
  const [duration, setDuration] = useState(120);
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
      setGroups(gRes.data || []);
      if (gRes.data?.length > 0) setSelectedGroupId(gRes.data[0].id);
      setRooms(rRes.data || []);
      if (rRes.data?.length > 0) setPreferredRoomId(rRes.data[0].id);
      setRequests(reqRes.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!preferredRoomId || !date) {
      setOccupiedSlots([]);
      return;
    }
    defensesApi
      .getOccupiedSlots(preferredRoomId, date)
      .then((res) => setOccupiedSlots(res.data || []))
      .catch(() => setOccupiedSlots([]));
  }, [preferredRoomId, date]);

  const checkSlotConflict = (candidateStart: string, durationMins: number): OccupiedSlot | null => {
    const startA = toMinutes(candidateStart);
    const endA = startA + durationMins;
    for (const slot of occupiedSlots) {
      const startB = toMinutes(slot.start_time);
      const endB = toMinutes(slot.end_time);
      if (startA < endB && endA > startB) {
        return slot;
      }
    }
    return null;
  };

  const selectedSlotConflict = checkSlotConflict(startTime, Number(duration));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupId) return;
    setSubmitting(true);
    setStatusMsg(null);

    const group = groups.find((g) => g.id === selectedGroupId);
    if (!group || !group.project_id) {
      setStatusMsg({ type: 'error', text: "Le groupe sélectionné n'a pas encore de projet validé." });
      setSubmitting(false);
      return;
    }

    if (preferredRoomId && selectedSlotConflict) {
      setStatusMsg({
        type: 'error',
        text: `Ce créneau est déjà réservé (${selectedSlotConflict.start_time} - ${selectedSlotConflict.end_time}) par un autre professeur.`,
      });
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
      if (preferredRoomId && date) {
        const occ = await defensesApi.getOccupiedSlots(preferredRoomId, date);
        setOccupiedSlots(occ.data || []);
      }
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.detail || "Erreur lors de la demande de salle.",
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
          Système anti-conflit en temps réel : les créneaux déjà réservés sur une même salle et date sont automatiquement grisés et bloqués
        </p>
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
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.level || 'Licence'} · {g.filiere})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Salle souhaitée *</label>
              <select
                value={preferredRoomId || ''}
                onChange={(e) => setPreferredRoomId(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                <option value="">Indifférent (Attribution automatique)</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} (Capacité : {r.capacity})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date souhaitée *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Durée (minutes)</label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value={60}>60 min</option>
                  <option value={90}>90 min</option>
                  <option value={120}>120 min (2h)</option>
                </select>
              </div>
            </div>

            {/* Occupied slots visual indicator & picker */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Disponibilité des créneaux ({duration} min) *</span>
                <span className="text-[10px] text-slate-400">Fin : {addMinutes(startTime, duration)}</span>
              </div>

              {occupiedSlots.length > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    <span>Créneaux déjà réservés sur cette salle :</span>
                  </div>
                  {occupiedSlots.map((os, i) => (
                    <div key={i} className="text-[11px]">
                      • <strong>{os.start_time} – {os.end_time}</strong> ({os.label})
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {CANDIDATE_SLOTS.map((slot) => {
                  const conflict = preferredRoomId ? checkSlotConflict(slot, Number(duration)) : null;
                  const isSelected = startTime === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={Boolean(conflict)}
                      title={conflict ? `Réservée par un autre professeur (${conflict.start_time}-${conflict.end_time})` : `Disponible ${slot}-${addMinutes(slot, duration)}`}
                      onClick={() => setStartTime(slot)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition flex flex-col items-center justify-center ${
                        conflict
                          ? 'bg-slate-200 text-slate-400 border-slate-300 cursor-not-allowed line-through opacity-70'
                          : isSelected
                          ? 'bg-royal-600 text-white border-royal-600 shadow'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-royal-400'
                      }`}
                    >
                      <span>{slot}</span>
                      {conflict && <span className="text-[9px] no-underline font-semibold text-slate-500">Réservée</span>}
                    </button>
                  );
                })}
              </div>

              {selectedSlotConflict && (
                <p className="text-[11px] font-bold text-red-600">
                  Ce créneau ({startTime} - {addMinutes(startTime, duration)}) est déjà réservé par un autre professeur. Veuillez sélectionner un autre horaire disponible.
                </p>
              )}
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || Boolean(preferredRoomId && selectedSlotConflict)}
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
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> <b>{req.date}</b></span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> <b>{req.start_time} – {addMinutes(req.start_time, req.duration_minutes)}</b> ({req.duration_minutes} min)</span>
                  </div>

                  {req.preferred_room && (
                    <div className="text-xs text-slate-500">Salle demandée : {req.preferred_room.name}</div>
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
