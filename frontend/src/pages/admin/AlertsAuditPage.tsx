import React, { useState, useEffect } from 'react';
import { adminApi } from '../../services/api';
import { Alert, AuditLog } from '../../types';
import { ShieldAlert, CheckCircle2, History, AlertTriangle, Clock, User } from 'lucide-react';

export const AlertsAuditPage: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'alerts' | 'audit'>('alerts');

  const loadData = async () => {
    try {
      const [aRes, lRes] = await Promise.all([
        adminApi.getAlerts(),
        adminApi.getAuditLogs(),
      ]);
      setAlerts(aRes.data);
      setLogs(lRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleResolveAlert = async (id: number) => {
    try {
      await adminApi.resolveAlert(id);
      setAlerts(alerts.map(a => a.id === id ? { ...a, status: 'resolved' } : a));
    } catch (e) {
      console.error(e);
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
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Alertes & Journal d'Audit Légal</h1>
          <p className="text-xs text-slate-500 mt-1">
            Règles R10 & R12 : Détection des anomalies, doublons thématiques et traçabilité inviolable des décisions
          </p>
        </div>

        <div className="bg-slate-100 p-1 rounded-2xl flex space-x-1 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'alerts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
            <span>Alertes du Système ({alerts.filter(a => a.status === 'pending').length})</span>
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'audit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5 text-primary-600" />
            <span>Journal d'Activité (Audit Trail)</span>
          </button>
        </div>
      </div>

      {activeTab === 'alerts' ? (
        <div className="space-y-3">
          {alerts.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-400 text-xs">
              Aucune alerte de conflit ou de similarité détectée.
            </div>
          ) : (
            alerts.map((al) => (
              <div
                key={al.id}
                className={`p-5 rounded-3xl border transition space-y-2 ${
                  al.status === 'pending'
                    ? 'bg-amber-50/40 border-amber-300'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 border border-amber-200">
                      {al.type}
                    </span>
                    <span className="text-xs text-slate-400">{new Date(al.created_at).toLocaleString('fr-FR')}</span>
                  </div>
                  {al.status === 'pending' ? (
                    <button
                      onClick={() => handleResolveAlert(al.id)}
                      className="px-3 py-1 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-semibold shadow-sm transition"
                    >
                      Marquer comme traitée
                    </button>
                  ) : (
                    <span className="text-emerald-700 text-xs font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Traitée
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 font-medium leading-relaxed">{al.details}</p>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Registre d'Horodatage et Traçabilité (R12)</h2>
            <span className="text-xs text-slate-400">{logs.length} événements enregistrés</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Horodatage (UTC)</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Cible</th>
                  <th className="py-3 px-4">Auteur (ID)</th>
                  <th className="py-3 px-4">Détails de l'opération</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-mono text-[11px]">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Aucun événement d'audit enregistré pour le moment.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('fr-FR')}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-primary-700">
                        {log.action}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {log.target_type} #{log.target_id || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500">
                        User #{log.user_id || 'System'}
                      </td>
                      <td className="py-2.5 px-4 text-slate-800 font-sans text-xs">
                        {log.details || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
