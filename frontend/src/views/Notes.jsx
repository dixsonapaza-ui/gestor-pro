import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  History, 
  Trash2, 
  X, 
  Loader2, 
  Clock, 
  User, 
  AlertTriangle, 
  Save,
  MessageSquare
} from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';

const Notes = () => {
  const { user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [showFormModal, setShowFormModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' or 'edit'

  // Selected note for edit/history
  const [selectedNote, setSelectedNote] = useState(null);
  const [noteHistory, setNoteHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Form state
  const [formContent, setFormContent] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const res = await API.get('/notes');
      setNotes(res.data);
    } catch (error) {
      console.error('Error fetching notes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setModalMode('add');
    setSelectedNote(null);
    setFormContent('');
    setFormError('');
    setShowFormModal(true);
  };

  const handleOpenEdit = (note) => {
    setModalMode('edit');
    setSelectedNote(note);
    setFormContent(note.content);
    setFormError('');
    setShowFormModal(true);
  };

  const handleOpenHistory = async (note) => {
    setSelectedNote(note);
    setShowHistoryModal(true);
    setHistoryLoading(true);
    try {
      const res = await API.get(`/notes/${note.id}/history`);
      setNoteHistory(res.data);
    } catch (error) {
      console.error('Error fetching note history:', error);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar esta nota y todo su historial?')) {
      try {
        await API.delete(`/notes/${id}`);
        fetchNotes();
      } catch (error) {
        console.error('Error deleting note:', error);
        alert('Error al eliminar la nota.');
      }
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    try {
      if (modalMode === 'add') {
        await API.post('/notes', { content: formContent });
      } else {
        await API.put(`/notes/${selectedNote.id}`, { content: formContent });
      }
      setShowFormModal(false);
      fetchNotes();
    } catch (error) {
      console.error('Error saving note:', error);
      setFormError(error.response?.data?.error || 'Error al guardar la nota.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-brand-600" />
            Notas Compartidas
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Crea, visualiza y edita notas colaborativas. Cada edición genera un historial organizado.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand-600/20 hover:bg-brand-500 transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nueva Nota
        </button>
      </div>

      {/* Notes List */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
        </div>
      ) : notes.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 border-dashed bg-white p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-50">
            <MessageSquare className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-slate-900">No hay notas</h3>
          <p className="mt-2 text-sm text-slate-500 max-w-sm mx-auto">
            Aún no se ha creado ninguna nota compartida. Haz clic en "Nueva Nota" para comenzar.
          </p>
          <button
            onClick={handleOpenAdd}
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Crear la primera nota
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {notes.map((note) => (
            <div key={note.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full overflow-hidden">
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-full">
                    <Clock className="h-3.5 w-3.5" />
                    Actualizado: {new Date(note.updated_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </div>
                  {/* Solo el admin o el creador de la última versión pueden eliminar? Permitamos eliminar a admins */}
                  {user?.role === 'admin' && (
                    <button 
                      onClick={() => handleDelete(note.id)}
                      className="text-slate-400 hover:text-rose-500 transition-colors p-1 rounded hover:bg-rose-50 cursor-pointer"
                      title="Eliminar Nota"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line flex-1">
                  {note.content}
                </p>
              </div>

              <div className="bg-slate-50 border-t border-slate-100 p-4 flex items-center justify-between">
                <div className="flex-1"></div>
                
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenHistory(note)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-600 hover:text-brand-700 bg-brand-50 hover:bg-brand-100 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5" />
                    Historial
                  </button>
                  <button
                    onClick={() => handleOpenEdit(note)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 hover:text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer shadow-sm"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    Editar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal (Add / Edit) */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h3 className="text-base font-bold text-slate-900">
                {modalMode === 'add' ? 'Crear Nueva Nota' : 'Editar Nota'}
              </h3>
              <button 
                onClick={() => setShowFormModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {formError && (
                <div className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-600 border border-rose-100">
                  <AlertTriangle className="h-4 w-4" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Contenido de la nota</label>
                <textarea
                  required
                  rows="5"
                  placeholder="Escribe el contenido aquí..."
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-brand-600/10 hover:bg-brand-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {modalMode === 'add' ? 'Crear Nota' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Historial de Revisiones</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Ve cómo ha evolucionado esta nota.</p>
              </div>
              <button 
                onClick={() => setShowHistoryModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {historyLoading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
                </div>
              ) : noteHistory.length === 0 ? (
                <p className="text-xs text-slate-500 text-center italic">No hay historial disponible.</p>
              ) : (
                <div className="relative border-l-2 border-slate-100 ml-3 space-y-8">
                  {noteHistory.map((history, index) => (
                    <div key={history.id} className="relative pl-6">
                      {/* Timeline dot */}
                      <span className="absolute -left-[9px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white border-2 border-brand-500">
                        {index === 0 && <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />}
                      </span>
                      
                      <div className="mb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          {history.user_name}
                          <span className="text-[9px] font-normal uppercase tracking-wider text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                            {history.user_role}
                          </span>
                        </span>
                        <span className="text-[10px] font-medium text-slate-500 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(history.created_at).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      </div>
                      
                      <div className="mt-2 bg-slate-50 border border-slate-100 rounded-xl p-3">
                        <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                          {history.content}
                        </p>
                      </div>
                      
                      {index === 0 && (
                        <span className="absolute -top-3 right-0 bg-emerald-100 text-emerald-700 text-[9px] font-bold px-2 py-0.5 rounded-full">
                          Versión Actual
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notes;
