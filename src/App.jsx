import React, { useState, useMemo } from 'react';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, ComposedChart,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine, Cell
} from 'recharts';
import {
  CalendarCheck, UserCheck, Target, MessageCircle, Award, TrendingUp,
  Crown, DollarSign, AlertTriangle, CheckCircle2, Lightbulb,
  Users, Briefcase, Filter, Brain, Clock, ChevronUp, ChevronDown,
  ArrowUpRight, ArrowDownRight, Activity, BarChart3, Table2, Info, Zap, Timer,
  Phone, Mail, Repeat, Share2, Tag
} from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// CONSTANTES — METAS E PALETA
// ═══════════════════════════════════════════════════════════════════════════

const METAS = {
  demosSemanais: 15,
  taxaShowUp: 75,
  taxaBANT: 60,
  taxaResposta: 40,
  scoreSPIN: 7.5,
  taxaFechamento: 30,
  planoProfessional: 60,
  mrrAcumulado: 89820,
  cicloWarm: 7,
  cicloCold: 21,
  tempoResposta: 4,
  tempoFollowUp: 2,
  ligacoesSDR: 200,
  ligacoesCloser: 40,
  tentativasContato: 5,
  ticketMedio: 2100,
  taxaIndicacao: 25,
};

const CORES = {
  sdr:      { primary: '#1B4F72', light: '#D4E6F1', mid: '#2E86C1' },
  closer:   { primary: '#B7500A', light: '#FAE5D3', mid: '#E67E22' },
  spin:     { primary: '#4A235A', light: '#F5EEF8', mid: '#8E44AD' },
  verde:    '#1D6A40',
  amarelo:  '#D4AC0D',
  vermelho: '#922B21',
};

const OBJECAO_LABELS = {
  chatgpt:     'Ja uso ChatGPT',
  preco:       'Preco muito alto',
  cfm:         'Validar com CFM',
  prontuario:  'Integracao prontuario',
  dependencia: 'Dependencia de IA',
};

const OBJECAO_KEYS = ['chatgpt', 'preco', 'cfm', 'prontuario', 'dependencia'];

// ═══════════════════════════════════════════════════════════════════════════
// DICIONARIO DE METRICAS (textos explicativos para o icone "i")
// ═══════════════════════════════════════════════════════════════════════════

const METRICAS_INFO = {
  // KPI Cards
  demosAgendadas:    { texto: 'Media semanal de demos agendadas pelo SDR para o Closer realizar.', calculo: 'Soma(demosAgendadas) / numero de semanas' },
  taxaShowUp:        { texto: 'Percentual de leads que efetivamente comparecem a demo agendada.', calculo: 'showUps / demosAgendadas x 100' },
  taxaBANT:          { texto: 'Percentual de leads qualificados pelo criterio BANT+ (Budget, Authority, Need, Timeline).', calculo: 'qualificados / conexao x 100' },
  taxaResposta:      { texto: 'Percentual de leads que responderam ao primeiro contato do SDR.', calculo: 'contatoInicial / leadsRecebidos x 100' },
  scoreSPIN:         { texto: 'Nota media (0-10) de adesao a metodologia SPIN Selling nas calls, avaliada por IA via transcricao.', calculo: 'Media dos scoreSpinMedio de cada semana' },
  taxaFechamento:    { texto: 'Percentual de demos realizadas que resultaram em contrato assinado.', calculo: 'fechamentos / demosRealizadas x 100' },
  planoProfessional: { texto: 'Percentual dos fechamentos que optaram pelo plano Professional (vs Basic).', calculo: 'fechamentos Professional / total fechamentos x 100' },
  mrrAcumulado:      { texto: 'Receita Mensal Recorrente total gerada por novos contratos no periodo selecionado.', calculo: 'Soma do MRR de cada semana (novos contratos)' },

  // Funil etapas
  funilLeads:     { texto: 'Total de leads recebidos via BDR outbound e Social Selling.', calculo: 'Soma de leadsRecebidos no periodo' },
  funilContato:   { texto: 'Leads que responderam ao primeiro contato do SDR.', calculo: 'contatoInicial / leadsRecebidos x 100' },
  funilConexao:   { texto: 'Leads que avancaram para conversa de conexao/discovery.', calculo: 'conexao / contatoInicial x 100' },
  funilBANT:      { texto: 'Leads qualificados por Budget, Authority, Need, Timeline.', calculo: 'qualificados / conexao x 100' },
  funilDemo:      { texto: 'Demos agendadas e entregues ao Closer.', calculo: 'demosAgendadas / qualificados x 100' },
  funilShowUp:    { texto: 'Leads que compareceram a demo agendada.', calculo: 'showUps / demosAgendadas x 100' },
  funilProposta:  { texto: 'Propostas comerciais enviadas apos demo.', calculo: 'propostas / showUps x 100' },
  funilFechamento:{ texto: 'Contratos assinados (deal won).', calculo: 'fechamentos / propostas x 100' },

  // Graficos
  chartVolume:      { texto: 'Evolucao semanal do volume absoluto de leads, qualificados e demos agendadas.', calculo: 'leadsRecebidos, qualificados, demosAgendadas por semana' },
  chartTaxas:       { texto: 'Evolucao das 3 taxas de conversao do SDR com linhas de meta.', calculo: 'taxaResposta, taxaBANT, taxaShowUp (%)' },
  chartSpin:        { texto: 'Score medio SPIN Selling por semana. Pontos verdes (>=8), amarelos (6-7.9), vermelhos (<6).', calculo: 'scoreSpinMedio por semana (0-10)' },
  chartScoreDist:   { texto: 'Distribuicao percentual das calls por faixa de score (A/B/C) por semana.', calculo: 'callsScoreA + callsScoreB + callsScoreC = 100%' },
  chartMRR:         { texto: 'MRR gerado (barras) e taxa de fechamento (linha) por semana.', calculo: 'mrr em R$ (eixo esq) e taxaFechamento % (eixo dir)' },
  chartCiclo:       { texto: 'Dias medios entre a realizacao da demo e o fechamento do contrato.', calculo: 'cicloMedio em dias por semana' },
  chartObjecoes:    { texto: 'Ranking de objecoes por volume com taxa de neutralizacao sobreposta.', calculo: 'quantidade (barras) e taxaNeutralizacao % (linha)' },
  chartHeatmap:     { texto: 'Mapa de calor mostrando intensidade de cada objecao por semana.', calculo: 'objecoesSemana[tipo] — quanto mais escuro, mais frequente' },
  chartTempoResp:   { texto: 'Tempo medio em horas ate a primeira resposta ao lead recebido.', calculo: 'tempoRespostaMedio (horas) — meta: < 4h' },
  chartTempoFollow: { texto: 'Tempo medio em horas para follow-up apos a realizacao da demo.', calculo: 'tempoFollowUp (horas) — meta: < 2h' },

  // Novas metricas operacionais
  tempoAtendimento:  { texto: 'Tempo medio em horas entre o lead entrar na base e o SDR fazer o primeiro contato (ligacao, email ou WhatsApp).', calculo: 'tempoRespostaMedio (horas) — media ponderada por semana' },
  ligacoesSDR:       { texto: 'Total de ligacoes telefônicas realizadas pelo SDR por semana. Inclui cold calls e follow-ups.', calculo: 'Soma de ligacoes SDR no periodo / semanas' },
  ligacoesCloser:    { texto: 'Total de ligacoes realizadas pelo Closer (demos, follow-ups, negociacoes).', calculo: 'Soma de ligacoes Closer no periodo / semanas' },
  emailsEnviados:    { texto: 'Volume de emails de prospecao enviados pelo SDR por semana.', calculo: 'Soma de emailsEnviados / semanas' },
  tentativasContato: { texto: 'Media de tentativas de contato por lead antes de obter conexao. Inclui ligacoes, emails e mensagens.', calculo: 'tentativasContato = (ligacoes + emails + msgs) / leadsRecebidos' },
  ticketMedio:       { texto: 'Valor medio por contrato fechado (ACV). Indica se estamos fechando contratos maiores ou menores.', calculo: 'mrr / fechamentos (por semana)' },
  taxaIndicacao:     { texto: 'Percentual de novos deals que vieram via indicacao de clientes existentes.', calculo: 'deals por indicacao / total deals x 100' },
  propostasEnviadas: { texto: 'Propostas comerciais geradas e enviadas ao prospect apos demo realizada.', calculo: 'Soma de propostas no periodo' },
  chartAtividade:    { texto: 'Volume de atividades do SDR por semana: ligacoes telefonicas, emails enviados e tentativas medias por lead.', calculo: 'ligacoes (barras), emailsEnviados (barras), tentativasContato (linha)' },
  chartTicket:       { texto: 'Evolucao do ticket medio por contrato fechado e taxa de indicacao ao longo do periodo.', calculo: 'ticketMedio em R$ (barras) e taxaIndicacao % (linha)' },

  // Tabela
  tblSemana:     { texto: 'Semana de referencia (S1 = semana 1 da operacao).', calculo: null },
  tblDemos:      { texto: 'Demos agendadas pelo SDR na semana.', calculo: 'demosAgendadas' },
  tblShowups:    { texto: 'Leads que compareceram a demo.', calculo: 'showUps' },
  tblQualif:     { texto: 'Leads qualificados pelo BANT+ na semana.', calculo: 'qualificados' },
  tblSpin:       { texto: 'Score medio SPIN da semana (badge A/B/C).', calculo: 'scoreSpinMedio (0-10)' },
  tblFech:       { texto: 'Taxa de fechamento da semana.', calculo: 'fechamentos / demosRealizadas x 100' },
  tblMRR:        { texto: 'MRR adicionado por novos contratos na semana.', calculo: 'mrr em R$' },
  tblCiclo:      { texto: 'Ciclo medio demo-fechamento na semana.', calculo: 'cicloMedio em dias' },
  tblObj:        { texto: 'Objecao mais recorrente nas calls da semana.', calculo: 'objMaisFrequente' },
  tblLigacoes:   { texto: 'Total de ligacoes realizadas pelo SDR na semana (cold calls + follow-ups).', calculo: 'ligacoes por semana' },
  tblTempoResp:  { texto: 'Tempo medio em horas ate primeiro contato com o lead na semana.', calculo: 'tempoRespostaMedio (horas)' },
  tblTicket:     { texto: 'Valor medio por contrato fechado na semana.', calculo: 'mrr / fechamentos' },
  tblIndicacao:  { texto: 'Percentual de deals originados por indicacao na semana.', calculo: 'taxaIndicacao %' },
};

