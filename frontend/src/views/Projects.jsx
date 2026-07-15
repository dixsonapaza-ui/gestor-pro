import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { 
  Plus, 
  Search, 
  Filter, 
  Calendar, 
  User, 
  Users, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  Edit, 
  Download,
  MessageSquare,
  X,
  Loader2,
  Send,
  AlertTriangle,
  UserPlus,
  Save,
  CheckCheck
} from 'lucide-react';

const Projects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]); // For dropdown selection
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Modals state
  const [showAddEditModal, setShowAddEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [modalMode, setModalMode] = useState('add'); // 'add' or 'edit'
  
  // Form fields
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formStatus, setFormStatus] = useState('Pendiente');
  const [formPriority, setFormPriority] = useState('Media');
  const [formStartDate, setFormStartDate] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formResponsibleId, setFormResponsibleId] = useState('');
  const [formCollaborators, setFormCollaborators] = useState([]); // Array of user IDs

  // Comments state inside details modal
  const [newComment, setNewComment] = useState('');
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);

  // Status quick update for collaborator
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Assignment state for details modal (admin)
  const [assignResponsibleId, setAssignResponsibleId] = useState('');
  const [assignCollaborators, setAssignCollaborators] = useState([]);
  const [assignSearch, setAssignSearch] = useState('');
  const [savingAssignment, setSavingAssignment] = useState(false);
  const [assignSuccess, setAssignSuccess] = useState(false);

  // Error/Success feedback
  const [formError, setFormError] = useState('');

  // Fetch all projects & users
  const fetchProjects = async () => {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;

      const res = await API.get('/projects', { params });
      setProjects(res.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await API.get('/users');
      setUsers(res.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [search, statusFilter, priorityFilter]);

  useEffect(() => {
    // Always fetch users for admin (needed for assignment dropdowns)
    if (user?.role === 'admin') {
      fetchUsers();
    }
  }, [user]);

  // Open Details Modal and load comments
  const handleOpenDetails = async (project) => {
    setSelectedProject(project);
    setShowDetailsModal(true);
    setCommentsLoading(true);
    setAssignSuccess(false);
    setAssignSearch('');
    try {
      const res = await API.get(`/projects/${project.id}`);
      setSelectedProject(res.data);
      setComments(res.data.comments || []);
      // Pre-fill assignment state
      setAssignResponsibleId(res.data.responsible_id || '');
      setAssignCollaborators(res.data.collaborators ? res.data.collaborators.map(c => c.id) : []);
    } catch (error) {
      console.error('Error loading project details:', error);
    } finally {
      setCommentsLoading(false);
    }
  };

  // Toggle collaborator for assignment in details modal
  const toggleAssignCollaborator = (userId) => {
    if (assignCollaborators.includes(userId)) {
      setAssignCollaborators(assignCollaborators.filter(id => id !== userId));
    } else {
      setAssignCollaborators([...assignCollaborators, userId]);
    }
    setAssignSuccess(false);
  };

  // Save assignment from details modal
  const handleSaveAssignment = async () => {
    if (!selectedProject) return;
    setSavingAssignment(true);
    setAssignSuccess(false);
    try {
      await API.put(`/projects/${selectedProject.id}`, {
        name: selectedProject.name,
        description: selectedProject.description,
        status: selectedProject.status,
        start_date: selectedProject.start_date,
        due_date: selectedProject.due_date,
        priority: selectedProject.priority,
        responsible_id: assignResponsibleId ? parseInt(assignResponsibleId) : null,
        collaborators: assignCollaborators.map(id => parseInt(id))
      });

      // Refresh project details
      const res = await API.get(`/projects/${selectedProject.id}`);
      setSelectedProject(res.data);
      setComments(res.data.comments || []);
      setAssignResponsibleId(res.data.responsible_id || '');
      setAssignCollaborators(res.data.collaborators ? res.data.collaborators.map(c => c.id) : []);
      setAssignSuccess(true);
      fetchProjects();

      // Clear success after 3 seconds
      setTimeout(() => setAssignSuccess(false), 3000);
    } catch (error) {
      console.error('Error saving assignment:', error);
      alert('Error al guardar la asignación.');
    } finally {
      setSavingAssignment(false);
    }
  };

  // Add Comment
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const res = await API.post(`/projects/${selectedProject.id}/comments`, {
        content: newComment
      });
      setComments([res.data, ...comments]);
      setNewComment('');
      
      // Update comments counter in main projects list
      setProjects(projects.map(p => {
        if (p.id === selectedProject.id) {
          return { ...p, comments_count: (p.comments_count || 0) + 1 };
        }
        return p;
      }));
    } catch (error) {
      console.error('Error creating comment:', error);
    }
  };

  // Quick update project status (Any authorized collaborator/admin)
  const handleStatusUpdate = async (newStatus) => {
    if (updatingStatus) return;
    setUpdatingStatus(true);
    try {
      await API.put(`/projects/${selectedProject.id}`, {
        status: newStatus
      });
      
      // Update local state
      setSelectedProject({ ...selectedProject, status: newStatus });
      setProjects(projects.map(p => {
        if (p.id === selectedProject.id) {
          return { ...p, status: newStatus };
        }
        return p;
      }));
    } catch (error) {
      console.error('Error updating project status:', error);
      alert('Error al actualizar el estado del proyecto.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Open Add/Edit Modal
  const handleOpenAddEdit = (project = null) => {
    setFormError('');
    if (project) {
      setModalMode('edit');
      setSelectedProject(project);
      setFormName(project.name);
      setFormDescription(project.description || '');
      setFormStatus(project.status);
      setFormPriority(project.priority);
      setFormStartDate(project.start_date);
      setFormDueDate(project.due_date);
      setFormResponsibleId(project.responsible_id || '');
      setFormCollaborators(project.collaborators ? project.collaborators.map(c => c.id) : []);
    } else {
      setModalMode('add');
      setSelectedProject(null);
      setFormName('');
      setFormDescription('');
      setFormStatus('Pendiente');
      setFormPriority('Media');
      setFormStartDate(new Date().toISOString().slice(0, 10));
      setFormDueDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)); // Default +1 week
      setFormResponsibleId(user?.id || '');
      setFormCollaborators([]);
    }
    setShowAddEditModal(true);
  };

  // Save Project (Add or Edit)
  const handleSaveProject = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formName.trim() || !formStartDate || !formDueDate || !formResponsibleId) {
      setFormError('Por favor complete todos los campos obligatorios.');
      return;
    }

    if (new Date(formStartDate) > new Date(formDueDate)) {
      setFormError('La fecha de inicio no puede ser posterior a la fecha límite.');
      return;
    }

    const payload = {
      name: formName,
      description: formDescription,
      status: formStatus,
      priority: formPriority,
      start_date: formStartDate,
      due_date: formDueDate,
      responsible_id: parseInt(formResponsibleId),
      collaborators: formCollaborators.map(id => parseInt(id))
    };

    try {
      if (modalMode === 'add') {
        await API.post('/projects', payload);
      } else {
        await API.put(`/projects/${selectedProject.id}`, payload);
      }
      setShowAddEditModal(false);
      fetchProjects();
    } catch (error) {
      console.error('Error saving project:', error);
      setFormError(error.response?.data?.error || 'Error al guardar el proyecto.');
    }
  };

  // Delete Project
  const handleDeleteProject = async (projectId) => {
    if (window.confirm('¿Está seguro de que desea eliminar este proyecto de manera permanente?')) {
      try {
        await API.delete(`/projects/${projectId}`);
        fetchProjects();
      } catch (error) {
        console.error('Error deleting project:', error);
        alert('Error al eliminar el proyecto.');
      }
    }
  };

  // Toggle Collaborator Selection in Form
  const toggleFormCollaborator = (userId) => {
    if (formCollaborators.includes(userId)) {
      setFormCollaborators(formCollaborators.filter(id => id !== userId));
    } else {
      setFormCollaborators([...formCollaborators, userId]);
    }
  };

  // Export Projects to PDF
  const exportToPDF = () => {
    const doc = new jsPDF();
    
    // Page setup
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text('GESTION DE PROYECTOS INTERNOS', 14, 20);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Reporte generado automáticamente el: ${new Date().toLocaleDateString('es-ES')}`, 14, 26);
    doc.text(`Filtros aplicados - Estado: ${statusFilter || 'Todos'} | Prioridad: ${priorityFilter || 'Todas'}`, 14, 32);

    const tableColumn = ["Nombre", "Estado", "Prioridad", "Fecha Inicio", "Fecha Límite", "Responsable"];
    const tableRows = [];

    projects.forEach(project => {
      const rowData = [
        project.name,
        project.status,
        project.priority,
        project.start_date,
        project.due_date,
        project.responsible_name || 'Sin Asignar'
      ];
      tableRows.push(rowData);
    });

    doc.autoTable({
      startY: 38,
      head: [tableColumn],
      body: tableRows,
      theme: 'striped',
      headStyles: { fillColor: [51, 78, 255] },
      styles: { fontSize: 9 }
    });

    doc.save(`Reporte_Proyectos_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Gestión de Proyectos</h2>
          <p className="text-xs text-slate-500">Visualiza, busca, filtra y haz seguimiento de todos los proyectos.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={exportToPDF}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Exportar PDF</span>
          </button>
          {user?.role === 'admin' && (
            <button
              onClick={() => handleOpenAddEdit(null)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-brand-600/10 hover:bg-brand-500 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Crear Proyecto</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col md:flex-row md:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="h-4.5 w-4.5" />
          </span>
          <input
            type="text"
            placeholder="Buscar por nombre o descripción..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400 hidden md:block" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="">Todos los Estados</option>
            <option value="Pendiente">Pendiente</option>
            <option value="En Progreso">En Progreso</option>
            <option value="Finalizado">Finalizado</option>
          </select>
        </div>
        {/* Priority Filter */}
        <div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="">Todas las Prioridades</option>
            <option value="Alta">Alta</option>
            <option value="Media">Media</option>
            <option value="Baja">Baja</option>
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="h-10 w-10 animate-spin text-brand-600" />
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-24 rounded-2xl border border-dashed border-slate-200 bg-white">
          <Briefcase className="h-12 w-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-700">No se encontraron proyectos</h3>
          <p className="text-xs text-slate-400 mt-1">Prueba cambiando los filtros o creando uno nuevo.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => {
            // Priority Tag Styles
            let priorityClass = 'bg-slate-50 text-slate-600 border-slate-200';
            if (project.priority === 'Alta') priorityClass = 'bg-rose-50 text-rose-700 border-rose-100';
            if (project.priority === 'Media') priorityClass = 'bg-amber-50 text-amber-700 border-amber-100';
            if (project.priority === 'Baja') priorityClass = 'bg-slate-100 text-slate-600 border-slate-200';

            // Status Badge Styles
            let statusClass = 'bg-amber-50 text-amber-700 border-amber-200';
            let StatusIcon = AlertCircle;
            if (project.status === 'En Progreso') {
              statusClass = 'bg-sky-50 text-sky-700 border-sky-200';
              StatusIcon = Clock;
            } else if (project.status === 'Finalizado') {
              statusClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
              StatusIcon = CheckCircle2;
            }

            return (
              <div 
                key={project.id}
                className="group relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between"
              >
                {/* Priority and Actions Row */}
                <div className="flex items-center justify-between mb-3.5">
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${priorityClass}`}>
                    Prioridad {project.priority}
                  </span>
                  
                  {user?.role === 'admin' && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleOpenAddEdit(project)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                        title="Editar"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteProject(project.id)}
                        className="rounded p-1 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                        title="Eliminar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Project Info */}
                <div 
                  onClick={() => handleOpenDetails(project)}
                  className="cursor-pointer space-y-2 flex-1"
                >
                  <h4 className="font-bold text-slate-900 line-clamp-1 group-hover:text-brand-600 transition-colors">
                    {project.name}
                  </h4>
                  <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                    {project.description || 'Sin descripción disponible.'}
                  </p>
                </div>

                {/* Divider */}
                <div className="h-px bg-slate-100 my-4" />

                {/* Collaborators, status, and deadlines */}
                <div className="space-y-3.5">
                  {/* Status, Date, and Responsible */}
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${statusClass}`}>
                      <StatusIcon className="h-3 w-3" />
                      {project.status}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      Limite: {project.due_date}
                    </span>
                  </div>

                  {/* Responsible and Collaborators avatars */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                        <User className="h-3 w-3" />
                      </div>
                      <span className="text-[11px] font-medium text-slate-700 line-clamp-1 max-w-[120px]">
                        {project.responsible_name ? project.responsible_name.split(' ')[0] : 'Sin asignar'}
                      </span>
                    </div>

                    {/* Team indicator */}
                    <div className="flex items-center -space-x-1.5 overflow-hidden">
                      {project.collaborators && project.collaborators.length > 0 ? (
                        <>
                          {project.collaborators.slice(0, 3).map((collab, index) => (
                            <div 
                              key={collab.id} 
                              className="inline-block h-6 w-6 rounded-full bg-brand-500 text-white font-bold text-[9px] flex items-center justify-center ring-2 ring-white"
                              title={collab.name}
                            >
                              {collab.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                            </div>
                          ))}
                          {project.collaborators.length > 3 && (
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-500 text-[9px] font-bold ring-2 ring-white">
                              +{project.collaborators.length - 3}
                            </div>
                          )}
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400">Sin colaboradores</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* -------------------- DETAILS MODAL -------------------- */}
      {showDetailsModal && selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedProject.name}</h3>
                <span className="text-[10px] text-slate-400 block mt-0.5">ID del Proyecto: #{selectedProject.id}</span>
              </div>
              <button 
                onClick={() => setShowDetailsModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Description */}
              <div>
                <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Descripción</h5>
                <p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 leading-relaxed whitespace-pre-line">
                  {selectedProject.description || 'No hay descripción disponible para este proyecto.'}
                </p>
              </div>

              {/* Status and Dates details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Status Column */}
                <div className="rounded-xl border border-slate-100 bg-white p-3.5 shadow-sm">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">Estado</span>
                  <div className="relative">
                    <select
                      value={selectedProject.status}
                      disabled={updatingStatus}
                      onChange={(e) => handleStatusUpdate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 focus:border-brand-500 focus:outline-none cursor-pointer"
                    >
                      <option value="Pendiente">Pendiente</option>
                      <option value="En Progreso">En Progreso</option>
                      <option value="Finalizado">Finalizado</option>
                    </select>
                  </div>
                </div>

                {/* Start Date */}
                <div className="rounded-xl border border-slate-100 bg-white p-3.5 shadow-sm">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Fecha Inicio</span>
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mt-2">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    {selectedProject.start_date}
                  </span>
                </div>

                {/* Due Date */}
                <div className="rounded-xl border border-slate-100 bg-white p-3.5 shadow-sm">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Fecha Límite</span>
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mt-2">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    {selectedProject.due_date}
                  </span>
                </div>
              </div>

              {/* Responsible and Collaborators - Editable for Admin */}
              {user?.role === 'admin' ? (
                <div className="rounded-xl border border-brand-100 bg-brand-50/30 p-5 space-y-5">
                  <div className="flex items-center justify-between">
                    <h5 className="text-xs font-bold text-brand-700 uppercase tracking-wider flex items-center gap-1.5">
                      <UserPlus className="h-4 w-4" />
                      Asignar Estudiantes
                    </h5>
                    {assignSuccess && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 animate-fadeIn">
                        <CheckCheck className="h-3 w-3" />
                        Guardado
                      </span>
                    )}
                  </div>

                  {/* Responsible Dropdown */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Responsable Principal</label>
                    <select
                      value={assignResponsibleId}
                      onChange={(e) => { setAssignResponsibleId(e.target.value); setAssignSuccess(false); }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-brand-500 focus:outline-none cursor-pointer"
                    >
                      <option value="">Sin asignar</option>
                      {users.map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.role === 'admin' ? 'Admin' : 'Colaborador'})</option>
                      ))}
                    </select>
                  </div>

                  {/* Collaborators Search + Checkbox List */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Colaboradores Asignados ({assignCollaborators.length})
                    </label>
                    <div className="relative mb-2">
                      <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-slate-400">
                        <Search className="h-3.5 w-3.5" />
                      </span>
                      <input
                        type="text"
                        placeholder="Buscar estudiante por nombre..."
                        value={assignSearch}
                        onChange={(e) => setAssignSearch(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
                      />
                    </div>
                    <div className="border border-slate-200 rounded-lg bg-white p-2 space-y-0.5 max-h-44 overflow-y-auto">
                      {users
                        .filter(u => u.role === 'colaborador')
                        .filter(u => assignSearch === '' || u.name.toLowerCase().includes(assignSearch.toLowerCase()))
                        .map(collab => {
                          const isChecked = assignCollaborators.includes(collab.id);
                          return (
                            <label key={collab.id} className={`flex items-center gap-2 cursor-pointer p-1.5 rounded-lg transition-colors ${
                              isChecked ? 'bg-brand-50 border border-brand-200' : 'hover:bg-slate-50 border border-transparent'
                            }`}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleAssignCollaborator(collab.id)}
                                className="rounded text-brand-600 focus:ring-brand-500"
                              />
                              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-slate-600 text-[8px] font-bold flex-shrink-0">
                                {collab.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                              </div>
                              <span className={`text-xs ${isChecked ? 'font-bold text-brand-700' : 'text-slate-700'}`}>{collab.name}</span>
                            </label>
                          );
                        })
                      }
                      {users.filter(u => u.role === 'colaborador').filter(u => assignSearch === '' || u.name.toLowerCase().includes(assignSearch.toLowerCase())).length === 0 && (
                        <span className="text-xs text-slate-400 italic block p-2 text-center">No se encontraron estudiantes.</span>
                      )}
                    </div>
                  </div>

                  {/* Save Assignment Button */}
                  <button
                    onClick={handleSaveAssignment}
                    disabled={savingAssignment}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md shadow-brand-600/10 hover:bg-brand-500 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {savingAssignment ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Guardando...</>
                    ) : (
                      <><Save className="h-4 w-4" /> Guardar Asignación</>
                    )}
                  </button>
                </div>
              ) : (
                /* Read-only view for non-admin */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">Responsable Principal</h5>
                    <div className="flex items-center gap-2.5 bg-slate-50/50 p-2.5 rounded-xl border border-slate-100">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-500 text-white font-bold text-xs">
                        {selectedProject.responsible_name ? selectedProject.responsible_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'SR'}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{selectedProject.responsible_name || 'Sin asignar'}</p>
                        <span className="text-[9px] text-slate-400 block uppercase tracking-wider mt-0.5">Director</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">Colaboradores</h5>
                    <div className="space-y-1.5">
                      {selectedProject.collaborators && selectedProject.collaborators.length > 0 ? (
                        selectedProject.collaborators.map((c) => (
                          <div key={c.id} className="flex items-center gap-2 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-slate-600 font-semibold text-[10px] uppercase">
                              {c.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                            </div>
                            <span className="text-xs font-medium text-slate-700">{c.name}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-400 italic">No hay colaboradores asignados.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Comments Section */}
              <div className="space-y-4 border-t border-slate-100 pt-6">
                <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4" />
                  Comentarios y Avances ({comments.length})
                </h5>

                {/* Add Comment Form */}
                <form onSubmit={handleAddComment} className="flex items-center gap-2 mt-2">
                  <input
                    type="text"
                    placeholder="Escribe un avance o comentario..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white hover:bg-brand-500 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>

                {/* Comments List */}
                {commentsLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                  </div>
                ) : comments.length === 0 ? (
                  <p className="text-xs text-slate-400 italic text-center py-4">No hay comentarios en este proyecto. ¡Sé el primero!</p>
                ) : (
                  <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
                    {comments.map((comment) => (
                      <div key={comment.id} className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-left">
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span className="font-bold text-slate-800 flex items-center gap-1">
                            {comment.user_name}
                            <span className="font-normal text-slate-400">({comment.user_role})</span>
                          </span>
                          <span className="text-slate-400">{new Date(comment.created_at).toLocaleString('es-ES')}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{comment.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- ADD / EDIT MODAL (Admin only) -------------------- */}
      {showAddEditModal && user?.role === 'admin' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'add' ? 'Crear Nuevo Proyecto' : 'Editar Proyecto'}
              </h3>
              <button 
                onClick={() => setShowAddEditModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveProject} className="flex-1 overflow-y-auto p-5 space-y-4">
              {formError && (
                <div className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-600 border border-rose-100">
                  <AlertTriangle className="h-4 w-4" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Project Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Nombre del Proyecto *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Campaña de Marketing Q3"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Descripción</label>
                <textarea
                  placeholder="Explica los objetivos, alcance e integrantes..."
                  rows="3"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                />
              </div>

              {/* Status and Priority Row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Estado</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="En Progreso">En Progreso</option>
                    <option value="Finalizado">Finalizado</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Prioridad</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  >
                    <option value="Alta">Alta</option>
                    <option value="Media">Media</option>
                    <option value="Baja">Baja</option>
                  </select>
                </div>
              </div>

              {/* Dates Row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Fecha de Inicio *</label>
                  <input
                    type="date"
                    required
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Fecha Límite *</label>
                  <input
                    type="date"
                    required
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Responsible user */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Responsable Principal *</label>
                <select
                  required
                  value={formResponsibleId}
                  onChange={(e) => setFormResponsibleId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                >
                  <option value="">Selecciona al Responsable</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role === 'admin' ? 'Admin' : 'Colaborador'})</option>
                  ))}
                </select>
              </div>

              {/* Collaborators Selection (Checkbox list) */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Asignar Colaboradores</label>
                <div className="border border-slate-200 rounded-lg p-2.5 space-y-1.5 max-h-32 overflow-y-auto">
                  {users.filter(u => u.role === 'colaborador').map(collab => {
                    const isChecked = formCollaborators.includes(collab.id);
                    return (
                      <label key={collab.id} className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleFormCollaborator(collab.id)}
                          className="rounded text-brand-600 focus:ring-brand-500"
                        />
                        <span className="text-xs text-slate-700">{collab.name}</span>
                      </label>
                    );
                  })}
                  {users.filter(u => u.role === 'colaborador').length === 0 && (
                    <span className="text-xs text-slate-400 italic">No hay colaboradores registrados.</span>
                  )}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="border-t border-slate-100 pt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddEditModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-brand-600/10 hover:bg-brand-500 cursor-pointer"
                >
                  Guardar Proyecto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
