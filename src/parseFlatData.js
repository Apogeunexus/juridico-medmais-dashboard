/**
 * Parseia o formato flat (aba única "Resultados") do Excel da MedMais
 * e transforma nas 7 estruturas internas do dashboard.
 */

function parseNum(val) {
  if (val == null || val === '') return 0;
  if (typeof val === 'number') return val;
  let s = String(val);
  // Handle "R$ 450,00 e R$ 600,00" — take first value before " e "
  s = s.split(/\s+e\s+/i)[0];
  s = s.replace(/[R$\s.]/g, '').replace(',', '.');
  const n = parseFloat(s);
  return (isNaN(n) || !isFinite(n)) ? 0 : n;
}

// ─── Normalizar nome da filial ──────────────────────────────
function normalizeFilial(raw) {
  if (!raw || raw === 'N/A') return 'Não informada';
  const s = String(raw).trim().toUpperCase();
  if (s.includes('GUARULHOS') || s.includes('AEROPORTO') && s.includes('SP')) return 'Guarulhos - SP';
  if (s.includes('PALMAS') || s.includes('SBPJ')) return 'Palmas - TO';
  if (s.includes('NATAL')) return 'Natal - RN';
  if (s.includes('TAGUATINGA')) return 'Taguatinga - DF';
  if (s.includes('ÁGUAS CLARAS') || s.includes('AGUAS CLARAS')) return 'Águas Claras - DF';
  if (s.includes('MEDMAIS MATRIZ') || s.includes('MATRIZ')) return 'Matriz - DF';
  if (s.includes('ASA NORTE') || s.includes('SHN') || s.includes('SEPN') || s.includes('FORO TRABALHISTA')) return 'Brasília - DF';
  if (s.includes('CEJUSC')) return 'CEJUSC - ' + (s.includes('PALMAS') ? 'TO' : 'DF');
  if (s.includes('BRASILIA') || s.includes('BRASÍLIA') || s.includes('DF')) return 'Brasília - DF';
  if (raw.length > 40) return raw.substring(0, 30) + '...';
  return raw;
}

// ─── Normalizar tipo de desligamento ────────────────────────
function normalizeDesligamento(raw) {
  if (!raw) return '';
  // Remove duplicatas como "Término de Contrato; Término de Contrato"
  const parts = String(raw).split(';').map(s => s.trim()).filter(Boolean);
  return [...new Set(parts)][0] || raw;
}

// ─── Parsear campo pedidos_verbas (texto concatenado) ───────
function parsePedidosVerbas(texto, processoId) {
  if (!texto) return [];
  const pedidos = [];
  // Split por "; tipo verba:" mas o primeiro chunk já começa com "tipo verba:"
  const chunks = texto.split(/;\s*tipo verba:\s*/i);
  chunks.forEach(chunk => {
    if (!chunk.trim()) return;
    // Remove "tipo verba:" do início se presente
    const clean = chunk.replace(/^tipo verba:\s*/i, '');
    const fields = {};
    // Split por | e extrair key: value
    clean.split('|').forEach(part => {
      const idx = part.indexOf(':');
      if (idx > -1) {
        const key = part.substring(0, idx).trim().toLowerCase().replace(/\s+/g, '_');
        const val = part.substring(idx + 1).trim();
        fields[key] = val;
      }
    });
    // O primeiro token antes do | é o nome da verba se não tem ":"
    const firstPipe = clean.indexOf('|');
    let tipoVerba = fields.tipo_verba || '';
    if (!tipoVerba && firstPipe > 0) {
      tipoVerba = clean.substring(0, firstPipe).trim();
    }
    if (!tipoVerba) tipoVerba = clean.split('|')[0]?.trim() || 'Outros';

    pedidos.push({
      processo_id: processoId,
      tipo_verba: tipoVerba,
      descricao_pedido: fields.descricao_pedido || fields.descricao || '',
      valor_pedido: parseNum(fields.valor_pedido || fields.valor || 0),
      valor_deferido_sentenca: 0,
      valor_deferido_acordao: 0,
      valor_acordo: 0,
      status_pedido: 'Pendente',
      prescrito: 'Não',
      fundamentacao_legal: fields.fundamentacao_legal || fields.fundamentacao || '',
      observacoes: ''
    });
  });
  return pedidos;
}