// ═══════════════════════════════════════════════════════════════════════════
// DADOS MOCK — 12 SEMANAS
// ═══════════════════════════════════════════════════════════════════════════

const SDR_DATA = [
  { semana: 'S1',  leadsRecebidos: 78,  contatoInicial: 28, conexao: 18, qualificados: 9,  demosAgendadas: 7,  showUps: 5,  taxaResposta: 35.9, taxaBANT: 50.0, taxaShowUp: 71.4, sdrScore: 'C', tempoRespostaMedio: 6.2, ligacoes: 145, emailsEnviados: 210, tentativasContato: 3.8 },
  { semana: 'S2',  leadsRecebidos: 85,  contatoInicial: 33, conexao: 22, qualificados: 12, demosAgendadas: 9,  showUps: 7,  taxaResposta: 38.8, taxaBANT: 54.5, taxaShowUp: 77.8, sdrScore: 'B', tempoRespostaMedio: 5.8, ligacoes: 162, emailsEnviados: 228, tentativasContato: 4.1 },
  { semana: 'S3',  leadsRecebidos: 92,  contatoInicial: 38, conexao: 25, qualificados: 15, demosAgendadas: 11, showUps: 8,  taxaResposta: 41.3, taxaBANT: 60.0, taxaShowUp: 72.7, sdrScore: 'B', tempoRespostaMedio: 5.1, ligacoes: 178, emailsEnviados: 245, tentativasContato: 4.3 },
  { semana: 'S4',  leadsRecebidos: 88,  contatoInicial: 36, conexao: 24, qualificados: 14, demosAgendadas: 11, showUps: 9,  taxaResposta: 40.9, taxaBANT: 58.3, taxaShowUp: 81.8, sdrScore: 'B', tempoRespostaMedio: 4.8, ligacoes: 170, emailsEnviados: 240, tentativasContato: 4.5 },
  { semana: 'S5',  leadsRecebidos: 95,  contatoInicial: 42, conexao: 29, qualificados: 18, demosAgendadas: 14, showUps: 11, taxaResposta: 44.2, taxaBANT: 62.1, taxaShowUp: 78.6, sdrScore: 'A', tempoRespostaMedio: 4.3, ligacoes: 195, emailsEnviados: 268, tentativasContato: 4.8 },
  { semana: 'S6',  leadsRecebidos: 102, contatoInicial: 45, conexao: 31, qualificados: 20, demosAgendadas: 15, showUps: 12, taxaResposta: 44.1, taxaBANT: 64.5, taxaShowUp: 80.0, sdrScore: 'A', tempoRespostaMedio: 4.0, ligacoes: 210, emailsEnviados: 285, tentativasContato: 5.0 },
  { semana: 'S7',  leadsRecebidos: 98,  contatoInicial: 41, conexao: 27, qualificados: 17, demosAgendadas: 13, showUps: 9,  taxaResposta: 41.8, taxaBANT: 63.0, taxaShowUp: 69.2, sdrScore: 'B', tempoRespostaMedio: 4.5, ligacoes: 188, emailsEnviados: 260, tentativasContato: 4.6 },
  { semana: 'S8',  leadsRecebidos: 105, contatoInicial: 46, conexao: 32, qualificados: 21, demosAgendadas: 16, showUps: 13, taxaResposta: 43.8, taxaBANT: 65.6, taxaShowUp: 81.3, sdrScore: 'A', tempoRespostaMedio: 3.8, ligacoes: 220, emailsEnviados: 295, tentativasContato: 5.2 },
  { semana: 'S9',  leadsRecebidos: 110, contatoInicial: 49, conexao: 34, qualificados: 22, demosAgendadas: 17, showUps: 14, taxaResposta: 44.5, taxaBANT: 64.7, taxaShowUp: 82.4, sdrScore: 'A', tempoRespostaMedio: 3.5, ligacoes: 232, emailsEnviados: 310, tentativasContato: 5.4 },
  { semana: 'S10', leadsRecebidos: 108, contatoInicial: 47, conexao: 33, qualificados: 20, demosAgendadas: 16, showUps: 11, taxaResposta: 43.5, taxaBANT: 60.6, taxaShowUp: 68.8, sdrScore: 'B', tempoRespostaMedio: 4.1, ligacoes: 215, emailsEnviados: 290, tentativasContato: 5.0 },
  { semana: 'S11', leadsRecebidos: 115, contatoInicial: 52, conexao: 36, qualificados: 23, demosAgendadas: 18, showUps: 14, taxaResposta: 45.2, taxaBANT: 63.9, taxaShowUp: 77.8, sdrScore: 'A', tempoRespostaMedio: 3.3, ligacoes: 248, emailsEnviados: 325, tentativasContato: 5.6 },
  { semana: 'S12', leadsRecebidos: 120, contatoInicial: 55, conexao: 38, qualificados: 25, demosAgendadas: 19, showUps: 15, taxaResposta: 45.8, taxaBANT: 65.8, taxaShowUp: 78.9, sdrScore: 'A', tempoRespostaMedio: 3.0, ligacoes: 260, emailsEnviados: 340, tentativasContato: 5.8 },
];

const CLOSER_DATA = [
  { semana: 'S1',  demosRealizadas: 5,  propostas: 3,  fechamentos: 1, mrr: 1290,  taxaFechamento: 20.0, planoProfessional: 0,    cicloMedio: 25, scoreSpinMedio: 5.8, callsScoreA: 10, callsScoreB: 30, callsScoreC: 60, objMaisFrequente: 'dependencia', taxaIndicacao: 0,  objecoesSemana: { chatgpt: 1, preco: 1, cfm: 0, prontuario: 1, dependencia: 3 }, tempoFollowUp: 4.5, ligacoes: 18, ticketMedio: 1290 },
  { semana: 'S2',  demosRealizadas: 7,  propostas: 4,  fechamentos: 2, mrr: 3780,  taxaFechamento: 28.6, planoProfessional: 50.0, cicloMedio: 22, scoreSpinMedio: 6.2, callsScoreA: 15, callsScoreB: 40, callsScoreC: 45, objMaisFrequente: 'chatgpt',     taxaIndicacao: 0,  objecoesSemana: { chatgpt: 4, preco: 2, cfm: 1, prontuario: 0, dependencia: 1 }, tempoFollowUp: 3.8, ligacoes: 24, ticketMedio: 1890 },
  { semana: 'S3',  demosRealizadas: 8,  propostas: 5,  fechamentos: 2, mrr: 3780,  taxaFechamento: 25.0, planoProfessional: 50.0, cicloMedio: 19, scoreSpinMedio: 6.5, callsScoreA: 20, callsScoreB: 45, callsScoreC: 35, objMaisFrequente: 'preco',        taxaIndicacao: 10, objecoesSemana: { chatgpt: 1, preco: 5, cfm: 1, prontuario: 1, dependencia: 0 }, tempoFollowUp: 3.2, ligacoes: 28, ticketMedio: 1890 },
  { semana: 'S4',  demosRealizadas: 9,  propostas: 6,  fechamentos: 3, mrr: 6270,  taxaFechamento: 33.3, planoProfessional: 66.7, cicloMedio: 17, scoreSpinMedio: 6.9, callsScoreA: 25, callsScoreB: 45, callsScoreC: 30, objMaisFrequente: 'preco',        taxaIndicacao: 15, objecoesSemana: { chatgpt: 2, preco: 5, cfm: 1, prontuario: 1, dependencia: 0 }, tempoFollowUp: 2.8, ligacoes: 32, ticketMedio: 2090 },
  { semana: 'S5',  demosRealizadas: 11, propostas: 7,  fechamentos: 4, mrr: 8760,  taxaFechamento: 36.4, planoProfessional: 75.0, cicloMedio: 15, scoreSpinMedio: 7.2, callsScoreA: 30, callsScoreB: 45, callsScoreC: 25, objMaisFrequente: 'cfm',          taxaIndicacao: 20, objecoesSemana: { chatgpt: 1, preco: 2, cfm: 5, prontuario: 2, dependencia: 1 }, tempoFollowUp: 2.5, ligacoes: 38, ticketMedio: 2190 },
  { semana: 'S6',  demosRealizadas: 12, propostas: 8,  fechamentos: 4, mrr: 8760,  taxaFechamento: 33.3, planoProfessional: 75.0, cicloMedio: 14, scoreSpinMedio: 7.6, callsScoreA: 40, callsScoreB: 40, callsScoreC: 20, objMaisFrequente: 'preco',        taxaIndicacao: 22, objecoesSemana: { chatgpt: 2, preco: 4, cfm: 2, prontuario: 2, dependencia: 1 }, tempoFollowUp: 2.2, ligacoes: 42, ticketMedio: 2190 },
  { semana: 'S7',  demosRealizadas: 9,  propostas: 5,  fechamentos: 3, mrr: 6270,  taxaFechamento: 33.3, planoProfessional: 66.7, cicloMedio: 16, scoreSpinMedio: 7.3, callsScoreA: 30, callsScoreB: 40, callsScoreC: 30, objMaisFrequente: 'chatgpt',     taxaIndicacao: 18, objecoesSemana: { chatgpt: 4, preco: 2, cfm: 1, prontuario: 1, dependencia: 2 }, tempoFollowUp: 2.8, ligacoes: 35, ticketMedio: 2090 },
  { semana: 'S8',  demosRealizadas: 13, propostas: 9,  fechamentos: 5, mrr: 11250, taxaFechamento: 38.5, planoProfessional: 80.0, cicloMedio: 12, scoreSpinMedio: 7.8, callsScoreA: 45, callsScoreB: 40, callsScoreC: 15, objMaisFrequente: 'prontuario',   taxaIndicacao: 25, objecoesSemana: { chatgpt: 2, preco: 3, cfm: 2, prontuario: 4, dependencia: 1 }, tempoFollowUp: 1.9, ligacoes: 48, ticketMedio: 2250 },
  { semana: 'S9',  demosRealizadas: 14, propostas: 10, fechamentos: 5, mrr: 11250, taxaFechamento: 35.7, planoProfessional: 80.0, cicloMedio: 11, scoreSpinMedio: 8.1, callsScoreA: 50, callsScoreB: 35, callsScoreC: 15, objMaisFrequente: 'preco',        taxaIndicacao: 28, objecoesSemana: { chatgpt: 2, preco: 5, cfm: 2, prontuario: 2, dependencia: 1 }, tempoFollowUp: 1.7, ligacoes: 50, ticketMedio: 2250 },
  { semana: 'S10', demosRealizadas: 11, propostas: 7,  fechamentos: 3, mrr: 6270,  taxaFechamento: 27.3, planoProfessional: 66.7, cicloMedio: 18, scoreSpinMedio: 7.0, callsScoreA: 25, callsScoreB: 40, callsScoreC: 35, objMaisFrequente: 'preco',        taxaIndicacao: 20, objecoesSemana: { chatgpt: 2, preco: 4, cfm: 2, prontuario: 1, dependencia: 2 }, tempoFollowUp: 2.3, ligacoes: 40, ticketMedio: 2090 },
  { semana: 'S11', demosRealizadas: 14, propostas: 10, fechamentos: 5, mrr: 11250, taxaFechamento: 35.7, planoProfessional: 80.0, cicloMedio: 10, scoreSpinMedio: 7.5, callsScoreA: 40, callsScoreB: 42, callsScoreC: 18, objMaisFrequente: 'cfm',          taxaIndicacao: 30, objecoesSemana: { chatgpt: 2, preco: 2, cfm: 4, prontuario: 2, dependencia: 1 }, tempoFollowUp: 1.5, ligacoes: 52, ticketMedio: 2250 },
  { semana: 'S12', demosRealizadas: 15, propostas: 11, fechamentos: 6, mrr: 13950, taxaFechamento: 40.0, planoProfessional: 83.3, cicloMedio: 9,  scoreSpinMedio: 8.2, callsScoreA: 55, callsScoreB: 30, callsScoreC: 15, objMaisFrequente: 'chatgpt',     taxaIndicacao: 32, objecoesSemana: { chatgpt: 4, preco: 3, cfm: 2, prontuario: 2, dependencia: 1 }, tempoFollowUp: 1.3, ligacoes: 55, ticketMedio: 2325 },
];

