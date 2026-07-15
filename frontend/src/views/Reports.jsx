import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  BarChart3, 
  Download, 
  Printer, 
  Briefcase, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Loader2 
} from 'lucide-react';

const Reports = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);
        const statsRes = await API.get('/projects/stats');
        setStats(statsRes.data);

        const projectsRes = await API.get('/projects');
        setProjects(projectsRes.data);
      } catch (error) {
        console.error('Error fetching report data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReportData();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-brand-600" />
      </div>
    );
  }

  // Group metrics
  const highPriorityCount = projects.filter(p => p.priority === 'Alta').length;
  const mediumPriorityCount = projects.filter(p => p.priority === 'Media').length;
  const lowPriorityCount = projects.filter(p => p.priority === 'Baja').length;

  return (
    <div className="space-y-6">
      {/* Header Panel (Hidden on print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-brand-600" />
            Reportes y Estadísticas
          </h2>
          <p className="text-xs text-slate-500">Analiza el estado, prioridades y la carga de trabajo de tu equipo.</p>
        </div>
        <button
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          <span>Imprimir Reporte</span>
        </button>
      </div>

      {/* Print-Only Header (Hidden on screen) */}
      <div className="hidden print-only text-left border-b-2 border-slate-900 pb-4 mb-6">
        <h1 className="text-2xl font-black text-slate-900">REPORTE CORPORATIVO DE PROYECTOS</h1>
        <p className="text-xs text-slate-500 mt-1">Generado por: {user?.name} ({user?.role})</p>
        <p className="text-xs text-slate-500">Fecha de emisión: {new Date().toLocaleString('es-ES')}</p>
      </div>

      {/* Stats Cards Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total projects card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">Total Proyectos</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-slate-900">{stats?.total || 0}</span>
            <div className="bg-brand-50 rounded-lg p-1.5 text-brand-600">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Pending card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">Estado: Pendiente</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-amber-600">{stats?.pending || 0}</span>
            <div className="bg-amber-50 rounded-lg p-1.5 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* In Progress card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">Estado: En Progreso</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-sky-600">{stats?.inProgress || 0}</span>
            <div className="bg-sky-50 rounded-lg p-1.5 text-sky-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Finalized card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">Estado: Finalizado</span>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-black text-emerald-600">{stats?.completed || 0}</span>
            <div className="bg-emerald-50 rounded-lg p-1.5 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Priority stats charts / visual list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Priority breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Proyectos por Prioridad</h3>
          <div className="space-y-4">
            {/* High Priority Bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700">Prioridad Alta</span>
                <span className="font-bold text-rose-600">{highPriorityCount}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div 
                  className="bg-rose-500 h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${projects.length > 0 ? (highPriorityCount / projects.length) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Medium Priority Bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700">Prioridad Media</span>
                <span className="font-bold text-amber-600">{mediumPriorityCount}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div 
                  className="bg-amber-500 h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${projects.length > 0 ? (mediumPriorityCount / projects.length) * 100 : 0}%` }}
                />
              </div>
            </div>

            {/* Low Priority Bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700">Prioridad Baja</span>
                <span className="font-bold text-slate-600">{lowPriorityCount}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div 
                  className="bg-slate-400 h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${projects.length > 0 ? (lowPriorityCount / projects.length) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Simple text details */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Conclusiones del Reporte</h3>
            <p className="text-xs text-slate-500 leading-relaxed mb-4">
              Actualmente se registran {stats?.total} proyectos en el sistema. El {projects.length > 0 ? Math.round((stats?.completed / stats?.total) * 100) : 0}% de los proyectos han sido completados de manera exitosa.
            </p>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Consejo de Gestión</span>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Los proyectos con Prioridad Alta que están "En Progreso" deben recibir supervisión constante para evitar sobrepasar sus fechas de entrega.
            </p>
          </div>
        </div>
      </div>

      {/* Structured Projects Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Listado General de Proyectos</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-4">ID</th>
                <th className="px-6 py-4">Proyecto</th>
                <th className="px-6 py-4">Responsable</th>
                <th className="px-6 py-4">Prioridad</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4">Fecha Límite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-600 font-medium">
              {projects.map((project) => (
                <tr key={project.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 text-slate-400 font-mono">#{project.id}</td>
                  <td className="px-6 py-4 font-bold text-slate-900">{project.name}</td>
                  <td className="px-6 py-4">{project.responsible_name || 'Sin asignar'}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[9px] font-semibold border ${
                      project.priority === 'Alta' 
                        ? 'bg-rose-50 text-rose-700 border-rose-100' 
                        : project.priority === 'Media' 
                          ? 'bg-amber-50 text-amber-700 border-amber-100' 
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}>
                      {project.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded px-2 py-0.5 text-[9px] font-semibold border ${
                      project.status === 'Finalizado' 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : project.status === 'En Progreso' 
                          ? 'bg-sky-50 text-sky-700 border-sky-200' 
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {project.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-slate-500">{project.due_date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;
