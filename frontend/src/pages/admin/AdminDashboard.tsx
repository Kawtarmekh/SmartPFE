import React, { useState, useEffect } from 'react';
import { adminApi } from '../../services/api';
import {
  Users, Award, Calendar, CheckCircle2, AlertTriangle, ShieldCheck,
  TrendingUp, BookOpen, Layers
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

export const AdminDashboard: React.FC = () => {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const res = await adminApi.getMetrics();
        setMetrics(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const kpis = metrics?.kpis || {};
  const filiereData = metrics?.pfe_by_filiere || [];
  const levelData = metrics?.pfe_by_level || [];
  const mentionsData = metrics?.mentions_distribution || [];

  const COLORS = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Tableau de Bord Administratif</h1>
          <p className="text-xs text-slate-500 mt-1">
            Supervision globale · Indicateurs clés de performance et gouvernance des PFE
          </p>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Étudiants Inscrits</span>
            <Users className="w-4 h-4 text-primary-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{kpis.total_students || 0}</div>
          <div className="text-[11px] text-slate-400">Toutes filières confondues</div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Enseignants / Jury</span>
            <BookOpen className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{kpis.total_supervisors || 0}</div>
          <div className="text-[11px] text-slate-400">Corps professoral actif</div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Projets & Quitus</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {kpis.quitus_count || 0} / {kpis.total_projects || 0}
          </div>
          <div className="text-[11px] text-slate-400">Projets avec Quitus accordé</div>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Taux de Réussite</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{kpis.success_rate || 100}%</div>
          <div className="text-[11px] text-slate-400">{kpis.completed_defenses || 0} soutenances achevées</div>
        </div>
      </div>

      {/* Répartition par Niveau Académique */}
      {levelData.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {levelData.map((item: any) => (
            <div key={item.name} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase">Niveau {item.name}</div>
                <div className="text-xl font-black text-navy-900">{item.value} projet{item.value > 1 ? 's' : ''}</div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-royal-50 text-royal-700 border border-royal-200">
                {item.name}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* PFE by Filiere Bar Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Répartition des Projets PFE par Filière</h2>
          <div className="h-64 w-full">
            {filiereData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Données insuffisantes pour le graphique
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filiereData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Mentions Distribution Pie Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Distribution des Mentions du Jury</h2>
          <div className="h-64 w-full">
            {mentionsData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Aucune soutenance délibérée pour l'instant
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mentionsData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {mentionsData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
