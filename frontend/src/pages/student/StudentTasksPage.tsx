import React, { useState, useEffect } from 'react';
import { KanbanBoard } from '../../components/KanbanBoard';
import { projectsApi } from '../../services/api';
import { Project, Task, TaskStatus } from '../../types';

export const StudentTasksPage: React.FC = () => {
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const pRes = await projectsApi.getMyProject();
      if (pRes.data) {
        setProject(pRes.data);
        const tRes = await projectsApi.getTasks(pRes.data.id);
        setTasks(tRes.data);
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

  const handleAddTask = async (title: string, description: string, dueDate: string) => {
    if (!project) return;
    try {
      const res = await projectsApi.createTask(project.id, {
        title,
        description,
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
      });
      setTasks([...tasks, res.data]);
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateStatus = async (taskId: number, newStatus: TaskStatus) => {
    if (!project) return;
    try {
      const res = await projectsApi.updateTask(project.id, taskId, { status: newStatus });
      setTasks(tasks.map((t) => (t.id === taskId ? res.data : t)));
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 text-center text-slate-600">
          Vous devez avoir un projet validé pour gérer les tâches Kanban.
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <KanbanBoard
        tasks={tasks}
        onAddTask={handleAddTask}
        onUpdateStatus={handleUpdateStatus}
        isSupervisor={false}
      />
    </div>
  );
};
