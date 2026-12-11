import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../services/api';
import { SmartPfeLogo } from '../../components/SmartPfeLogo';
import { GraduationCap, BookOpen, AlertCircle, CheckCircle, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [profileType, setProfileType] = useState<'student' | 'supervisor'>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rgpdAccepted, setRgpdAccepted] = useState(false);

  // Student fields
  const [cne, setCne] = useState('');
  const [filiere, setFiliere] = useState('Génie Informatique');
  const [customFiliere, setCustomFiliere] = useState('');
  const [level, setLevel] = useState('Licence');
  const [laboratory, setLaboratory] = useState('');
  const [thesisDirector, setThesisDirector] = useState('');

  // Supervisor fields
  const [department, setDepartment] = useState('Génie Informatique');
  const [grade, setGrade] = useState('Professeur Habilité (PH)');
  const [specialties, setSpecialties] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg("Les mots de passe ne correspondent pas.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Le mot de passe doit comporter au moins 6 caractères.");
      return;
    }
    if (!rgpdAccepted) {
      setErrorMsg("Vous devez accepter la politique de confidentialité universitaire (RGPD/CNDP).");
      return;
    }

    const effectiveFiliere = filiere === 'Autre' ? (customFiliere.trim() || 'Autre') : filiere;

    setLoading(true);

    try {
      if (profileType === 'student') {
        await authApi.registerStudent({
          email,
          password,
          full_name: fullName,
          cne,
          filiere: effectiveFiliere,
          level,
          laboratory: level === 'Doctorat' ? laboratory : undefined,
          thesis_director: level === 'Doctorat' ? thesisDirector : undefined,
        });
      } else {
        await authApi.registerSupervisor({
          email,
          password,
          full_name: fullName,
          department,
          grade,
          specialties
        });
      }
      setSuccessMsg("Votre demande d'inscription a été enregistrée avec succès ! Votre compte est actuellement 'En attente' de validation administrative par la direction des études.");
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.detail) {
        setErrorMsg(err.response.data.detail);
      } else {
        setErrorMsg("Erreur lors de l'inscription. Vérifiez les informations saisies.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden selection:bg-coral-500 selection:text-white">
      {/* Halo de fond */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-royal-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-lg w-full space-y-6 relative z-10">
        {/* Logo Header */}
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <SmartPfeLogo variant="light" size="lg" />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">Créer un Compte Universitaire</h2>
          <p className="text-xs text-slate-300">
            Rejoignez la plateforme SmartPFE selon votre profil académique
          </p>
        </div>

        {/* Profile Switcher */}
        <div className="bg-navy-900/90 border border-navy-800 p-1.5 rounded-2xl grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setProfileType('student')}
            className={`py-2.5 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-2 ${
              profileType === 'student'
                ? 'bg-gradient-to-r from-royal-600 to-azure-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Profil Étudiant</span>
          </button>
          <button
            type="button"
            onClick={() => setProfileType('supervisor')}
            className={`py-2.5 text-xs font-bold rounded-xl transition flex items-center justify-center space-x-2 ${
              profileType === 'supervisor'
                ? 'bg-gradient-to-r from-coral-500 to-coral-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Profil Enseignant</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-coral-500/10 border border-coral-500/30 text-coral-300 text-xs flex items-start space-x-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-coral-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg ? (
          <div className="bg-navy-900/90 p-8 rounded-3xl shadow-2xl border border-navy-800 text-center space-y-4">
            <div className="w-14 h-14 bg-azure-500/20 text-azure-400 rounded-2xl mx-auto flex items-center justify-center border border-azure-400/30">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white">Demande Enregistrée</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{successMsg}</p>
            <Link
              to="/login"
              className="inline-flex items-center space-x-2 px-6 py-2.5 bg-gradient-to-r from-coral-500 to-coral-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-coral-500/20 hover:from-coral-600 hover:to-coral-700 transition"
            >
              <span>Accéder à la page de connexion</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="bg-navy-900/90 p-7 sm:p-8 rounded-3xl shadow-2xl border border-navy-800">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-cream-200 mb-1">Nom et Prénom complet *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Kawtar Mekhfioui"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-cream-200 mb-1">Email institutionnel (@smartpfe.ma) *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="prenom.nom@smartpfe.ma"
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                />
              </div>

              {profileType === 'student' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-cream-200 mb-1">CNE / Code Apogée *</label>
                      <input
                        type="text"
                        required
                        value={cne}
                        onChange={(e) => setCne(e.target.value)}
                        placeholder="Ex: G13456789"
                        className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-cream-200 mb-1">Filière Académique *</label>
                      <select
                        value={filiere}
                        onChange={(e) => setFiliere(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                      >
                        <option value="Génie Informatique">Génie Informatique</option>
                        <option value="Réseaux & Télécoms">Réseaux & Télécoms</option>
                        <option value="Génie Industriel">Génie Industriel</option>
                        <option value="Génie Civil">Génie Civil</option>
                        <option value="Data Science & IA">Data Science & IA</option>
                        <option value="Autre">Autre (préciser)</option>
                      </select>
                    </div>
                  </div>

                  {/* Champ 'Autre' si sélectionné */}
                  {filiere === 'Autre' && (
                    <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                      <label className="block text-xs font-bold text-coral-400 mb-1">
                        Précisez l'intitulé de votre filière *
                      </label>
                      <input
                        type="text"
                        required
                        value={customFiliere}
                        onChange={(e) => setCustomFiliere(e.target.value)}
                        placeholder="Ex: Génie Électrique & Systèmes Embarqués"
                        className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-coral-500/50 text-white rounded-xl focus:ring-2 focus:ring-coral-500 focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-cream-200 mb-1">Niveau d'Études *</label>
                    <select
                      required
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                    >
                      <option value="Licence">Licence (PFE en binôme ou trinôme)</option>
                      <option value="Master">Master (PFE / Mémoire individuel)</option>
                      <option value="Doctorat">Doctorat (Thèse individuelle)</option>
                    </select>
                  </div>

                  {level === 'Doctorat' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-xs font-bold text-cream-200 mb-1">Laboratoire de recherche</label>
                        <input
                          type="text"
                          value={laboratory}
                          onChange={(e) => setLaboratory(e.target.value)}
                          placeholder="Ex: Laboratoire LRIT"
                          className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-cream-200 mb-1">Directeur de thèse</label>
                        <input
                          type="text"
                          value={thesisDirector}
                          onChange={(e) => setThesisDirector(e.target.value)}
                          placeholder="Ex: Pr. Nadia El Fassi"
                          className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-cream-200 mb-1">Département *</label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-coral-500 focus:outline-none"
                    >
                      <option value="Génie Informatique">Génie Informatique</option>
                      <option value="Réseaux & Télécommunications">Réseaux & Télécommunications</option>
                      <option value="Génie Industriel & Systèmes">Génie Industriel & Systèmes</option>
                      <option value="Informatique & Mathématiques">Informatique & Mathématiques</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-cream-200 mb-1">Grade Académique *</label>
                    <select
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-coral-500 focus:outline-none"
                    >
                      <option value="Professeur de l'Enseignement Supérieur (PES)">Professeur de l'Enseignement Supérieur (PES)</option>
                      <option value="Professeur Habilité (PH)">Professeur Habilité (PH)</option>
                      <option value="Professeur Assistant (PA)">Professeur Assistant (PA)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-cream-200 mb-1">Spécialités / Domaines de Recherche</label>
                    <input
                      type="text"
                      value={specialties}
                      onChange={(e) => setSpecialties(e.target.value)}
                      placeholder="Ex: Cloud, Sécurité, Intelligence Artificielle..."
                      className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-coral-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-cream-200 mb-1">Mot de passe *</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-cream-200 mb-1">Confirmer mot de passe *</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-navy-950 border border-navy-800 text-white rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* RGPD & CNDP */}
              <div className="flex items-start space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="rgpd"
                  checked={rgpdAccepted}
                  onChange={(e) => setRgpdAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-navy-700 bg-navy-950 text-coral-500 focus:ring-coral-500"
                />
                <label htmlFor="rgpd" className="text-[11px] text-slate-300 leading-snug">
                  J'accepte le traitement de mes données académiques conformément aux directives universitaires et aux normes CNDP / RGPD.
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-coral-500 to-coral-600 hover:from-coral-600 hover:to-coral-700 text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg shadow-coral-500/25 transition disabled:opacity-50"
              >
                {loading ? 'Enregistrement de la demande...' : "Soumettre ma demande d'inscription"}
              </button>
            </form>

            <div className="mt-6 text-center text-xs text-slate-400">
              Déjà un compte actif ?{' '}
              <Link to="/login" className="text-azure-400 font-bold hover:underline">
                Se connecter
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
