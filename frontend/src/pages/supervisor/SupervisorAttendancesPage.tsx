import React, { useState, useEffect } from 'react';
import { attendancesApi, groupsApi } from '../../services/api';
import { StudentGroup } from '../../types';
import { Clock, AlertTriangle, CheckCircle2, XCircle, Plus, Search, ShieldCheck } from 'lucide-react';

export const SupervisorAttendancesPage: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGroup, setFilterGroup] = useState<string>('ALL');
  const [searchStudent, setSearchStudent] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Quick mark attendance form
  const [markStudentId, setMarkStudentId] = useState<string>('');
  const [markStatus, setMarkStatus] = useState<'present' | 'absent'>('present');
  const [markCourse, setMarkCourse] = useState("Réunion d'encadrement PFE");

  const loadData = async () => {
    try {
      const [attRes, grpRes] = await Promise.all([
        attendancesApi.getSupervisorAll(),
        groupsApi.getMySupervisedGroups(),
      ]);
      setRecords(attRes.data || []);
      setGroups(grpRes.data || []);
      if (grpRes.data?.length > 0 && grpRes.data[0].members?.length > 0 && !markStudentId) {
        setMarkStudentId(String(grpRes.data[0].members[0].student_id));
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

  const handleMarkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!markStudentId) return;
    setStatusMsg(null);
    try {
      await attendancesApi.markAttendance({
        student_id: Number(markStudentId),
        course_name: markCourse,
        status: markStatus,
      });
      setStatusMsg({ type: 'success', text: "Pointage d'assiduité enregistré avec succès." });
      loadData();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors du pointage." });
    }
  };

  const handleReviewJustification = async (attId: number, decision: 'approved' | 'rejected') => {
    setStatusMsg(null);
    try {
      await attendancesApi.reviewJustification(attId, decision);
      setStatusMsg({
        type: 'success',
        text: decision === 'approved' ? "Justificatif accepté (absence justifiée)." : "Justificatif refusé.",
      });
      loadData();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors du traitement." });
    }
  };

  // Compute absenteeism alerts (>= 3 unexcused absences) per student
  const unexcusedByStudent: Record<number, { name: string; group: string; count: number }> = {};
  records.forEach((r) => {
    if (r.status === 'absent') {
      if (!unexcusedByStudent[r.student_id]) {
        unexcusedByStudent[r.student_id] = { name: r.student_name, group: r.group_name, count: 0 };
      }
      unexcusedByStudent[r.student_id].count += 1;
    }
  });
  const criticalAlerts = Object.entries(unexcusedByStudent).filter(([, info]) => info.count >= 3);
  const pendingJustifications = records.filter((r) => r.justification_status === 'pending');

  const filteredRecords = records.filter((r) => {
    const matchGroup = filterGroup === 'ALL' || String(r.group_id) === filterGroup;
    const matchName =
      !searchStudent.trim() ||
      r.student_name.toLowerCase().includes(searchStudent.toLowerCase()) ||
      (r.student_cne || '').toLowerCase().includes(searchStudent.toLowerCase());
    return matchGroup && matchName;
  });

  if (loading) {
    return (
      <div className="p-12 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-navy-950 via-royal-900 to-navy-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-royal-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-coral-500/20 text-coral-300 text-xs font-bold border border-coral-500/30">
            <Clock className="w-3.5 h-3.5" />
            <span>Suivi Confidentiel de l'Assiduité & Absentéisme (R13)</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Gestion des Présences & Justificatifs
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Pointez les réunions d'encadrement, examinez les justificatifs médicaux et détectez les seuils d'absentéisme.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="bg-navy-900/90 px-4 py-3 rounded-2xl border border-navy-700 text-center">
            <div className="text-2xl font-black text-coral-400">{criticalAlerts.length}</div>
            <div className="text-[10px] text-slate-300">Alertes ≥ 3 absences</div>
          </div>
          <div className="bg-navy-900/90 px-4 py-3 rounded-2xl border border-navy-700 text-center">
            <div className="text-2xl font-black text-azure-400">{pendingJustifications.length}</div>
            <div className="text-[10px] text-slate-300">Justificatifs à valider</div>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-coral-50 text-coral-700 border border-coral-200'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Alertes Absentéisme Critique */}
      {criticalAlerts.length > 0 && (
        <div className="bg-coral-50 border border-coral-300 p-5 rounded-3xl space-y-2">
          <div className="flex items-center gap-2 text-coral-800 font-extrabold text-sm">
            <AlertTriangle className="w-5 h-5 text-coral-600" />
            <span>Alertes d'Absentéisme Critique (≥ 3 absences non justifiées)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {criticalAlerts.map(([sid, info]) => (
              <div key={sid} className="bg-white p-3.5 rounded-2xl border border-coral-200 flex items-center justify-between text-xs">
                <div>
                  <div className="font-extrabold text-navy-900">{info.name}</div>
                  <div className="text-[11px] text-slate-500">{info.group}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-coral-100 text-coral-800 font-black">
                  {info.count} absences
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Justificatifs en attente de validation */}
      {pendingJustifications.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-5 rounded-3xl space-y-3">
          <h2 className="text-sm font-extrabold text-amber-900">Justificatifs d'absence soumis par vos étudiants</h2>
          <div className="space-y-2.5">
            {pendingJustifications.map((att) => (
              <div key={att.id} className="bg-white p-4 rounded-2xl border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <div className="font-extrabold text-navy-900">
                    {att.student_name} <span className="text-slate-400 font-normal">({att.group_name})</span>
                  </div>
                  <div className="text-slate-500">
                    Séance : <strong>{att.course_name}</strong> · {new Date(att.session_date).toLocaleDateString('fr-FR')}
                  </div>
                  <p className="text-amber-800 italic">Motif : "{att.justification_reason}"</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleReviewJustification(att.id, 'approved')}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Accepter</span>
                  </button>
                  <button
                    onClick={() => handleReviewJustification(att.id, 'rejected')}
                    className="px-3.5 py-2 bg-coral-600 hover:bg-coral-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Refuser</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Formulaire de Pointage Rapide */}
      <form onSubmit={handleMarkSubmit} className="bg-white p-5 rounded-3xl border border-cream-300 shadow-sm space-y-3">
        <div className="text-xs font-extrabold text-navy-900 uppercase tracking-wide flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-royal-600" />
          <span>Nouveau Pointage d'Assiduité</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Étudiant *</label>
            <select
              value={markStudentId}
              onChange={(e) => setMarkStudentId(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl bg-white"
            >
              {groups.map((g) => (
                <optgroup key={g.id} label={g.name}>
                  {g.members.map((m) => (
                    <option key={m.student_id} value={m.student_id}>
                      {m.student.full_name} ({m.student.cne || 'N/A'})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Séance / Réunion *</label>
            <input
              type="text"
              required
              value={markCourse}
              onChange={(e) => setMarkCourse(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Statut *</label>
            <select
              value={markStatus}
              onChange={(e) => setMarkStatus(e.target.value as any)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl bg-white"
            >
              <option value="present">Présent</option>
              <option value="absent">Absent</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full py-2.5 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold shadow transition"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </form>

      {/* Historique Filtrable */}
      <div className="bg-white rounded-3xl border border-cream-300 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-cream-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-extrabold text-navy-900">Historique des Pointages</h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <input
                type="text"
                value={searchStudent}
                onChange={(e) => setSearchStudent(e.target.value)}
                placeholder="Rechercher étudiant..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            </div>
            <select
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-xl bg-white"
            >
              <option value="ALL">Tous mes groupes</option>
              {groups.map((g) => (
                <option key={g.id} value={String(g.id)}>{g.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cream-50 text-navy-900 font-bold border-b border-cream-200">
              <tr>
                <th className="py-3 px-4">Étudiant</th>
                <th className="py-3 px-4">Groupe</th>
                <th className="py-3 px-4">Séance</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Statut</th>
                <th className="py-3 px-4">Justificatif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {filteredRecords.map((r) => (
                <tr key={r.id} className="hover:bg-cream-50/70">
                  <td className="py-3 px-4 font-bold text-navy-900">
                    {r.student_name}
                    <span className="ml-1.5 text-[10px] font-mono text-slate-400">{r.student_cne}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{r.group_name}</td>
                  <td className="py-3 px-4 text-slate-600">{r.course_name}</td>
                  <td className="py-3 px-4 text-slate-500">{new Date(r.session_date).toLocaleDateString('fr-FR')}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      r.status === 'present'
                        ? 'bg-emerald-100 text-emerald-800'
                        : r.status === 'justified'
                        ? 'bg-azure-100 text-azure-800'
                        : 'bg-coral-100 text-coral-800'
                    }`}>
                      {r.status === 'present' ? 'Présent' : r.status === 'justified' ? 'Absence Justifiée' : 'Absent'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-500">
                    {r.justification_status === 'pending' ? 'En attente de validation' : r.justification_reason || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
