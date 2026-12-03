import React, { useState, useEffect } from 'react';
import { attendancesApi } from '../../services/api';
import { Attendance } from '../../types';
import { Clock, Upload, CheckCircle2, AlertCircle, FileText, Shield } from 'lucide-react';

export const StudentAttendancesPage: React.FC = () => {
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAttId, setSelectedAttId] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchRecords = async () => {
    try {
      const res = await attendancesApi.getMyRecords();
      setAttendances(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleUploadJustif = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAttId || !file) return;
    setSubmitting(true);
    setMsg(null);

    const formData = new FormData();
    formData.append('reason', reason);
    formData.append('file', file);

    try {
      const res = await attendancesApi.uploadJustification(selectedAttId, formData);
      setAttendances(attendances.map(a => a.id === selectedAttId ? res.data : a));
      setSelectedAttId(null);
      setReason('');
      setFile(null);
      setMsg({ type: 'success', text: "Justificatif déposé avec succès. Il sera examiné par l'administration sous 72 h." });
    } catch (err: any) {
      setMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors du dépôt du justificatif." });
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
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Relevé d'Assiduité & Justificatifs</h1>
        <p className="text-xs text-slate-500 mt-1">
          Règle R13 : Données d'assiduité strictement confidentielles · Dépôt des pièces sous 72 h (PDF / JPG / PNG max 5 Mo)
        </p>
      </div>

      {msg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          msg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-primary-600" />
            <h2 className="text-sm font-bold text-slate-900">Historique des séances et absences</h2>
          </div>
          <span className="text-xs font-semibold text-slate-400">{attendances.length} séance{attendances.length > 1 ? 's' : ''} enregistrée{attendances.length > 1 ? 's' : ''}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Module / Cours</th>
                <th className="py-3.5 px-4">Date de la séance</th>
                <th className="py-3.5 px-4">Statut</th>
                <th className="py-3.5 px-4">Justificatif</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {attendances.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Aucun relevé d'absence enregistré. Félicitations pour votre assiduité !
                  </td>
                </tr>
              ) : (
                attendances.map((att) => (
                  <tr key={att.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{att.course_name}</td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(att.session_date).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="py-3.5 px-4">
                      {att.status === 'absent' && (
                        <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Absent non justifié
                        </span>
                      )}
                      {att.status === 'justified' && (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Absence Justifiée
                        </span>
                      )}
                      {att.status === 'present' && (
                        <span className="bg-slate-100 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          Présent
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {att.justification_status === 'pending' && (
                        <span className="text-amber-600 font-medium">⏳ En attente validation</span>
                      )}
                      {att.justification_status === 'approved' && (
                        <span className="text-emerald-600 font-medium">✓ Justificatif validé</span>
                      )}
                      {att.justification_status === 'none' && (
                        <span className="text-slate-400">Aucun justificatif</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {att.status === 'absent' && att.justification_status === 'none' && (
                        <button
                          onClick={() => setSelectedAttId(att.id)}
                          className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                        >
                          Déposer justificatif
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Modal */}
      {selectedAttId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-100">
            <h3 className="text-base font-bold text-slate-900 mb-3">Dépôt de justificatif d'absence</h3>
            <p className="text-xs text-slate-500 mb-4">
              Téléversez un certificat médical ou document justificatif (PDF, JPG, PNG sous 72 h).
            </p>
            <form onSubmit={handleUploadJustif} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Motif de l'absence *</label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Ex: Certificat médical, motif familial impérieux"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pièce justificative (Max 5 Mo) *</label>
                <input
                  type="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100 cursor-pointer"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedAttId(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow transition disabled:opacity-50"
                >
                  {submitting ? 'Envoi...' : 'Transmettre à l’administration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
