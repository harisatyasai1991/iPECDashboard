import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';

/**
 * Reusable header component for admin sub-pages
 * Provides consistent navigation with Back and Home buttons
 */
export default function AdminPageHeader({ 
  title, 
  subtitle, 
  icon: Icon, 
  iconBgColor = 'bg-[#019CDC]/10',
  iconColor = 'text-[#019CDC]',
  backPath = null,  // If null, uses navigate(-1)
  showHomeButton = true 
}) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (backPath) {
      navigate(backPath);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="mb-6">
      {/* Navigation Buttons */}
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-900 text-sm font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        {showHomeButton && (
          <>
            <span className="text-slate-300">|</span>
            <button
              onClick={() => navigate('/admin')}
              className="flex items-center gap-2 text-slate-600 hover:text-slate-900 text-sm font-medium transition-colors"
            >
              <Home className="w-4 h-4" />
              Admin Home
            </button>
          </>
        )}
      </div>
      
      {/* Page Title Section */}
      <div className="flex items-center gap-3">
        {Icon && (
          <div className={`${iconBgColor} p-2 rounded-lg`}>
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
