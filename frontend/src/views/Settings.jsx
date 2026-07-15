import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Settings as SettingsIcon, User, Shield, Info, HardDrive, RefreshCw } from 'lucide-react';

const Settings = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header Panel */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <SettingsIcon className="h-6 w-6 text-brand-600" />
          Configuración
        </h2>
        <p className="text-xs text-slate-500">Visualiza la información de tu cuenta y los detalles de la aplicación.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left 2 Columns: User Profile Card */}
        <div className="md:col-span-2 space-y-6">
          {/* Profile Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <User className="h-4.5 w-4.5 text-slate-400" />
              Perfil de Usuario
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Nombre Completo</span>
                <span className="text-xs font-bold text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-100 block">{user?.name}</span>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Nombre de Usuario</span>
                <span className="text-xs font-bold text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-100 block">@{user?.username}</span>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Rol Asignado</span>
              <div className="flex items-center gap-2 mt-1">
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold border capitalize ${
                  user?.role === 'admin' 
                    ? 'bg-purple-50 text-purple-700 border-purple-100' 
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}>
                  {user?.role === 'admin' ? 'Administrador' : 'Colaborador'}
                </span>
                <p className="text-[10px] text-slate-400">
                  {user?.role === 'admin' 
                    ? 'Tienes acceso total para crear, editar y eliminar proyectos y usuarios.'
                    : 'Tienes acceso de lectura para tus proyectos y puedes actualizar su estado y comentar.'
                  }
                </p>
              </div>
            </div>
          </div>

          {/* System Config Mock */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Shield className="h-4.5 w-4.5 text-slate-400" />
              Seguridad del Sistema
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Las sesiones de usuario expiran automáticamente después de 24 horas. Los tokens JWT se almacenan de forma segura de manera local. Las contraseñas en base de datos están cifradas utilizando el algoritmo adaptativo robusto bcryptjs.
            </p>
          </div>
        </div>

        {/* Right Column: App Information & Database health */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Info className="h-4.5 w-4.5 text-slate-400" />
              Información de la App
            </h3>
            
            <div className="space-y-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Nombre:</span>
                <span className="font-bold text-slate-800">GestorPro</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Versión:</span>
                <span className="font-bold text-slate-800">1.0.0</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Licencia:</span>
                <span className="font-bold text-slate-800">MIT Interna</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Entorno:</span>
                <span className="font-bold text-brand-600 bg-brand-50 border border-brand-100 rounded px-1.5 py-0.5 text-[10px]">Local Dev</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <HardDrive className="h-4.5 w-4.5 text-slate-400" />
              Estado de Base de Datos
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Motor DB:</span>
                <span className="font-bold text-slate-800">SQLite 3</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Estado:</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-emerald-100 animate-pulse" />
                  Saludable
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
