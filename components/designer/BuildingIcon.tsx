import React, { useState, useEffect } from 'react';

export const BuildingIcon: React.FC<{icon?: string, color: string, name: string}> = ({ icon, color, name }) => {
  const [currentSrc, setCurrentSrc] = useState(icon);
  const [failed, setFailed] = useState(false);
  const [attemptedFallback, setAttemptedFallback] = useState(false);

  useEffect(() => { setCurrentSrc(icon); setFailed(false); setAttemptedFallback(false); }, [icon]);

  const handleError = () => {
      if (currentSrc && currentSrc.includes('/icons/') && !attemptedFallback) {
          const fileName = currentSrc.split('/').pop();
          if (fileName) {
              setCurrentSrc(`./${fileName}`);
              setAttemptedFallback(true);
              return;
          }
      }
      setFailed(true);
  };

  if (currentSrc && !failed) {
    return <img src={currentSrc} alt={name} className="w-6 h-6 object-contain drop-shadow-md" onError={handleError} />;
  }

  // Fallback: show first letter of building name with color background
  return (
      <div
          className="w-6 h-6 rounded-sm flex items-center justify-center text-white text-xs font-bold shadow-sm ring-1 ring-white/20"
          style={{ backgroundColor: color }}
          title={`Icon missing: ${name}`}
      >
          {name.charAt(0).toUpperCase()}
      </div>
  );
};
