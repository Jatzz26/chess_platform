import { Link, Outlet, useLocation } from 'react-router-dom';
import { Palette, Volume2, Shield, User, ChevronRight, Settings as SettingsIcon } from 'lucide-react';

const categories = [
  {
    id: 'themes',
    name: 'Board Themes',
    desc: 'Customize the colors, piece designs, and board appearance.',
    icon: Palette,
    path: 'themes',
    color: 'text-emerald-400 bg-emerald-500/10',
    enabled: true,
  },
  {
    id: 'profile',
    name: 'Profile Settings',
    desc: 'Manage your profile nickname, email, and security settings.',
    icon: User,
    path: '#',
    color: 'text-blue-400 bg-blue-500/10',
    enabled: false,
  },
  {
    id: 'audio',
    name: 'Audio & Sound',
    desc: 'Configure sounds for moves, captures, checkmates, and clocks.',
    icon: Volume2,
    path: '#',
    color: 'text-amber-400 bg-amber-500/10',
    enabled: false,
  },
  {
    id: 'privacy',
    name: 'Privacy & Security',
    desc: 'Manage account credentials and visual privacy settings.',
    icon: Shield,
    path: '#',
    color: 'text-purple-400 bg-purple-500/10',
    enabled: false,
  },
];

export const Settings = () => {
  const location = useLocation();
  const isRootSettings = location.pathname === '/settings' || location.pathname === '/settings/';

  return (
    <div className="px-4 py-6 md:px-8 w-full max-w-5xl mx-auto text-textMain select-none">
      
      {/* Title Header */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#383531] to-[#282623] flex items-center justify-center border border-[#3e3a38]/50 shadow-md">
          <SettingsIcon className="w-5 h-5 text-gray-300" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Settings</h1>
          <p className="text-xs text-gray-400 mt-0.5">Manage preferences, board graphics, and configurations</p>
        </div>
      </div>

      {isRootSettings ? (
        // Settings grid panel for dashboard root
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => (
            <div key={cat.id} className="relative group">
              {cat.enabled ? (
                <Link
                  to={cat.path}
                  className="flex items-start justify-between p-5 rounded-2xl bg-[#1d1b19]/60 border border-[#3e3a38]/60 hover:border-emerald-500/50 hover:bg-[#282624]/80 transition-all duration-300 shadow-md hover:shadow-emerald-500/5"
                >
                  <div className="flex gap-4">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-emerald-500/10 ${cat.color}`}>
                      <cat.icon className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white group-hover:text-emerald-400 transition-colors text-base">{cat.name}</h3>
                      <p className="text-gray-400 text-xs mt-1 leading-relaxed">{cat.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-emerald-400 transition-colors shrink-0 mt-1" />
                </Link>
              ) : (
                <div
                  className="flex items-start justify-between p-5 rounded-2xl bg-[#1d1b19]/35 border border-[#3e3a38]/30 opacity-60 cursor-not-allowed"
                >
                  <div className="flex gap-4">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-transparent ${cat.color} filter grayscale`}>
                      <cat.icon className="w-5.5 h-5.5 text-gray-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-300 text-base">
                        {cat.name} 
                        <span className="text-[10px] bg-[#282624] text-gray-400 px-2 py-0.5 rounded font-normal ml-2">Coming Soon</span>
                      </h3>
                      <p className="text-gray-500 text-xs mt-1 leading-relaxed">{cat.desc}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        // Split-screen sidebar layout for nested settings
        <div className="flex flex-col md:flex-row gap-8 w-full items-start">
          {/* Navigation Sidebar */}
          <div className="w-full md:w-80 shrink-0 bg-[#1d1b19]/60 border border-[#3e3a38]/60 rounded-2xl p-4 space-y-1 shadow-md">
            {categories.map((cat) => {
              const isActive = location.pathname.endsWith(cat.path);
              return cat.enabled ? (
                <Link
                  key={cat.id}
                  to={cat.path}
                  className={`flex items-center gap-3.5 px-4 py-3.5 rounded-xl transition-all duration-200 group border text-sm font-semibold ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-500/10 to-green-600/5 text-emerald-400 border-emerald-500/30'
                      : 'text-gray-300 hover:text-white bg-transparent border-transparent hover:bg-[#282624]/60'
                  }`}
                >
                  <cat.icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-emerald-400' : 'text-gray-400 group-hover:text-white'}`} />
                  <span className="flex-1 text-left">{cat.name}</span>
                  <ChevronRight className={`w-4 h-4 text-gray-500 ${isActive ? 'text-emerald-400' : 'opacity-0 group-hover:opacity-100 transition-opacity'}`} />
                </Link>
              ) : (
                <div
                  key={cat.id}
                  className="flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-gray-500 opacity-50 cursor-not-allowed border border-transparent text-sm font-semibold"
                >
                  <cat.icon className="w-5 h-5 shrink-0" />
                  <span className="flex-1 text-left">{cat.name}</span>
                  <span className="text-[9px] font-normal px-1.5 py-0.5 rounded bg-[#161513]">Soon</span>
                </div>
              );
            })}
          </div>

          {/* Settings Detail Panels */}
          <div className="flex-1 w-full bg-[#1d1b19]/60 border border-[#3e3a38]/60 rounded-2xl overflow-hidden shadow-lg min-h-[400px]">
            <Outlet />
          </div>
        </div>
      )}
    </div>
  );
};
