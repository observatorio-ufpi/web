import React, { useId, useState } from 'react';
import { GLOSSARIO } from '../../utils/glossario';

// Texto com os termos técnicos explicados no próprio lugar: o termo ganha um
// sublinhado pontilhado e, ao passar o mouse, tocar ou focar com o teclado,
// mostra a definição do glossário (utils/glossario.js). Só a 1ª ocorrência de
// cada termo no texto é marcada, para não poluir.

// termo como aparece no texto -> termo do glossário
const TERMOS = [
  ['complementação da União', 'Complementação da União'],
  ['resultado líquido do Fundeb', 'Resultado líquido do Fundeb'],
  ['despesas de capital', 'Despesas de capital'],
  ['pessoal inativo', 'Pessoal inativo'],
  ['salário-educação', 'Salário-educação'],
  ['MDE', 'MDE'],
  ['Fundeb', 'Fundeb'],
  ['VAAF', 'VAAF'],
  ['VAAT', 'VAAT'],
  ['VAAR', 'VAAR'],
  ['RPEB', 'RPEB'],
  ['FPM', 'FPM'],
  ['ICMS', 'Cota-parte do ICMS'],
  ['IPVA', 'Cota-parte do IPVA'],
  ['IPTU', 'IPTU'],
  ['ITBI', 'ITBI'],
  ['ISS', 'ISS'],
  ['IRRF', 'IRRF- municipais'],
];
const DEFINICOES = Object.fromEntries(
  TERMOS.map(([noTexto, termo]) => [noTexto.toLowerCase(), GLOSSARIO.find((g) => g.termo === termo)?.texto]).filter(([, t]) => t)
);
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const REGEX = new RegExp(`(?<![\\p{L}\\d])(${TERMOS.filter(([t]) => DEFINICOES[t.toLowerCase()]).map(([t]) => escapar(t)).join('|')})(?![\\p{L}\\d])`, 'giu');

const Termo = ({ texto, definicao }) => {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  return (
    <span className="relative inline">
      <button
        type="button"
        className="inline underline decoration-dotted decoration-1 underline-offset-2 cursor-help text-inherit font-inherit p-0 bg-transparent border-0"
        style={{ font: 'inherit', color: 'inherit' }}
        aria-describedby={aberto ? id : undefined}
        aria-expanded={aberto}
        onMouseEnter={() => setAberto(true)}
        onMouseLeave={() => setAberto(false)}
        onFocus={() => setAberto(true)}
        onBlur={() => setAberto(false)}
        onClick={() => setAberto((a) => !a)}
      >
        {texto}
      </button>
      {aberto && (
        <span id={id} role="tooltip"
          className="absolute left-0 top-full mt-1 z-30 w-72 max-w-[80vw] rounded-lg border border-line bg-white p-2.5 text-xs font-normal leading-relaxed text-texto shadow-lg">
          <b className="text-ink">{texto}:</b> {definicao}
        </span>
      )}
    </span>
  );
};

const TextoGlossario = ({ children }) => {
  if (typeof children !== 'string') return children ?? null;
  const vistos = new Set();
  const partes = [];
  let ultimo = 0;
  for (const m of children.matchAll(REGEX)) {
    const chave = m[0].toLowerCase();
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    partes.push(children.slice(ultimo, m.index));
    partes.push(<Termo key={m.index} texto={m[0]} definicao={DEFINICOES[chave]} />);
    ultimo = m.index + m[0].length;
  }
  partes.push(children.slice(ultimo));
  return <>{partes}</>;
};

export default TextoGlossario;
