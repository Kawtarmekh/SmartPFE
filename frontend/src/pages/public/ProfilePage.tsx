import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileApi } from '../../services/api';
import { Camera, Trash2, Lock, LogOut, Save, CheckCircle2, AlertCircle, ShieldCheck, UserCog } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [filiere, setFiliere] = useState(user?.filiere || '');
  const [level, setLevel] = useState(user?.level || 'Licence');
  const [laboratory, setLaboratory] = useState(user?.laboratory || '');
  const [thesisDirector, setThesisDirector] = useState(user?.thesis_director || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [grade, setGrade] = useState(user?.grade || '');
  const [specialties, setSpecialties] = useState(user?.specialties || '');
  const [supervisedLevels, setSupervisedLevels] = useState<string[]>(
    (user?.supervised_levels || 'Licence,Master,Doctorat').split(',').map((s) => s.trim()).filter(Boolean)
  );

  // Password change
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!user) return null;

  const passwordStrength = (pwd: string) => {
    if (!pwd) return { label: '', width: '0%', color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 10) score += 1;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    if (score <= 1) return { label: 'Faible', width: '25%', color: 'bg-red-500' };
    if (score === 2) return { label: 'Moyen', width: '55%', color: 'bg-amber-500' };
    if (score === 3) return { label: 'Bon', width: '80%', color: 'bg-sky-500' };
    return { label: 'Très fort', width: '100%', color: 'bg-emerald-500' };
  };

  const strength = passwordStrength(newPassword);

  const toggleSupervisedLevel = (lv: string) => {
    setSupervisedLevels((prev) =>
      prev.includes(lv) ? prev.filter((x) => x !== lv) : [...prev, lv]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setMsg(null);
    try {
      await profileApi.updateProfile({
        full_name: fullName,
        filiere: user.role === 'student' ? filiere : undefined,
        level: user.role === 'student' ? level : undefined,
        laboratory: user.role === 'student' && level === 'Doctorat' ? laboratory : undefined,
        thesis_director: user.role === 'student' && level === 'Doctorat' ? thesisDirector : undefined,
        department: user.role === 'supervisor' ? department : undefined,
        grade: user.role === 'supervisor' ? grade : undefined,
        specialties: user.role === 'supervisor' ? specialties : undefined,
        supervised_levels: user.role === 'supervisor' ? supervisedLevels.join(',') : undefined,
      });
      await refreshUser();
      setMsg({ type: 'success', text: 'Profil mis à jour avec succès.' });
    } catch (err: any) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Erreur lors de la mise à jour du profil.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setMsg(null);
    const formData = new FormData();
    formData.append('file', file);
    try {
      await profileApi.uploadPhoto(formData);
      await refreshUser();
      setMsg({ type: 'success', text: 'Photo de profil mise à jour et redimensionnée (JPG/PNG).' });
    } catch (err: any) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Erreur lors du téléversement de la photo.' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeletePhoto = async () => {
    setUploadingPhoto(true);
    setMsg(null);
    try {
      await profileApi.deletePhoto();
      await refreshUser();
      setMsg({ type: 'success', text: 'Photo de profil supprimée.' });
    } catch (err: any) {
      setMsg({ type: 'error', text: 'Erreur lors de la suppression.' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMsg({ type: 'error', text: 'Les nouveaux mots de passe ne correspondent pas.' });
      return;
    }
    setSavingPwd(true);
    setMsg(null);
    try {
      await profileApi.changePassword(oldPassword, newPassword);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMsg({ type: 'success', text: 'Mot de passe modifié avec succès. Reconnexion requise par sécurité...' });
      setTimeout(() => {
        logout();
        navigate('/login');
      }, 1500);
    } catch (err: any) {
      setMsg({ type: 'error', text: err.response?.data?.detail || 'Ancien mot de passe incorrect.' });
    } finally {
      setSavingPwd(false);
    }
  };

  const handleLogoutAll = async () => {
    try {
      await profileApi.logoutAllSessions();
      logout();
      navigate('/login');
    } catch {
      logout();
      navigate('/login');
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <UserCog className="w-6 h-6 text-royal-600" />
            <span>Mon Profil & Sécurité du Compte</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Gérez votre photo de profil, vos informations académiques, votre mot de passe et vos sessions actives.
          </p>
        </div>
      </div>

      {msg && (
        <div className={`p-4 rounded-2xl text-xs flex items-center space-x-2.5 ${
          msg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Photo & Sessions */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm text-center space-y-4">
            <div className="w-28 h-28 rounded-3xl mx-auto bg-gradient-to-tr from-navy-900 via-royal-700 to-azure-500 text-white font-black text-4xl flex items-center justify-center overflow-hidden shadow-lg border-2 border-royal-300">
              {user.photo ? (
                <img src={`http://127.0.0.1:8000${user.photo}`} alt={user.full_name} className="w-full h-full object-cover" />
              ) : (
                user.full_name.charAt(0)
              )}
            </div>
            <div>
              <div className="text-base font-extrabold text-slate-900">{user.full_name}</div>
              <div className="text-xs text-slate-500">{user.email}</div>
              <span className="inline-block mt-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-royal-50 text-royal-700 font-bold border border-royal-200">
                {user.role === 'student' ? `Étudiant · ${user.level || 'Licence'}` : user.role === 'supervisor' ? 'Encadrant / Jury' : 'Administrateur'}
              </span>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold transition">
                <Camera className="w-4 h-4" />
                <span>{uploadingPhoto ? 'Traitement...' : user.photo ? 'Changer ma photo' : 'Importer une photo'}</span>
                <input type="file" accept=".jpg,.jpeg,.png" className="hidden" onChange={handlePhotoUpload} disabled={uploadingPhoto} />
              </label>
              {user.photo && (
                <button
                  type="button"
                  onClick={handleDeletePhoto}
                  disabled={uploadingPhoto}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Supprimer la photo</span>
                </button>
              )}
              <p className="text-[11px] text-slate-400">JPG ou PNG uniquement · Max 2 Mo (redimensionnée automatiquement)</p>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Contrôle des Sessions</span>
            </div>
            <p className="text-xs text-slate-500">
              Si vous vous êtes connecté sur un autre appareil ou ordinateur partagé, vous pouvez révoquer instantanément toutes vos sessions actives.
            </p>
            <button
              type="button"
              onClick={handleLogoutAll}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Déconnecter toutes mes sessions</span>
            </button>
          </div>
        </div>

        {/* Infos & Password */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveProfile} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900">Informations Personnelles & Académiques</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nom complet</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email institutionnel</label>
                <input
                  type="email"
                  disabled
                  value={user.email}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 bg-slate-50 text-slate-500 rounded-xl"
                />
              </div>

              {user.role === 'student' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Niveau d'études</label>
                    <select
                      value={level}
                      onChange={(e) => setLevel(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-royal-500 focus:outline-none"
                    >
                      <option value="Licence">Licence (Binôme / Trinôme)</option>
                      <option value="Master">Master (Individuel)</option>
                      <option value="Doctorat">Doctorat (Thèse individuelle)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Filière / Spécialité</label>
                    <input
                      type="text"
                      value={filiere}
                      onChange={(e) => setFiliere(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                    />
                  </div>
                  {level === 'Doctorat' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Laboratoire de recherche</label>
                        <input
                          type="text"
                          value={laboratory}
                          onChange={(e) => setLaboratory(e.target.value)}
                          placeholder="Ex: Laboratoire LRIT"
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Directeur de thèse</label>
                        <input
                          type="text"
                          value={thesisDirector}
                          onChange={(e) => setThesisDirector(e.target.value)}
                          placeholder="Ex: Pr. Nadia El Fassi"
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              {user.role === 'supervisor' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Département</label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Grade académique</label>
                    <input
                      type="text"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Spécialités</label>
                    <input
                      type="text"
                      value={specialties}
                      onChange={(e) => setSpecialties(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Niveaux encadrés (sous-menus Sidebar)</label>
                    <div className="flex flex-wrap gap-3 text-xs">
                      {['Licence', 'Master', 'Doctorat'].map((lv) => (
                        <label key={lv} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={supervisedLevels.includes(lv)}
                            onChange={() => toggleSupervisedLevel(lv)}
                            className="rounded text-royal-600"
                          />
                          <span className="font-semibold text-slate-700">{lv}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 bg-royal-600 hover:bg-royal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingProfile ? 'Enregistrement...' : 'Enregistrer les modifications'}</span>
              </button>
            </div>
          </form>

          {/* Changement de mot de passe */}
          <form onSubmit={handleChangePassword} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-coral-500" />
              <span>Changer mon mot de passe</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ancien mot de passe *</label>
                <input
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nouveau mot de passe *</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                />
                {newPassword && (
                  <div className="mt-1.5 space-y-1">
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full transition-all ${strength.color}`} style={{ width: strength.width }} />
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500">Force : {strength.label}</div>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirmation *</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-royal-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingPwd}
                className="px-5 py-2.5 bg-coral-500 hover:bg-coral-600 text-white rounded-xl text-xs font-bold shadow transition disabled:opacity-50"
              >
                {savingPwd ? 'Modification...' : 'Mettre à jour le mot de passe'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
