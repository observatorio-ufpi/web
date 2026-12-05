import React from 'react';

// Divisória com o recorte das serras do sul do Piauí (chapadas e paredões da
// Capivara): substitui a linha reta entre seções. Só decoração.
const DivisoriaSerra = ({ className = '', cor = '#EBD8CC' }) => (
  <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className={`block h-10 w-full md:h-14 ${className}`} aria-hidden="true">
    <path
      fill={cor}
      d="M0 60 V44 L60 41 L95 28 L150 28 L170 36 L240 35 L270 21 L340 20 L360 31 L430 32 L470 42 L560 41 L590 25 L650 24 L668 15 L730 15 L752 28 L820 31 L860 39 L930 38 L960 27 L1010 26 L1030 35 L1110 36 L1150 43 L1200 42 V60 Z"
    />
    <path
      fill="none"
      stroke="#8E4A2E"
      strokeOpacity="0.35"
      strokeWidth="1.2"
      vectorEffect="non-scaling-stroke"
      d="M0 44 L60 41 L95 28 L150 28 L170 36 L240 35 L270 21 L340 20 L360 31 L430 32 L470 42 L560 41 L590 25 L650 24 L668 15 L730 15 L752 28 L820 31 L860 39 L930 38 L960 27 L1010 26 L1030 35 L1110 36 L1150 43 L1200 42"
    />
  </svg>
);

export default DivisoriaSerra;
