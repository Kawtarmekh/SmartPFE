/**
 * Page étudiante de visite 3D de l'amphithéâtre.
 * Reste verrouillée tant qu'aucune soutenance n'est planifiée pour le groupe ; dès confirmation,
 * affiche la date, la salle, le jury et la visite interactive Three.js.
 */
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ThreeAmphitheater } from '../../components/ThreeAmphitheater';
import { defensesApi, projectsApi } from '../../services/api';
import { DefenseSession, Project } from '../../types';
import { Box, Sparkles, Info, Lock, Calendar, MapPin, Users, Award, ArrowRight, ShieldCheck } from 'lucide-react';

export const Room3DPage: React.FC = () => {
  const [defense, setDefense] = useState<DefenseSession | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [dRes, pRes] = await Promise.allSettled([
          defensesApi.getMyDefense(),
          projectsApi.getMyProject()
        ]);
        if (dRes.status === 'fulfilled' && dRes.value.data) {
          setDefense(dRes.value.data);
        }
        if (pRes.status === 'fulfilled' && pRes.value.data) {
          setProject(pRes.value.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-10 h-10 border-4 border-royal-600 border-t-transparent rounded-full animate-spin" />
        <span className="text-xs font-bold text-slate-500">Vérification de l'affectation de votre soutenance...</span>
      </div>
    );
  }

  // Règle Métier : L'étudiant ne peut pas voir la salle 3D sans soutenance officiellement affectée
  const hasScheduledDefense = defense && defense.date && defense.room && defense.status !== 'cancelled';

  if (!hasScheduledDefense) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight flex items-center gap-2">
            <Box className="w-6 h-6 text-royal-600" />
            <span>Jumeau Numérique 3D de l'Amphithéâtre</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Visualisation immersive WebGL de la salle de soutenance
          </p>
        </div>

        {/* Écran d'Accès Verrouillé */}
        <div className="bg-white rounded-3xl border border-cream-300 p-8 sm:p-12 text-center space-y-6 shadow-sm">
          <div className="w-20 h-20 rounded-3xl bg-coral-50 border border-coral-200 text-coral-500 mx-auto flex items-center justify-center shadow-lg shadow-coral-500/10">
            <Lock className="w-10 h-10" />
          </div>

          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-xl font-black text-navy-900">
              Accès 3D Verrouillé — Soutenance Non Planifiée
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
              Conformément au règlement universitaire SmartPFE, l'accès au jumeau numérique 3D de l'amphithéâtre est <strong>strictement réservé aux binômes dont le jour et la salle de soutenance ont été officiellement confirmés</strong>.
            </p>
          </div>

          {/* Workflow Étapes requises */}
          <div className="max-w-lg mx-auto bg-cream-50 p-5 rounded-2xl border border-cream-200 text-left space-y-3">
            <div className="text-xs font-bold text-navy-900 uppercase tracking-wide">
              Conditions pour débloquer la visite 3D :
            </div>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex items-start space-x-2.5">
                <span className="w-5 h-5 rounded-full bg-royal-100 text-royal-700 font-bold flex items-center justify-center shrink-0 text-[10px]">1</span>
                <span>Déposer et faire valider votre <strong>Mémoire Final</strong> (Jalon 3).</span>
              </div>
              <div className="flex items-start space-x-2.5">
                <span className="w-5 h-5 rounded-full bg-coral-100 text-coral-700 font-bold flex items-center justify-center shrink-0 text-[10px]">2</span>
                <span>Obtenir l'accord formel du <strong>Quitus de Soutenance</strong> par votre encadrant (Règle R7).</span>
              </div>
              <div className="flex items-start space-x-2.5">
                <span className="w-5 h-5 rounded-full bg-azure-100 text-azure-700 font-bold flex items-center justify-center shrink-0 text-[10px]">3</span>
                <span>Planification de la date et de la salle par la commission (Règle R8).</span>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <Link
              to="/student/deliverables"
              className="inline-flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-royal-600 to-azure-600 hover:from-royal-700 hover:to-azure-700 text-white rounded-xl text-xs font-bold shadow-lg shadow-royal-600/25 transition"
            >
              <span>Vérifier mes livrables & statut du Quitus</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Soutenance officiellement affectée : affichage complet de la salle 3D
  const roomName = defense?.room?.name || "Amphithéâtre Ibn Khaldoun";
  const roomBuilding = defense?.room?.building || "Bâtiment Principal";
  const projectTitle = project?.title || "SmartPFE — Système universitaire de gestion des PFE";
  const studentNames = project?.group?.members?.map(m => m.student.full_name).join(' · ') || "Kawtar Mekhfioui · Afaf Amghar · Imane Hassani";
  const defenseDate = defense ? `${defense.date} à ${defense.start_time} - ${defense.end_time}` : "";

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Bannière Officielle de la Soutenance Affectée */}
      <div className="bg-gradient-to-r from-navy-950 via-royal-900 to-navy-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-royal-500/20 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-coral-500/20 text-coral-300 text-xs font-bold border border-coral-500/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Soutenance Confirmée & Salle 3D Débloquée</span>
          </div>
          <span className="text-xs text-azure-300 font-mono">PV N° : {defense?.pv_number || `PV-2026-${defense?.id || '001'}`}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {/* Salle & Amphi */}
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-azure-500/20 text-azure-400 flex items-center justify-center shrink-0 border border-azure-400/30">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Lieu de Soutenance</div>
              <div className="text-base font-black text-white">{roomName}</div>
              <div className="text-xs text-azure-300">{roomBuilding} · Capacité : {defense?.room?.capacity || 120} places</div>
            </div>
          </div>

          {/* Date & Horaires */}
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-coral-500/20 text-coral-400 flex items-center justify-center shrink-0 border border-coral-400/30">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Jour & Heure de Passage</div>
              <div className="text-base font-black text-white">{defense.date}</div>
              <div className="text-xs text-coral-300 font-semibold">{defense.start_time} à {defense.end_time}</div>
            </div>
          </div>

          {/* Jury Tripartite (R11) */}
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-royal-500/20 text-royal-300 flex items-center justify-center shrink-0 border border-royal-400/30">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Jury Tripartite Officiel (R11)</div>
              <div className="text-xs text-white space-y-0.5 mt-0.5 font-medium">
                {defense.jury_members && defense.jury_members.length > 0 ? (
                  defense.jury_members.map((j) => (
                    <div key={j.id} className="truncate">
                      • {j.professor?.full_name} ({j.role})
                    </div>
                  ))
                ) : (
                  <div>Jury en cours d'attribution</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scène 3D Interactive WebGL */}
      <div className="bg-navy-950 p-3 sm:p-4 rounded-3xl border border-navy-800 shadow-2xl space-y-3">
        <div className="flex items-center justify-between px-2 text-xs text-slate-400">
          <div className="flex items-center space-x-2 text-azure-400 font-bold">
            <Box className="w-4 h-4" />
            <span>Jumeau Numérique 3D · {roomName}</span>
          </div>
          <span className="hidden sm:inline text-[11px]">Three.js WebGL · Clic gauche pour orbiter · Molette pour zoomer</span>
        </div>

        <ThreeAmphitheater
          roomName={roomName}
          projectTitle={projectTitle}
          studentNames={studentNames}
          defenseDate={defenseDate}
        />
      </div>

      {/* Cartes d'Instructions Pédagogiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 bg-white rounded-2xl border border-cream-300 text-xs space-y-1.5 shadow-sm">
          <div className="font-bold text-navy-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-azure-500" />
            <span>Écran Virtuel Dynamique</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            L'écran géant en fond d'amphithéâtre projette en temps réel le titre officiel de votre PFE et la liste des membres de votre groupe.
          </p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-cream-300 text-xs space-y-1.5 shadow-sm">
          <div className="font-bold text-navy-900 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-coral-500" />
            <span>Pupitre & Disposition du Jury</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Repérez votre pupitre orateur face à la table officielle du jury tripartite (Président au centre, Rapporteur et Encadrant).
          </p>
        </div>

        <div className="p-5 bg-white rounded-2xl border border-cream-300 text-xs space-y-1.5 shadow-sm">
          <div className="font-bold text-navy-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-royal-600" />
            <span>Matériel & Équipements</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Vidéoprojecteur HD, système de visioconférence et connectique HDMI / USB-C vérifiés et réservés pour votre créneau.
          </p>
        </div>
      </div>
    </div>
  );
};
