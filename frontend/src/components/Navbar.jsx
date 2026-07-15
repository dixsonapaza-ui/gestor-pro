import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Menu, Bell, User, Calendar, Shield } from 'lucide-react';

const Navbar = ({ toggleSidebar }) => {
  const { user } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);

  // Mock notifications
  const notifications = [
    { id: 1, text: 'Fuiste asignado al proyecto "Rediseño de Sitio Web"', time: 'Hace 5m' },
    { id: 2, text: 'María Gómez comentó en tu proyecto', time: 'Hace 2h' },
  ];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Buenos días';
    if (hour < 18) return 'Buenas tardes';
    return 'Buenas noches';
  };

  const formatDate = () => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date().toLocaleDateString('es-ES', options);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/80 px-6 backdrop-blur-md">
      {/* Mobile Toggle & Greeting */}
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-6 w-6" />
        </button>
        
        <div className="hidden sm:block">
          <h1 className="text-sm font-semibold text-slate-800">{getGreeting()}, {user?.name.split(' ')[0]}</h1>
          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span className="capitalize">{formatDate()}</span>
          </p>
        </div>
      </div>

      {/* Action Icons */}
      <div className="flex items-center gap-4">
        {/* Notifications Icon */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
          >
            <span className="sr-only">Notifications</span>
            <Bell className="h-5 w-5" />
            <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowNotifications(false)}
              />
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-100 bg-white p-2 shadow-xl ring-1 ring-slate-900/5 z-50">
                <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">Notificaciones</span>
                  <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-600">Nuevas</span>
                </div>
                <div className="divide-y divide-slate-50">
                  {notifications.map((n) => (
                    <div key={n.id} className="p-3 text-left hover:bg-slate-50 rounded-lg transition-colors cursor-pointer">
                      <p className="text-xs text-slate-700 font-medium leading-relaxed">{n.text}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">{n.time}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* User profile capsule */}
        <div className="flex items-center gap-2 rounded-full bg-slate-50 border border-slate-100 pl-2 pr-3 py-1">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-white font-semibold text-xs shadow-sm">
            {user?.name ? user.name[0] : 'U'}
          </div>
          <div className="text-left leading-none hidden md:block">
            <p className="text-xs font-semibold text-slate-800">{user?.name.split(' ')[0]}</p>
            <span className="text-[9px] text-slate-400 capitalize flex items-center gap-0.5 mt-0.5">
              <Shield className="h-2 w-2 text-brand-500" />
              {user?.role}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
