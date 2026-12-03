import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap, CalendarCheck, ShieldCheck, ArrowRight,
  CheckCircle2, Sparkles, Users2, Award, BookOpen, Laptop,
  Mail, Phone, MapPin, Cookie, Info, Send, Layers
} from 'lucide-react';
import { Hero3DVisual } from '../../components/Hero3DVisual';
import { Workflow3DVisual } from '../../components/Workflow3DVisual';
import { SmartPfeLogo } from '../../components/SmartPfeLogo';
import { CookieBanner } from '../../components/CookieBanner';

export const LandingPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'students' | 'professors' | 'admin'>('students');
  const [forceCookieOpen, setForceCookieOpen] = useState(false);

  // Mini formulaire Contact
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactEmail.trim() || !contactMessage.trim()) return;
    setContactSent(true);
    setContactEmail('');
    setContactMessage('');
    setTimeout(() => setContactSent(false), 5000);
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col justify-between selection:bg-coral-500 selection:text-white">
      {/* 1. Hero Section avec Sphère 3D Interactive (Navy, 2 Bleus, Cream, Coral) */}
      <section className="relative overflow-hidden pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-royal-600/20 via-azure-500/10 to-transparent blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Texte d'Introduction */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-navy-900 border border-royal-500/30 text-azure-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-coral-400" />
                <span>Plateforme Universitaire Certifiée</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.12]">
                L'excellence dans la gestion des <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-azure-400 via-royal-400 to-coral-400">
                  PFE & Soutenances
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Fini les échanges dispersés, les doublons de sujets et les collisions de salles.
                <strong className="text-cream-100 font-semibold"> SmartPFE</strong> unifie l'ensemble du cycle de vie universitaire : du choix du sujet et suivi en 3 jalons jusqu'à la planification mathématique <span className="text-coral-400 font-bold">zéro-conflit</span> et l'édition certifiée des PV.
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                <Link
                  to="/register"
                  className="px-6 py-3.5 bg-gradient-to-r from-coral-500 to-coral-600 hover:from-coral-600 hover:to-coral-700 text-white font-bold rounded-2xl shadow-xl shadow-coral-500/20 transition transform hover:-translate-y-0.5 flex items-center space-x-2 text-sm"
                >
                  <span>Rejoindre la plateforme</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login"
                  className="px-6 py-3.5 bg-navy-900/90 hover:bg-navy-800 text-cream-100 hover:text-white font-semibold rounded-2xl border border-navy-700 transition text-sm flex items-center space-x-2"
                >
                  <Laptop className="w-4 h-4 text-azure-400" />
                  <span>Accéder à mon espace</span>
                </Link>
              </div>

              {/* Indicateurs clés */}
              <div className="pt-6 grid grid-cols-3 gap-4 border-t border-navy-800 text-left">
                <div>
                  <div className="text-2xl font-black text-white">100%</div>
                  <div className="text-xs text-slate-400">Zéro conflit horaire</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-azure-400">3 Jalons</div>
                  <div className="text-xs text-slate-400">Cadrage, Rapport & Mémoire</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-coral-400">Quitus R7</div>
                  <div className="text-xs text-slate-400">Verrou de soutenance</div>
                </div>
              </div>
            </div>

            {/* 1ère Scène 3D Interactive (Hero Core) */}
            <div className="lg:col-span-6 relative">
              <div className="relative rounded-3xl bg-gradient-to-b from-navy-900/60 to-navy-950/80 border border-royal-500/20 p-2 shadow-2xl shadow-navy-950/80">
                <Hero3DVisual />
                <div className="text-center pb-3 text-[11px] text-slate-400">
                  <span className="text-azure-400 font-semibold">Cœur Numérique 3D Interactif</span> · Déplacez votre curseur pour explorer la structure
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. À Quoi Sert SmartPFE (Le But & Valeur Ajoutée) */}
      <section id="presentation" className="py-20 bg-navy-900/60 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
            <h2 className="text-xs font-bold uppercase tracking-wider text-coral-400">
              À quoi sert SmartPFE ?
            </h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white">
              Une réponse concrète aux défis académiques
            </h3>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Dans les établissements d'enseignement supérieur, la coordination manuelle de centaines de projets de fin d'études engendre pertes de documents, doublons de sujets et chevauchements d'horaires. SmartPFE modernise l'ensemble du processus sans jamais remplacer la décision pédagogique humaine.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-navy-950/90 border border-navy-800 p-7 rounded-3xl space-y-4 hover:border-royal-500/50 transition duration-300 group">
              <div className="w-12 h-12 rounded-2xl bg-royal-600/20 text-azure-400 flex items-center justify-center group-hover:scale-110 transition">
                <Users2 className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white">Centralisation & Fini l'Éparpillement</h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Chaque groupe et son encadrant disposent d'un espace unifié regroupant messagerie privée, versions de code GitHub, tâches Kanban, assiduité et dépôts de rapports.
              </p>
            </div>

            <div className="bg-navy-950/90 border border-navy-800 p-7 rounded-3xl space-y-4 hover:border-coral-500/50 transition duration-300 group">
              <div className="w-12 h-12 rounded-2xl bg-coral-500/20 text-coral-400 flex items-center justify-center group-hover:scale-110 transition">
                <CalendarCheck className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white">Planification Zéro Conflit (R8, R9)</h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Un moteur d'optimisation sous contraintes génère le planning des soutenances en garantissant zéro double réservation de salle et zéro chevauchement d'enseignants.
              </p>
            </div>

            <div className="bg-navy-950/90 border border-navy-800 p-7 rounded-3xl space-y-4 hover:border-azure-400/50 transition duration-300 group">
              <div className="w-12 h-12 rounded-2xl bg-azure-500/20 text-azure-400 flex items-center justify-center group-hover:scale-110 transition">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-white">Décision Humaine Souveraine (R2, R7)</h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                L'encadrant valide souverainement le sujet (avec contrôle anti-doublon R10), suit l'assiduité et délivre le Quitus officiel avant toute programmation en jury.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Guide d'Utilisation & 2ème Animation 3D Interactive (Cycle de vie & Jalons) */}
      <section id="utilisation" className="py-20 bg-navy-950 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* 2ème Scène 3D Three.js : Gyroscope des 3 Jalons & Quitus */}
            <div className="lg:col-span-5 order-2 lg:order-1">
              <div className="rounded-3xl bg-gradient-to-b from-navy-900/70 to-navy-950 border border-azure-500/20 p-3 shadow-2xl">
                <Workflow3DVisual />
                <div className="text-center pb-2 text-[11px] text-slate-400">
                  <span className="text-coral-400 font-semibold">Modèle 3D du Cycle PFE</span> · 3 Jalons orbitant autour du Quitus
                </div>
              </div>
            </div>

            {/* Étapes d'Utilisation */}
            <div className="lg:col-span-7 order-1 lg:order-2 space-y-6">
              <div className="space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-azure-400">
                  Utilisation de l'Application
                </h2>
                <h3 className="text-3xl font-extrabold text-white">
                  Comment fonctionne SmartPFE étape par étape ?
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  De l'inscription jusqu'au procès-verbal de soutenance, chaque acteur suit un parcours structuré, traçable et sécurisé.
                </p>
              </div>

              <div className="space-y-3.5">
                {[
                  {
                    step: '01',
                    title: 'Inscription & Validation Administrative',
                    desc: "Créez votre compte (Étudiant avec votre filière ou 'Autre', ou Enseignant). L'administration active votre accès sécurisé.",
                    badge: 'bg-royal-600/20 text-royal-400 border-royal-500/30',
                  },
                  {
                    step: '02',
                    title: 'Constitution du Binôme & Cadrage du Sujet',
                    desc: "Le responsable forme les groupes et affecte un encadrant. Les sujets passent par l'analyse anti-doublon R10 avant validation par le professeur.",
                    badge: 'bg-azure-500/20 text-azure-300 border-azure-400/30',
                  },
                  {
                    step: '03',
                    title: 'Collaboration Continue : Messages, Versions & Assiduité',
                    desc: 'Les étudiants publient leurs versions de code, discutent dans la messagerie du groupe, complètent le Kanban et déposent les 3 jalons (CDCF, Rapport, Mémoire).',
                    badge: 'bg-coral-500/20 text-coral-300 border-coral-500/30',
                  },
                  {
                    step: '04',
                    title: 'Quitus, Planification 0-Conflit & Salle 3D',
                    desc: "Une fois le Quitus accordé (R7), le créneau de soutenance est planifié sans collision. L'étudiant découvre son amphi et sa salle en 3D pour le jour J.",
                    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="flex items-start space-x-4 p-4 rounded-2xl bg-navy-900/70 border border-navy-800 hover:border-royal-500/40 transition"
                  >
                    <div className={`px-3 py-1.5 rounded-xl border text-xs font-black shrink-0 ${item.badge}`}>
                      {item.step}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{item.title}</h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Bénéfices & Avantages par Rôle (Onglets Interactifs) */}
      <section id="benefices" className="py-20 bg-navy-900/40 border-t border-navy-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-coral-400">
              Des Avantages Clairs pour Chaque Utilisateur
            </h2>
            <h3 className="text-3xl font-extrabold text-white">
              Conçu pour l'ensemble du corps universitaire
            </h3>
          </div>

          <div className="flex justify-center mb-10">
            <div className="inline-flex p-1.5 rounded-2xl bg-navy-900 border border-navy-800 gap-2">
              <button
                onClick={() => setActiveTab('students')}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex items-center space-x-2 ${
                  activeTab === 'students'
                    ? 'bg-royal-600 text-white shadow-lg shadow-royal-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>Pour les Étudiants</span>
              </button>
              <button
                onClick={() => setActiveTab('professors')}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex items-center space-x-2 ${
                  activeTab === 'professors'
                    ? 'bg-coral-500 text-white shadow-lg shadow-coral-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Pour les Encadrants</span>
              </button>
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex items-center space-x-2 ${
                  activeTab === 'admin'
                    ? 'bg-azure-500 text-white shadow-lg shadow-azure-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Award className="w-4 h-4" />
                <span>Pour l'Administration & Jurys</span>
              </button>
            </div>
          </div>

          <div className="max-w-4xl mx-auto bg-navy-900/80 border border-navy-800 p-8 sm:p-10 rounded-3xl shadow-xl">
            {activeTab === 'students' && (
              <div className="space-y-6">
                <div className="flex items-center space-x-3 text-royal-400">
                  <GraduationCap className="w-6 h-6" />
                  <h4 className="text-xl font-bold text-white">Espace Dédié au Binôme Étudiant</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-300">
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-azure-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Tableau Kanban & Journal de Bord</strong>
                      Organisation fluide des tâches hebdomadaires et suivi d'avancement du projet.
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-azure-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Dépôt des 3 Livrables & Versions Git</strong>
                      Horodatage sécurisé du CDCF, du rapport intermédiaire, du mémoire final et des dépôts de code.
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-coral-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Visite 3D de l'Amphi (Jour J)</strong>
                      Dès l'affectation de votre date de soutenance, consultez le nom de l'amphithéâtre et explorez la salle en 3D.
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-azure-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Confidentialité R1 & R5</strong>
                      Votre groupe travaille dans un espace strictement isolé : aucun autre groupe ne voit vos fichiers.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'professors' && (
              <div className="space-y-6">
                <div className="flex items-center space-x-3 text-coral-400">
                  <BookOpen className="w-6 h-6" />
                  <h4 className="text-xl font-bold text-white">Espace Professeur Encadrant & Jury</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-300">
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-coral-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Espace par Groupe : Messages, Versions & Avancement</strong>
                      Échangez avec chaque groupe, consultez leurs dernières versions de code et leur progression Kanban.
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-coral-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Filtres Ciblés & Notation PFE</strong>
                      Filtrez par nom, filière ou code projet, consultez l'absentéisme et attribuez la note finale de PFE.
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-azure-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Contrôle Similarité (R10) & Quitus (R7)</strong>
                      Gestion des sujets partagés entre groupes avec différenciation, et attribution officielle du Quitus.
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-azure-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Pointage & Justificatifs d'Absentéisme (R13)</strong>
                      Suivi des absences aux réunions d'encadrement avec alertes automatiques et validation des justificatifs.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'admin' && (
              <div className="space-y-6">
                <div className="flex items-center space-x-3 text-azure-400">
                  <Award className="w-6 h-6" />
                  <h4 className="text-xl font-bold text-white">Coordination & Direction des Études</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-300">
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-azure-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Moteur d'Ordonnancement Automatique</strong>
                      Génération du calendrier global des soutenances sans collisions de professeurs ou de salles.
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-azure-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Génération Immédiate des PV et Convocations</strong>
                      Export en un clic des Procès-Verbaux officiels avec signatures et mentions calculées.
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-coral-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Jury Tripartite Respecté (R11)</strong>
                      Contrôle automatique de la présence d'un Président, d'un Rapporteur et de l'Encadrant.
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 p-3 bg-navy-950/60 rounded-2xl border border-navy-800/80">
                    <CheckCircle2 className="w-5 h-5 text-coral-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white block mb-0.5">Piste d'Audit Légal (R12)</strong>
                      Traçabilité horodatée immuable de chaque validation, note et décision administrative.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. Footer Institutionnel Complet : À propos (About), Contact & Cookies */}
      <footer id="about-contact" className="bg-navy-950 border-t border-navy-800 pt-16 pb-10 text-xs text-slate-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-navy-800">
            {/* Col 1: Logo & À propos (About) */}
            <div className="lg:col-span-4 space-y-4">
              <SmartPfeLogo variant="light" size="md" showTagline={true} />
              <div className="space-y-2 pt-1">
                <h4 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-azure-400" />
                  <span>À propos (About)</span>
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  SmartPFE est une plateforme universitaire dédiée au pilotage intégral des Projets de Fin d'Études : constitution des groupes, validation anti-doublon des sujets, suivi collaboratif en 3 jalons, gestion de l'absentéisme et planification sans conflit des soutenances.
                </p>
              </div>
              <div className="pt-1">
                <a
                  href="http://smartpfe.ma"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-navy-900 border border-royal-500/30 text-azure-400 hover:text-white hover:border-azure-400 transition font-mono text-[11px]"
                >
                  <span>Portail officiel : http://smartpfe.ma</span>
                </a>
              </div>
            </div>

            {/* Col 2: Navigation & Cookies */}
            <div className="lg:col-span-3 space-y-4">
              <h4 className="text-sm font-extrabold text-white">Informations & Conformité</h4>
              <ul className="space-y-2.5 text-slate-400">
                <li>
                  <a href="#presentation" className="hover:text-azure-400 transition">À quoi sert SmartPFE</a>
                </li>
                <li>
                  <a href="#utilisation" className="hover:text-azure-400 transition">Guide d'utilisation & Jalons</a>
                </li>
                <li>
                  <a href="#benefices" className="hover:text-azure-400 transition">Avantages par rôle</a>
                </li>
                <li>
                  <Link to="/login" className="hover:text-azure-400 transition">Connexion sécurisée (JWT)</Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-azure-400 transition">Inscription universitaire</Link>
                </li>
              </ul>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setForceCookieOpen(true)}
                  className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-cream-100 border border-navy-700 text-xs font-semibold transition"
                >
                  <Cookie className="w-4 h-4 text-coral-400" />
                  <span>Gérer mes préférences Cookies</span>
                </button>
              </div>
            </div>

            {/* Col 3: Coordonnées & Formulaire Contact */}
            <div className="lg:col-span-5 space-y-4">
              <h4 className="text-sm font-extrabold text-white">Contact & Assistance Universitaire</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-400">
                <div className="flex items-start space-x-2.5">
                  <MapPin className="w-4 h-4 text-coral-400 shrink-0 mt-0.5" />
                  <span>Campus Universitaire, Direction des Études & Coordination PFE</span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-azure-400 shrink-0" />
                    <a href="mailto:contact@smartpfe.ma" className="text-azure-300 hover:underline">
                      contact@smartpfe.ma
                    </a>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Phone className="w-4 h-4 text-azure-400 shrink-0" />
                    <span>+212 5 35 00 00 00 (Lun - Ven, 8h30 - 17h30)</span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleContactSubmit} className="bg-navy-900/70 p-4 rounded-2xl border border-navy-800 space-y-2.5">
                <div className="text-[11px] font-bold text-cream-200">Envoyer un message rapide au secrétariat PFE</div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="Votre email institutionnel..."
                    className="flex-1 px-3 py-2 text-xs bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Votre question ou demande..."
                    className="flex-1 px-3 py-2 text-xs bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-coral-500 hover:bg-coral-600 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Envoyer</span>
                  </button>
                </div>
                {contactSent && (
                  <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Votre message a bien été transmis au secrétariat pédagogique.</span>
                  </div>
                )}
              </form>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
            <div>© 2026 SmartPFE · Plateforme d'Excellence Universitaire. Tous droits réservés.</div>
            <div className="flex items-center space-x-4">
              <span>Conformité CNDP & RGPD</span>
              <span>·</span>
              <span>Règlement PFE R1–R13</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Bannière Cookies */}
      <CookieBanner forceOpen={forceCookieOpen} onClose={() => setForceCookieOpen(false)} />
    </div>
  );
};
