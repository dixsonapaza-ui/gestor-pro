import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Plus, 
  Trash2, 
  Edit, 
  X, 
  ShieldAlert, 
  User, 
  Key, 
  Users as UsersIcon,
  Loader2,
  Lock
} from 'lucide-react';

const Users = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' or 'edit'
  const [selectedUser, setSelectedUser] = useState(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState('colaborador');

  // Error/Success States
  const [error, setError] = useState('');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await API.get('/users');
      setUsers(res.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenAddEdit = (userToEdit = null) => {
    setError('');
    if (userToEdit) {
      setModalMode('edit');
      setSelectedUser(userToEdit);
      setFormName(userToEdit.name);
      setFormUsername(userToEdit.username);
      setFormRole(userToEdit.role);
      setFormPassword(''); // Keep blank to not modify
    } else {
      setModalMode('add');
      setSelectedUser(null);
      setFormName('');
      setFormUsername('');
      setFormRole('colaborador');
      setFormPassword('');
    }
    setShowModal(true);
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    setError('');

    if (!formName.trim() || !formUsername.trim() || !formRole) {
      setError('Todos los campos obligatorios deben completarse.');
      return;
    }

    if (modalMode === 'add' && !formPassword) {
      setError('La contraseña es requerida para nuevos usuarios.');
      return;
    }

    const payload = {
      name: formName,
      username: formUsername,
      role: formRole
    };

    if (formPassword) {
      payload.password = formPassword;
    }

    try {
      if (modalMode === 'add') {
        await API.post('/users', payload);
      } else {
        await API.put(`/users/${selectedUser.id}`, payload);
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      console.error('Error saving user:', err);
      setError(err.response?.data?.error || 'Error al guardar el usuario.');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (userId === currentUser.id) {
      alert('No puedes eliminar tu propio usuario.');
      return;
    }

    if (window.confirm('¿Estás seguro de que deseas eliminar este usuario?')) {
      try {
        await API.delete(`/users/${userId}`);
        fetchUsers();
      } catch (err) {
        console.error('Error deleting user:', err);
        alert(err.response?.data?.error || 'Error al eliminar el usuario.');
      }
    }
  };

  if (currentUser?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center py-24 rounded-2xl border border-rose-100 bg-rose-50/20 text-rose-700">
        <ShieldAlert className="h-12 w-12 text-rose-500 mb-3 animate-bounce" />
        <h3 className="text-sm font-bold">Acceso Denegado</h3>
        <p className="text-xs text-rose-600/80 mt-1">Solo los administradores pueden gestionar usuarios.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Gestión de Usuarios</h2>
          <p className="text-xs text-slate-500">Crea, edita y administra los accesos y roles del personal corporativo.</p>
        </div>
        <button
          onClick={() => handleOpenAddEdit(null)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-brand-600/10 hover:bg-brand-500 transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Agregar Usuario</span>
        </button>
      </div>

      {/* Users Table / Grid */}
      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="h-10 w-10 animate-spin text-brand-600" />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Mobile User List (Hidden on desktop) */}
          <div className="block sm:hidden divide-y divide-slate-100">
            {users.map((u) => (
              <div key={u.id} className="p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 text-xs font-bold font-mono">
                      {u.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{u.name}</h4>
                      <p className="text-xs text-slate-400">@{u.username}</p>
                    </div>
                  </div>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium border ${
                    u.role === 'admin' 
                      ? 'bg-purple-50 text-purple-700 border-purple-100' 
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}>
                    {u.role === 'admin' ? 'Admin' : 'Colaborador'}
                  </span>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-50">
                  <button
                    onClick={() => handleOpenAddEdit(u)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-950 p-1.5 rounded-lg border border-slate-200"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => handleDeleteUser(u.id)}
                    disabled={u.id === currentUser.id}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg border border-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (Hidden on mobile) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-6 py-4">Usuario</th>
                  <th className="px-6 py-4">Username</th>
                  <th className="px-6 py-4">Rol</th>
                  <th className="px-6 py-4">Fecha Registro</th>
                  <th className="px-6 py-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-600 font-medium">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 flex items-center gap-2.5">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500/10 text-brand-700 font-bold">
                        {u.name[0].toUpperCase()}
                      </div>
                      <span className="font-bold text-slate-950">{u.name}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-500">@{u.username}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                        u.role === 'admin' 
                          ? 'bg-purple-50 text-purple-700 border-purple-100' 
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}>
                        {u.role === 'admin' ? 'Administrador' : 'Colaborador'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400">{new Date(u.created_at).toLocaleDateString('es-ES')}</td>
                    <td className="px-6 py-4 text-right space-x-1">
                      <button
                        onClick={() => handleOpenAddEdit(u)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                        title="Editar"
                      >
                        <Edit className="h-4.5 w-4.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        disabled={u.id === currentUser.id}
                        className="rounded p-1.5 text-rose-400 hover:bg-rose-50 hover:text-rose-700 transition-colors disabled:opacity-50"
                        title={u.id === currentUser.id ? 'No puedes eliminarte a ti mismo' : 'Eliminar'}
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* -------------------- ADD / EDIT USER MODAL -------------------- */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h3 className="text-sm font-bold text-slate-900">
                {modalMode === 'add' ? 'Registrar Nuevo Usuario' : 'Editar Datos de Usuario'}
              </h3>
              <button 
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveUser} className="p-5 space-y-4">
              {error && (
                <div className="flex items-center gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-600 border border-rose-100">
                  <ShieldAlert className="h-4 w-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Nombre Completo *</label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <User className="h-4.5 w-4.5" />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Juan Pérez"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 pl-10 pr-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Username */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Nombre de Usuario *</label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <span className="text-xs font-bold">@</span>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Ej. jperez"
                    value={formUsername}
                    onChange={(e) => setFormUsername(e.target.value.toLowerCase().trim())}
                    className="w-full rounded-lg border border-slate-200 pl-8 pr-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Contraseña {modalMode === 'edit' && '(dejar en blanco si no deseas cambiarla)'}
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Lock className="h-4.5 w-4.5" />
                  </div>
                  <input
                    type="password"
                    required={modalMode === 'add'}
                    placeholder="••••••••"
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 pl-10 pr-3 py-2 text-xs focus:border-brand-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Role Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Rol de Sistema *</label>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs focus:border-brand-500 focus:outline-none cursor-pointer"
                >
                  <option value="colaborador">Colaborador</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>

              {/* Submit Buttons */}
              <div className="border-t border-slate-100 pt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-brand-600/10 hover:bg-brand-500 cursor-pointer"
                >
                  {modalMode === 'add' ? 'Crear' : 'Actualizar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
