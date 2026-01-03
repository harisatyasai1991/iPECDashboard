import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { updateMyTimezone } from '@/lib/api';
import { COMMON_TIMEZONES, getTimezoneShortLabel, detectBrowserTimezone } from '@/lib/timezone';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Timezone selector component for the header
 * Shows current timezone and allows users to change it
 */
export default function TimezoneSelector({ compact = false }) {
  const { timezone, setTimezone, token } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleTimezoneChange = async (newTimezone) => {
    setSaving(true);
    try {
      // Update locally
      setTimezone(newTimezone);
      
      // If logged in, also save to server
      if (token) {
        await updateMyTimezone(newTimezone);
      }
      
      toast.success(`Timezone set to ${getTimezoneShortLabel(newTimezone)}`);
    } catch (error) {
      console.error('Failed to save timezone:', error);
      // Still update locally even if server fails
      toast.info('Timezone updated locally');
    } finally {
      setSaving(false);
      setIsOpen(false);
    }
  };

  const handleDetectTimezone = () => {
    const detected = detectBrowserTimezone();
    handleTimezoneChange(detected);
  };

  const currentTzLabel = getTimezoneShortLabel(timezone);
  const currentTzFull = COMMON_TIMEZONES.find(tz => tz.value === timezone)?.label || timezone;

  if (compact) {
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1 text-xs text-white/70 hover:text-white transition-colors"
          title={`Current timezone: ${currentTzFull}`}
        >
          <Globe className="w-3 h-3" />
          <span>{currentTzLabel}</span>
          <ChevronDown className="w-3 h-3" />
        </button>

        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-xl border border-slate-200 py-1 z-50 min-w-[240px] max-h-[300px] overflow-auto">
              <div className="px-3 py-2 border-b border-slate-100">
                <div className="text-xs font-semibold text-slate-500 uppercase">Timezone</div>
                <button
                  onClick={handleDetectTimezone}
                  className="text-xs text-[#019CDC] hover:underline mt-1"
                >
                  Auto-detect from browser
                </button>
              </div>
              {COMMON_TIMEZONES.map((tz) => (
                <button
                  key={tz.value}
                  onClick={() => handleTimezoneChange(tz.value)}
                  disabled={saving}
                  className={`w-full px-3 py-2 text-left text-sm hover:bg-slate-50 flex items-center justify-between ${
                    timezone === tz.value ? 'bg-blue-50 text-[#019CDC]' : 'text-slate-700'
                  }`}
                >
                  <span>{tz.label}</span>
                  {timezone === tz.value && <Check className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // Full size version for settings page
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">
        Timezone Preference
      </label>
      <div className="flex items-center gap-3">
        <select
          value={timezone}
          onChange={(e) => handleTimezoneChange(e.target.value)}
          disabled={saving}
          className="flex-1 h-10 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#019CDC]"
        >
          {COMMON_TIMEZONES.map((tz) => (
            <option key={tz.value} value={tz.value}>
              {tz.label}
            </option>
          ))}
        </select>
        <button
          onClick={handleDetectTimezone}
          disabled={saving}
          className="px-3 py-2 text-sm text-[#019CDC] hover:bg-blue-50 rounded-md border border-slate-200"
        >
          Auto-detect
        </button>
      </div>
      <p className="text-xs text-slate-500">
        Current: {currentTzFull}
      </p>
    </div>
  );
}

/**
 * Simple timezone indicator for headers
 */
export function TimezoneIndicator() {
  const { timezone } = useAuth();
  const label = getTimezoneShortLabel(timezone);
  
  return (
    <span className="text-xs text-slate-500 flex items-center gap-1" title={`All times shown in ${timezone}`}>
      <Globe className="w-3 h-3" />
      {label}
    </span>
  );
}
