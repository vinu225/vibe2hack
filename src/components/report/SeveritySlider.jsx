import React from 'react';

function SeveritySlider({ value, onChange }) {
  // Get color configurations based on current severity value
  const getSeverityStyle = (val) => {
    switch (val) {
      case 1:
        return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Minor', accent: 'accent-emerald-600' };
      case 2:
        return { bg: 'bg-green-50 text-green-700 border-green-200', label: 'Low', accent: 'accent-green-600' };
      case 3:
        return { bg: 'bg-amber-50 text-amber-700 border-amber-200', label: 'Moderate', accent: 'accent-amber-500' };
      case 4:
        return { bg: 'bg-orange-50 text-orange-700 border-orange-200', label: 'Severe', accent: 'accent-orange-500' };
      case 5:
        return { bg: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Emergency', accent: 'accent-rose-600' };
      default:
        return { bg: 'bg-slate-50 text-slate-700 border-slate-200', label: 'Unknown', accent: 'accent-blue-600' };
    }
  };

  const style = getSeverityStyle(value);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Severity Level (1-5)
        </label>
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${style.bg}`}>
          Level {value}: {style.label}
        </span>
      </div>

      <div className="space-y-2">
        <input
          type="range"
          min="1"
          max="5"
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value))}
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-200 transition-all ${style.accent}`}
        />
        
        {/* Dynamic Gradient Bar visual */}
        <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 opacity-80" />
      </div>

      <div className="flex justify-between text-[11px] text-slate-400 font-bold px-1">
        <span>1 - Minor</span>
        <span className="text-slate-200">|</span>
        <span>3 - Moderate</span>
        <span className="text-slate-200">|</span>
        <span>5 - Emergency</span>
      </div>
    </div>
  );
}

export default SeveritySlider;
