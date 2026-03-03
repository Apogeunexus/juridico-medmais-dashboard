const filiais = ['São Paulo - Matriz', 'Rio de Janeiro', 'Belo Horizonte', 'Curitiba', 'Salvador'];
const deptos = ['Operações', 'Logística', 'Comercial', 'Administrativo', 'TI', 'RH'];
const cargos = ['Analista', 'Assistente', 'Coordenador', 'Operador', 'Supervisor', 'Vendedor', 'Motorista', 'Auxiliar'];
const fasesList = ['Conhecimento', 'Recursal (1º grau)', 'Recursal (2º grau)', 'Execução', 'Execução - Liquidação'];
const statusList = ['Ativo', 'Ativo', 'Ativo', 'Suspenso', 'Arquivado', 'Encerrado - Acordo', 'Encerrado - Pagamento', 'Encerrado - Improcedente'];
const riscoList = ['Provável', 'Possível', 'Remoto'];
const verbasList = ['Horas Extras', 'Adicional Noturno', 'Insalubridade', 'Verbas Rescisórias', 'FGTS + 40%', 'Férias + 1/3', '13º Salário', 'Dano Moral', 'Multa Art. 477 CLT', 'Equiparação Salarial', 'Aviso Prévio', 'Desvio de Função'];
const tiposAto = ['Distribuição', 'Citação', 'Audiência Inicial', 'Audiência de Instrução', 'Despacho', 'Sentença', 'Recurso Ordinário', 'Acordo'];
const resultSent = ['Procedente Total', 'Procedente Parcial', 'Improcedente', 'Acordo Judicial'];
const desligList = ['Sem Justa Causa', 'Com Justa Causa', 'Pedido de Demissão', 'Rescisão Indireta', 'Acordo (Art. 484-A CLT)'];
const recomList = ['Acordo - Prioridade Alta', 'Acordo - Avaliar Valor', 'Recurso - Boa Chance', 'Recurso - Risco Alto', 'Aguardar Fase Seguinte'];
const nomes = ['João Silva', 'Maria Santos', 'Carlos Oliveira', 'Ana Souza', 'Pedro Lima', 'Juliana Costa', 'Roberto Almeida', 'Fernanda Pereira', 'Marcos Rodrigues', 'Patrícia Ferreira', 'Lucas Mendes', 'Camila Ribeiro', 'Rafael Gomes', 'Larissa Martins', 'Bruno Araújo', 'Tatiana Barbosa', 'Diego Nascimento', 'Vanessa Carvalho', 'Thiago Moreira', 'Bianca Correia', 'André Teixeira', 'Renata Lopes', 'Felipe Duarte', 'Isabela Rocha', 'Gustavo Freitas'];
const gestoresList = ['Fernando Ramos', 'Claudia Monteiro', 'Ricardo Pinto', 'Mariana Dias', 'Paulo Henrique'];

// Seeded random for consistency
let _seed = 42;
function srand() { _seed = (_seed * 16807 + 0) % 2147483647; return (_seed - 1) / 2147483646; }
const pick = (arr) => arr[Math.floor(srand() * arr.length)];
const rand = (min, max) => Math.floor(srand() * (max - min + 1)) + min;
const randDate = (y1, y2) => {
  const s = new Date(y1, 0, 1).getTime();
  const e = new Date(y2, 11, 31).getTime();
  return new Date(s + srand() * (e - s));
};
const fmtD = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

