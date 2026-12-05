import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loading } from '../../../ui';
import { useEducationV2Filters } from '../../../../contexts/EducationV2FilterContext';
import { getFatos } from '../../../../services/educacaoV2Service';
import { descreverLocal, filtrarMunicipios } from './filtrarMunicipios';
import TabelaV2 from './TabelaV2';
import PageHeader, { periodoEtiqueta } from '../../../common/PageHeader';
import AcoesPagina from '../../../common/AcoesPagina';
import EmptyState from '../../../common/EmptyState';
import DataSourceNote from '../../../common/DataSourceNote';
import { salvarMunicipioAtual } from '../../../../utils/municipioAtual';

const INDICADOR_LABELS = {
  matriculas: 'Número de matrículas',
  docentes: 'Número de docentes',
  turmas: 'Número de turmas',
  escolas: 'Número de escolas',
  funcionarios: 'Número de funcionários',
  auxiliares: 'Número de auxiliares',
};

/**
 * Página /dados-educacionais/basica (antes /basica-v2) — consome a API v2 (schema educacao_v2).
 * Tem o kit das páginas de dados: cabeçalho com Copiar link · Ficha técnica · Como citar,
 * consulta no endereço, município lembrado entre seções e fonte no rodapé.
 *
 * A consulta é dirigida pelos filtros do EducationV2Sidebar: indicador +
 * recorte do catálogo + anos (restritos pelo catálogo/era) + localização.
 * A agregação territorial é feita pela API (agregar=true), não por loop de
 * requisições por município como na página v1.
 */
const BasicEducationV2Page = () => {
  const filters = useEducationV2Filters();

  const [resposta, setResposta] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [titulo, setTitulo] = useState('');

  useEffect(() => {
    if (!filters.recorte) {
      setResposta(null);
      setErro(null);
      return;
    }

    const consultar = async () => {
      setCarregando(true);
      setErro(null);

      try {
        const municipiosFiltrados = filtrarMunicipios(filters);

        const params = {
          indicador: filters.indicador,
          recorte: filters.recorte.recorte,
          anoInicio: filters.startYear,
          anoFim: filters.endYear,
        };

        if (filters.city) {
          // município específico: sem agregação
          params.localidades = [filters.city];
        } else {
          // Piauí inteiro ou grupo territorial: API soma as localidades
          params.localidades = municipiosFiltrados;
          params.agregar = true;
        }

        if (filters.recorte.tipoSerie === 'quebrada' && filters.era) {
          params.era = filters.era;
        }

        const dados = await getFatos(params);
        setResposta(dados);

        const local = descreverLocal(filters);
        const anos =
          filters.startYear === filters.endYear
            ? `${filters.startYear}`
            : `${filters.startYear}-${filters.endYear}`;
        setTitulo(
          `${INDICADOR_LABELS[filters.indicador] || filters.indicador} — ` +
            `${filters.recorte.label} — ${local} (${anos})`,
        );
      } catch (e) {
        console.error('Erro na consulta v2:', e);
        setErro('Erro ao consultar a API.');
        setResposta(null);
      } finally {
        setCarregando(false);
      }
    };

    consultar();
  }, [
    filters.indicador,
    filters.recorte,
    filters.era,
    filters.startYear,
    filters.endYear,
    filters.city,
    filters.territory,
    filters.faixaPopulacional,
    filters.aglomerado,
    filters.gerencia,
  ]);

  // Consulta no endereço (link copiável, voltar) e município lembrado entre seções
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    if (!filters.recorte || filters.pedidoInicial) return;
    const p = new URLSearchParams({ indicador: filters.indicador, recorte: filters.recorte.recorte });
    if (filters.d1) p.set('d1', filters.d1);
    if (filters.era) p.set('era', filters.era);
    p.set('anoInicial', String(filters.startYear));
    p.set('anoFinal', String(filters.endYear));
    if (filters.city) p.set('municipio', String(filters.city).slice(0, 6));
    if (filters.territory) p.set('territorio', filters.territory);
    if (filters.faixaPopulacional) p.set('faixa', filters.faixaPopulacional);
    if (filters.aglomerado) p.set('aglomerado', filters.aglomerado);
    if (filters.gerencia) p.set('gre', filters.gerencia);
    const busca = `?${p}`;
    if (busca !== location.search) navigate({ search: busca }, { replace: !location.search });
  }, [filters.indicador, filters.recorte, filters.d1, filters.era, filters.startYear, filters.endYear, filters.city, filters.territory, filters.faixaPopulacional, filters.aglomerado, filters.gerencia]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (filters.city) salvarMunicipioAtual(String(filters.city).slice(0, 6));
  }, [filters.city]);

  const debug = new URLSearchParams(location.search).get('debug') === '1';
  const local = descreverLocal(filters);
  const periodo = periodoEtiqueta(filters.startYear, filters.endYear);
  const nomeIndicador = INDICADOR_LABELS[filters.indicador] || filters.indicador;

  return (
    <div className="app-container">
      <PageHeader
        caminho="Dados educacionais  ›  Educação básica"
        titulo={nomeIndicador}
        etiquetas={[
          ...(filters.recorte && filters.recorte.recorte !== 'total' ? [filters.recorte.label] : []),
          local,
          periodo,
        ]}
        acoes={<AcoesPagina ficha="basicaV2" tituloFicha="Educação básica" citacao={titulo || `${nomeIndicador}: ${local} (${periodo})`} />}
      />

      {carregando && <Loading />}

      {erro && (
        <EmptyState erro titulo="Não foi possível carregar os dados" texto="Pode ser uma instabilidade na conexão ou no servidor." onTentarDeNovo={() => window.location.reload()} />
      )}

      {!carregando && !erro && !filters.recorte && (filters.erroCatalogo
        ? <EmptyState erro titulo="Não foi possível carregar os dados" texto="O catálogo da educação básica não respondeu. Pode ser uma instabilidade no servidor." onTentarDeNovo={() => window.location.reload()} />
        : <Loading text="Carregando o catálogo de dados…" />)}

      {!carregando && !erro && resposta && (
        <TabelaV2 resposta={resposta} nomeArquivo={`opepi-${filters.indicador}-${filters.recorte?.recorte || 'total'}-${local}-${periodo}`} />
      )}

      {!carregando && !erro && resposta && <DataSourceNote nivel="educacional" chave="basicaV2" />}

      {/* Proveniência (só com ?debug=1): diretórios do dataset desta consulta */}
      {debug && !carregando && !erro && resposta?.meta?.fontes?.length > 0 && (
        <Box
          sx={{
            marginTop: 2,
            padding: '8px 12px',
            backgroundColor: '#fafafa',
            border: '1px dashed #cfcfcf',
            borderRadius: '6px',
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#888',
            overflowX: 'auto',
          }}
        >
          {resposta.meta.fontes.map((f) => (
            <Box key={`${f.referencia}|${f.dims}`} component="div" sx={{ whiteSpace: 'nowrap', lineHeight: 1.7 }}>
              {f.tipo} {f.diretorio.replace('{ano}', f.anoMin === f.anoMax ? String(f.anoMin) : `{${f.anoMin}..${f.anoMax}}`)}
              {' · '}
              {f.fatos.toLocaleString('pt-BR')} fatos
            </Box>
          ))}
        </Box>
      )}
    </div>
  );
};

export default BasicEducationV2Page;
