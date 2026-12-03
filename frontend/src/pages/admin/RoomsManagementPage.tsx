import React, { useState, useEffect } from 'react';
import { roomsApi } from '../../services/api';
import { Room } from '../../types';
import { DoorOpen, Plus, CheckCircle2, AlertCircle, Tv, Video, Volume2 } from 'lucide-react';

export const RoomsManagementPage: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);

  // Form modal
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState(30);
  const [projector, setProjector] = useState(true);
  const [videoconf, setVideoconf] = useState(false);
  const [sound, setSound] = useState(false);

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadRooms = async () => {
    try {
      const res = await roomsApi.getAll();
      setRooms(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    try {
      const res = await roomsApi.create({
        name,
        capacity: Number(capacity),
        has_projector: projector,
        has_videoconf: videoconf,
        has_sound_system: sound,
      });

      setRooms([...rooms, res.data]);
      setShowModal(false);
      setName('');
      setCapacity(30);
      setStatusMsg({ type: 'success', text: `Salle "${res.data.name}" ajoutée avec succès.` });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors de l'enregistrement." });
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
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Gestion des Salles & Amphithéâtres</h1>
          <p className="text-xs text-slate-500 mt-1">
            Phase 0 : Configuration des espaces d'examen, jauges et équipements techniques
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter une salle</span>
        </button>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rooms.map((room) => (
          <div key={room.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{room.name}</h3>
                <div className="text-xs text-slate-500">Capacité : <span className="font-bold text-slate-800">{room.capacity} places</span></div>
              </div>
              <div className="w-8 h-8 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center font-bold">
                <DoorOpen className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <div className="font-semibold text-slate-700 mb-1">Équipements installés :</div>
              <div className="flex items-center gap-1.5">
                <Tv className={`w-3.5 h-3.5 ${room.has_projector ? 'text-emerald-500' : 'text-slate-300'}`} />
                <span>Vidéoprojecteur HD : {room.has_projector ? 'Oui' : 'Non'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Video className={`w-3.5 h-3.5 ${room.has_videoconf ? 'text-emerald-500' : 'text-slate-300'}`} />
                <span>Visioconférence : {room.has_videoconf ? 'Oui' : 'Non'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Volume2 className={`w-3.5 h-3.5 ${room.has_sound_system ? 'text-emerald-500' : 'text-slate-300'}`} />
                <span>Sonorisation : {room.has_sound_system ? 'Oui' : 'Non'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-4">Ajouter une salle de soutenance</h3>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nom ou numéro de salle *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Amphithéâtre Al Idrissi"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Capacité d'accueil (places) *</label>
                <input
                  type="number"
                  required
                  min={5}
                  max={500}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-semibold text-slate-700">Équipements intégrés</label>
                <div className="space-y-1 text-xs text-slate-600">
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" checked={projector} onChange={(e) => setProjector(e.target.checked)} className="rounded text-primary-600" />
                    <span>Vidéoprojecteur HD</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" checked={videoconf} onChange={(e) => setVideoconf(e.target.checked)} className="rounded text-primary-600" />
                    <span>Visioconférence & Caméra dynamique</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} className="rounded text-primary-600" />
                    <span>Sonorisation & micros</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow"
                >
                  Ajouter la salle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