// ─── Parsear campo atos_decisorios (texto concatenado) ──────
function parseAtosDecisorios(texto, processoId) {
  if (!texto) return [];
  const atos = [];
  const chunks = texto.split(/;\s*tipo ato:\s*/i);
  chunks.forEach(chunk => {
    if (!chunk.trim()) return;
    const clean = chunk.replace(/^tipo ato:\s*/i, '');
    const fields = {};
    clean.split('|').forEach(part => {
      const idx = part.indexOf(':');
      if (idx > -1) {
        const key = part.substring(0, idx).trim().toLowerCase().replace(/\s+/g, '_');
        const val = part.substring(idx + 1).trim();
        fields[key] = val;
      }
    });

    let tipoAto = fields.tipo_ato || '';
    if (!tipoAto) {
      const firstPipe = clean.indexOf('|');
      tipoAto = firstPipe > 0 ? clean.substring(0, firstPipe).trim() : clean.trim();
    }

    atos.push({
      processo_id: processoId,
      data_ato: fields.data_movimentacao || '',
      tipo_ato: tipoAto,
      resumo_padronizado: fields.resumo_padronizado || fields.resumo || '',
      decisao_favoravel_a: fields.decisao_favoravel_a || '',
      valor_envolvido: parseNum(fields.valor_envolvido || 0),
      juiz_relator: fields.juiz_relator || '',
      prazo_proximo: fields.proximo_prazo || '',
      data_prazo: fields.data_prazo || '',
      observacoes: ''
    });
  });
  return atos;
}

// ─── Estimar risco quando não preenchido ────────────────────
function estimarRisco(row) {
  const status = (row.status_processo || '').toLowerCase();
  const fase = (row.fase_processual_atual || '').toLowerCase();
  const resultado = (row.resultado_sentenca || '').toLowerCase();
  const valorCausa = parseNum(row.valor_causa_original);

  // Encerrados
  if (status.includes('encerrado') || status.includes('arquivado') || fase.includes('arquivado')) {
    return { classificacao: 'Remoto', prob: 10, provisao: valorCausa * 0.1 };
  }
  // Acordo homologado
  if (fase.includes('acordo')) {
    return { classificacao: 'Remoto', prob: 5, provisao: parseNum(row.valor_acordo_pos_sentenca) || valorCausa * 0.05 };
  }
  // Improcedente
  if (resultado.includes('improcedente')) {
    return { classificacao: 'Remoto', prob: 10, provisao: valorCausa * 0.1 };
  }
  // Procedente parcial
  if (resultado.includes('procedente parcial')) {
    return { classificacao: 'Provável', prob: 75, provisao: parseNum(row.valor_total_condenacao) || valorCausa * 0.5 };
  }
  // Acordo judicial
  if (resultado.includes('acordo')) {
    return { classificacao: 'Possível', prob: 50, provisao: parseNum(row.valor_total_condenacao) || valorCausa * 0.4 };
  }
  // Recursal
  if (fase.includes('recursal')) {
    return { classificacao: 'Provável', prob: 70, provisao: parseNum(row.valor_total_condenacao) || valorCausa * 0.6 };
  }
  // Suspenso
  if (status.includes('suspenso') || fase.includes('suspenso')) {
    return { classificacao: 'Possível', prob: 40, provisao: valorCausa * 0.4 };
  }
  // Ativo em Conhecimento (default)
  return { classificacao: 'Possível', prob: 50, provisao: valorCausa * 0.5 };
}

