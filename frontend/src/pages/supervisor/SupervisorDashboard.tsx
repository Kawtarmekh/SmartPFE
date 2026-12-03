import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { groupsApi, defensesApi, attendancesApi } from '../../services/api';
import { StudentGroup, DefenseSession } from '../../types';
import {
  Users, FileText, Calendar, Award, ArrowRight, DoorOpen,
  Layers, Star, Sparkles, MessageSquare, Clock, AlertTriangle, CheckCircle2
} from 'lucide-react';

export const SupervisorDashboard: React.FC = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [defenses, setDefenses] = useState<DefenseSession[]>([]);
  const [pendingJustifsCount, setPendingJustifsCount] = useState(0);
  const [absenceAlertsCount, setAbsenceAlertsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const gRes = await groupsApi.getMySupervisedGroups();
        if (gRes.data && Array.isArray(gRes.data)) {
          setGroups(gRes.data);
        }
      } catch (err) {
        console.error('Erreur chargement groupes encadrés:', err);
      }

      try {
        const dRes = await defensesApi.getMyJurySessions();
        if (dRes.data && Array.isArray(dRes.data)) {
          setDefenses(dRes.data);
        }
      } catch (err) {
        console.error('Erreur chargement sessions de jurys:', err);
      }

      try {
        const aRes = await attendancesApi.getSupervisorAll();
        const records = aRes.data || [];
        setPendingJustifsCount(records.filter((r: any) => r.justification_status === 'pending').length);
        const absCounts: Record<number, number> = {};
        records.forEach((r: any) => {
          if (r.status === 'absent') {
            absCounts[r.student_id] = (absCounts[r.student_id] || 0) + 1;
          }
        });
        setAbsenceAlertsCount(Object.values(absCounts).filter((c) => c >= 3).length);
      } catch (err) {
        console.error('Erreur chargement assiduité:', err);
      }

      setLoading(false);
    };
    fetchData();
  }, [user?.id]);

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-10 h-10 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-slate-500">Chargement de votre espace enseignant...</span>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner - Palette Navy, 2 Bleus, Cream, Coral */}
      <div className="bg-gradient-to-r from-navy-950 via-royal-900 to-navy-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-royal-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-coral-500/20 text-coral-300 text-xs font-bold border border-coral-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Espace Professeur Encadrant & Jury</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Pr. {user?.full_name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            {user?.department} · {user?.grade || "Professeur Habilité"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/supervisor/student-evaluations"
            className="px-4 py-2.5 bg-gradient-to-r from-coral-500 to-coral-600 hover:from-coral-600 hover:to-coral-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-coral-500/20 transition flex items-center gap-1.5"
          >
            <Star className="w-4 h-4" />
            <span>Noter les Étudiants</span>
          </Link>
          <Link
            to="/supervisor/attendances"
            className="px-4 py-2.5 bg-navy-800 hover:bg-navy-700 text-white rounded-xl text-xs font-bold border border-navy-700 transition flex items-center gap-1.5"
          >
            <Clock className="w-4 h-4 text-coral-400" />
            <span>Assiduité ({pendingJustifsCount + absenceAlertsCount})</span>
          </Link>
          <Link
            to="/supervisor/room-requests"
            className="px-4 py-2.5 bg-navy-800 hover:bg-navy-700 text-white rounded-xl text-xs font-bold border border-navy-700 transition flex items-center gap-1.5"
          >
            <DoorOpen className="w-4 h-4 text-azure-400" />
            <span>Demander une salle</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-cream-300 shadow-sm space-y-2 hover:border-royal-400 transition">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Groupes Encadrés</span>
            <Users className="w-4 h-4 text-royal-600" />
          </div>
          <div className="text-3xl font-black text-navy-900">{groups.length}</div>
          <div className="text-[11px] text-slate-400">
            Capacité maximale : {user?.max_groups || 5} groupes (R4)
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-cream-300 shadow-sm space-y-2 hover:border-azure-400 transition">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Soutenances & Jurys</span>
            <Calendar className="w-4 h-4 text-azure-600" />
          </div>
          <div className="text-3xl font-black text-navy-900">{defenses.length}</div>
          <div className="text-[11px] text-slate-400">Président, Rapporteur ou Encadrant</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-cream-300 shadow-sm space-y-2 hover:border-coral-400 transition">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Alertes Absentéisme (R13)</span>
            <AlertTriangle className="w-4 h-4 text-coral-500" />
          </div>
          <div className="text-3xl font-black text-coral-600">{absenceAlertsCount}</div>
          <div className="text-[11px] text-slate-400">
            {pendingJustifsCount} justificatif(s) à examiner
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-cream-300 shadow-sm space-y-2 hover:border-royal-400 transition">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Rôle d'Affectation</span>
            <span className="w-2.5 h-2.5 rounded-full bg-coral-500" />
          </div>
          <div className="text-sm font-extrabold text-navy-900 truncate">
            {user?.can_assign_groups ? 'Responsable d’affectation' : 'Encadrant Universitaire'}
          </div>
          <div className="text-[11px] text-slate-400">Validation souveraine (R2)</div>
        </div>
      </div>

      {/* Accès Rapide : Module de Notation avec Filtres */}
      <div className="bg-gradient-to-r from-royal-50 via-azure-50 to-cream-50 p-6 rounded-3xl border border-royal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-royal-700 uppercase tracking-wide flex items-center gap-1.5">
            <Star className="w-4 h-4 text-coral-500" />
            <span>Évaluation PFE & Filtrage Rapide</span>
          </div>
          <h2 className="text-lg font-black text-navy-900">
            Filtrer un étudiant par Nom, Filière ou Code Projet & Saisir sa note
          </h2>
          <p className="text-xs text-slate-600">
            Consultez ses présences, ses absences injustifiées, ses livrables et enregistrez sa note finale d'encadrement continu.
          </p>
        </div>

        <Link
          to="/supervisor/student-evaluations"
          className="px-5 py-3 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold shadow-md shadow-royal-600/20 transition flex items-center gap-2 shrink-0"
        >
          <span>Ouvrir la grille de notation</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Liste des Groupes Encadrés avec accès direct à l'Espace du Groupe */}
      <div className="bg-white p-6 rounded-3xl border border-cream-300 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-navy-900">Mes Groupes sous Encadrement ({groups.length})</h2>
            <p className="text-xs text-slate-500">Entrez dans un groupe pour voir les messages, les dernières versions, l'avancement et noter les étudiants</p>
          </div>
          <Link to="/supervisor/groups" className="text-xs text-royal-600 hover:underline font-bold flex items-center gap-1">
            <span>Voir tous les groupes</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.length === 0 ? (
            <div className="col-span-2 py-10 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-2xl space-y-2">
              <Users className="w-8 h-8 mx-auto text-slate-300" />
              <p>Aucun groupe ne vous est actuellement affecté.</p>
            </div>
          ) : (
            groups.map((grp) => (
              <div key={grp.id} className="p-5 rounded-2xl bg-cream-50/70 border border-cream-300 space-y-3 hover:border-royal-400 transition flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-extrabold text-navy-900">{grp.name}</h3>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-azure-100 text-azure-800 font-bold">
                          PFE-2026-{String(grp.id).padStart(3, '0')}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">{grp.filiere} · {grp.academic_year}</div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-royal-100 text-royal-800 border border-royal-200 shrink-0">
                      {grp.members ? grp.members.length : 0} étudiants
                    </span>
                  </div>

                  {grp.project && (
                    <div className="p-3 rounded-xl bg-white border border-cream-200 text-xs space-y-1">
                      <div className="font-bold text-navy-900 line-clamp-1">{grp.project.title}</div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className={grp.project.quitus_granted ? 'text-emerald-700 font-bold flex items-center gap-1' : 'text-coral-600 font-semibold'}>
                          {grp.project.quitus_granted ? <><CheckCircle2 className="w-3.5 h-3.5" /> Quitus Accordé</> : 'Quitus en attente'}
                        </span>
                        {grp.project.shared_subject_group && (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full text-[10px] font-bold border border-amber-200">
                            Sujet partagé R10
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="font-semibold text-slate-700">Membres :</div>
                    {grp.members && grp.members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-[11px] text-slate-600">
                        <span>• {m.student?.full_name}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-400">{m.student?.cne || 'CNE N/A'}</span>
                          {m.supervisor_grade !== null && m.supervisor_grade !== undefined && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                              {m.supervisor_grade}/20
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-cream-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Link
                    to={`/supervisor/groups/${grp.id}`}
                    className="px-4 py-2 bg-royal-600 hover:bg-royal-700 text-white rounded-xl font-bold shadow-sm transition flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Entrer (Messages, Versions & Notes)</span>
                  </Link>
                  <div className="flex items-center gap-3">
                    <Link
                      to="/supervisor/proposals"
                      className="text-azure-700 hover:underline font-bold flex items-center gap-1"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Sujets</span>
                    </Link>
                    <Link
                      to="/supervisor/deliverables"
                      className="text-coral-600 hover:underline font-bold flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Quitus</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