const OBJECOES_DATA = [
  { nome: 'Preco muito alto',       codigo: 'preco',       quantidade: 38, taxaNeutralizacao: 65.0 },
  { nome: 'Ja uso ChatGPT',         codigo: 'chatgpt',     quantidade: 27, taxaNeutralizacao: 72.0 },
  { nome: 'Validar com CFM',        codigo: 'cfm',         quantidade: 23, taxaNeutralizacao: 58.0 },
  { nome: 'Integracao prontuario',   codigo: 'prontuario',  quantidade: 19, taxaNeutralizacao: 80.0 },
  { nome: 'Dependencia de IA',      codigo: 'dependencia', quantidade: 14, taxaNeutralizacao: 75.0 },
];

// ═══════════════════════════════════════════════════════════════════════════
// FUNCOES UTILITARIAS
// ═══════════════════════════════════════════════════════════════════════════

function fmtMoeda(v) {
  return 'R$ ' + Math.round(v).toLocaleString('pt-BR');
}

function fmtPct(v) {
  return v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
}

function fmtNum(v) {
  return v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function fmtInt(v) {
  return Math.round(v).toLocaleString('pt-BR');
}

function avg(arr, key) {
  if (!arr.length) return 0;
  return arr.reduce((s, w) => s + w[key], 0) / arr.length;
}

function sum(arr, key) {
  return arr.reduce((s, w) => s + w[key], 0);
}

function statusColor(valor, meta, inverse = false) {
  const ratio = valor / meta;
  if (inverse) {
    if (ratio <= 1) return CORES.verde;
    if (ratio <= 1.3) return CORES.amarelo;
    return CORES.vermelho;
  }
  if (ratio >= 1) return CORES.verde;
  if (ratio >= 0.85) return CORES.amarelo;
  return CORES.vermelho;
}

function statusBg(valor, meta, inverse = false) {
  const ratio = valor / meta;
  if (inverse) {
    if (ratio <= 1) return 'bg-green-50 text-green-800 border-green-200';
    if (ratio <= 1.3) return 'bg-yellow-50 text-yellow-800 border-yellow-200';
    return 'bg-red-50 text-red-800 border-red-200';
  }
  if (ratio >= 1) return 'bg-green-50 text-green-800 border-green-200';
  if (ratio >= 0.85) return 'bg-yellow-50 text-yellow-800 border-yellow-200';
  return 'bg-red-50 text-red-800 border-red-200';
}

function variacao(arr, key) {
  if (arr.length < 2) return { valor: 0, positivo: true };
  const atual = arr[arr.length - 1][key];
  const anterior = arr[arr.length - 2][key];
  if (anterior === 0) return { valor: 0, positivo: true };
  const pct = ((atual - anterior) / anterior) * 100;
  return { valor: Math.abs(pct), positivo: pct >= 0 };
}

function spinDotColor(score) {
  if (score >= 8) return CORES.verde;
  if (score >= 6) return CORES.amarelo;
  return CORES.vermelho;
}

function scoreBadge(score) {
  if (score >= 8) return { label: 'A', cls: 'bg-green-100 text-green-800' };
  if (score >= 6) return { label: 'B', cls: 'bg-yellow-100 text-yellow-800' };
  return { label: 'C', cls: 'bg-red-100 text-red-800' };
}

// ═══════════════════════════════════════════════════════════════════════════
// GERACAO DE INSIGHTS (PROGRAMATICA)
// ═══════════════════════════════════════════════════════════════════════════

function gerarInsights(sdr, closer) {
  const insights = [];

  if (closer.length >= 3) {
    const c = closer.slice(-3);
    if (c[2].scoreSpinMedio < c[1].scoreSpinMedio && c[1].scoreSpinMedio < c[0].scoreSpinMedio) {
      insights.push({ tipo: 'alerta', titulo: 'Score SPIN em queda consecutiva', descricao: `Score caiu por 3 semanas seguidas: ${fmtNum(c[0].scoreSpinMedio)} > ${fmtNum(c[1].scoreSpinMedio)} > ${fmtNum(c[2].scoreSpinMedio)}`, acao: 'Revisar fase de Implication nas calls e agendar coaching' });
    }
  }

  if (sdr.length >= 2) {
    const u2 = sdr.slice(-2);
    if (u2.every(w => w.taxaShowUp < 70)) {
      insights.push({ tipo: 'alerta', titulo: 'Taxa de show-up critica', descricao: `Abaixo de 70% nas ultimas 2 semanas (${fmtPct(u2[0].taxaShowUp)} e ${fmtPct(u2[1].taxaShowUp)})`, acao: 'Reforcar sequencia de lembretes pre-demo (WhatsApp + email D-1)' });
    }
  }

  const avgBant = avg(sdr, 'taxaBANT');
  if (avgBant > METAS.taxaBANT) {
    insights.push({ tipo: 'positivo', titulo: 'SDR acima do benchmark BANT+', descricao: `Media ${fmtPct(avgBant)} no periodo (meta: ${METAS.taxaBANT}%)`, acao: 'Manter abordagem atual de qualificacao e documentar playbook' });
  }

  if (closer.length >= 4) {
    const u4 = closer.slice(-4);
    const cnt = {};
    u4.forEach(w => { cnt[w.objMaisFrequente] = (cnt[w.objMaisFrequente] || 0) + 1; });
    const sorted = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    if (sorted[0][1] >= 3) {
      const key = sorted[0][0];
      const acoes = { preco: 'Atualizar kit de ROI e comparacao de mercado', chatgpt: 'Preparar demo comparativa IA generica vs IA medica especializada', cfm: 'Incluir parecer juridico e casos de uso regulatorios', prontuario: 'Destacar integracao nativa com principais PEPs', dependencia: 'Mostrar modelo hibrido e controle do medico' };
      insights.push({ tipo: 'oportunidade', titulo: `Objecao "${OBJECAO_LABELS[key]}" dominante`, descricao: `Presente em ${sorted[0][1]} das ultimas 4 semanas como objecao principal`, acao: acoes[key] || 'Revisar estrategia de contorno' });
    }
  }

  const avgSpin = avg(closer, 'scoreSpinMedio');
  if (avgSpin >= METAS.scoreSPIN) {
    insights.push({ tipo: 'positivo', titulo: 'Score SPIN acima da meta', descricao: `Media de ${fmtNum(avgSpin)} no periodo (meta: ${fmtNum(METAS.scoreSPIN)})`, acao: 'Equipe alinhada com metodologia SPIN — manter ritmo de coaching' });
  }

  if (closer.length >= 4) {
    const u4 = closer.slice(-4);
    const avgFech = u4.reduce((s, w) => s + w.taxaFechamento, 0) / 4;
    if (avgFech >= METAS.taxaFechamento) {
      insights.push({ tipo: 'positivo', titulo: 'Taxa de fechamento consistente', descricao: `Media de ${fmtPct(avgFech)} nas ultimas 4 semanas (meta: ${METAS.taxaFechamento}%)`, acao: 'Pipeline saudavel — escalar volume de demos' });
    }
  }

  if (closer.length >= 4) {
    const first2 = closer.slice(0, 2);
    const last2 = closer.slice(-2);
    const avgFirst = (first2[0].cicloMedio + first2[1].cicloMedio) / 2;
    const avgLast = (last2[0].cicloMedio + last2[1].cicloMedio) / 2;
    if (avgLast < avgFirst * 0.7) {
      insights.push({ tipo: 'positivo', titulo: 'Ciclo de venda encurtou significativamente', descricao: `De ${Math.round(avgFirst)} dias para ${Math.round(avgLast)} dias (reducao de ${Math.round((1 - avgLast / avgFirst) * 100)}%)`, acao: 'Qualificacao mais eficiente esta acelerando fechamento' });
    }
  }

  if (closer.length >= 6) {
    const firstHalf = closer.slice(0, Math.floor(closer.length / 2));
    const secondHalf = closer.slice(Math.floor(closer.length / 2));
    const mrrFirst = sum(firstHalf, 'mrr');
    const mrrSecond = sum(secondHalf, 'mrr');
    if (mrrSecond > mrrFirst * 1.3) {
      insights.push({ tipo: 'oportunidade', titulo: 'MRR acelerando na 2a metade', descricao: `${fmtMoeda(mrrSecond)} vs ${fmtMoeda(mrrFirst)} na 1a metade (+${Math.round((mrrSecond / mrrFirst - 1) * 100)}%)`, acao: 'Momento ideal para investir em expansao de equipe' });
    }
  }

  const avgResp = avg(sdr, 'taxaResposta');
  if (avgResp < METAS.taxaResposta) {
    insights.push({ tipo: 'alerta', titulo: 'Taxa de resposta abaixo da meta', descricao: `Media de ${fmtPct(avgResp)} (meta: ${METAS.taxaResposta}%)`, acao: 'Testar novos templates de abordagem e canais (LinkedIn + WhatsApp)' });
  }

  if (closer.length >= 4) {
    const u4 = closer.slice(-4);
    const avgPlan = u4.reduce((s, w) => s + w.planoProfessional, 0) / 4;
    if (avgPlan >= METAS.planoProfessional) {
      insights.push({ tipo: 'positivo', titulo: 'Upsell Professional em alta', descricao: `${fmtPct(avgPlan)} dos fechamentos no plano Professional (meta: ${METAS.planoProfessional}%)`, acao: 'Pitch de valor agregado esta funcionando — replicar abordagem' });
    }
  }

  // Insight sobre tempo de resposta
  const avgTempoResp = avg(sdr, 'tempoRespostaMedio');
  if (avgTempoResp > METAS.tempoResposta) {
    insights.push({ tipo: 'alerta', titulo: 'Tempo de 1o atendimento acima da meta', descricao: `Media de ${fmtNum(avgTempoResp)}h (meta: <${METAS.tempoResposta}h)`, acao: 'Automatizar alerta de novo lead e priorizar first-touch em <4h' });
  } else {
    insights.push({ tipo: 'positivo', titulo: 'Tempo de 1o atendimento dentro da meta', descricao: `Media de ${fmtNum(avgTempoResp)}h (meta: <${METAS.tempoResposta}h)`, acao: 'SDR respondendo rapidamente — manter SLA atual' });
  }

  // Insight sobre ligacoes SDR
  const avgLig = avg(sdr, 'ligacoes');
  if (avgLig < METAS.ligacoesSDR) {
    insights.push({ tipo: 'alerta', titulo: 'Volume de ligacoes abaixo da meta', descricao: `Media ${fmtInt(Math.round(avgLig))} ligacoes/sem (meta: ${METAS.ligacoesSDR})`, acao: 'Revisar blocos de prospecao no calendario e reduzir tarefas administrativas' });
  }

  // Insight sobre taxa de indicacao
  const avgInd = avg(closer, 'taxaIndicacao');
  if (closer.length >= 4) {
    const u4Ind = closer.slice(-4);
    const avgInd4 = u4Ind.reduce((s, w) => s + w.taxaIndicacao, 0) / 4;
    if (avgInd4 >= METAS.taxaIndicacao) {
      insights.push({ tipo: 'positivo', titulo: 'Taxa de indicacao crescente', descricao: `${fmtPct(avgInd4)} nas ultimas 4 semanas (meta: ${METAS.taxaIndicacao}%)`, acao: 'Programa de referral esta funcionando — considerar incentivos adicionais' });
    }
  }

  // Insight sobre ticket medio
  if (closer.length >= 4) {
    const u4Ticket = closer.slice(-4);
    const avgTk4 = u4Ticket.reduce((s, w) => s + w.ticketMedio, 0) / 4;
    if (avgTk4 >= METAS.ticketMedio) {
      insights.push({ tipo: 'positivo', titulo: 'Ticket medio acima da meta', descricao: `${fmtMoeda(avgTk4)} nas ultimas 4 semanas (meta: ${fmtMoeda(METAS.ticketMedio)})`, acao: 'Upsell para planos maiores esta funcionando — escalar abordagem' });
    }
  }

  return insights;
}

// ═══════════════════════════════════════════════════════════════════════════
// TOOLTIP CUSTOMIZADO PARA RECHARTS
// ═══════════════════════════════════════════════════════════════════════════

function ChartTooltip({ active, payload, label, formatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 py-0.5">
          <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: entry.color }} />
          <span className="text-gray-600">{entry.name}:</span>
          <span className="font-medium text-gray-900">
            {formatter ? formatter(entry.value, entry.name) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENTE: INFO TOOLTIP (icone "i" explicativo)
// ═══════════════════════════════════════════════════════════════════════════

function InfoTooltip({ info }) {
  const [open, setOpen] = useState(false);
  if (!info) return null;
  return (
    <div className="relative inline-flex" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <Info size={14} className="text-gray-400 hover:text-blue-500 cursor-help transition-colors" />
      {open && (
        <div className="absolute z-[100] bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg p-3 shadow-xl pointer-events-none">
          <p className="font-semibold mb-1 leading-relaxed">{info.texto}</p>
          {info.calculo && (
            <p className="text-gray-400 text-[11px] leading-relaxed mt-1 border-t border-gray-700 pt-1.5">
              <span className="text-gray-300 font-medium">Calculo:</span> {info.calculo}
            </p>
          )}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENTE: KPI CARDS
// ═══════════════════════════════════════════════════════════════════════════

function KpiCards({ sdr, closer }) {
  const kpis = useMemo(() => {
    const avgDemos = avg(sdr, 'demosAgendadas');
    const avgShowUp = avg(sdr, 'taxaShowUp');
    const avgBant = avg(sdr, 'taxaBANT');
    const avgResp = avg(sdr, 'taxaResposta');
    const avgTempoResp = avg(sdr, 'tempoRespostaMedio');
    const avgLigSDR = avg(sdr, 'ligacoes');
    const avgSpin = avg(closer, 'scoreSpinMedio');
    const avgFech = avg(closer, 'taxaFechamento');
    const avgPlan = avg(closer, 'planoProfessional');
    const totalMrr = sum(closer, 'mrr');
    const avgTicket = avg(closer, 'ticketMedio');
    const avgIndicacao = avg(closer, 'taxaIndicacao');

    return [
      // Linha 1 — SDR
      { titulo: 'Demos Agendadas/sem', valor: fmtNum(avgDemos), raw: avgDemos, meta: METAS.demosSemanais, metaLabel: `Meta: ${METAS.demosSemanais}`, variacao: variacao(sdr, 'demosAgendadas'), corBg: statusBg(avgDemos, METAS.demosSemanais), icon: CalendarCheck, grupo: 'sdr', info: METRICAS_INFO.demosAgendadas },
      { titulo: 'Taxa de Show-Up', valor: fmtPct(avgShowUp), raw: avgShowUp, meta: METAS.taxaShowUp, metaLabel: `Meta: >${METAS.taxaShowUp}%`, variacao: variacao(sdr, 'taxaShowUp'), corBg: statusBg(avgShowUp, METAS.taxaShowUp), icon: UserCheck, grupo: 'sdr', info: METRICAS_INFO.taxaShowUp },
      { titulo: 'Taxa BANT+', valor: fmtPct(avgBant), raw: avgBant, meta: METAS.taxaBANT, metaLabel: `Meta: >${METAS.taxaBANT}%`, variacao: variacao(sdr, 'taxaBANT'), corBg: statusBg(avgBant, METAS.taxaBANT), icon: Target, grupo: 'sdr', info: METRICAS_INFO.taxaBANT },
      { titulo: 'Resposta 1o Contato', valor: fmtPct(avgResp), raw: avgResp, meta: METAS.taxaResposta, metaLabel: `Meta: >${METAS.taxaResposta}%`, variacao: variacao(sdr, 'taxaResposta'), corBg: statusBg(avgResp, METAS.taxaResposta), icon: MessageCircle, grupo: 'sdr', info: METRICAS_INFO.taxaResposta },
      // Linha 2 — SDR atividade + Closer SPIN
      { titulo: 'Tempo 1o Atendimento', valor: `${fmtNum(avgTempoResp)}h`, raw: avgTempoResp, meta: METAS.tempoResposta, metaLabel: `Meta: <${METAS.tempoResposta}h`, variacao: variacao(sdr, 'tempoRespostaMedio'), corBg: statusBg(avgTempoResp, METAS.tempoResposta, true), icon: Zap, grupo: 'sdr', info: METRICAS_INFO.tempoAtendimento, inverse: true },
      { titulo: 'Ligacoes SDR/sem', valor: fmtInt(Math.round(avgLigSDR)), raw: avgLigSDR, meta: METAS.ligacoesSDR, metaLabel: `Meta: ${METAS.ligacoesSDR}`, variacao: variacao(sdr, 'ligacoes'), corBg: statusBg(avgLigSDR, METAS.ligacoesSDR), icon: Phone, grupo: 'sdr', info: METRICAS_INFO.ligacoesSDR },
      { titulo: 'Score Medio SPIN', valor: fmtNum(avgSpin), raw: avgSpin, meta: METAS.scoreSPIN, metaLabel: `Meta: >${fmtNum(METAS.scoreSPIN)}`, variacao: variacao(closer, 'scoreSpinMedio'), corBg: statusBg(avgSpin, METAS.scoreSPIN), icon: Award, grupo: 'closer', info: METRICAS_INFO.scoreSPIN },
      { titulo: 'Taxa Fechamento/Demo', valor: fmtPct(avgFech), raw: avgFech, meta: METAS.taxaFechamento, metaLabel: `Meta: >${METAS.taxaFechamento}%`, variacao: variacao(closer, 'taxaFechamento'), corBg: statusBg(avgFech, METAS.taxaFechamento), icon: TrendingUp, grupo: 'closer', info: METRICAS_INFO.taxaFechamento },
      // Linha 3 — Closer financeiro
      { titulo: '% Plano Professional', valor: fmtPct(avgPlan), raw: avgPlan, meta: METAS.planoProfessional, metaLabel: `Meta: >${METAS.planoProfessional}%`, variacao: variacao(closer, 'planoProfessional'), corBg: statusBg(avgPlan, METAS.planoProfessional), icon: Crown, grupo: 'closer', info: METRICAS_INFO.planoProfessional },
      { titulo: 'Ticket Medio', valor: fmtMoeda(avgTicket), raw: avgTicket, meta: METAS.ticketMedio, metaLabel: `Meta: ${fmtMoeda(METAS.ticketMedio)}`, variacao: variacao(closer, 'ticketMedio'), corBg: statusBg(avgTicket, METAS.ticketMedio), icon: Tag, grupo: 'closer', info: METRICAS_INFO.ticketMedio },
      { titulo: 'Taxa de Indicacao', valor: fmtPct(avgIndicacao), raw: avgIndicacao, meta: METAS.taxaIndicacao, metaLabel: `Meta: >${METAS.taxaIndicacao}%`, variacao: variacao(closer, 'taxaIndicacao'), corBg: statusBg(avgIndicacao, METAS.taxaIndicacao), icon: Share2, grupo: 'closer', info: METRICAS_INFO.taxaIndicacao },
      { titulo: 'MRR Acumulado', valor: fmtMoeda(totalMrr), raw: totalMrr, meta: METAS.mrrAcumulado, metaLabel: `Meta: ${fmtMoeda(METAS.mrrAcumulado)}`, variacao: variacao(closer, 'mrr'), corBg: statusBg(totalMrr, METAS.mrrAcumulado), icon: DollarSign, grupo: 'closer', info: METRICAS_INFO.mrrAcumulado },
    ];
  }, [sdr, closer]);

  return (
    <div className="grid grid-cols-4 gap-4">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        const borderColor = kpi.grupo === 'sdr' ? CORES.sdr.primary : CORES.closer.primary;
        return (
          <div key={kpi.titulo} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow" style={{ borderTop: `3px solid ${borderColor}` }}>
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: kpi.grupo === 'sdr' ? CORES.sdr.light : CORES.closer.light }}>
                <Icon size={20} style={{ color: kpi.grupo === 'sdr' ? CORES.sdr.primary : CORES.closer.primary }} />
              </div>
              <span className={`text-xs font-medium px-2 py-1 rounded-full border ${kpi.corBg}`}>
                {kpi.inverse
                  ? (kpi.raw <= kpi.meta ? 'Meta atingida' : kpi.raw <= kpi.meta * 1.3 ? 'Atencao' : 'Abaixo')
                  : (kpi.raw >= kpi.meta ? 'Meta atingida' : kpi.raw >= kpi.meta * 0.85 ? 'Atencao' : 'Abaixo')
                }
              </span>
            </div>
            <div className="flex items-center gap-1.5 mb-1">
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{kpi.titulo}</p>
              <InfoTooltip info={kpi.info} />
            </div>
            <p className="text-2xl font-bold text-gray-900 mb-1">{kpi.valor}</p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">{kpi.metaLabel}</span>
              {(() => {
                const isGood = kpi.inverse ? !kpi.variacao.positivo : kpi.variacao.positivo;
                return (
                  <span className={`text-xs font-medium flex items-center gap-0.5 ${isGood ? 'text-green-600' : 'text-red-600'}`}>
                    {kpi.variacao.positivo ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                    {fmtPct(kpi.variacao.valor)}
                  </span>
                );
              })()}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENTE: FUNIL VISUAL (barras + funil grafico CSS)
// ═══════════════════════════════════════════════════════════════════════════

function FunilVisual({ sdr, closer }) {
  const funil = useMemo(() => {
    const totalLeads = sum(sdr, 'leadsRecebidos');
    const totalContato = sum(sdr, 'contatoInicial');
    const totalConexao = sum(sdr, 'conexao');
    const totalBant = sum(sdr, 'qualificados');
    const totalDemos = sum(sdr, 'demosAgendadas');
    const totalShowUp = sum(sdr, 'showUps');
    const totalPropostas = sum(closer, 'propostas');
    const totalFech = sum(closer, 'fechamentos');

    const etapas = [
      { nome: 'Leads Recebidos',  qtd: totalLeads,    infoKey: 'funilLeads' },
      { nome: 'Contato Inicial',  qtd: totalContato,   infoKey: 'funilContato' },
      { nome: 'Conexao',          qtd: totalConexao,   infoKey: 'funilConexao' },
      { nome: 'BANT+',            qtd: totalBant,      infoKey: 'funilBANT' },
      { nome: 'Demo Agendada',    qtd: totalDemos,     infoKey: 'funilDemo' },
      { nome: 'Show-Up',          qtd: totalShowUp,    infoKey: 'funilShowUp' },
      { nome: 'Proposta',         qtd: totalPropostas, infoKey: 'funilProposta' },
      { nome: 'Fechamento',       qtd: totalFech,      infoKey: 'funilFechamento' },
    ];

    const benchmarks = [null, 40, 60, 55, 75, 75, 55, 30];
    const max = etapas[0].qtd;

    return etapas.map((e, i) => {
      const conv = i === 0 ? 100 : (e.qtd / etapas[i - 1].qtd) * 100;
      const bench = benchmarks[i];
      const ok = bench === null || conv >= bench;
      return { ...e, conversao: conv, larguraPct: (e.qtd / max) * 100, ok, bench };
    });
  }, [sdr, closer]);

  const funilColors = ['#1B4F72', '#1F618D', '#2471A3', '#2E86C1', '#5DADE2', '#85C1E9', '#AED6F1', '#D4E6F1'];

  return (
    <div className="space-y-6">
      {/* Funil Grafico CSS */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-6">
          <Filter size={20} className="text-gray-600" />
          <h2 className="text-lg font-bold text-gray-800">Funil de Conversao</h2>
          <InfoTooltip info={{ texto: 'Visualizacao do funil completo de vendas, de leads recebidos ate fechamento. Cada etapa mostra volume absoluto e taxa de conversao da etapa anterior.', calculo: 'Conversao = etapa atual / etapa anterior x 100' }} />
        </div>
        <div className="flex flex-col items-center gap-1">
          {funil.map((etapa, i) => {
            const widthPct = Math.max(20, 15 + etapa.larguraPct * 0.85);
            return (
              <div key={etapa.nome} className="flex flex-col items-center w-full">
                <div
                  className="relative rounded-md flex items-center justify-center py-2.5 transition-all duration-500 hover:opacity-90 cursor-default group"
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: funilColors[i],
                    minHeight: 38,
                  }}
                >
                  <span className="text-white text-xs font-bold">{etapa.nome}: {fmtInt(etapa.qtd)}</span>
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <InfoTooltip info={METRICAS_INFO[etapa.infoKey]} />
                  </div>
                </div>
                {i < funil.length - 1 && (
                  <div className="text-[10px] font-semibold py-0.5" style={{ color: funil[i + 1].ok ? CORES.verde : CORES.vermelho }}>
                    {fmtPct(funil[i + 1].conversao)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Funil Barras Horizontais (detalhado) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-5">
          <BarChart3 size={18} className="text-gray-600" />
          <h3 className="text-base font-bold text-gray-800">Detalhamento por Etapa</h3>
        </div>
        <div className="space-y-2.5">
          {funil.map((etapa, i) => (
            <div key={etapa.nome} className="flex items-center gap-3">
              <div className="w-36 text-right text-sm font-medium text-gray-600 flex-shrink-0 flex items-center justify-end gap-1">
                {etapa.nome}
                <InfoTooltip info={METRICAS_INFO[etapa.infoKey]} />
              </div>
              <div className="flex-1 relative">
                <div className="bg-gray-100 rounded-full h-7 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 flex items-center justify-end pr-3"
                    style={{
                      width: `${Math.max(etapa.larguraPct, 8)}%`,
                      backgroundColor: etapa.ok ? CORES.sdr.primary : CORES.vermelho,
                      opacity: 1 - i * 0.06,
                    }}
                  >
                    <span className="text-white text-xs font-bold">{fmtInt(etapa.qtd)}</span>
                  </div>
                </div>
              </div>
              <div className="w-16 text-right flex-shrink-0">
                {i > 0 && (
                  <span className="text-sm font-semibold" style={{ color: etapa.ok ? CORES.verde : CORES.vermelho }}>
                    {fmtPct(etapa.conversao)}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENTE: GRAFICOS SDR (incluindo Tempo de Resposta)
// ═══════════════════════════════════════════════════════════════════════════

function SdrCharts({ sdr }) {
  const tooltipFormatter = (v, name) => {
    if (name.includes('Taxa') || name.includes('taxa')) return fmtPct(v);
    if (name.includes('Tempo')) return `${fmtNum(v)}h`;
    return fmtInt(v);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-6">
        {/* Grafico 1 — Volume SDR */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users size={18} style={{ color: CORES.sdr.primary }} />
            <h3 className="text-base font-bold text-gray-800">Volume SDR</h3>
            <InfoTooltip info={METRICAS_INFO.chartVolume} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={sdr} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis tick={{ fontSize: 12, fill: '#718096' }} />
              <Tooltip content={<ChartTooltip formatter={tooltipFormatter} />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="leadsRecebidos" name="Leads Recebidos" stackId="1" fill={CORES.sdr.light} stroke={CORES.sdr.primary} fillOpacity={0.6} />
              <Area type="monotone" dataKey="qualificados" name="Qualificados" stackId="2" fill="#85C1E9" stroke="#2E86C1" fillOpacity={0.7} />
              <Area type="monotone" dataKey="demosAgendadas" name="Demos Agendadas" stackId="3" fill="#AED6F1" stroke={CORES.sdr.primary} fillOpacity={0.8} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Grafico 2 — Taxas SDR */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={18} style={{ color: CORES.sdr.primary }} />
            <h3 className="text-base font-bold text-gray-800">Taxas SDR (%)</h3>
            <InfoTooltip info={METRICAS_INFO.chartTaxas} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={sdr} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis tick={{ fontSize: 12, fill: '#718096' }} domain={[0, 100]} />
              <Tooltip content={<ChartTooltip formatter={(v) => fmtPct(v)} />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine y={METAS.taxaResposta} stroke={CORES.amarelo} strokeDasharray="5 5" label={{ value: `Meta Resp ${METAS.taxaResposta}%`, fill: CORES.amarelo, fontSize: 10, position: 'insideTopRight' }} />
              <ReferenceLine y={METAS.taxaBANT} stroke={CORES.verde} strokeDasharray="5 5" label={{ value: `Meta BANT ${METAS.taxaBANT}%`, fill: CORES.verde, fontSize: 10, position: 'insideTopRight' }} />
              <ReferenceLine y={METAS.taxaShowUp} stroke={CORES.sdr.primary} strokeDasharray="5 5" label={{ value: `Meta ShowUp ${METAS.taxaShowUp}%`, fill: CORES.sdr.primary, fontSize: 10, position: 'insideTopRight' }} />
              <Line type="monotone" dataKey="taxaResposta" name="Taxa Resposta" stroke={CORES.amarelo} strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="taxaBANT" name="Taxa BANT+" stroke={CORES.verde} strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="taxaShowUp" name="Taxa Show-Up" stroke={CORES.sdr.primary} strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grafico — Tempo de Resposta + Atividade SDR */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Zap size={18} style={{ color: CORES.sdr.primary }} />
            <h3 className="text-base font-bold text-gray-800">Tempo 1o Atendimento (horas)</h3>
            <InfoTooltip info={METRICAS_INFO.chartTempoResp} />
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={sdr} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis tick={{ fontSize: 12, fill: '#718096' }} domain={[0, 8]} tickFormatter={v => `${v}h`} />
              <Tooltip content={<ChartTooltip formatter={(v) => `${fmtNum(v)}h`} />} />
              <ReferenceLine y={METAS.tempoResposta} stroke={CORES.verde} strokeDasharray="5 5" label={{ value: `Meta ${METAS.tempoResposta}h`, fill: CORES.verde, fontSize: 11, position: 'insideTopRight' }} />
              <Bar dataKey="tempoRespostaMedio" name="Tempo Resposta" radius={[4, 4, 0, 0]}>
                {sdr.map((w, i) => (
                  <Cell key={i} fill={w.tempoRespostaMedio <= METAS.tempoResposta ? CORES.verde : w.tempoRespostaMedio <= METAS.tempoResposta * 1.5 ? CORES.amarelo : CORES.vermelho} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Grafico novo — Atividade SDR (Ligacoes + Emails + Tentativas) */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Phone size={18} style={{ color: CORES.sdr.primary }} />
            <h3 className="text-base font-bold text-gray-800">Atividade SDR (Ligacoes e Emails)</h3>
            <InfoTooltip info={METRICAS_INFO.chartAtividade} />
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={sdr} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: '#718096' }} domain={[0, 8]} />
              <Tooltip content={<ChartTooltip formatter={(v, name) => name.includes('Tentativas') ? fmtNum(v) : fmtInt(v)} />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine yAxisId="left" y={METAS.ligacoesSDR} stroke={CORES.sdr.primary} strokeDasharray="5 5" label={{ value: `Meta Lig ${METAS.ligacoesSDR}`, fill: CORES.sdr.primary, fontSize: 10, position: 'insideTopLeft' }} />
              <Bar yAxisId="left" dataKey="ligacoes" name="Ligacoes" fill={CORES.sdr.primary} radius={[4, 4, 0, 0]} opacity={0.85} barSize={14} />
              <Bar yAxisId="left" dataKey="emailsEnviados" name="Emails" fill={CORES.sdr.mid} radius={[4, 4, 0, 0]} opacity={0.6} barSize={14} />
              <Line yAxisId="right" type="monotone" dataKey="tentativasContato" name="Tentativas/Lead" stroke={CORES.amarelo} strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENTE: GRAFICOS CLOSER (incluindo Tempo Follow-up)
// ═══════════════════════════════════════════════════════════════════════════

function CloserCharts({ closer }) {
  const spinData = useMemo(
    () => closer.map(w => ({ ...w, dotColor: spinDotColor(w.scoreSpinMedio) })),
    [closer]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-6">
        {/* Grafico 3 — Score SPIN */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Award size={18} style={{ color: CORES.spin.primary }} />
            <h3 className="text-base font-bold text-gray-800">Score SPIN por Semana</h3>
            <InfoTooltip info={METRICAS_INFO.chartSpin} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={spinData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis tick={{ fontSize: 12, fill: '#718096' }} domain={[0, 10]} />
              <Tooltip content={<ChartTooltip formatter={(v) => fmtNum(v)} />} />
              <ReferenceLine y={METAS.scoreSPIN} stroke={CORES.spin.primary} strokeDasharray="5 5" label={{ value: `Meta ${fmtNum(METAS.scoreSPIN)}`, fill: CORES.spin.primary, fontSize: 10, position: 'insideTopRight' }} />
              <Area type="monotone" dataKey="scoreSpinMedio" name="Score SPIN" fill={CORES.spin.light} stroke={CORES.spin.primary} fillOpacity={0.3} />
              <Line type="monotone" dataKey="scoreSpinMedio" name="Score SPIN" stroke={CORES.spin.primary} strokeWidth={2.5} dot={({ cx, cy, payload }) => (
                <circle key={payload.semana} cx={cx} cy={cy} r={5} fill={payload.dotColor} stroke="#fff" strokeWidth={2} />
              )} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Grafico 4 — Distribuicao Scores */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={18} style={{ color: CORES.spin.primary }} />
            <h3 className="text-base font-bold text-gray-800">Distribuicao de Scores de Call</h3>
            <InfoTooltip info={METRICAS_INFO.chartScoreDist} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={closer} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis tick={{ fontSize: 12, fill: '#718096' }} domain={[0, 100]} tickFormatter={v => `${v}%`} />
              <Tooltip content={<ChartTooltip formatter={(v) => fmtPct(v)} />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="callsScoreA" name="Score A (>=8)" stackId="score" fill={CORES.verde} />
              <Bar dataKey="callsScoreB" name="Score B (6-7.9)" stackId="score" fill={CORES.amarelo} />
              <Bar dataKey="callsScoreC" name="Score C (<6)" stackId="score" fill={CORES.vermelho} radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Grafico 5 — MRR e Fechamentos */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign size={18} style={{ color: CORES.closer.primary }} />
            <h3 className="text-base font-bold text-gray-800">MRR e Taxa de Fechamento</h3>
            <InfoTooltip info={METRICAS_INFO.chartMRR} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={closer} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#718096' }} tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: '#718096' }} domain={[0, 50]} tickFormatter={v => `${v}%`} />
              <Tooltip content={<ChartTooltip formatter={(v, name) => name.includes('MRR') ? fmtMoeda(v) : fmtPct(v)} />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine yAxisId="left" y={METAS.mrrAcumulado / 12} stroke={CORES.closer.mid} strokeDasharray="5 5" label={{ value: 'Meta MRR/sem', fill: CORES.closer.mid, fontSize: 10, position: 'insideTopLeft' }} />
              <Bar yAxisId="left" dataKey="mrr" name="MRR (R$)" fill={CORES.closer.primary} radius={[4, 4, 0, 0]} opacity={0.85} />
              <Line yAxisId="right" type="monotone" dataKey="taxaFechamento" name="Taxa Fechamento %" stroke={CORES.verde} strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Grafico 6 — Ciclo Medio */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={18} style={{ color: CORES.closer.primary }} />
            <h3 className="text-base font-bold text-gray-800">Ciclo Medio de Venda (dias)</h3>
            <InfoTooltip info={METRICAS_INFO.chartCiclo} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={closer} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis tick={{ fontSize: 12, fill: '#718096' }} domain={[0, 30]} />
              <Tooltip content={<ChartTooltip formatter={(v) => `${v} dias`} />} />
              <ReferenceLine y={METAS.cicloWarm} stroke={CORES.verde} strokeDasharray="5 5" label={{ value: `Warm ${METAS.cicloWarm}d`, fill: CORES.verde, fontSize: 10, position: 'insideTopLeft' }} />
              <ReferenceLine y={METAS.cicloCold} stroke={CORES.closer.mid} strokeDasharray="5 5" label={{ value: `Cold ${METAS.cicloCold}d`, fill: CORES.closer.mid, fontSize: 10, position: 'insideTopRight' }} />
              <Bar dataKey="cicloMedio" name="Ciclo Medio" radius={[4, 4, 0, 0]}>
                {closer.map((w, i) => (
                  <Cell key={i} fill={w.cicloMedio <= METAS.cicloWarm ? CORES.verde : w.cicloMedio <= METAS.cicloCold ? CORES.closer.primary : CORES.vermelho} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grafico — Tempo de Follow-up + Ticket Medio / Indicacao */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Timer size={18} style={{ color: CORES.closer.primary }} />
            <h3 className="text-base font-bold text-gray-800">Tempo Follow-up pos-Demo (h)</h3>
            <InfoTooltip info={METRICAS_INFO.chartTempoFollow} />
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={closer} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis tick={{ fontSize: 12, fill: '#718096' }} domain={[0, 6]} tickFormatter={v => `${v}h`} />
              <Tooltip content={<ChartTooltip formatter={(v) => `${fmtNum(v)}h`} />} />
              <ReferenceLine y={METAS.tempoFollowUp} stroke={CORES.verde} strokeDasharray="5 5" label={{ value: `Meta ${METAS.tempoFollowUp}h`, fill: CORES.verde, fontSize: 11, position: 'insideTopRight' }} />
              <Area type="monotone" dataKey="tempoFollowUp" name="Follow-up" fill={CORES.closer.light} stroke={CORES.closer.primary} fillOpacity={0.3} />
              <Line type="monotone" dataKey="tempoFollowUp" name="Follow-up" stroke={CORES.closer.primary} strokeWidth={2.5} dot={({ cx, cy, payload }) => (
                <circle key={payload.semana} cx={cx} cy={cy} r={5} fill={payload.tempoFollowUp <= METAS.tempoFollowUp ? CORES.verde : payload.tempoFollowUp <= METAS.tempoFollowUp * 1.5 ? CORES.amarelo : CORES.vermelho} stroke="#fff" strokeWidth={2} />
              )} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Grafico novo — Ticket Medio e Taxa de Indicacao */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-4">
            <Tag size={18} style={{ color: CORES.closer.primary }} />
            <h3 className="text-base font-bold text-gray-800">Ticket Medio e Taxa de Indicacao</h3>
            <InfoTooltip info={METRICAS_INFO.chartTicket} />
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={closer} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="semana" tick={{ fontSize: 12, fill: '#718096' }} />
              <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#718096' }} tickFormatter={v => `R$${(v / 1000).toFixed(1)}k`} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: '#718096' }} domain={[0, 40]} tickFormatter={v => `${v}%`} />
              <Tooltip content={<ChartTooltip formatter={(v, name) => name.includes('Ticket') ? fmtMoeda(v) : fmtPct(v)} />} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine yAxisId="left" y={METAS.ticketMedio} stroke={CORES.closer.mid} strokeDasharray="5 5" label={{ value: `Meta ${fmtMoeda(METAS.ticketMedio)}`, fill: CORES.closer.mid, fontSize: 10, position: 'insideTopLeft' }} />
              <Bar yAxisId="left" dataKey="ticketMedio" name="Ticket Medio (R$)" fill={CORES.closer.primary} radius={[4, 4, 0, 0]} opacity={0.85} />
              <Line yAxisId="right" type="monotone" dataKey="taxaIndicacao" name="Taxa Indicacao %" stroke={CORES.verde} strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENTE: ANALISE DE OBJECOES
// ═══════════════════════════════════════════════════════════════════════════

function ObjecoesAnalysis({ closer }) {
  const objecoesAcum = useMemo(() => {
    const totais = {};
    OBJECAO_KEYS.forEach(k => { totais[k] = 0; });
    closer.forEach(w => {
      OBJECAO_KEYS.forEach(k => { totais[k] += w.objecoesSemana[k] || 0; });
    });
    return OBJECOES_DATA.map(o => ({
      ...o, quantidade: totais[o.codigo] || o.quantidade,
    })).sort((a, b) => b.quantidade - a.quantidade);
  }, [closer]);

  const heatmapData = useMemo(() => {
    let maxVal = 0;
    closer.forEach(w => {
      OBJECAO_KEYS.forEach(k => { if (w.objecoesSemana[k] > maxVal) maxVal = w.objecoesSemana[k]; });
    });
    return { data: closer, maxVal };
  }, [closer]);

  const heatColor = (val, maxVal) => {
    if (val === 0) return '#F7FAFC';
    const intensity = val / maxVal;
    if (intensity >= 0.8) return '#922B21';
    if (intensity >= 0.6) return '#E74C3C';
    if (intensity >= 0.4) return '#F39C12';
    if (intensity >= 0.2) return '#F8C471';
    return '#FDEBD0';
  };

  return (
    <div className="grid grid-cols-2 gap-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle size={18} className="text-orange-600" />
          <h3 className="text-base font-bold text-gray-800">Objecoes por Frequencia</h3>
          <InfoTooltip info={METRICAS_INFO.chartObjecoes} />
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart layout="vertical" data={objecoesAcum} margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis type="number" tick={{ fontSize: 12, fill: '#718096' }} />
            <YAxis dataKey="nome" type="category" tick={{ fontSize: 11, fill: '#718096' }} width={150} />
            <Tooltip content={<ChartTooltip formatter={(v, name) => name.includes('Neutralizacao') ? fmtPct(v) : fmtInt(v)} />} />
            <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="quantidade" name="Quantidade" fill={CORES.closer.primary} radius={[0, 4, 4, 0]} barSize={20} />
            <Line dataKey="taxaNeutralizacao" name="Neutralizacao %" stroke={CORES.verde} strokeWidth={2} dot={{ r: 4, fill: CORES.verde }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 size={18} className="text-orange-600" />
          <h3 className="text-base font-bold text-gray-800">Objecao Mais Frequente por Semana</h3>
          <InfoTooltip info={METRICAS_INFO.chartHeatmap} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left py-2 px-2 text-xs font-semibold text-gray-500 w-16">Sem.</th>
                {OBJECAO_KEYS.map(k => (
                  <th key={k} className="text-center py-2 px-1 text-xs font-semibold text-gray-500" style={{ minWidth: 80 }}>
                    {OBJECAO_LABELS[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmapData.data.map(w => (
                <tr key={w.semana}>
                  <td className="py-1.5 px-2 font-medium text-gray-700">{w.semana}</td>
                  {OBJECAO_KEYS.map(k => {
                    const val = w.objecoesSemana[k];
                    return (
                      <td key={k} className="py-1.5 px-1 text-center">
                        <div className="rounded-md py-1.5 text-xs font-semibold mx-auto" style={{ backgroundColor: heatColor(val, heatmapData.maxVal), color: val >= 3 ? '#fff' : '#4A5568', minWidth: 36 }}>
                          {val}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center gap-2 mt-3 text-xs text-gray-500 justify-end">
            <span>Baixo</span>
            {[0.1, 0.3, 0.5, 0.7, 0.9].map(v => (
              <div key={v} className="w-5 h-3 rounded" style={{ backgroundColor: heatColor(v * 5, 5) }} />
            ))}
            <span>Alto</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENTE: TABELA SEMANAL
// ═══════════════════════════════════════════════════════════════════════════

function TabelaSemanal({ sdr, closer }) {
  const [sortCol, setSortCol] = useState(null);
  const [sortAsc, setSortAsc] = useState(true);

  const dados = useMemo(() => {
    return sdr.map((s, i) => {
      const c = closer[i];
      return { semana: s.semana, ligacoes: s.ligacoes, demos: s.demosAgendadas, showups: s.showUps, qualificados: s.qualificados, tempoResp: s.tempoRespostaMedio, scoreSpin: c.scoreSpinMedio, taxaFech: c.taxaFechamento, mrr: c.mrr, ticketMedio: c.ticketMedio, ciclo: c.cicloMedio, indicacao: c.taxaIndicacao, objDominante: c.objMaisFrequente };
    });
  }, [sdr, closer]);

  const dadosOrdenados = useMemo(() => {
    if (!sortCol) return dados;
    return [...dados].sort((a, b) => {
      const va = a[sortCol]; const vb = b[sortCol];
      if (typeof va === 'string') return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return sortAsc ? va - vb : vb - va;
    });
  }, [dados, sortCol, sortAsc]);

  const totais = useMemo(() => ({
    ligacoes: Math.round(avg(dados, 'ligacoes')),
    demos: Math.round(avg(dados, 'demos') * 10) / 10,
    showups: Math.round(avg(dados, 'showups') * 10) / 10,
    qualificados: Math.round(avg(dados, 'qualificados') * 10) / 10,
    tempoResp: avg(dados, 'tempoResp'),
    scoreSpin: avg(dados, 'scoreSpin'),
    taxaFech: avg(dados, 'taxaFech'),
    mrr: sum(dados, 'mrr'),
    ticketMedio: avg(dados, 'ticketMedio'),
    ciclo: avg(dados, 'ciclo'),
    indicacao: avg(dados, 'indicacao'),
  }), [dados]);

  const handleSort = (col) => {
    if (sortCol === col) setSortAsc(!sortAsc);
    else { setSortCol(col); setSortAsc(true); }
  };

  const cols = [
    { key: 'semana', label: 'Semana', fmt: v => v, info: METRICAS_INFO.tblSemana },
    { key: 'ligacoes', label: 'Ligacoes', fmt: v => v, info: METRICAS_INFO.tblLigacoes },
    { key: 'demos', label: 'Demos', fmt: v => v, info: METRICAS_INFO.tblDemos },
    { key: 'showups', label: 'Show-ups', fmt: v => v, info: METRICAS_INFO.tblShowups },
    { key: 'qualificados', label: 'Qualific.', fmt: v => v, info: METRICAS_INFO.tblQualif },
    { key: 'tempoResp', label: '1o Atend.', fmt: v => `${fmtNum(v)}h`, info: METRICAS_INFO.tblTempoResp },
    { key: 'scoreSpin', label: 'Score SPIN', fmt: v => fmtNum(v), badge: true, info: METRICAS_INFO.tblSpin },
    { key: 'taxaFech', label: 'Fech. %', fmt: v => fmtPct(v), info: METRICAS_INFO.tblFech },
    { key: 'mrr', label: 'MRR R$', fmt: v => fmtMoeda(v), info: METRICAS_INFO.tblMRR },
    { key: 'ticketMedio', label: 'Ticket', fmt: v => fmtMoeda(v), info: METRICAS_INFO.tblTicket },
    { key: 'ciclo', label: 'Ciclo', fmt: v => `${v}d`, info: METRICAS_INFO.tblCiclo },
    { key: 'indicacao', label: 'Indic. %', fmt: v => v > 0 ? fmtPct(v) : '—', info: METRICAS_INFO.tblIndicacao },
    { key: 'objDominante', label: 'Obj. Dom.', fmt: v => OBJECAO_LABELS[v] || v, info: METRICAS_INFO.tblObj },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center gap-2 mb-4">
        <Table2 size={18} className="text-gray-600" />
        <h3 className="text-base font-bold text-gray-800">Performance Semanal Detalhada</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              {cols.map(col => (
                <th key={col.key} className="text-left py-3 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-800 select-none" onClick={() => handleSort(col.key)}>
                  <div className="flex items-center gap-1">
                    {col.label}
                    <InfoTooltip info={col.info} />
                    {sortCol === col.key ? (sortAsc ? <ChevronUp size={12} /> : <ChevronDown size={12} />) : <ChevronUp size={12} className="opacity-20" />}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dadosOrdenados.map((row, i) => (
              <tr key={row.semana} className={i % 2 === 0 ? 'bg-gray-50/50' : ''}>
                {cols.map(col => (
                  <td key={col.key} className="py-2.5 px-3 text-gray-700">
                    {col.badge && col.key === 'scoreSpin' ? (
                      <div className="flex items-center gap-2">
                        <span>{col.fmt(row[col.key])}</span>
                        <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${scoreBadge(row[col.key]).cls}`}>{scoreBadge(row[col.key]).label}</span>
                      </div>
                    ) : col.fmt(row[col.key])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
              <td className="py-3 px-3 text-gray-600">Media/Total</td>
              <td className="py-3 px-3">{totais.ligacoes}</td>
              <td className="py-3 px-3">{fmtNum(totais.demos)}</td>
              <td className="py-3 px-3">{fmtNum(totais.showups)}</td>
              <td className="py-3 px-3">{fmtNum(totais.qualificados)}</td>
              <td className="py-3 px-3">{fmtNum(totais.tempoResp)}h</td>
              <td className="py-3 px-3">
                <div className="flex items-center gap-2">
                  <span>{fmtNum(totais.scoreSpin)}</span>
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${scoreBadge(totais.scoreSpin).cls}`}>{scoreBadge(totais.scoreSpin).label}</span>
                </div>
              </td>
              <td className="py-3 px-3">{fmtPct(totais.taxaFech)}</td>
              <td className="py-3 px-3">{fmtMoeda(totais.mrr)}</td>
              <td className="py-3 px-3">{fmtMoeda(totais.ticketMedio)}</td>
              <td className="py-3 px-3">{Math.round(totais.ciclo)}d</td>
              <td className="py-3 px-3">{fmtPct(totais.indicacao)}</td>
              <td className="py-3 px-3 text-gray-400">—</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COMPONENTE: PAINEL DE INSIGHTS (IA)
// ═══════════════════════════════════════════════════════════════════════════

function InsightPanel({ insights }) {
  const iconMap = {
    alerta: { Icon: AlertTriangle, cls: 'bg-red-50 text-red-600 border-red-200' },
    positivo: { Icon: CheckCircle2, cls: 'bg-green-50 text-green-600 border-green-200' },
    oportunidade: { Icon: Lightbulb, cls: 'bg-amber-50 text-amber-600 border-amber-200' },
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center gap-2 mb-5">
        <Brain size={20} className="text-purple-600" />
        <h2 className="text-lg font-bold text-gray-800">Alertas e Recomendacoes (IA)</h2>
        <InfoTooltip info={{ texto: 'Insights gerados automaticamente por IA com base nos dados do periodo selecionado. Analisa tendencias, compara com metas e sugere acoes.', calculo: 'Funcoes programaticas avaliam padroes nos dados (quedas consecutivas, medias vs metas, objecoes recorrentes)' }} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        {insights.map((ins, i) => {
          const { Icon, cls } = iconMap[ins.tipo] || iconMap.oportunidade;
          return (
            <div key={i} className={`rounded-lg border p-4 ${cls}`}>
              <div className="flex items-start gap-3">
                <Icon size={20} className="mt-0.5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-sm mb-1">{ins.titulo}</p>
                  <p className="text-xs opacity-80 mb-2">{ins.descricao}</p>
                  <p className="text-xs font-medium">Acao: {ins.acao}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// APP PRINCIPAL
// ═══════════════════════════════════════════════════════════════════════════

export default function App() {
  const [periodo, setPeriodo] = useState(12);

  const sdrFiltered = useMemo(() => SDR_DATA.slice(-periodo), [periodo]);
  const closerFiltered = useMemo(() => CLOSER_DATA.slice(-periodo), [periodo]);
  const insights = useMemo(() => gerarInsights(sdrFiltered, closerFiltered), [sdrFiltered, closerFiltered]);

  return (
    <div className="min-h-screen bg-[#F7FAFC]">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #1B4F72, #4A235A)' }}>
              <Activity size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Auton Health — Operacao de Vendas</h1>
              <p className="text-xs text-gray-500">SDR + Closer | SPIN Selling</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex bg-gray-100 rounded-lg p-1">
              {[4, 8, 12].map(p => (
                <button key={p} onClick={() => setPeriodo(p)} className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${periodo === p ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
                  {p} semanas
                </button>
              ))}
            </div>
            <span className="text-xs text-gray-400 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Atualizado agora
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-6 py-6 space-y-6">
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Users size={16} style={{ color: CORES.sdr.primary }} />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">SDR</span>
            </div>
            <span className="text-gray-300 mx-2">|</span>
            <div className="flex items-center gap-2">
              <Briefcase size={16} style={{ color: CORES.closer.primary }} />
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Closer</span>
            </div>
          </div>
          <KpiCards sdr={sdrFiltered} closer={closerFiltered} />
        </section>

        <section>
          <FunilVisual sdr={sdrFiltered} closer={closerFiltered} />
        </section>

        <section>
          <div className="flex items-center gap-2 mb-4">
            <Users size={18} style={{ color: CORES.sdr.primary }} />
            <h2 className="text-lg font-bold text-gray-800">Performance SDR</h2>
          </div>
          <SdrCharts sdr={sdrFiltered} />
        </section>

        <section>
          <div className="flex items-center gap-2 mb-4">
            <Briefcase size={18} style={{ color: CORES.closer.primary }} />
            <h2 className="text-lg font-bold text-gray-800">Performance Closer</h2>
          </div>
          <CloserCharts closer={closerFiltered} />
        </section>

        <section>
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-orange-600" />
            <h2 className="text-lg font-bold text-gray-800">Analise de Objecoes</h2>
          </div>
          <ObjecoesAnalysis closer={closerFiltered} />
        </section>

        <section>
          <TabelaSemanal sdr={sdrFiltered} closer={closerFiltered} />
        </section>

        <section>
          <InsightPanel insights={insights} />
        </section>
      </main>

      <footer className="border-t border-gray-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex items-center justify-between text-xs text-gray-400">
          <span>Auton Health — Dashboard Operacional v1.0</span>
          <span>Dados referentes as ultimas {periodo} semanas</span>
        </div>
      </footer>
    </div>
  );
}
