import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, FolderGit2, FileText, CheckSquare,
  Calendar, Box, Clock, UserCheck, ShieldAlert, DoorOpen, Award,
  Sparkles, Layers
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  if (!user) return null;

  const studentLinks = [
    { to: '/student', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/student/group', label: 'Mon Groupe', icon: Users },
    { to: '/student/project', label: 'Mon Projet & Messages', icon: FolderGit2 },
    { to: '/student/deliverables', label: 'Livrables (3 jalons)', icon: FileText },
    { to: '/student/tasks', label: 'Tâches Kanban', icon: CheckSquare },
    { to: '/student/defense', label: 'Ma Soutenance', icon: Calendar },
    { to: '/student/room-3d', label: 'Salle 3D (Soutenance)', icon: Box },
    { to: '/student/attendances', label: 'Mes Absences & Justifs', icon: Clock },
  ];

  const supervisorLinks = [
    { to: '/supervisor', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/supervisor/groups', label: 'Mes Groupes & Suivi', icon: Users },
    { to: '/supervisor/proposals', label: 'Sujets & Similarités (R10)', icon: Layers },
    { to: '/supervisor/deliverables', label: 'Livrables & Quitus', icon: FileText },
    { to: '/supervisor/student-evaluations', label: 'Notation & Évaluation PFE', icon: Award },
    { to: '/supervisor/attendances', label: 'Assiduité & Absences', icon: Clock },
    { to: '/supervisor/defenses', label: 'Soutenances & Jurys', icon: Calendar },
    { to: '/supervisor/room-requests', label: 'Demandes de salles', icon: DoorOpen },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard },
    { to: '/admin/pending-accounts', label: 'Comptes en attente', icon: UserCheck },
    { to: '/admin/groups', label: 'Groupes & Affectations', icon: Users },
    { to: '/admin/schedule', label: 'Planification Soutenances', icon: Calendar },
    { to: '/admin/rooms', label: 'Gestion des Salles', icon: DoorOpen },
    { to: '/admin/alerts-audit', label: 'Alertes & Audit Légal', icon: ShieldAlert },
  ];

  let links = studentLinks;
  if (user.role === 'supervisor') links = supervisorLinks;
  if (user.role === 'admin') links = adminLinks;

  return (
    <aside className="w-64 bg-navy-950 text-slate-300 min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between border-r border-navy-800 shrink-0">
      <div className="space-y-1.5">
        <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
          <span>Espace {user.role === 'student' ? 'Étudiant' : user.role === 'supervisor' ? 'Encadrant' : 'Administration'}</span>
          <span className="w-2 h-2 rounded-full bg-coral-500" />
        </div>

        {links.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/student' || item.to === '/supervisor' || item.to === '/admin'}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                  isActive
                    ? 'bg-gradient-to-r from-royal-600 to-azure-600 text-white shadow-lg shadow-royal-600/30'
                    : 'text-slate-300 hover:text-white hover:bg-navy-900/90'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0 text-azure-400" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>

      {/* University Footer Note */}
      <div className="p-3.5 bg-navy-900/80 rounded-2xl border border-navy-800 text-[11px] text-slate-400 space-y-1.5">
        <div className="flex items-center space-x-1.5 text-cream-100 font-bold">
          <Sparkles className="w-3.5 h-3.5 text-coral-400" />
          <span>SmartPFE</span>
        </div>
        <p className="text-[10px] text-slate-400 leading-snug">
          Plateforme d'excellence universitaire · Zéro conflit horaire
        </p>
      </div>
    </aside>
  );
};
