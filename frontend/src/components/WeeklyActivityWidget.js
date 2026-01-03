import React from 'react';
import { CheckCircle2, Clock, CalendarDays } from 'lucide-react';
import { formatDateOnly } from '@/lib/timezone';

const formatDate = (dateStr) => {
  return formatDateOnly(dateStr, { month: 'short', day: 'numeric' });
};

export default function WeeklyActivityWidget({ data, loading }) {
  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 animate-pulse">
        <div className="h-3 bg-slate-200 rounded w-1/2 mb-3"></div>
        <div className="grid grid-cols-2 gap-3">
          <div className="h-10 bg-slate-100 rounded"></div>
          <div className="h-10 bg-slate-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
        <p className="text-slate-500 text-xs">No activity data available</p>
      </div>
    );
  }

  const { recently_completed, recently_completed_count, in_progress, in_progress_count, coming_up, coming_up_count } = data;

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
      <div className="flex items-center gap-1.5 mb-3">
        <CalendarDays className="w-4 h-4 text-amber-500" />
        <h3 className="font-semibold text-slate-900 text-xs">This Week's Activity</h3>
      </div>

      {/* Two column layout: Completed | Coming Up */}
      <div className="grid grid-cols-2 gap-3 mb-2.5">
        {/* Completed */}
        <div className="flex items-start gap-1.5">
          <CheckCircle2 className="w-3 h-3 text-green-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-medium text-slate-600">Completed ({recently_completed_count})</span>
            {recently_completed && recently_completed.length > 0 ? (
              <div className="text-[10px] text-slate-500 truncate">
                {recently_completed.slice(0, 1).map(r => r.substation_name).join(', ')}
                {recently_completed.length > 1 && ` +${recently_completed.length - 1}`}
              </div>
            ) : (
              <div className="text-[10px] text-slate-400">No recent</div>
            )}
          </div>
        </div>

        {/* Coming Up */}
        <div className="flex items-start gap-1.5">
          <CalendarDays className="w-3 h-3 text-violet-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-medium text-slate-600">Coming Up ({coming_up_count})</span>
            {coming_up && coming_up.length > 0 ? (
              <div className="text-[10px] text-violet-600 truncate">
                {coming_up[0].substation_name} - {formatDate(coming_up[0].earliest_date)}
                {coming_up.length > 1 && ` +${coming_up.length - 1}`}
              </div>
            ) : (
              <div className="text-[10px] text-slate-400">None scheduled</div>
            )}
          </div>
        </div>
      </div>

      {/* In Progress - full width */}
      <div className="flex items-start gap-1.5 pt-2 border-t border-slate-100">
        <Clock className="w-3 h-3 text-blue-500 mt-0.5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <span className="text-[10px] font-medium text-slate-600">In Progress ({in_progress_count})</span>
          {in_progress && in_progress.length > 0 ? (
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
              {in_progress.slice(0, 3).map((item, idx) => (
                <span key={idx} className="text-[10px] text-slate-600">
                  {item.substation_name} <span className="text-blue-600 font-medium">{item.progress_percent}%</span>
                </span>
              ))}
              {in_progress.length > 3 && (
                <span className="text-[10px] text-slate-400">+{in_progress.length - 3} more</span>
              )}
            </div>
          ) : (
            <div className="text-[10px] text-slate-400">None active</div>
          )}
        </div>
      </div>
    </div>
  );
}
