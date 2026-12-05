import React, { useId, useMemo, useRef, useState } from 'react';
import { FaSearch } from 'react-icons/fa';
import { municipios } from '../../utils/municipios.mapping';

// Campo "Encontrar município" para usar perto de um mapa: digita parte do nome
// (sem precisar de acento), escolhe na lista com mouse ou setas + Enter.
// onEscolher(codigo de 6 dígitos). codigos: limita as opções (padrão: os 224).

const normalizar = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const TODOS = Object.entries(municipios)
  .map(([codigo, m]) => ({ codigo, nome: m.nomeMunicipio, chave: normalizar(m.nomeMunicipio), territorio: m.territorioDesenvolvimento }))
  .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

const BuscaMunicipio = ({ onEscolher, codigos, placeholder = 'Encontrar município no mapa', className = '' }) => {
  const [texto, setTexto] = useState('');
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const id = useId();
  const inputRef = useRef(null);

  const base = useMemo(() => (codigos ? TODOS.filter((m) => codigos.includes(m.codigo)) : TODOS), [codigos]);
  const resultados = useMemo(() => {
    const t = normalizar(texto.trim());
    if (!t) return [];
    const comeca = base.filter((m) => m.chave.startsWith(t));
    const contem = base.filter((m) => !m.chave.startsWith(t) && m.chave.includes(t));
    return [...comeca, ...contem].slice(0, 8);
  }, [texto, base]);

  const escolher = (m) => {
    onEscolher(m.codigo);
    setTexto(m.nome);
    setAberto(false);
  };

  const aoTeclar = (e) => {
    if (!resultados.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setAberto(true); setAtivo((i) => (i + 1) % resultados.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo((i) => (i - 1 + resultados.length) % resultados.length); }
    else if (e.key === 'Enter') { e.preventDefault(); escolher(resultados[ativo] || resultados[0]); }
    else if (e.key === 'Escape') setAberto(false);
  };

  const mostrarLista = aberto && resultados.length > 0;
  return (
    <div className={`relative ${className}`}>
      <div className="flex items-center gap-2 rounded-xl border border-line-strong bg-white px-3 transition-colors focus-within:border-delta">
        <FaSearch className="shrink-0 text-sm text-muted" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={mostrarLista}
          aria-controls={`${id}-lista`}
          aria-autocomplete="list"
          aria-activedescendant={mostrarLista ? `${id}-op-${ativo}` : undefined}
          aria-label={placeholder}
          placeholder={placeholder}
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setAberto(true); setAtivo(0); }}
          onFocus={(e) => { e.target.select(); setAberto(true); }}
          onBlur={() => setTimeout(() => setAberto(false), 150)}
          onKeyDown={aoTeclar}
          className="h-10 w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
          autoComplete="off"
        />
      </div>
      {mostrarLista && (
        <ul id={`${id}-lista`} role="listbox" className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-xl border border-line bg-white py-1 shadow-lg">
          {resultados.map((m, i) => (
            <li
              key={m.codigo}
              id={`${id}-op-${i}`}
              role="option"
              aria-selected={i === ativo}
              onMouseDown={(e) => { e.preventDefault(); escolher(m); }}
              onMouseEnter={() => setAtivo(i)}
              className={`flex cursor-pointer items-baseline justify-between gap-3 px-3 py-2 text-sm ${i === ativo ? 'bg-delta/10 text-ink' : 'text-texto'}`}
            >
              <span className="font-semibold">{m.nome}</span>
              <span className="truncate text-xs text-muted">{m.territorio}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default BuscaMunicipio;
