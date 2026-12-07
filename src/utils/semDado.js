// Dado não informado, pela norma de apresentação tabular do IBGE: reticências (…).
// Zero aparece sempre como número (0 ou 0,00); o traço (–), que no IBGE quer dizer
// zero, não é usado para "sem dado" (decisão de 05/12/2026, docs/decisoes.md).
export const SEM_DADO = '…';

export const TEXTO_SEM_DADO =
  'As reticências (…) indicam dado não informado: o item não constava no RREO daquele período ou o município não declarou o valor. Quando o valor declarado é zero, a tabela mostra 0,00.';

// texto exibido que representa "sem dado" (inclui os símbolos antigos, para ordenação)
export const ehSemDado = (s) => s == null || s === '' || s === SEM_DADO || s === '-' || s === '–' || s === '—';
