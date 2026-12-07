import React from 'react';

// ✓ que se desenha quando aparece (quem cumpriu o mínimo legal).
// Sem animação para quem pediu menos movimento no sistema (regra em index.css).
const CheckAnimado = ({ cor = 'currentColor', className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none">
    <circle cx="12" cy="12" r="10.5" stroke={cor} strokeWidth="1.6" opacity="0.25" />
    <path className="check-animado" d="M6.5 12.5 L10.3 16.2 L17.6 8.3" stroke={cor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default CheckAnimado;