export function generateMockData() {
  const processos = [];
  const reclamantes = [];
  const pedidos = [];
  const atos = [];
  const sentenca = [];
  const atualizacao = [];
  const risco = [];

  for (let i = 1; i <= 50; i++) {
    const id = `PROC-${String(i).padStart(3, '0')}`;
    const filial = pick(filiais);
    const dataDist = randDate(2021, 2025);
    const status = pick(statusList);
    const fase = status.startsWith('Encerrado') || status === 'Arquivado'
      ? pick(['Arquivado', 'Acordo Homologado'])
      : pick(fasesList);
    const valorCausa = rand(15000, 500000);
    const nome = pick(nomes);

    processos.push({
      processo_id: id,
      numero_processo: `${rand(1000000, 9999999)}-${rand(10, 99)}.${rand(2021, 2025)}.5.${rand(1, 26)}.${String(rand(1, 99)).padStart(4, '0')}`,
      data_distribuicao: fmtD(dataDist),
      tribunal: `TRT ${rand(1, 24)}ª Região`,
      vara: `${rand(1, 20)}ª Vara do Trabalho`,
      juiz: `Dr(a). ${pick(['Marcos', 'Juliana', 'Roberto', 'Fernanda', 'André'])} ${pick(['Almeida', 'Santos', 'Oliveira', 'Costa', 'Ribeiro'])}`,
      fase_processual: fase,
      status_processo: status,
      reclamante_nome: nome,
      reclamado_nome: 'Empresa XYZ Ltda.',
      advogado_reclamante: `Adv. ${pick(nomes)}`,
      advogado_reclamado: 'Escritório ABC Advogados',
      filial_unidade: filial,
      valor_causa_original: valorCausa,
      data_ultima_movimentacao: fmtD(randDate(2024, 2025)),
      tem_liminar: pick(['Sim', 'Não', 'Não', 'Não']),
      observacoes: ''
    });

    const depto = pick(deptos);
    const cargo = pick(cargos);
    reclamantes.push({
      processo_id: id,
      cpf_reclamante: `${rand(100, 999)}.${rand(100, 999)}.${rand(100, 999)}-${rand(10, 99)}`,
      cargo,
      departamento: depto,
      filial_unidade: filial,
      data_admissao: fmtD(randDate(2015, 2022)),
      data_demissao: fmtD(randDate(2022, 2025)),
      tipo_desligamento: pick(desligList),
      tempo_casa_meses: rand(3, 120),
      ultimo_salario: rand(1800, 15000),
      gestor_direto: pick(gestoresList),
      motivo_reclamacao_principal: pick(['Horas extras não pagas', 'Assédio moral', 'Desvio de função', 'Rescisão irregular', 'Condições insalubres']),
      havia_advertencias: pick(['Sim', 'Não']),
      fez_acordo_extrajudicial: pick(['Sim', 'Não', 'Não']),
      observacoes_rh: ''
    });

    const nPedidos = rand(2, 5);
    for (let j = 0; j < nPedidos; j++) {
      const vp = rand(5000, 150000);
      const deferidoPct = srand() * 0.8;
      const acordoPct = srand() * 0.6;
      pedidos.push({
        processo_id: id,
        tipo_verba: pick(verbasList),
        descricao_pedido: 'Pedido referente a verba trabalhista',
        valor_pedido: vp,
        valor_deferido_sentenca: Math.round(vp * deferidoPct),
        valor_deferido_acordao: 0,
        valor_acordo: status.includes('Acordo') ? Math.round(vp * acordoPct) : 0,
        status_pedido: pick(['Deferido', 'Indeferido', 'Parcialmente Deferido', 'Pendente']),
        prescrito: pick(['Não', 'Não', 'Não', 'Sim']),
        fundamentacao_legal: 'CLT Art. ' + rand(1, 500),
        observacoes: ''
      });
    }

    const nAtos = rand(3, 8);
    let atoDate = new Date(dataDist);
    for (let j = 0; j < nAtos; j++) {
      atoDate = new Date(atoDate.getTime() + rand(15, 120) * 86400000);
      const tipoAto = j === 0 ? 'Distribuição' : pick(tiposAto);
      atos.push({
        processo_id: id,
        data_ato: fmtD(atoDate),
        tipo_ato: tipoAto,
        resumo_padronizado: `${tipoAto} realizada conforme procedimento padrão.`,
        decisao_favoravel_a: pick(['Reclamante', 'Reclamado', 'Neutro', '']),
        valor_envolvido: tipoAto === 'Sentença' || tipoAto === 'Acordo' ? rand(10000, 300000) : 0,
        juiz_relator: processos[i - 1].juiz,
        prazo_proximo: pick(['Sim', 'Não']),
        data_prazo: fmtD(new Date(atoDate.getTime() + rand(10, 60) * 86400000)),
        observacoes: ''
      });
    }

    const valorCond = Math.round(valorCausa * (0.3 + srand() * 0.5));
    const resultado = pick(resultSent);
    sentenca.push({
      processo_id: id,
      data_sentenca: fmtD(randDate(2023, 2025)),
      resultado_sentenca: resultado,
      valor_total_condenacao: resultado === 'Improcedente' ? 0 : valorCond,
      verbas_deferidas_resumo: 'Horas extras, FGTS, férias',
      verbas_indeferidas_resumo: 'Dano moral',
      fundamentacao_resumo: 'Com base nos documentos e testemunhos apresentados.',
      houve_recurso_reclamante: pick(['Sim', 'Não']),
      houve_recurso_reclamado: pick(['Sim', 'Não']),
      resultado_recurso: pick(['Mantida', 'Reformada Parcialmente', 'Aguardando', '']),
      valor_pos_recurso: Math.round(valorCond * (0.8 + srand() * 0.4)),
      houve_acordo_pos_sentenca: status.includes('Acordo') ? 'Sim' : 'Não',
      valor_acordo: status.includes('Acordo') ? Math.round(valorCond * 0.6) : 0,
      juiz_sentenca: processos[i - 1].juiz,
      observacoes: ''
    });

    const valorAtualizado = Math.round(valorCond * (1.1 + srand() * 0.3));
    atualizacao.push({
      processo_id: id,
      data_base_calculo: fmtD(randDate(2024, 2025)),
      valor_original_condenacao: valorCond,
      indice_correcao: 'IPCA-E',
      valor_corrigido: Math.round(valorCond * 1.08),
      taxa_juros_mensal: 1,
      valor_juros: Math.round(valorCond * 0.12),
      valor_total_atualizado: valorAtualizado,
      honorarios_percentual: pick([10, 15, 20]),
      honorarios_valor: Math.round(valorAtualizado * 0.15),
      contribuicao_previdenciaria: Math.round(valorAtualizado * 0.11),
      imposto_renda: Math.round(valorAtualizado * 0.075),
      valor_liquido_estimado: Math.round(valorAtualizado * 0.7),
      data_atualizacao: '03/03/2026',
      observacoes: ''
    });

    const rClassif = pick(riscoList);
    const prob = rClassif === 'Provável' ? rand(60, 95) : rClassif === 'Possível' ? rand(30, 59) : rand(5, 29);
    const prov = Math.round(valorAtualizado * (prob / 100));
    risco.push({
      processo_id: id,
      data_avaliacao: fmtD(randDate(2024, 2025)),
      classificacao_risco: rClassif,
      probabilidade_perda_pct: prob,
      valor_provisionado: prov,
      cenario_otimista: Math.round(prov * 0.5),
      cenario_base: prov,
      cenario_pessimista: Math.round(prov * 1.5),
      valor_acordo_sugerido: Math.round(prov * 0.7),
      recomendacao: pick(recomList),
      justificativa_risco: 'Análise baseada em jurisprudência e documentação.',
      proxima_reavaliacao: fmtD(randDate(2025, 2026)),
      responsavel_avaliacao: pick(['Dra. Ana Jurídica', 'Dr. Carlos Risco', 'Dra. Maria Legal'])
    });
  }

  return { processos, reclamantes, pedidos, atos, sentenca, atualizacao, risco };
}
