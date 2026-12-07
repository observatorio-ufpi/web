import React, { createContext, useContext, useState } from 'react';
import { municipios, Regioes, FaixaPopulacional } from '../utils/citiesMapping';
import { lerMunicipioAtual } from '../utils/municipioAtual';

// Consulta no endereço (link copiável, "voltar" funciona):
// ?indicador=&recorte=&d1=&era=&anoInicial=&anoFinal=&municipio=&territorio=&faixa=&aglomerado=&gre=
// Sem município no endereço (e sem outro recorte de local), usa o último
// município escolhido em qualquer seção do site (utils/municipioAtual).
const codigo7 = (c) => {
  if (!c) return '';
  if (municipios[c]) return c;
  if (/^\d{6}$/.test(c)) return Object.keys(municipios).find((k) => k.startsWith(c)) || '';
  return '';
};
const lerAno = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 2007 && n <= 2030 ? n : null;
};
export const lerConsultaV2 = (search) => {
  const p = new URLSearchParams(search);
  const territorio = Regioes[p.get('territorio')] ? p.get('territorio') : '';
  const faixa = FaixaPopulacional[p.get('faixa')] ? p.get('faixa') : '';
  const aglomerado = p.get('aglomerado') || '';
  const gre = p.get('gre') || '';
  const temLocal = territorio || faixa || aglomerado || gre;
  const vazio = ![...p.keys()].length;
  return {
    indicador: p.get('indicador') || 'matriculas',
    recorte: p.get('recorte') || '',
    d1: p.get('d1') || '',
    era: p.get('era') || '',
    anoInicial: lerAno(p.get('anoInicial')),
    anoFinal: lerAno(p.get('anoFinal')),
    municipio: codigo7(p.get('municipio')) || (vazio && !temLocal ? codigo7(lerMunicipioAtual()) : ''),
    territorio, faixa, aglomerado, gre,
  };
};

/**
 * Filtros da página /dados-educacionais/basica-v2 (schema educacao_v2).
 *
 * Diferente do contexto v1, aqui o recorte é um objeto vindo do catálogo da
 * API (com anoMin/anoMax, tipoSerie e eras) — é ele que dirige o filtro de
 * ano e o comportamento de consulta das séries quebradas.
 */

const EducationV2FilterContext = createContext();

export const useEducationV2Filters = () => {
  const context = useContext(EducationV2FilterContext);
  if (!context) {
    throw new Error(
      'useEducationV2Filters deve ser usado dentro de um EducationV2FilterProvider',
    );
  }
  return context;
};

export const EducationV2FilterProvider = ({ children }) => {
  // consulta do endereço na hora de abrir a página
  const [inicial] = useState(() => lerConsultaV2(window.location.search));
  const [indicador, setIndicador] = useState(inicial.indicador);
  // Recorte selecionado: objeto completo do catálogo
  // { recorte, label, dimensoes, anoMin, anoMax, tipoSerie, eras?, nota? }
  const [recorte, setRecorte] = useState(null);
  // Era selecionada quando o recorte é "quebrada" ("classico" | "moderno")
  const [era, setEra] = useState(inicial.era);

  const [startYear, setStartYear] = useState(inicial.anoInicial || 2007);
  const [endYear, setEndYear] = useState(inicial.anoFinal || 2024);

  const [city, setCity] = useState(inicial.municipio);
  const [territory, setTerritory] = useState(inicial.territorio);
  const [faixaPopulacional, setFaixaPopulacional] = useState(inicial.faixa);
  const [aglomerado, setAglomerado] = useState(inicial.aglomerado);
  const [gerencia, setGerencia] = useState(inicial.gre);
  // recorte e dimensão pedidos no endereço: a lateral os aplica quando o catálogo chega
  const [pedidoInicial, setPedidoInicial] = useState(inicial.recorte ? { recorte: inicial.recorte, d1: inicial.d1, anoInicial: inicial.anoInicial, anoFinal: inicial.anoFinal, era: inicial.era } : null);
  // dimensão principal escolhida (para o endereço)
  const [d1, setD1] = useState(inicial.d1);

  // erro ao carregar o catálogo (a página mostra o aviso em vez de "carregando")
  const [erroCatalogo, setErroCatalogo] = useState(null);

  const value = {
    erroCatalogo,
    setErroCatalogo,
    pedidoInicial,
    setPedidoInicial,
    d1,
    setD1,
    indicador,
    setIndicador,
    recorte,
    setRecorte,
    era,
    setEra,
    startYear,
    setStartYear,
    endYear,
    setEndYear,
    city,
    setCity,
    territory,
    setTerritory,
    faixaPopulacional,
    setFaixaPopulacional,
    aglomerado,
    setAglomerado,
    gerencia,
    setGerencia,
  };

  return (
    <EducationV2FilterContext.Provider value={value}>
      {children}
    </EducationV2FilterContext.Provider>
  );
};
