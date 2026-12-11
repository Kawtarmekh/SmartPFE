import React, { useState, useEffect } from 'react';
import { attendancesApi, groupsApi } from '../../services/api';
import { StudentGroup } from '../../types';
import { StudentDossierModal } from '../../components/StudentDossierModal';
import { Clock, AlertTriangle, CheckCircle2, Plus, Search, FileText, GraduationCap, Paperclip } from 'lucide-react';

export const SupervisorAttendancesPage: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterGroup, setFilterGroup] = useState<string>('ALL');
  const [searchStudent, setSearchStudent] = useState('');
  const [dossierStudentId, setDossierStudentId] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Quick mark attendance form
  const [markStudentId, setMarkStudentId] = useState<string>('');
  const [markStatus, setMarkStatus] = useState<'present' | 'absent' | 'late'>('present');
  const [markCourse, setMarkCourse] = useState("Réunion d'encadrement PFE");
  const [markWeek, setMarkWeek] = useState<string>('');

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
        week_number: markWeek ? Number(markWeek) : undefined,
      });
      setStatusMsg({ type: 'success', text: "Pointage d'assiduité enregistré avec succès." });
      loadData();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.detail || "Erreur lors du pointage." });
    }
  };

  const attachedJustifications = records.filter((r) => Boolean(r.justification_file));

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
            <span>Suivi Confidentiel des Séances & Justificatifs (R13)</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            Gestion des Présences & Consultation des Justificatifs
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            Pointez les séances hebdomadaires (Présent, Retard, Absent) et consultez directement les justificatifs déposés par vos étudiants ainsi que leur dossier académique.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="bg-navy-900/90 px-4 py-3 rounded-2xl border border-navy-700 text-center">
            <div className="text-2xl font-black text-azure-400">{records.length}</div>
            <div className="text-[10px] text-slate-300">Séances pointées</div>
          </div>
          <div className="bg-navy-900/90 px-4 py-3 rounded-2xl border border-navy-700 text-center">
            <div className="text-2xl font-black text-emerald-400">{attachedJustifications.length}</div>
            <div className="text-[10px] text-slate-300">Justificatifs joints</div>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-coral-50 text-coral-700 border border-coral-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Justificatifs joints par les étudiants (consultation directe) */}
      {attachedJustifications.length > 0 && (
        <div className="bg-azure-50 border border-azure-200 p-5 rounded-3xl space-y-3">
          <h2 className="text-sm font-extrabold text-navy-900 flex items-center gap-2">
            <Paperclip className="w-4 h-4 text-azure-600" />
            <span>Justificatifs d'absence déposés par vos étudiants</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {attachedJustifications.map((att) => (
              <div
                key={att.id}
                className="bg-white p-4 rounded-2xl border border-azure-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs">
                  <div className="font-extrabold text-navy-900">
                    {att.student_name} <span className="text-slate-400 font-normal">({att.group_name})</span>
                  </div>
                  <div className="text-slate-500">
                    Séance : <strong>{att.course_name}</strong> · {new Date(att.session_date).toLocaleDateString('fr-FR')}
                    {att.week_number ? ` · Semaine ${att.week_number}` : ''}
                  </div>
                  {att.justification_reason && (
                    <p className="text-slate-700 italic">Motif : "{att.justification_reason}"</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={attendancesApi.getJustificationUrl(att.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Voir pièce</span>
                  </a>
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
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Séance / Réunion *</label>
            <input
              type="text"
              required
              value={markCourse}
              onChange={(e) => setMarkCourse(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sem.</label>
            <input
              type="number"
              min={1}
              max={30}
              value={markWeek}
              onChange={(e) => setMarkWeek(e.target.value)}
              placeholder="S#"
              className="w-full px-2.5 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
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
              <option value="late">En retard</option>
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
                <th className="py-3 px-4 text-right">Dossier</th>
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
                  <td className="py-3 px-4 text-slate-600">
                    {r.course_name}
                    {r.week_number ? (
                      <span className="ml-1.5 text-[10px] font-bold text-royal-600">(S{r.week_number})</span>
                    ) : null}
                  </td>
                  <td className="py-3 px-4 text-slate-500">{new Date(r.session_date).toLocaleDateString('fr-FR')}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        r.status === 'present'
                          ? 'bg-emerald-100 text-emerald-800'
                          : r.status === 'late'
                          ? 'bg-amber-100 text-amber-800'
                          : r.status === 'justified'
                          ? 'bg-azure-100 text-azure-800'
                          : 'bg-coral-100 text-coral-800'
                      }`}
                    >
                      {r.status === 'present'
                        ? 'Présent'
                        : r.status === 'late'
                        ? 'En retard'
                        : r.status === 'justified'
                        ? 'Absence Justifiée'
                        : 'Absent'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-600">
                    {r.justification_file ? (
                      <a
                        href={attendancesApi.getJustificationUrl(r.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-royal-600 hover:underline font-semibold inline-flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{r.justification_reason || 'Pièce jointe'}</span>
                      </a>
                    ) : (
                      r.justification_reason || '—'
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => setDossierStudentId(r.student_id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-royal-50 hover:bg-royal-100 text-royal-700 rounded-lg text-[11px] font-bold"
                    >
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Dossier</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <StudentDossierModal studentId={dossierStudentId} onClose={() => setDossierStudentId(null)} />
    </div>
  );
};
