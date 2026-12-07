import React from 'react';

// Grafismos inspirados nas pinturas rupestres da Serra da Capivara (São Raimundo
// Nonato): figuras humanas de braços erguidos e veados, em traço chapado cor de
// óxido de ferro. Usados no "carregando", na página 404 e nas telas vazias.
// Desenhos simples feitos para o OPEPI, não cópias de painéis específicos.

const COR = '#8E4A2E';

export const FiguraHumana = ({ cor = COR, className = '', style, bracos = 'erguidos' }) => (
  <svg viewBox="0 0 40 60" className={className} style={style} aria-hidden="true" fill="none" stroke={cor} strokeLinecap="round" strokeLinejoin="round">
    <circle cx="20" cy="8" r="4.6" fill={cor} stroke="none" />
    <path d="M20 14 L20 34" strokeWidth="4.2" />
    {bracos === 'erguidos'
      ? <path d="M20 19 L11 9 M20 19 L29 9" strokeWidth="3" />
      : <path d="M20 19 L9 25 M20 19 L31 25" strokeWidth="3" />}
    <path d="M20 34 L12 53 M20 34 L28 53" strokeWidth="3.2" />
  </svg>
);

export const Veado = ({ cor = COR, className = '', style }) => (
  <svg viewBox="0 0 80 60" className={className} style={style} aria-hidden="true" fill="none" stroke={cor} strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="38" cy="30" rx="19" ry="7.5" fill={cor} stroke="none" />
    <path d="M53 27 L61 13" strokeWidth="5" />
    <ellipse cx="64.5" cy="11" rx="5.5" ry="3.4" fill={cor} stroke="none" transform="rotate(-18 64.5 11)" />
    <path d="M62 8 L59 1 M60.5 4 L56.5 2 M66 7.5 L70 1 M68.5 4 L73 3" strokeWidth="1.8" />
    <path d="M24 33 L20 54 M30 35 L29 55 M46 35 L48 55 M52 32 L57 53" strokeWidth="3" />
    <path d="M20 27 L13 23" strokeWidth="3" />
  </svg>
);

// Cena: um veado e duas figuras humanas, para a 404 e telas vazias
export const CenaRupestre = ({ className = '', cor = COR }) => (
  <div className={`flex items-end justify-center gap-1 ${className}`} aria-hidden="true">
    <FiguraHumana cor={cor} className="h-14 w-auto" />
    <FiguraHumana cor={cor} className="h-12 w-auto" bracos="abertos" />
    <Veado cor={cor} className="ml-2 h-14 w-auto" />
  </div>
);

// "Carregando": três figuras numa roda, pulando uma depois da outra
export const CarregandoRupestre = ({ tamanho = 'h-10' }) => (
  <div className="flex items-end justify-center gap-1.5" aria-hidden="true">
    {[0, 1, 2].map((i) => (
      <FiguraHumana key={i} className={`${tamanho} w-auto animate-pulo-rupestre`} style={{ animationDelay: `${i * 0.16}s` }} bracos={i === 1 ? 'abertos' : 'erguidos'} />
    ))}
  </div>
);
