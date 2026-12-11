import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { groupsApi, projectsApi, defensesApi } from '../../services/api';
import { StudentGroup, Project, DefenseSession } from '../../types';
import {
  FolderGit2, Calendar, FileText, CheckCircle2, AlertCircle, Clock,
  ArrowRight, Award, Box, Users, MessageSquare, Sparkles, Lock, MapPin
} from 'lucide-react';
import { UnassignedStudentPortal } from '../../components/UnassignedStudentPortal';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [group, setGroup] = useState<StudentGroup | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [defense, setDefense] = useState<DefenseSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [grpRes, projRes, defRes] = await Promise.allSettled([
          groupsApi.getMyGroup(),
          projectsApi.getMyProject(),
          defensesApi.getMyDefense()
        ]);
        if (grpRes.status === 'fulfilled') setGroup(grpRes.value.data);
        if (projRes.status === 'fulfilled') setProject(projRes.value.data);
        if (defRes.status === 'fulfilled') setDefense(defRes.value.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-10 h-10 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-slate-500">Chargement de votre espace étudiant...</span>
      </div>
    );
  }

  // Phase 1: Étudiant sans groupe
  if (!group) {
    return <UnassignedStudentPortal />;
  }

  const supervisor = group.assignments?.find(a => a.status === 'active')?.supervisor;
  const hasScheduledDefense = defense && defense.date && defense.room && defense.status !== 'cancelled';

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Welcome Banner - Thème Navy, 2 Bleus, Cream, Coral */}
      <div className="bg-gradient-to-r from-navy-950 via-royal-900 to-navy-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-royal-500/20">
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-azure-500/20 border border-azure-400/30 text-azure-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-coral-400" />
            <span>{group.level || user?.level || 'Licence'} · Filière {group.filiere} · {group.academic_year}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Bonjour, {user?.full_name} !
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {project
              ? `Projet officiel : "${project.title}"`
              : 'Votre groupe est constitué. Échangez avec votre encadrant pour cadrer votre proposition de sujet.'}
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Mon Groupe */}
        <div className="bg-white p-5 rounded-2xl border border-cream-300 shadow-sm space-y-2 hover:border-royal-400 transition">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Mon Groupe</span>
            <Users className="w-4 h-4 text-royal-600" />
          </div>
          <div className="text-base font-extrabold text-navy-900">{group.name}</div>
          <div className="text-xs text-slate-500">
            {group.members.length} étudiant{group.members.length > 1 ? 's' : ''} membre{group.members.length > 1 ? 's' : ''}
          </div>
        </div>

        {/* Encadrant */}
        <div className="bg-white p-5 rounded-2xl border border-cream-300 shadow-sm space-y-2 hover:border-azure-400 transition">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Encadrant Officiel</span>
            <span className="w-2 h-2 rounded-full bg-azure-500" />
          </div>
          <div className="text-base font-extrabold text-navy-900 truncate">
            {supervisor ? `Pr. ${supervisor.full_name}` : 'En cours d\'affectation'}
          </div>
          <div className="text-xs text-slate-500">
            {supervisor?.department || group.filiere}
          </div>
        </div>

        {/* Quitus Statut (R7) */}
        <div className="bg-white p-5 rounded-2xl border border-cream-300 shadow-sm space-y-2 hover:border-coral-400 transition">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Statut Quitus (R7)</span>
            <Award className="w-4 h-4 text-coral-500" />
          </div>
          <div className="text-base font-extrabold">
            {project?.quitus_granted ? (
              <span className="text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Quitus Accordé
              </span>
            ) : (
              <span className="text-coral-600 flex items-center gap-1">
                <Clock className="w-4 h-4" /> En attente
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            {project?.quitus_granted ? 'Autorisé pour la soutenance' : 'Verrou obligatoire avant jury'}
          </div>
        </div>

        {/* Soutenance Date & Salle */}
        <div className="bg-white p-5 rounded-2xl border border-cream-300 shadow-sm space-y-2 hover:border-royal-400 transition">
          <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
            <span>Date de Soutenance</span>
            <Calendar className="w-4 h-4 text-royal-600" />
          </div>
          <div className="text-base font-extrabold text-navy-900">
            {hasScheduledDefense ? defense?.date : 'Non planifiée'}
          </div>
          <div className="text-xs text-slate-500 truncate">
            {hasScheduledDefense ? `${defense?.room?.name || 'Amphi'} (${defense?.start_time})` : 'En attente de Quitus'}
          </div>
        </div>
      </div>

      {/* Focus Box : Note PFE Publiée */}
      {defense && defense.status === 'completed' && defense.grades_published && (
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 p-6 rounded-3xl border border-emerald-400/30 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
          <div className="space-y-1">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-bold border border-emerald-400/30">
              <Award className="w-3.5 h-3.5" />
              <span>Votre note de PFE est disponible</span>
            </div>
            <h2 className="text-xl font-black text-white">
              Note officielle : {defense.final_grade} / 20 — Mention {defense.mention}
            </h2>
            <p className="text-xs text-emerald-100">
              Consultez les commentaires de votre encadrant et du jury, et téléchargez votre PV officiel.
            </p>
          </div>
          <Link
            to="/student/defense"
            className="px-5 py-2.5 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-extrabold shadow transition flex items-center gap-1.5 shrink-0"
          >
            <span>Voir ma note & PV</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Focus Box : Salle 3D d'Amphithéâtre Conditionnée */}
      {hasScheduledDefense ? (
        <div className="bg-gradient-to-r from-navy-900 via-royal-950 to-navy-900 p-6 rounded-3xl border border-azure-400/30 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1.5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Soutenance Officiellement Programmée</span>
            </div>
            <h2 className="text-xl font-black text-white">
              Votre salle : {defense?.room?.name || 'Amphithéâtre'} le {defense?.date} à {defense?.start_time}
            </h2>
            <p className="text-xs text-slate-300">
              Votre jumeau numérique 3D est débloqué ! Répétez votre passage et visualisez l'agencement exact de la salle.
            </p>
          </div>

          <Link
            to="/student/room-3d"
            className="px-6 py-3 bg-gradient-to-r from-coral-500 to-coral-600 hover:from-coral-600 hover:to-coral-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-coral-500/25 transition flex items-center space-x-2 shrink-0"
          >
            <Box className="w-4 h-4" />
            <span>Visiter ma Salle 3D</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="bg-cream-50 p-6 rounded-3xl border border-cream-300 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-2xl bg-coral-100 text-coral-600 flex items-center justify-center shrink-0 border border-coral-200">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-navy-900">Salle 3D actuellement verrouillée</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                La visite 3D de l'amphithéâtre sera accessible dès que votre encadrant aura accordé le Quitus (R7) et que l'administration aura planifié votre date de passage.
              </p>
            </div>
          </div>

          <Link
            to="/student/deliverables"
            className="text-xs font-bold text-royal-600 hover:underline flex items-center gap-1 shrink-0"
          >
            <span>Consulter mes livrables</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Raccourcis Rapides vers les Modules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/student/tasks"
          className="p-5 bg-white rounded-2xl border border-cream-300 hover:border-royal-400 shadow-sm transition space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-royal-600 uppercase">Backlog Projet</span>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
          </div>
          <div className="text-base font-extrabold text-navy-900">Tableau Kanban</div>
          <p className="text-xs text-slate-500">Gérez vos sprints hebdomadaires et l'avancement des tâches.</p>
        </Link>

        <Link
          to="/student/deliverables"
          className="p-5 bg-white rounded-2xl border border-cream-300 hover:border-azure-400 shadow-sm transition space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-azure-600 uppercase">3 Jalons Cadrés</span>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
          </div>
          <div className="text-base font-extrabold text-navy-900">Livrables & Mémoire</div>
          <p className="text-xs text-slate-500">Déposez le CDCF, le rapport intermédiaire et la thèse finale.</p>
        </Link>

        <Link
          to="/student/attendances"
          className="p-5 bg-white rounded-2xl border border-cream-300 hover:border-coral-400 shadow-sm transition space-y-2 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-coral-600 uppercase">Assiduité & Réunions</span>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
          </div>
          <div className="text-base font-extrabold text-navy-900">Présences & Justificatifs</div>
          <p className="text-xs text-slate-500">Suivi confidentiel de l'émargement et dépôt de justificatifs.</p>
        </Link>
      </div>
    </div>
  );
};
