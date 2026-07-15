import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Briefcase, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Users, 
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Loader2
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentProjects, setRecentProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        // Fetch Stats
        const statsRes = await API.get('/projects/stats');
        setStats(statsRes.data);

        // Fetch Projects (limit to top 3 recent / high priority)
        const projectsRes = await API.get('/projects');
        setRecentProjects(projectsRes.data.slice(0, 3));
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-brand-600 mx-auto" />
          <p className="mt-2 text-sm text-slate-500 font-medium">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    { 
      title: 'Total Proyectos', 
      value: stats?.total || 0, 
      icon: Briefcase, 
      color: 'bg-brand-500/10 text-brand-600 border-brand-500/20',
      description: 'Todos los proyectos activos'
    },
    { 
      title: 'Pendientes', 
      value: stats?.pending || 0, 
      icon: AlertCircle, 
      color: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
      description: 'Sin iniciar o en cola'
    },
    { 
      title: 'En Progreso', 
      value: stats?.inProgress || 0, 
      icon: Clock, 
      color: 'bg-sky-500/10 text-sky-600 border-sky-500/20',
      description: 'Actualmente en desarrollo'
    },
    { 
      title: 'Finalizados', 
      value: stats?.completed || 0, 
      icon: CheckCircle2, 
      color: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
      description: 'Entregados y archivados'
    },
    { 
      title: user?.role === 'admin' ? 'Colaboradores' : 'Compañeros de Equipo', 
      value: stats?.collaboratorsCount || 0, 
      icon: Users, 
      color: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
      description: user?.role === 'admin' ? 'Colaboradores registrados' : 'En tus mismos proyectos'
    },
  ];

  // Calculate project completion percentage
  const totalProjects = stats?.total || 0;
  const completedProjects = stats?.completed || 0;
  const completionPercentage = totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 text-white rounded-2xl p-6 md:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#3b82f6_1px,transparent_1px),linear-gradient(to_bottom,#3b82f6_1px,transparent_1px)] bg-[size:3rem_3rem] opacity-[0.03]" />
        <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative space-y-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-500/20 px-2.5 py-0.5 text-xs font-semibold text-brand-300">
            Resumen Corporativo
          </span>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Panel de Control General</h2>
          <p className="text-slate-400 text-sm md:text-base max-w-xl">
            {user?.role === 'admin' 
              ? 'Administra proyectos corporativos, asigna personal y monitorea los avances en tiempo real.'
              : 'Visualiza tus asignaciones, reporta progresos y mantente al día con tu equipo de desarrollo.'
            }
          </p>
        </div>
        <div className="relative flex-shrink-0 flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-medium text-slate-400">Eficiencia Global</p>
            <p className="text-3xl font-black text-brand-400">{completionPercentage}%</p>
          </div>
          <div className="h-14 w-14 rounded-full border-4 border-slate-800 border-t-brand-500 flex items-center justify-center font-bold text-sm bg-slate-950">
            {completionPercentage}%
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div 
              key={idx} 
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md hover:border-slate-300 transition-all duration-300 group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">{card.title}</span>
                <div className={`rounded-lg border p-2 ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-3xl font-black text-slate-900 group-hover:text-brand-600 transition-colors">{card.value}</span>
                <p className="text-[10px] text-slate-400 mt-1">{card.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Details section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Recent Projects list */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Proyectos Destacados</h3>
              <p className="text-xs text-slate-500">Últimos proyectos gestionados o de alta prioridad</p>
            </div>
            <button 
              onClick={() => navigate('/projects')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline transition-colors"
            >
              <span>Ver todos</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-slate-100 rounded-xl">
              <Briefcase className="h-8 w-8 text-slate-300 mb-2" />
              <p className="text-xs text-slate-500 font-medium">No hay proyectos activos asignados.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentProjects.map((project) => {
                let statusColor = 'bg-amber-50 text-amber-700 border-amber-200';
                if (project.status === 'En Progreso') statusColor = 'bg-sky-50 text-sky-700 border-sky-200';
                if (project.status === 'Finalizado') statusColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';

                let priorityColor = 'bg-slate-50 text-slate-600';
                if (project.priority === 'Alta') priorityColor = 'bg-rose-50 text-rose-700';
                if (project.priority === 'Media') priorityColor = 'bg-amber-50 text-amber-700';

                return (
                  <div 
                    key={project.id} 
                    onClick={() => navigate(`/projects`)} 
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border border-slate-100 rounded-xl hover:bg-slate-50 cursor-pointer transition-all duration-200 hover:border-slate-200"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${statusColor}`}>
                          {project.status}
                        </span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${priorityColor}`}>
                          Prioridad {project.priority}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{project.name}</h4>
                      <p className="text-xs text-slate-500 line-clamp-1 max-w-md">{project.description}</p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-6 flex-shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-[10px] text-slate-400">Fecha límite</p>
                        <p className="text-xs font-semibold text-slate-700">{project.due_date}</p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-[10px] text-slate-400">Responsable</p>
                        <p className="text-xs font-bold text-slate-800">{project.responsible_name || 'Sin asignar'}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Work Progress Circular & Alerts */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Avance General</h3>
            <p className="text-xs text-slate-500 mb-6">Porcentaje de cumplimiento de objetivos</p>
            
            {/* SVG Ring Progress */}
            <div className="flex justify-center my-6">
              <div className="relative h-32 w-32 flex items-center justify-center">
                <svg className="h-full w-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="52"
                    stroke="#f1f5f9"
                    strokeWidth="10"
                    fill="transparent"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="52"
                    stroke="#5275ff"
                    strokeWidth="10"
                    fill="transparent"
                    strokeDasharray={326.7}
                    strokeDashoffset={326.7 - (326.7 * completionPercentage) / 100}
                    className="transition-all duration-1000 ease-out"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute text-center">
                  <span className="text-2xl font-black text-slate-900">{completionPercentage}%</span>
                  <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5">Completado</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-100 mt-4">
            <div className="flex items-start gap-2.5">
              <TrendingUp className="h-4.5 w-4.5 text-brand-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-800">¡Sigue así!</p>
                <p className="text-[11px] text-slate-500">Mantente enfocado en finalizar las tareas de prioridad alta.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
