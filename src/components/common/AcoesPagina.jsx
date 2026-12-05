import React from 'react';
import BotaoCopiarLink from './BotaoCopiarLink';
import TechnicalSheetButton from './TechnicalSheetButton.jsx';
import ComoCitarButton from './ComoCitarButton';
import { ConteudoFicha } from './fichasTecnicas';

// Ações padrão do cabeçalho de toda página de dados (o "kit"):
// Copiar link · Ficha técnica · Como citar, sempre nessa ordem.
//   ficha: chave em fichasTecnicas.jsx (omitida = sem botão)
//   tituloFicha: título do diálogo da ficha
//   citacao: título usado na referência ABNT (omitido = sem "Como citar")
//   antes / depois: ações próprias da página (exportar, imprimir...)
const AcoesPagina = ({ ficha, tituloFicha, citacao, antes = null, depois = null, semLink = false }) => (
  <>
    {antes}
    {!semLink && <BotaoCopiarLink />}
    {ficha && (
      <TechnicalSheetButton className="" dialogTitle={`Ficha técnica — ${tituloFicha || 'OPEPI'}`}>
        <ConteudoFicha chave={ficha} />
      </TechnicalSheetButton>
    )}
    {citacao && <ComoCitarButton titulo={citacao} />}
    {depois}
  </>
);

export default AcoesPagina;
