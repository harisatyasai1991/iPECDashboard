import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { LogOut, ChevronDown } from 'lucide-react';
import TimezoneSelector from '@/components/TimezoneSelector';

export const PublicHeader = ({ phases = [], selectedPhaseId = '', onPhaseChange, selectedPhaseInfo }) => {
  return (
    <header className="bg-[#16204b] border-b border-slate-700 sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img 
              src="https://ipecuk.com/wp-content/themes/ipec/images/logo-white.png" 
              alt="iPEC Logo" 
              className="h-12"
            />
            <div className="border-l border-white/30 pl-3 h-12 flex flex-col justify-center">
              <h1 className="text-xl font-heading font-bold text-white leading-tight">Project Tracking</h1>
              <p className="text-white/80 text-xs">Real-time monitoring</p>
            </div>
          </div>
          
          {/* Phase Selector in Header */}
          <div className="flex items-center gap-4">
            {phases.length > 0 && onPhaseChange && (
              <div className="flex items-center gap-3">
                <span className="text-white/70 text-sm hidden sm:inline">Viewing:</span>
                <div className="relative">
                  <select
                    value={selectedPhaseId}
                    onChange={(e) => onPhaseChange(e.target.value)}
                    data-testid="phase-selector"
                    className="appearance-none bg-white/10 border border-white/30 rounded-lg px-4 py-2 pr-10 text-sm font-semibold text-white cursor-pointer hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 min-w-[160px]"
                  >
                    <option value="" className="text-slate-900">All Phases</option>
                    {phases.map((phase) => (
                      <option key={phase.id} value={phase.id} className="text-slate-900">
                        {phase.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/70 pointer-events-none" />
                </div>
                {selectedPhaseInfo && (
                  <span className="text-white/60 text-xs hidden lg:inline">
                    {selectedPhaseInfo.start_date && (
                      <>({new Date(selectedPhaseInfo.start_date).toLocaleDateString()} - {new Date(selectedPhaseInfo.target_end_date).toLocaleDateString()})</>
                    )}
                  </span>
                )}
              </div>
            )}
            <a
              href="/login"
              data-testid="login-link"
              className="bg-white hover:bg-slate-100 text-[#16204b] font-medium px-5 py-2 rounded-md shadow-sm transition-all active:scale-95 text-sm"
            >
              Project Manager Login
            </a>
          </div>
        </div>
      </div>
    </header>
  );
};

export const AdminHeader = ({ title, subtitle }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-[#16204b] border-b border-slate-700 sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <a href="/admin" className="flex items-center gap-3">
              <img 
                src="https://ipecuk.com/wp-content/themes/ipec/images/logo-white.png" 
                alt="iPEC Logo" 
                className="h-12"
              />
              <div className="border-l border-white/30 pl-3 h-12 flex flex-col justify-center">
                <h1 className="text-xl font-heading font-bold text-white leading-tight">{title || 'Admin Dashboard'}</h1>
                <p className="text-white/80 text-xs">{subtitle || `Welcome, ${user?.username}`}</p>
              </div>
            </a>
          </div>
          <div className="flex items-center gap-4">
            {/* Timezone Selector */}
            <TimezoneSelector compact />
            
            <a
              href="/"
              className="text-white hover:text-white/80 font-medium px-4 py-2 rounded-md transition-all text-sm"
            >
              View Public Dashboard
            </a>
            <button
              onClick={handleLogout}
              data-testid="logout-button"
              className="bg-white hover:bg-slate-100 text-[#16204b] font-medium px-6 py-2.5 rounded-md transition-all flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
