import React from 'react';
import type { Exercise } from '../../types/fitness';

interface Props {
  diagramKey: Exercise['diagramKey'];
}

export const ExerciseDiagram: React.FC<Props> = ({ diagramKey }) => {
  const renderPose = (phase: 'start' | 'finish') => {
    const isStart = phase === 'start';
    switch (diagramKey) {
      case 'press':
      case 'incline_press':
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <line x1="20" y1="68" x2="120" y2={diagramKey === 'incline_press' ? '48' : '68'} stroke="currentColor" strokeOpacity="0.3" strokeWidth="5" strokeLinecap="round" />
            <circle cx="38" cy={diagramKey === 'incline_press' ? '44' : '54'} r="7" fill="#93a1b0" />
            <line x1="45" y1={diagramKey === 'incline_press' ? '48' : '58'} x2="90" y2="58" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
            <line x1="65" y1="58" x2="65" y2={isStart ? '42' : '20'} stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
            <rect x="55" y={isStart ? '37' : '15'} width="20" height="6" rx="2" fill="#34d399" />
          </svg>
        );
      case 'fly':
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <circle cx="70" cy="24" r="8" fill="#93a1b0" />
            <rect x="58" y="34" width="24" height="34" rx="6" fill="#475569" />
            {isStart ? (
              <>
                <line x1="58" y1="40" x2="26" y2="44" stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
                <line x1="82" y1="40" x2="114" y2="44" stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <line x1="58" y1="40" x2="66" y2="48" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
                <line x1="82" y1="40" x2="74" y2="48" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
              </>
            )}
          </svg>
        );
      case 'shoulder_press':
      case 'lateral_raise':
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <circle cx="70" cy="26" r="8" fill="#93a1b0" />
            <line x1="70" y1="34" x2="70" y2="70" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
            {diagramKey === 'shoulder_press' ? (
              <>
                <line x1="56" y1="40" x2="46" y2={isStart ? '28' : '12'} stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
                <line x1="84" y1="40" x2="94" y2={isStart ? '28' : '12'} stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <line x1="60" y1="40" x2={isStart ? '54' : '24'} y2={isStart ? '64' : '40'} stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
                <line x1="80" y1="40" x2={isStart ? '86' : '116'} y2={isStart ? '64' : '40'} stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
              </>
            )}
          </svg>
        );
      case 'pulldown':
      case 'pushdown':
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <line x1="25" y1="12" x2="115" y2="12" stroke="currentColor" strokeOpacity="0.3" strokeWidth="4" />
            <circle cx="70" cy="36" r="8" fill="#93a1b0" />
            <line x1="70" y1="44" x2="70" y2="74" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
            <line x1="56" y1="46" x2="46" y2={isStart ? '20' : '42'} stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
            <line x1="84" y1="46" x2="94" y2={isStart ? '20' : '42'} stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
            <line x1="40" y1={isStart ? '18' : '42'} x2="100" y2={isStart ? '18' : '42'} stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
          </svg>
        );
      case 'row':
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <circle cx="48" cy="30" r="7" fill="#93a1b0" />
            <line x1="52" y1="36" x2="52" y2="68" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
            <line x1="52" y1="68" x2="98" y2="68" stroke="#e2e8f0" strokeWidth="5" strokeLinecap="round" />
            <line x1="54" y1="44" x2={isStart ? '96' : '64'} y2="48" stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
            <circle cx={isStart ? '98' : '66'} cy="48" r="5" fill="#34d399" />
          </svg>
        );
      case 'curl':
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <circle cx="60" cy="22" r="8" fill="#93a1b0" />
            <line x1="60" y1="30" x2="60" y2="74" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
            <line x1="60" y1="38" x2="60" y2="54" stroke="#10b981" strokeWidth="4" strokeLinecap="round" />
            <line x1="60" y1="54" x2={isStart ? '62' : '78'} y2={isStart ? '74' : '36'} stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
          </svg>
        );
      case 'leg_press':
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <line x1="28" y1="46" x2="46" y2="68" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
            <circle cx="32" cy="36" r="7" fill="#93a1b0" />
            <line x1="46" y1="68" x2={isStart ? '76' : '96'} y2={isStart ? '48' : '32'} stroke="#10b981" strokeWidth="5" strokeLinecap="round" />
            <line x1={isStart ? '72' : '94'} y1={isStart ? '40' : '24'} x2={isStart ? '84' : '106'} y2={isStart ? '54' : '38'} stroke="#34d399" strokeWidth="5" strokeLinecap="round" />
          </svg>
        );
      case 'leg_extension':
      case 'leg_curl':
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <circle cx="48" cy="24" r="7" fill="#93a1b0" />
            <line x1="48" y1="32" x2="48" y2="56" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
            <line x1="48" y1="56" x2="78" y2="56" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
            <line
              x1="78"
              y1="56"
              x2={diagramKey === 'leg_extension' ? (isStart ? '78' : '112') : (isStart ? '112' : '64')}
              y2={diagramKey === 'leg_extension' ? (isStart ? '80' : '56') : (isStart ? '56' : '80')}
              stroke="#10b981"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>
        );
      case 'glute_bridge':
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <line x1="16" y1="74" x2="124" y2="74" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
            <circle cx="32" cy="64" r="6" fill="#93a1b0" />
            <line x1="38" y1="68" x2="74" y2={isStart ? '68' : '44'} stroke="#10b981" strokeWidth="6" strokeLinecap="round" />
            <line x1="74" y1={isStart ? '68' : '44'} x2="104" y2="72" stroke="#34d399" strokeWidth="5" strokeLinecap="round" />
          </svg>
        );
      case 'calf_raise':
      case 'carry':
      default:
        return (
          <svg viewBox="0 0 140 90" className="w-full h-24">
            <circle cx="70" cy={isStart ? '22' : '16'} r="7" fill="#93a1b0" />
            <line x1="70" y1={isStart ? '30' : '24'} x2="70" y2={isStart ? '74' : '66'} stroke="#10b981" strokeWidth="6" strokeLinecap="round" />
            <line x1="48" y1="76" x2="92" y2="76" stroke="currentColor" strokeOpacity="0.3" strokeWidth="4" />
          </svg>
        );
    }
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-2.5 text-center">
        {renderPose('start')}
        <p className="text-[11px] font-medium text-[var(--vf-text-muted)] mt-1">Start Position</p>
      </div>
      <div className="rounded-xl border border-[var(--vf-border)] bg-[var(--vf-surface-elevated)] p-2.5 text-center">
        {renderPose('finish')}
        <p className="text-[11px] font-medium text-emerald-400 mt-1">Finish Position</p>
      </div>
    </div>
  );
};
