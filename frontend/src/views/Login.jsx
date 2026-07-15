import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FolderKanban, Lock, User, AlertCircle, Loader2 } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Por favor, ingresa tu usuario y contraseña.');
      return;
    }

    setError('');
    setLoading(true);

    const result = await login(username, password);

    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-900">
      {/* Left Column: Login Form */}
      <div className="flex w-full flex-col justify-center px-6 py-12 md:w-1/2 lg:w-2/5 xl:w-[35%] bg-slate-950 border-r border-slate-800/50">
        <div className="mx-auto w-full max-w-sm">
          {/* Logo */}
          <div className="flex items-center gap-2 mb-8 justify-center md:justify-start">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-lg shadow-brand-500/20">
              <FolderKanban className="h-6 w-6" />
            </div>
            <span className="text-xl font-bold text-white tracking-wide">GestorPro</span>
          </div>

          {/* Titles */}
          <div className="text-center md:text-left mb-8">
            <h2 className="text-2xl font-bold text-white tracking-tight">Bienvenido de nuevo</h2>
            <p className="mt-2 text-sm text-slate-400">Ingresa tus credenciales para acceder al sistema.</p>
          </div>

          {/* Form */}
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-400 border border-rose-500/20">
                <AlertCircle className="h-4.5 w-4.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Username Input */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400" htmlFor="username">
                Usuario
              </label>
              <div className="relative mt-2">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <User className="h-4.5 w-4.5" />
                </div>
                <input
                  id="username"
                  type="text"
                  required
                  placeholder="admin, juan, maria"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="block w-full rounded-lg border border-slate-800 bg-slate-900/50 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-brand-500 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-colors"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400" htmlFor="password">
                Contraseña
              </label>
              <div className="relative mt-2">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Lock className="h-4.5 w-4.5" />
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-lg border border-slate-800 bg-slate-900/50 py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-brand-500 focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-colors"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/20 hover:bg-brand-500 hover:shadow-brand-500/30 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:opacity-50 transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Cargando...</span>
                </>
              ) : (
                <span>Iniciar Sesión</span>
              )}
            </button>
          </form>

          {/* Test Users Help info */}
          <div className="mt-8 rounded-lg bg-slate-900/40 p-4 border border-slate-800/40 text-xs text-slate-400">
            <span className="font-semibold text-white block mb-1">Cuentas de prueba:</span>
            <ul className="space-y-1 list-disc list-inside">
              <li>Administrador: <code className="text-brand-400">admin</code> / <code className="text-brand-400">admin123</code></li>
              <li>Colaborador: <code className="text-brand-400">juan</code> o <code className="text-brand-400">maria</code> / <code className="text-brand-400">user123</code></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Right Column: Visual Showcase (Hidden on Mobile) */}
      <div className="hidden md:flex md:w-1/2 lg:w-3/5 xl:w-[65%] flex-col justify-between p-12 bg-gradient-to-br from-brand-900/40 via-slate-950 to-slate-950 relative overflow-hidden">
        {/* Background Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30" />
        
        {/* Decorative Blur Orbs */}
        <div className="absolute top-1/4 left-1/4 h-72 w-72 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-teal-500/10 blur-3xl" />

        <div className="relative flex items-center justify-end text-slate-400 text-xs">
          <span>Gestión Interna Corporativa</span>
        </div>

        <div className="relative max-w-xl mx-auto my-auto text-center md:text-left">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/10 px-3 py-1 text-xs font-medium text-brand-400 border border-brand-500/20 mb-6">
            Dashboard & Colaboración
          </span>
          <h1 className="text-4xl lg:text-5xl font-black text-white leading-tight">
            Asigna proyectos, sigue avances y colabora con tu equipo.
          </h1>
          <p className="mt-4 text-base lg:text-lg text-slate-400 leading-relaxed">
            Una plataforma ligera y rápida para planificar tareas, monitorear prioridades, actualizar estados y sincronizar con tu departamento.
          </p>
        </div>

        <div className="relative flex items-center justify-between text-slate-500 text-xs border-t border-slate-800/60 pt-6">
          <span>© 2026 GestorPro Inc.</span>
          <span>v1.0.0</span>
        </div>
      </div>
    </div>
  );
};

export default Login;
