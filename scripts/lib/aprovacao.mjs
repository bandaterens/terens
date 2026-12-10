// Portão de aprovação. Decide, por modo de compilação, se um item de conteúdo
// (e a mídia que ele usa) pode entrar na página.
//
//   previa      → só entra o que está "aprovado" e cuja mídia está autorizada.
//                 O resto é omitido, sem substituto. Nunca falha por pendência.
//   rascunho    → entra tudo que não está "fora", marcado como PENDENTE.
//                 Uso exclusivamente local (noindex, faixa de aviso, saída própria).
//   publicacao  → falha se qualquer item estiver "pendente", se alguma mídia usada
//                 não estiver autorizada ou se algum arquivo não tiver revisão humana.
import { itensComStatus, situacaoMidia } from './conteudo.mjs';

export const MODOS = ['previa', 'rascunho', 'publicacao'];

export class PortaoAprovacao {
  constructor(projeto, modo) {
    if (!MODOS.includes(modo)) throw new Error(`Modo desconhecido: ${modo}`);
    this.p = projeto;
    this.modo = modo;
    this.omitidos = [];
    this.pendentesUsados = [];
    this.bloqueios = [];
    if (modo === 'publicacao') this.#exigirRevisaoECompletude();
  }

  #exigirRevisaoECompletude() {
    for (const [nome, dados] of Object.entries(this.p.conteudo)) {
      if (!dados.revisao?.aprovado_por || !dados.revisao?.em) {
        this.bloqueios.push(`${nome}.json: sem revisão humana registrada (revisao.aprovado_por / revisao.em)`);
      }
      for (const { item, caminho } of itensComStatus(dados)) {
        if (item.status === 'pendente') this.bloqueios.push(`${nome}.json ${caminho}: conteúdo pendente`);
      }
    }
  }

  // Retorna true se o item pode ser usado neste modo.
  usar(item, onde) {
    if (!item || item.status === 'fora') return false;
    const midia = item.midia ? situacaoMidia(this.p, item.midia) : null;
    if (this.modo === 'rascunho') {
      if (midia && (!midia.existe || midia.fora)) { this.omitidos.push({ onde, motivo: `mídia ${item.midia}: ${midia.motivo || 'fora'}` }); return false; }
      if (item.status === 'pendente' || (midia && !midia.publicavel)) {
        this.pendentesUsados.push({ onde, motivo: item.status === 'pendente' ? 'conteúdo pendente' : `mídia ${item.midia}: ${midia.motivo}` });
      }
      return true;
    }
    if (item.status !== 'aprovado') {
      this.omitidos.push({ onde, motivo: 'conteúdo pendente' });
      return false; // na publicação o bloqueio já foi registrado no construtor
    }
    if (midia && !midia.publicavel) {
      const motivo = `mídia ${item.midia}: ${midia.motivo}`;
      this.omitidos.push({ onde, motivo });
      if (this.modo === 'publicacao') this.bloqueios.push(`${onde}: ${motivo}`);
      return false;
    }
    return true;
  }

  pendente(item) {
    if (this.modo !== 'rascunho' || !item) return false;
    if (item.status === 'pendente') return true;
    return item.midia ? !situacaoMidia(this.p, item.midia).publicavel : false;
  }

  bloqueio(msg) { this.bloqueios.push(msg); }

  conferir() {
    if (this.modo === 'publicacao' && this.bloqueios.length) {
      const unicos = [...new Set(this.bloqueios)];
      const e = new Error(`Publicação recusada: ${unicos.length} bloqueio(s)\n  - ${unicos.join('\n  - ')}`);
      e.bloqueios = [...new Set(this.bloqueios)];
      throw e;
    }
  }
}