// ═══════════════════════════════════════════════════════════
// FUNÇÃO PRINCIPAL: Transforma flat rows → 7 arrays internos
// ═══════════════════════════════════════════════════════════
export function parseFlatData(rows) {
  const processos = [];
  const reclamantes = [];
  const pedidos = [];
  const atos = [];
  const sentenca = [];
  const atualizacao = [];
  const risco = [];

  rows.forEach((row, idx) => {
    const id = row.numero_processo || `PROC-${idx + 1}`;
    const filialNorm = normalizeFilial(row.filial_unidade_processo || row.filial_reclamante);

    // ─── 1. Processos ──────────────────────
    processos.push({
      processo_id: id,
      numero_processo: row.numero_processo || '',
      data_distribuicao: row.data_distribuicao || '',
      tribunal: row.tribunal || '',
      vara: row.vara || '',
      juiz: row.juiz || '',
      fase_processual: row.fase_processual_atual || '',
      status_processo: row.status_processo || 'Ativo',
      reclamante_nome: row.nome_reclamante || '',
      reclamado_nome: row.nome_reclamado || '',
      advogado_reclamante: (row.advogados_ambas_partes || '').split(';')[0]?.trim() || '',
      advogado_reclamado: (row.advogados_ambas_partes || '').split(';').slice(1).join(';').trim() || '',
      filial_unidade: filialNorm,
      valor_causa_original: row.valor_causa_original || '',
      data_ultima_movimentacao: row.data_ultima_movimentacao || '',
      tem_liminar: row.liminar_ativa || 'Não',
      observacoes: ''
    });

    // ─── 2. Reclamantes ────────────────────
    reclamantes.push({
      processo_id: id,
      cpf_reclamante: row.cpf_reclamante || '',
      cargo: row.cargo_reclamante || '',
      departamento: row.departamento_reclamante && row.departamento_reclamante !== 'N/A'
        ? row.departamento_reclamante.replace(/^\d+\s*-\s*/, '').trim()
        : '',
      filial_unidade: filialNorm,
      data_admissao: row.data_admissao || '',
      data_demissao: row.data_demissao || '',
      tipo_desligamento: normalizeDesligamento(row.tipo_desligamento),
      tempo_casa_meses: row.tempo_casa_meses || '',
      ultimo_salario: row.ultimo_salario || '',
      gestor_direto: row.gestor_direto || '',
      motivo_reclamacao_principal: row.motivo_principal_reclamacao || '',
      havia_advertencias: row.havia_advertencias || '',
      fez_acordo_extrajudicial: row.tentou_acordo_extrajudicial || '',
      observacoes_rh: ''
    });

    // ─── 3. Pedidos (parsear texto) ────────
    const parsedPedidos = parsePedidosVerbas(row.pedidos_verbas, id);
    pedidos.push(...parsedPedidos);

    // ─── 4. Atos Decisórios (parsear texto)
    const parsedAtos = parseAtosDecisorios(row.atos_decisorios, id);
    atos.push(...parsedAtos);

    // ─── 5. Sentença ───────────────────────
    sentenca.push({
      processo_id: id,
      data_sentenca: row.data_sentenca || '',
      resultado_sentenca: row.resultado_sentenca || '',
      valor_total_condenacao: row.valor_total_condenacao || '',
      verbas_deferidas_resumo: row.resumo_verbas_deferidas_indeferidas || '',
      verbas_indeferidas_resumo: '',
      fundamentacao_resumo: row.fundamentacao_sentenca || '',
      houve_recurso_reclamante: (row.recurso_cada_parte || '').toLowerCase().includes('reclamante') ? 'Sim' : '',
      houve_recurso_reclamado: (row.recurso_cada_parte || '').toLowerCase().includes('reclamado') ? 'Sim' : '',
      resultado_recurso: row.resultado_recurso || '',
      valor_pos_recurso: row.valor_pos_recurso || '',
      houve_acordo_pos_sentenca: row.acordo_pos_sentenca || '',
      valor_acordo: row.valor_acordo_pos_sentenca || '',
      juiz_sentenca: row.juiz || '',
      observacoes: ''
    });

    // ─── 6. Atualização Financeira ─────────
    atualizacao.push({
      processo_id: id,
      data_base_calculo: row.data_base_calculo || '',
      valor_original_condenacao: row.valor_original_condenacao || row.valor_total_condenacao || '',
      indice_correcao: row.indice_correcao || '',
      valor_corrigido: row.valor_corrigido || '',
      taxa_juros_mensal: row.taxa_juros_mensal || '',
      valor_juros: row.valor_juros || '',
      valor_total_atualizado: row.valor_total_atualizado || row.valor_total_condenacao || '',
      honorarios_percentual: row.percentual_honorarios_advocaticios || '',
      honorarios_valor: row.valor_honorarios_advocaticios || '',
      contribuicao_previdenciaria: row.contribuicao_previdenciaria || '',
      imposto_renda: row.imposto_renda_retido || '',
      valor_liquido_estimado: row.valor_liquido_estimado || '',
      data_atualizacao: row.data_processamento || '',
      observacoes: ''
    });

    // ─── 7. Risco (estimar se vazio) ───────
    const riscoData = row.classificacao_risco
      ? {
          classificacao: row.classificacao_risco,
          prob: parseNum(row.percentual_probabilidade_perda),
          provisao: parseNum(row.valor_provisionado) || parseNum(row.valor_causa_original) * 0.5
        }
      : estimarRisco(row);

    risco.push({
      processo_id: id,
      data_avaliacao: row.data_avaliacao_risco || row.data_processamento || '',
      classificacao_risco: riscoData.classificacao,
      probabilidade_perda_pct: riscoData.prob,
      valor_provisionado: riscoData.provisao,
      cenario_otimista: parseNum(row.cenario_otimista) || riscoData.provisao * 0.5,
      cenario_base: parseNum(row.cenario_base) || riscoData.provisao,
      cenario_pessimista: parseNum(row.cenario_pessimista) || riscoData.provisao * 1.5,
      valor_acordo_sugerido: parseNum(row.valor_acordo_sugerido) || riscoData.provisao * 0.7,
      recomendacao: row.recomendacao_estrategica || '',
      justificativa_risco: row.justificativa_risco || 'Classificação estimada com base na fase processual e status',
      proxima_reavaliacao: row.data_proxima_reavaliacao || '',
      responsavel_avaliacao: row.responsavel_avaliacao || ''
    });
  });

  return { processos, reclamantes, pedidos, atos, sentenca, atualizacao, risco };
}
