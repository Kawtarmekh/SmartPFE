/**
 * Composant réutilisable de tableau Kanban à 3 colonnes (À Faire / En Cours / Terminé).
 * Permet d'ajouter des tâches et de faire évoluer leur statut en temps réel.
 */
import React, { useState } from 'react';
import { Task, TaskStatus } from '../types';
import { CheckCircle2, Clock, Plus, AlertCircle, Calendar, User as UserIcon } from 'lucide-react';

interface KanbanBoardProps {
  tasks: Task[];
  onAddTask: (title: string, description: string, dueDate: string) => Promise<void>;
  onUpdateStatus: (taskId: number, newStatus: TaskStatus) => Promise<void>;
  isSupervisor?: boolean;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  tasks,
  onAddTask,
  onUpdateStatus,
  isSupervisor = false,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  const columns: { status: TaskStatus; label: string; color: string; bg: string }[] = [
    { status: 'todo', label: 'À Faire', color: 'border-slate-300 text-slate-700', bg: 'bg-slate-100' },
    { status: 'in_progress', label: 'En Cours', color: 'border-sky-400 text-sky-700', bg: 'bg-sky-50' },
    { status: 'done', label: 'Terminé', color: 'border-emerald-400 text-emerald-700', bg: 'bg-emerald-50' },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onAddTask(newTitle, newDesc, newDueDate);
    setNewTitle('');
    setNewDesc('');
    setNewDueDate('');
    setShowModal(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Tableau Kanban des Tâches</h2>
          <p className="text-xs text-slate-500">Suivi hebdomadaire de l'avancement du projet</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-1.5 px-3.5 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>{isSupervisor ? 'Ajouter une tâche' : 'Proposer une tâche'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.status);
          return (
            <div key={col.status} className="bg-slate-50/70 border border-slate-200 rounded-2xl p-3 flex flex-col min-h-[420px]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border ${col.color} ${col.bg}`}>
                  {col.label}
                </span>
                <span className="text-xs font-semibold text-slate-400 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                  {colTasks.length}
                </span>
              </div>

              <div className="space-y-3 flex-1 overflow-y-auto">
                {colTasks.length === 0 ? (
                  <div className="h-32 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    Aucune tâche
                  </div>
                ) : (
                  colTasks.map((task) => (
                    <div
                      key={task.id}
                      className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-sm hover:shadow transition space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-slate-800 leading-snug">{task.title}</h4>
                        {task.proposed_by_student && !task.is_approved && (
                          <span className="bg-amber-100 text-amber-700 text-[10px] px-1.5 py-0.5 rounded font-medium border border-amber-200 whitespace-nowrap">
                            En attente validation
                          </span>
                        )}
                      </div>

                      {task.description && (
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{task.description}</p>
                      )}

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                        {task.due_date ? (
                          <div className="flex items-center space-x-1 text-slate-500">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{new Date(task.due_date).toLocaleDateString('fr-FR')}</span>
                          </div>
                        ) : (
                          <span />
                        )}

                        <div className="flex items-center space-x-1">
                          {col.status !== 'todo' && (
                            <button
                              onClick={() => onUpdateStatus(task.id, 'todo')}
                              className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] transition"
                              title="Déplacer vers À faire"
                            >
                              ← À faire
                            </button>
                          )}
                          {col.status !== 'in_progress' && (
                            <button
                              onClick={() => onUpdateStatus(task.id, 'in_progress')}
                              className="px-1.5 py-0.5 bg-sky-100 hover:bg-sky-200 text-sky-700 rounded text-[10px] transition"
                              title="Déplacer vers En cours"
                            >
                              En cours
                            </button>
                          )}
                          {col.status !== 'done' && (
                            <button
                              onClick={() => onUpdateStatus(task.id, 'done')}
                              className="px-1.5 py-0.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded text-[10px] transition"
                              title="Marquer comme Terminé"
                            >
                              Terminé ✓
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-100">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              {isSupervisor ? 'Créer une nouvelle tâche' : 'Proposer une tâche au projet'}
            </h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Titre de la tâche *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex: Implémentation du module d'authentification"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Objectifs</label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Détails techniques, livrables attendus..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date d'échéance</label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-primary-600 hover:bg-primary-700 rounded-xl shadow transition"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
