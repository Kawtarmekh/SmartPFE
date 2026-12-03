import React, { useState, useEffect } from 'react';
import { usersApi } from '../../services/api';
import { User } from '../../types';
import { UserCheck, Check, X, Shield, Mail, GraduationCap, BookOpen } from 'lucide-react';

export const PendingAccountsPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchPending = async () => {
    try {
      const res = await usersApi.getPending();
      setUsers(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleUpdate = async (id: number, status: 'active' | 'disabled') => {
    try {
      await usersApi.updateStatus(id, status);
      setUsers(users.filter(u => u.id !== id));
      setStatusMsg({
        type: 'success',
        text: status === 'active' ? "Compte validé et activé avec succès." : "Compte rejeté/désactivé."
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: "Erreur lors de la mise à jour du statut." });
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
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Validation des Comptes en Attente</h1>
        <p className="text-xs text-slate-500 mt-1">
          Phase 1 : Vérification de l'identité universitaire des étudiants et professeurs avant ouverture des accès
        </p>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <UserCheck className="w-4 h-4 text-primary-600" />
            <h2 className="text-sm font-bold text-slate-900">Demandes d'inscription en attente</h2>
          </div>
          <span className="text-xs font-semibold text-slate-400 bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-200">
            {users.length} en attente
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Utilisateur</th>
                <th className="py-3 px-4">Rôle</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Filière / Département</th>
                <th className="py-3 px-4">CNE / Grade</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Aucun compte en attente de validation.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 font-bold text-slate-900">{u.full_name}</td>
                    <td className="py-3 px-4">
                      {u.role === 'student' ? (
                        <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 w-fit">
                          <GraduationCap className="w-3 h-3" /> Étudiant
                        </span>
                      ) : (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 w-fit">
                          <BookOpen className="w-3 h-3" /> Enseignant
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-500">{u.email}</td>
                    <td className="py-3 px-4">{u.filiere || u.department || '—'}</td>
                    <td className="py-3 px-4 font-mono">{u.cne || u.grade || '—'}</td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      <button
                        onClick={() => handleUpdate(u.id, 'active')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                      >
                        Activer
                      </button>
                      <button
                        onClick={() => handleUpdate(u.id, 'disabled')}
                        className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-semibold transition"
                      >
                        Refuser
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
  );
};
