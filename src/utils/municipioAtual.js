// "Município atual": o último município escolhido nas consultas financeiras
// (tabelas e indicadores). Fica guardado no navegador de quem usa e é proposto
// de novo ao abrir outra seção, para não precisar escolher de novo a cada página.
// Sem localStorage (aba anônima, bloqueio), simplesmente não lembra.
import { municipios } from './municipios.mapping';

const CHAVE = 'opepi:municipioAtual';
export const EVENTO_MUNICIPIO_ATUAL = 'opepi:municipioAtualMudou';

export const lerMunicipioAtual = () => {
  try {
    const cod = window.localStorage.getItem(CHAVE);
    return cod && municipios[cod] ? cod : null;
  } catch {
    return null;
  }
};

export const salvarMunicipioAtual = (cod) => {
  try {
    if (cod && municipios[cod]) window.localStorage.setItem(CHAVE, cod);
    else window.localStorage.removeItem(CHAVE);
    window.dispatchEvent(new CustomEvent(EVENTO_MUNICIPIO_ATUAL, { detail: cod || null }));
  } catch {
    // sem localStorage: ignora
  }
};
