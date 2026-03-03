import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line,
  ScatterChart, Scatter, Treemap, FunnelChart, Funnel, LabelList,
  AreaChart, Area
} from 'recharts';
import {
  Upload, FileSpreadsheet, BarChart3, DollarSign, Scale, Clock,
  Shield, Table2, Filter, X, ChevronDown, ChevronUp, Search,
  AlertTriangle, CheckCircle, XCircle, TrendingUp, TrendingDown,
  Users, Building2, Briefcase, Calendar, ArrowRight, Copy, Check,
  Info, ChevronRight, Minus
} from 'lucide-react';
import { generateMockData } from './mockData';
import { parseFlatData } from './parseFlatData';

// ─── Helpers ───────────────────────────────────────────────
const RISK_COLORS = { 'Provável': '#EF4444', 'Possível': '#F59E0B', 'Remoto': '#10B981' };
const STATUS_COLORS = {
  'Ativo': '#3B82F6', 'Suspenso': '#F59E0B', 'Arquivado': '#6B7280',
  'Encerrado - Acordo': '#10B981', 'Encerrado - Pagamento': '#8B5CF6',
  'Encerrado - Improcedente': '#EC4899'
};

const fmt = (v) => {
  if (v == null || isNaN(v)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
};
const fmtCompact = (v) => {
  if (v == null || isNaN(v)) return 'R$ 0';
  if (Math.abs(v) >= 1e6) return `R$ ${(v / 1e6).toFixed(1).replace('.', ',')}M`;
  if (Math.abs(v) >= 1e3) return `R$ ${(v / 1e3).toFixed(1).replace('.', ',')}K`;
  return fmt(v);
};
const fmtPct = (v) => {
  if (v == null || isNaN(v)) return 'N/A';
  return new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 1 }).format(v);
};
const fmtDate = (d) => {
  if (!d || !(d instanceof Date) || isNaN(d)) return '—';
  return d.toLocaleDateString('pt-BR');
};
const fmtNum = (v) => {
  if (v == null || isNaN(v)) return '0';
  return new Intl.NumberFormat('pt-BR').format(v);
};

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

function parseDate(val) {
  if (!val) return null;
  if (val instanceof Date) return isNaN(val) ? null : val;
  if (typeof val === 'number') {
    const d = XLSX.SSF.parse_date_code(val);
    if (d) return new Date(d.y, d.m - 1, d.d);
    return null;
  }
  const s = String(val).trim();
  const m1 = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m1) return new Date(+m1[3], +m1[2] - 1, +m1[1]);
  const m2 = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m2) return new Date(+m2[1], +m2[2] - 1, +m2[3]);
  const d = new Date(s);
  return isNaN(d) ? null : d;
}

// ─── Custom Tooltip ────────────────────────────────────────
// valueType: 'currency' | 'number' | 'percent' | auto-detect
function CustomTooltip({ active, payload, label, formatter, valueType }) {
  if (!active || !payload?.length) return null;
  const formatValue = (val, name) => {
    if (formatter) return formatter(val);
    if (valueType === 'currency') return fmt(val);
    if (valueType === 'number') return fmtNum(val);
    if (valueType === 'percent') return fmtPct(val);
    // Auto-detect: if dataKey or name hints at currency
    const lcName = (name || '').toLowerCase();
    const isMoney = ['valor', 'passivo', 'pedido', 'condenado', 'acordo', 'provisionado', 'atualizado', 'value'].some(k => lcName.includes(k));
    if (isMoney && typeof val === 'number') return fmt(val);
    return fmtNum(val);
  };
  return (
    <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg px-4 py-3 shadow-xl min-w-[160px]">
      {label && <p className="text-[#8899AA] text-xs mb-2 font-medium border-b border-[#2A3A4E] pb-1.5">{label}</p>}
      <div className="space-y-1">
        {payload.map((p, i) => (
          <div key={i} className="flex items-center justify-between gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: p.color || '#3B82F6' }}></span>
              <span className="text-[#8899AA]">{p.name}</span>
            </div>
            <span className="font-semibold text-[#E8ECF1]">{formatValue(p.value, p.dataKey || p.name)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── KPI Card ──────────────────────────────────────────────
function KpiCard({ title, value, subtitle, icon: Icon, color = '#3B82F6', trend }) {
  return (
    <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5 card-hover">
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: color + '20' }}>
          <Icon size={20} style={{ color }} />
        </div>
        {trend != null && (
          <div className={`flex items-center gap-1 text-xs ${trend >= 0 ? 'text-[#EF4444]' : 'text-[#10B981]'}`}>
            {trend >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {Math.abs(trend).toFixed(1)}%
          </div>
        )}
      </div>
      <p className="text-2xl font-bold text-[#E8ECF1]">{value}</p>
      <p className="text-sm text-[#8899AA] mt-1">{title}</p>
      {subtitle && <p className="text-xs text-[#8899AA] mt-1">{subtitle}</p>}
    </div>
  );
}

// ─── Tab Button ────────────────────────────────────────────
function TabButton({ active, onClick, icon: Icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap
        ${active
          ? 'bg-[#3B82F6] text-white shadow-lg shadow-blue-500/20'
          : 'text-[#8899AA] hover:text-[#E8ECF1] hover:bg-[#1A2332]'
        }`}
    >
      <Icon size={16} />
      {label}
    </button>
  );
}

// ─── Section Title ─────────────────────────────────────────
function SectionTitle({ children }) {
  return <h3 className="text-lg font-semibold text-[#E8ECF1] mb-4">{children}</h3>;
}

// ─── Empty State ───────────────────────────────────────────
function EmptyState({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-[#8899AA]">
      <Info size={32} className="mb-3 opacity-50" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// PAGES
// ═══════════════════════════════════════════════════════════

// ─── Page 1: Visão Executiva ───────────────────────────────
function PageExecutiva({ data }) {
  const { processos, risco, pedidos } = data;

  const kpis = useMemo(() => {
    const ativos = processos.filter(p => p.status_processo === 'Ativo');
    const passivo = risco.reduce((s, r) => s + parseNum(r.valor_provisionado), 0);
    const totalPedido = pedidos.reduce((s, p) => s + parseNum(p.valor_pedido), 0);
    const totalCondenado = pedidos.reduce((s, p) => s + parseNum(p.valor_deferido_sentenca), 0);
    const ticket = ativos.length > 0 ? passivo / ativos.length : 0;
    const provaveis = risco.filter(r => r.classificacao_risco === 'Provável');
    const provQtd = provaveis.length;
    const provVal = provaveis.reduce((s, r) => s + parseNum(r.valor_provisionado), 0);
    return { ativos: ativos.length, passivo, totalPedido, totalCondenado, ticket, provQtd, provVal };
  }, [processos, risco, pedidos]);

  const riskDonut = useMemo(() => {
    const map = {};
    risco.forEach(r => {
      const k = r.classificacao_risco || 'Não classificado';
      if (!map[k]) map[k] = { name: k, value: 0, count: 0 };
      map[k].value += parseNum(r.valor_provisionado);
      map[k].count++;
    });
    return Object.values(map);
  }, [risco]);

  const topFiliais = useMemo(() => {
    const map = {};
    risco.forEach(r => {
      const p = processos.find(pr => pr.processo_id === r.processo_id);
      const fil = p?.filial_unidade || 'Não informada';
      if (!map[fil]) map[fil] = { name: fil, value: 0 };
      map[fil].value += parseNum(r.valor_provisionado);
    });
    return Object.values(map).sort((a, b) => b.value - a.value).slice(0, 5);
  }, [risco, processos]);

  const evolucao = useMemo(() => {
    const map = {};
    processos.forEach(p => {
      const d = parseDate(p.data_distribuicao);
      if (!d) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!map[key]) map[key] = { mes: key, novos: 0, encerrados: 0, valorNovos: 0, valorEncerrados: 0 };
      map[key].novos++;
      map[key].valorNovos += parseNum(p.valor_causa_original);
    });
    processos.forEach(p => {
      if (!p.status_processo?.startsWith('Encerrado') && p.status_processo !== 'Arquivado') return;
      const d = parseDate(p.data_ultima_movimentacao);
      if (!d) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!map[key]) map[key] = { mes: key, novos: 0, encerrados: 0, valorNovos: 0, valorEncerrados: 0 };
      map[key].encerrados++;
      map[key].valorEncerrados += parseNum(p.valor_causa_original);
    });
    return Object.values(map).sort((a, b) => a.mes.localeCompare(b.mes)).map(m => ({
      ...m,
      label: m.mes.split('-').reverse().join('/')
    }));
  }, [processos]);

  const statusBars = useMemo(() => {
    const map = {};
    processos.forEach(p => {
      const s = p.status_processo || 'Não informado';
      if (!map[s]) map[s] = { name: s, value: 0, valorTotal: 0 };
      map[s].value++;
      map[s].valorTotal += parseNum(p.valor_causa_original);
    });
    return Object.values(map).sort((a, b) => b.value - a.value);
  }, [processos]);

  return (
    <div className="fade-in space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard title="Processos Ativos" value={fmtNum(kpis.ativos)} icon={Briefcase} color="#3B82F6" />
        <KpiCard title="Passivo Total" value={fmtCompact(kpis.passivo)} icon={DollarSign} color="#EF4444" />
        <KpiCard title="Total Pedido" value={fmtCompact(kpis.totalPedido)} icon={TrendingUp} color="#F59E0B"
          subtitle={`Condenado: ${fmtCompact(kpis.totalCondenado)}`} />
        <KpiCard title="Ticket Médio" value={fmtCompact(kpis.ticket)} icon={BarChart3} color="#8B5CF6" />
        <KpiCard title="Risco Provável" value={`${kpis.provQtd} proc.`} icon={AlertTriangle} color="#EF4444"
          subtitle={fmtCompact(kpis.provVal)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut Risco */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Distribuição por Risco</SectionTitle>
          {riskDonut.length === 0 ? <EmptyState message="Sem dados de risco" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={riskDonut} dataKey="value" nameKey="name" cx="50%" cy="50%"
                  innerRadius={60} outerRadius={100} paddingAngle={3} label={({ name, count }) => `${name} (${count})`}>
                  {riskDonut.map((e, i) => (
                    <Cell key={i} fill={RISK_COLORS[e.name] || '#6B7280'} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip formatter={fmt} />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top Filiais */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Top 5 Filiais por Passivo</SectionTitle>
          {topFiliais.length === 0 ? <EmptyState message="Sem dados" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topFiliais} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
                <XAxis type="number" tick={{ fill: '#8899AA', fontSize: 12 }} tickFormatter={fmtCompact} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fill: '#8899AA', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip formatter={fmt} />} />
                <Bar dataKey="value" name="Passivo" fill="#3B82F6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Evolução Mensal */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Evolução Mensal de Processos</SectionTitle>
          {evolucao.length === 0 ? <EmptyState message="Sem dados temporais" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={evolucao} margin={{ left: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
                <XAxis dataKey="label" tick={{ fill: '#8899AA', fontSize: 11 }} angle={-45} textAnchor="end" height={60} />
                <YAxis tick={{ fill: '#8899AA', fontSize: 12 }} />
                <Tooltip content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0]?.payload;
                  return (
                    <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg px-4 py-3 shadow-xl min-w-[200px]">
                      <p className="text-[#8899AA] text-xs mb-2 font-medium border-b border-[#2A3A4E] pb-1.5">{label}</p>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6]"></span>
                            <span className="text-[#8899AA]">Novos</span>
                          </div>
                          <span className="font-semibold text-[#E8ECF1]">{d?.novos ?? 0}</span>
                        </div>
                        <div className="text-xs text-[#3B82F6] pl-[18px]">{fmt(d?.valorNovos ?? 0)}</div>
                        <div className="flex items-center justify-between gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]"></span>
                            <span className="text-[#8899AA]">Encerrados</span>
                          </div>
                          <span className="font-semibold text-[#E8ECF1]">{d?.encerrados ?? 0}</span>
                        </div>
                        <div className="text-xs text-[#10B981] pl-[18px]">{fmt(d?.valorEncerrados ?? 0)}</div>
                      </div>
                    </div>
                  );
                }} />
                <Legend wrapperStyle={{ color: '#8899AA', fontSize: 12 }} />
                <Line type="monotone" dataKey="novos" name="Novos" stroke="#3B82F6" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="encerrados" name="Encerrados" stroke="#10B981" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Status */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Status dos Processos</SectionTitle>
          {statusBars.length === 0 ? <EmptyState message="Sem dados" /> : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={statusBars} margin={{ left: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
                <XAxis dataKey="name" tick={{ fill: '#8899AA', fontSize: 10 }} angle={-30} textAnchor="end" height={80} />
                <YAxis tick={{ fill: '#8899AA', fontSize: 12 }} />
                <Tooltip content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0]?.payload;
                  return (
                    <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg px-4 py-3 shadow-xl min-w-[180px]">
                      <p className="text-[#8899AA] text-xs mb-2 font-medium border-b border-[#2A3A4E] pb-1.5">{d?.name}</p>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-4 text-sm">
                          <span className="text-[#8899AA]">Processos</span>
                          <span className="font-semibold text-[#E8ECF1]">{fmtNum(d?.value ?? 0)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-4 text-sm">
                          <span className="text-[#8899AA]">Valor Total</span>
                          <span className="font-semibold text-[#3B82F6]">{fmt(d?.valorTotal ?? 0)}</span>
                        </div>
                      </div>
                    </div>
                  );
                }} />
                <Bar dataKey="value" name="Processos">
                  {statusBars.map((e, i) => (
                    <Cell key={i} fill={STATUS_COLORS[e.name] || '#6B7280'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Page 2: Análise Financeira ────────────────────────────
function PageFinanceira({ data }) {
  const { processos, pedidos, atualizacao, sentenca, risco } = data;

  const funil = useMemo(() => {
    const pedido = pedidos.reduce((s, p) => s + parseNum(p.valor_pedido), 0);
    const condenado = sentenca.reduce((s, p) => s + parseNum(p.valor_total_condenacao), 0);
    const atualizado = atualizacao.reduce((s, p) => s + parseNum(p.valor_total_atualizado), 0);
    const acordo = pedidos.reduce((s, p) => s + parseNum(p.valor_acordo), 0)
      + sentenca.reduce((s, p) => s + parseNum(p.valor_acordo), 0);
    return [
      { name: 'Valor Pedido', value: pedido, fill: '#EF4444' },
      { name: 'Valor Condenado', value: condenado || pedido * 0.6, fill: '#F59E0B' },
      { name: 'Valor Atualizado', value: atualizado || condenado * 1.1, fill: '#3B82F6' },
      { name: 'Valor Acordo/Pago', value: acordo || atualizado * 0.5, fill: '#10B981' },
    ].filter(f => f.value > 0);
  }, [pedidos, sentenca, atualizacao]);

  const comparativoFilial = useMemo(() => {
    const map = {};
    processos.forEach(p => {
      const fil = p.filial_unidade || 'Não informada';
      if (!map[fil]) map[fil] = { name: fil, pedido: 0, condenado: 0, acordo: 0 };
    });
    pedidos.forEach(ped => {
      const proc = processos.find(p => p.processo_id === ped.processo_id);
      const fil = proc?.filial_unidade || 'Não informada';
      if (!map[fil]) map[fil] = { name: fil, pedido: 0, condenado: 0, acordo: 0 };
      map[fil].pedido += parseNum(ped.valor_pedido);
      map[fil].condenado += parseNum(ped.valor_deferido_sentenca);
      map[fil].acordo += parseNum(ped.valor_acordo);
    });
    return Object.values(map).sort((a, b) => b.pedido - a.pedido).slice(0, 8);
  }, [processos, pedidos]);

  const topProcessos = useMemo(() => {
    return atualizacao
      .map(a => {
        const proc = processos.find(p => p.processo_id === a.processo_id);
        const risk = risco.find(r => r.processo_id === a.processo_id);
        return {
          id: a.processo_id,
          numero: proc?.numero_processo || a.processo_id,
          reclamante: proc?.reclamante_nome || '—',
          filial: proc?.filial_unidade || '—',
          atualizado: parseNum(a.valor_total_atualizado),
          risco: risk?.classificacao_risco || '—',
        };
      })
      .sort((a, b) => b.atualizado - a.atualizado)
      .slice(0, 10);
  }, [atualizacao, processos, risco]);

  const economia = useMemo(() => {
    let totalCondenado = 0, totalAcordo = 0;
    sentenca.forEach(s => {
      const cond = parseNum(s.valor_total_condenacao);
      const ac = parseNum(s.valor_acordo);
      if (ac > 0) {
        totalCondenado += cond;
        totalAcordo += ac;
      }
    });
    return { condenado: totalCondenado, acordo: totalAcordo, economia: totalCondenado - totalAcordo };
  }, [sentenca]);

  return (
    <div className="fade-in space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <KpiCard title="Total Pedido" value={fmtCompact(funil[0]?.value || 0)} icon={TrendingUp} color="#EF4444" />
        <KpiCard title="Economia em Acordos" value={fmtCompact(economia.economia)} icon={CheckCircle} color="#10B981"
          subtitle={economia.condenado > 0 ? `${fmtPct(economia.economia / economia.condenado)} de redução` : ''} />
        <KpiCard title="Processos Atualizados" value={fmtNum(atualizacao.length)} icon={DollarSign} color="#3B82F6" />
      </div>

      {/* Funil */}
      <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
        <SectionTitle>Funil Financeiro</SectionTitle>
        <div className="flex items-center justify-center gap-2 flex-wrap py-6">
          {funil.map((f, i) => (
            <React.Fragment key={f.name}>
              <div className="text-center">
                <div className="rounded-xl px-6 py-4 min-w-[160px]" style={{ backgroundColor: f.fill + '20', border: `1px solid ${f.fill}40` }}>
                  <p className="text-xs text-[#8899AA] mb-1">{f.name}</p>
                  <p className="text-xl font-bold" style={{ color: f.fill }}>{fmtCompact(f.value)}</p>
                </div>
              </div>
              {i < funil.length - 1 && <ArrowRight size={20} className="text-[#2A3A4E]" />}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Comparativo Filial */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Comparativo por Filial</SectionTitle>
          {comparativoFilial.length === 0 ? <EmptyState message="Sem dados" /> : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={comparativoFilial} margin={{ left: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
                <XAxis dataKey="name" tick={{ fill: '#8899AA', fontSize: 10 }} angle={-30} textAnchor="end" height={80} />
                <YAxis tick={{ fill: '#8899AA', fontSize: 12 }} tickFormatter={fmtCompact} />
                <Tooltip content={<CustomTooltip formatter={fmt} />} />
                <Legend wrapperStyle={{ color: '#8899AA', fontSize: 12 }} />
                <Bar dataKey="pedido" name="Pedido" fill="#EF4444" radius={[2, 2, 0, 0]} />
                <Bar dataKey="condenado" name="Condenado" fill="#F59E0B" radius={[2, 2, 0, 0]} />
                <Bar dataKey="acordo" name="Acordo" fill="#10B981" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top Processos */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Top 10 Processos por Valor Atualizado</SectionTitle>
          <div className="overflow-auto max-h-[320px]">
            <table className="w-full text-sm">
              <thead className="text-[#8899AA] text-xs sticky top-0 bg-[#1A2332]">
                <tr><th className="text-left p-2">Processo</th><th className="text-left p-2">Reclamante</th><th className="text-right p-2">Valor</th><th className="text-center p-2">Risco</th></tr>
              </thead>
              <tbody>
                {topProcessos.map((p, i) => (
                  <tr key={i} className="border-t border-[#2A3A4E] hover:bg-[#1E2A3A]">
                    <td className="p-2 text-xs font-mono">{p.numero}</td>
                    <td className="p-2">{p.reclamante}</td>
                    <td className="p-2 text-right font-medium">{fmt(p.atualizado)}</td>
                    <td className="p-2 text-center">
                      <span className="px-2 py-0.5 rounded text-xs font-medium"
                        style={{ backgroundColor: (RISK_COLORS[p.risco] || '#6B7280') + '20', color: RISK_COLORS[p.risco] || '#6B7280' }}>
                        {p.risco}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page 3: Ranking de Verbas ─────────────────────────────
function PageVerbas({ data }) {
  const { pedidos } = data;

  const stats = useMemo(() => {
    const map = {};
    pedidos.forEach(p => {
      const t = p.tipo_verba || 'Outros';
      if (!map[t]) map[t] = { name: t, qtdPedida: 0, qtdDeferida: 0, valorPedido: 0, valorDeferido: 0 };
      map[t].qtdPedida++;
      map[t].valorPedido += parseNum(p.valor_pedido);
      const def = parseNum(p.valor_deferido_sentenca) + parseNum(p.valor_deferido_acordao);
      if (def > 0) {
        map[t].qtdDeferida++;
        map[t].valorDeferido += def;
      }
    });
    return Object.values(map).map(v => ({
      ...v,
      valorMedio: v.qtdPedida > 0 ? v.valorPedido / v.qtdPedida : 0,
      taxaSucesso: v.qtdPedida > 0 ? v.qtdDeferida / v.qtdPedida : 0,
      taxaDeferimento: v.valorPedido > 0 ? v.valorDeferido / v.valorPedido : 0,
    }));
  }, [pedidos]);

  const byCount = useMemo(() => [...stats].sort((a, b) => b.qtdPedida - a.qtdPedida).slice(0, 12), [stats]);
  const byValue = useMemo(() => [...stats].sort((a, b) => b.valorPedido - a.valorPedido).slice(0, 12), [stats]);
  const byTaxa = useMemo(() => [...stats].filter(s => s.qtdPedida >= 2).sort((a, b) => b.taxaDeferimento - a.taxaDeferimento).slice(0, 12), [stats]);

  return (
    <div className="fade-in space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Por quantidade */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Verbas Mais Pedidas (Quantidade)</SectionTitle>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={byCount} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
              <XAxis type="number" tick={{ fill: '#8899AA', fontSize: 12 }} />
              <YAxis type="category" dataKey="name" width={150} tick={{ fill: '#8899AA', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip valueType="number" />} />
              <Bar dataKey="qtdPedida" name="Quantidade" fill="#3B82F6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Por valor */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Verbas por Valor Pedido</SectionTitle>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={byValue} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
              <XAxis type="number" tick={{ fill: '#8899AA', fontSize: 12 }} tickFormatter={fmtCompact} />
              <YAxis type="category" dataKey="name" width={150} tick={{ fill: '#8899AA', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip formatter={fmt} />} />
              <Bar dataKey="valorPedido" name="Valor Pedido" fill="#F59E0B" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Taxa de deferimento */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5 lg:col-span-2">
          <SectionTitle>Taxa de Deferimento por Verba</SectionTitle>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byTaxa} margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
              <XAxis dataKey="name" tick={{ fill: '#8899AA', fontSize: 9 }} angle={-40} textAnchor="end" height={100} />
              <YAxis tick={{ fill: '#8899AA', fontSize: 12 }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
              <Tooltip content={<CustomTooltip formatter={fmtPct} />} />
              <Bar dataKey="taxaDeferimento" name="Tx Deferimento">
                {byTaxa.map((e, i) => (
                  <Cell key={i} fill={e.taxaDeferimento > 0.6 ? '#EF4444' : e.taxaDeferimento > 0.3 ? '#F59E0B' : '#10B981'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabela detalhada */}
      <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
        <SectionTitle>Detalhamento por Verba</SectionTitle>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-[#8899AA] text-xs">
              <tr>
                <th className="text-left p-2">Verba</th>
                <th className="text-right p-2">Qtd Pedida</th>
                <th className="text-right p-2">Qtd Deferida</th>
                <th className="text-right p-2">Valor Total</th>
                <th className="text-right p-2">Valor Médio</th>
                <th className="text-right p-2">Tx Sucesso</th>
              </tr>
            </thead>
            <tbody>
              {stats.sort((a, b) => b.valorPedido - a.valorPedido).map((v, i) => (
                <tr key={i} className={`border-t border-[#2A3A4E] hover:bg-[#1E2A3A] ${i % 2 === 0 ? 'bg-[#1A2332]' : 'bg-[#162029]'}`}>
                  <td className="p-2 font-medium">{v.name}</td>
                  <td className="p-2 text-right">{v.qtdPedida}</td>
                  <td className="p-2 text-right">{v.qtdDeferida}</td>
                  <td className="p-2 text-right">{fmt(v.valorPedido)}</td>
                  <td className="p-2 text-right">{fmt(v.valorMedio)}</td>
                  <td className="p-2 text-right">
                    <span style={{ color: v.taxaSucesso > 0.6 ? '#EF4444' : v.taxaSucesso > 0.3 ? '#F59E0B' : '#10B981' }}>
                      {fmtPct(v.taxaSucesso)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Page 4: Timeline Processual ───────────────────────────
function PageTimeline({ data }) {
  const { processos, atos, reclamantes, pedidos, risco } = data;
  const [selectedId, setSelectedId] = useState('');

  const processoOptions = useMemo(() =>
    processos.map(p => ({ id: p.processo_id, label: `${p.numero_processo || p.processo_id} — ${p.reclamante_nome || ''}` })),
    [processos]);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    const proc = processos.find(p => p.processo_id === selectedId);
    const recl = reclamantes.find(r => r.processo_id === selectedId);
    const risk = risco.find(r => r.processo_id === selectedId);
    const peds = pedidos.filter(p => p.processo_id === selectedId);
    const timeline = atos.filter(a => a.processo_id === selectedId)
      .map(a => ({ ...a, _date: parseDate(a.data_ato) }))
      .filter(a => a._date)
      .sort((a, b) => a._date - b._date);
    const d0 = parseDate(proc?.data_distribuicao);
    const dLast = timeline.length > 0 ? timeline[timeline.length - 1]._date : null;
    const dias = d0 && dLast ? Math.ceil((dLast - d0) / 86400000) : null;
    return { proc, recl, risk, peds, timeline, dias };
  }, [selectedId, processos, reclamantes, risco, pedidos, atos]);

  return (
    <div className="fade-in space-y-6">
      <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
        <SectionTitle>Selecione um Processo</SectionTitle>
        <select
          value={selectedId}
          onChange={e => setSelectedId(e.target.value)}
          className="w-full bg-[#0F1419] border border-[#2A3A4E] rounded-lg px-4 py-2.5 text-[#E8ECF1] text-sm focus:outline-none focus:border-[#3B82F6]"
        >
          <option value="">— Selecione —</option>
          {processoOptions.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </div>

      {!selected && <EmptyState message="Selecione um processo para visualizar a timeline" />}

      {selected && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Cards laterais */}
          <div className="space-y-4">
            {/* Dados do Processo */}
            <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-4">
              <h4 className="text-sm font-semibold text-[#3B82F6] mb-3">Dados do Processo</h4>
              <div className="space-y-2 text-sm">
                <InfoRow label="Número" value={selected.proc?.numero_processo} />
                <InfoRow label="Fase" value={selected.proc?.fase_processual} />
                <InfoRow label="Status" value={selected.proc?.status_processo} />
                <InfoRow label="Tribunal" value={selected.proc?.tribunal} />
                <InfoRow label="Vara" value={selected.proc?.vara} />
                <InfoRow label="Filial" value={selected.proc?.filial_unidade} />
                <InfoRow label="Valor da Causa" value={fmt(parseNum(selected.proc?.valor_causa_original))} />
                {selected.dias != null && <InfoRow label="Tramitação" value={`${fmtNum(selected.dias)} dias`} />}
              </div>
            </div>

            {/* Reclamante */}
            {selected.recl && (
              <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-4">
                <h4 className="text-sm font-semibold text-[#F59E0B] mb-3">Reclamante</h4>
                <div className="space-y-2 text-sm">
                  <InfoRow label="Cargo" value={selected.recl.cargo} />
                  <InfoRow label="Depto" value={selected.recl.departamento} />
                  <InfoRow label="Desligamento" value={selected.recl.tipo_desligamento} />
                  <InfoRow label="Tempo Casa" value={selected.recl.tempo_casa_meses ? `${selected.recl.tempo_casa_meses} meses` : '—'} />
                  <InfoRow label="Último Salário" value={fmt(parseNum(selected.recl.ultimo_salario))} />
                  <InfoRow label="Motivo Principal" value={selected.recl.motivo_reclamacao_principal} />
                </div>
              </div>
            )}

            {/* Risco */}
            {selected.risk && (
              <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-4">
                <h4 className="text-sm font-semibold mb-3" style={{ color: RISK_COLORS[selected.risk.classificacao_risco] || '#8899AA' }}>
                  Risco: {selected.risk.classificacao_risco}
                </h4>
                <div className="space-y-2 text-sm">
                  <InfoRow label="Prob. Perda" value={selected.risk.probabilidade_perda_pct ? `${selected.risk.probabilidade_perda_pct}%` : '—'} />
                  <InfoRow label="Provisionado" value={fmt(parseNum(selected.risk.valor_provisionado))} />
                  <InfoRow label="Cenário Base" value={fmt(parseNum(selected.risk.cenario_base))} />
                  <InfoRow label="Recomendação" value={selected.risk.recomendacao} />
                </div>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="lg:col-span-2 bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
            <SectionTitle>Timeline dos Atos</SectionTitle>
            {selected.timeline.length === 0 ? <EmptyState message="Nenhum ato registrado" /> : (
              <div className="relative pl-8 space-y-0">
                <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-[#2A3A4E]"></div>
                {selected.timeline.map((ato, i) => {
                  const color = ato.decisao_favoravel_a?.toLowerCase()?.includes('reclamado') ? '#10B981'
                    : ato.decisao_favoravel_a?.toLowerCase()?.includes('reclamante') ? '#EF4444' : '#3B82F6';
                  return (
                    <div key={i} className="relative pb-5">
                      <div className="absolute left-[-22px] top-1 w-3 h-3 rounded-full border-2" style={{ borderColor: color, backgroundColor: '#1A2332' }}></div>
                      <div className="bg-[#0F1419] border border-[#2A3A4E] rounded-lg p-3">
                        <div className="flex items-center gap-3 mb-1">
                          <span className="text-xs text-[#8899AA]">{fmtDate(ato._date)}</span>
                          <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ backgroundColor: color + '20', color }}>
                            {ato.tipo_ato}
                          </span>
                        </div>
                        <p className="text-sm text-[#E8ECF1]">{ato.resumo_padronizado || '—'}</p>
                        {ato.decisao_favoravel_a && <p className="text-xs text-[#8899AA] mt-1">Favorável a: {ato.decisao_favoravel_a}</p>}
                        {parseNum(ato.valor_envolvido) > 0 && <p className="text-xs text-[#F59E0B] mt-1">Valor: {fmt(parseNum(ato.valor_envolvido))}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-[#8899AA]">{label}</span>
      <span className="text-[#E8ECF1] text-right max-w-[60%] truncate">{value || '—'}</span>
    </div>
  );
}

// ─── Page 5: Indicadores de Prevenção ──────────────────────
function PagePrevencao({ data }) {
  const { processos, reclamantes } = data;

  const byDepto = useMemo(() => {
    const map = {};
    reclamantes.forEach(r => {
      const d = r.departamento || 'Não informado';
      if (!map[d]) map[d] = { name: d, value: 0 };
      map[d].value++;
    });
    return Object.values(map).sort((a, b) => b.value - a.value).slice(0, 10);
  }, [reclamantes]);

  const byCargo = useMemo(() => {
    const map = {};
    reclamantes.forEach(r => {
      const c = r.cargo || 'Não informado';
      if (!map[c]) map[c] = { name: c, value: 0 };
      map[c].value++;
    });
    return Object.values(map).sort((a, b) => b.value - a.value).slice(0, 10);
  }, [reclamantes]);

  const byDeslig = useMemo(() => {
    const map = {};
    reclamantes.forEach(r => {
      const d = r.tipo_desligamento || 'Não informado';
      if (!map[d]) map[d] = { name: d, value: 0 };
      map[d].value++;
    });
    return Object.values(map);
  }, [reclamantes]);

  const scatterData = useMemo(() => {
    return reclamantes.map(r => {
      const proc = processos.find(p => p.processo_id === r.processo_id);
      return {
        tempoCasa: parseNum(r.tempo_casa_meses),
        valorCausa: parseNum(proc?.valor_causa_original),
        nome: r.cargo || '—',
      };
    }).filter(d => d.tempoCasa > 0 || d.valorCausa > 0);
  }, [reclamantes, processos]);

  const gestores = useMemo(() => {
    const map = {};
    reclamantes.forEach(r => {
      const g = r.gestor_direto || 'Não informado';
      if (!map[g]) map[g] = { name: g, count: 0 };
      map[g].count++;
    });
    return Object.values(map).sort((a, b) => b.count - a.count).slice(0, 10);
  }, [reclamantes]);

  const tempoMedio = useMemo(() => {
    const vals = reclamantes.map(r => parseNum(r.tempo_casa_meses)).filter(v => v > 0);
    return vals.length > 0 ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
  }, [reclamantes]);

  const DESLIG_COLORS = ['#3B82F6', '#EF4444', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899', '#6B7280'];

  return (
    <div className="fade-in space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard title="Reclamantes" value={fmtNum(reclamantes.length)} icon={Users} color="#3B82F6" />
        <KpiCard title="Tempo Médio de Casa" value={`${tempoMedio.toFixed(1)} meses`} icon={Clock} color="#F59E0B" />
        <KpiCard title="Departamentos" value={fmtNum(byDepto.length)} icon={Building2} color="#8B5CF6" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Por departamento */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Processos por Departamento</SectionTitle>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byDepto} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
              <XAxis type="number" tick={{ fill: '#8899AA', fontSize: 12 }} />
              <YAxis type="category" dataKey="name" width={130} tick={{ fill: '#8899AA', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip valueType="number" />} />
              <Bar dataKey="value" name="Processos" fill="#3B82F6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Por cargo */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Processos por Cargo (Top 10)</SectionTitle>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byCargo} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
              <XAxis type="number" tick={{ fill: '#8899AA', fontSize: 12 }} />
              <YAxis type="category" dataKey="name" width={130} tick={{ fill: '#8899AA', fontSize: 10 }} />
              <Tooltip content={<CustomTooltip valueType="number" />} />
              <Bar dataKey="value" name="Processos" fill="#F59E0B" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Tipo desligamento */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Tipo de Desligamento</SectionTitle>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={byDeslig} dataKey="value" nameKey="name" cx="50%" cy="50%"
                innerRadius={50} outerRadius={95} paddingAngle={3}
                label={({ name, value }) => `${name.split(' ')[0]} (${value})`}>
                {byDeslig.map((e, i) => <Cell key={i} fill={DESLIG_COLORS[i % DESLIG_COLORS.length]} />)}
              </Pie>
              <Tooltip content={<CustomTooltip valueType="number" />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Scatter */}
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
          <SectionTitle>Tempo de Casa vs Valor do Processo</SectionTitle>
          {scatterData.length === 0 ? <EmptyState message="Sem dados" /> : (
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart margin={{ left: 10, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2A3A4E" />
                <XAxis type="number" dataKey="tempoCasa" name="Tempo (meses)" tick={{ fill: '#8899AA', fontSize: 12 }} />
                <YAxis type="number" dataKey="valorCausa" name="Valor" tick={{ fill: '#8899AA', fontSize: 12 }} tickFormatter={fmtCompact} />
                <Tooltip content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg p-3 shadow-xl text-sm">
                      <p className="text-[#E8ECF1]">{d.nome}</p>
                      <p className="text-[#8899AA]">Tempo: {d.tempoCasa} meses</p>
                      <p className="text-[#8899AA]">Valor: {fmt(d.valorCausa)}</p>
                    </div>
                  );
                }} />
                <Scatter data={scatterData} fill="#3B82F6" fillOpacity={0.7} />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Gestores */}
      <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-5">
        <SectionTitle>Gestores com Mais Processos</SectionTitle>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead className="text-[#8899AA] text-xs">
              <tr><th className="text-left p-2">Gestor</th><th className="text-right p-2">Processos</th></tr>
            </thead>
            <tbody>
              {gestores.map((g, i) => (
                <tr key={i} className={`border-t border-[#2A3A4E] hover:bg-[#1E2A3A] ${i % 2 === 0 ? '' : 'bg-[#162029]'}`}>
                  <td className="p-2">{g.name}</td>
                  <td className="p-2 text-right font-medium">{g.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Page 6: Detalhamento ──────────────────────────────────
function PageDetalhamento({ data }) {
  const { processos, reclamantes, pedidos, sentenca, atos, risco, atualizacao } = data;
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [copied, setCopied] = useState(false);
  const [localFilters, setLocalFilters] = useState({ filial: '', departamento: '', risco: '', fase: '', status: '', desligamento: '' });

  const filteredProcessos = useMemo(() => {
    return processos.filter(p => {
      const recl = reclamantes.find(r => r.processo_id === p.processo_id);
      const risk = risco.find(r => r.processo_id === p.processo_id);
      if (search) {
        const s = search.toLowerCase();
        const match = [p.numero_processo, p.reclamante_nome, p.reclamado_nome, p.filial_unidade]
          .some(v => v && String(v).toLowerCase().includes(s));
        if (!match) return false;
      }
      if (localFilters.filial && p.filial_unidade !== localFilters.filial) return false;
      if (localFilters.fase && p.fase_processual !== localFilters.fase) return false;
      if (localFilters.status && p.status_processo !== localFilters.status) return false;
      if (localFilters.departamento && recl?.departamento !== localFilters.departamento) return false;
      if (localFilters.risco && risk?.classificacao_risco !== localFilters.risco) return false;
      if (localFilters.desligamento && recl?.tipo_desligamento !== localFilters.desligamento) return false;
      return true;
    });
  }, [processos, reclamantes, risco, search, localFilters]);

  const uniqueVals = useMemo(() => ({
    filiais: [...new Set(processos.map(p => p.filial_unidade).filter(Boolean))].sort(),
    deptos: [...new Set(reclamantes.map(r => r.departamento).filter(Boolean))].sort(),
    riscos: ['Provável', 'Possível', 'Remoto'],
    fases: [...new Set(processos.map(p => p.fase_processual).filter(Boolean))].sort(),
    status: [...new Set(processos.map(p => p.status_processo).filter(Boolean))].sort(),
    deslig: [...new Set(reclamantes.map(r => r.tipo_desligamento).filter(Boolean))].sort(),
  }), [processos, reclamantes]);

  const handleCopy = useCallback(() => {
    const header = ['Processo', 'Reclamante', 'Filial', 'Status', 'Risco', 'Valor Causa'].join('\t');
    const rows = filteredProcessos.map(p => {
      const risk = risco.find(r => r.processo_id === p.processo_id);
      return [p.numero_processo, p.reclamante_nome, p.filial_unidade, p.status_processo, risk?.classificacao_risco || '', parseNum(p.valor_causa_original)].join('\t');
    });
    navigator.clipboard.writeText([header, ...rows].join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [filteredProcessos, risco]);

  const selectCls = "bg-[#0F1419] border border-[#2A3A4E] rounded-lg px-3 py-1.5 text-sm text-[#E8ECF1] focus:outline-none focus:border-[#3B82F6]";

  return (
    <div className="fade-in space-y-4">
      {/* Search + Filters */}
      <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8899AA]" />
            <input
              type="text" placeholder="Buscar por nome, número..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full bg-[#0F1419] border border-[#2A3A4E] rounded-lg pl-10 pr-4 py-2 text-sm text-[#E8ECF1] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
          <select value={localFilters.filial} onChange={e => setLocalFilters(f => ({ ...f, filial: e.target.value }))} className={selectCls}>
            <option value="">Todas Filiais</option>
            {uniqueVals.filiais.map(v => <option key={v}>{v}</option>)}
          </select>
          <select value={localFilters.departamento} onChange={e => setLocalFilters(f => ({ ...f, departamento: e.target.value }))} className={selectCls}>
            <option value="">Todos Deptos</option>
            {uniqueVals.deptos.map(v => <option key={v}>{v}</option>)}
          </select>
          <select value={localFilters.risco} onChange={e => setLocalFilters(f => ({ ...f, risco: e.target.value }))} className={selectCls}>
            <option value="">Todos Riscos</option>
            {uniqueVals.riscos.map(v => <option key={v}>{v}</option>)}
          </select>
          <select value={localFilters.fase} onChange={e => setLocalFilters(f => ({ ...f, fase: e.target.value }))} className={selectCls}>
            <option value="">Todas Fases</option>
            {uniqueVals.fases.map(v => <option key={v}>{v}</option>)}
          </select>
          <select value={localFilters.status} onChange={e => setLocalFilters(f => ({ ...f, status: e.target.value }))} className={selectCls}>
            <option value="">Todos Status</option>
            {uniqueVals.status.map(v => <option key={v}>{v}</option>)}
          </select>
          <select value={localFilters.desligamento} onChange={e => setLocalFilters(f => ({ ...f, desligamento: e.target.value }))} className={selectCls}>
            <option value="">Todos Deslig.</option>
            {uniqueVals.deslig.map(v => <option key={v}>{v}</option>)}
          </select>
          <button onClick={handleCopy}
            className="flex items-center gap-2 px-3 py-1.5 bg-[#3B82F6] hover:bg-[#2563EB] rounded-lg text-sm transition-colors">
            {copied ? <><Check size={14} /> Copiado!</> : <><Copy size={14} /> Exportar</>}
          </button>
        </div>
        <p className="text-xs text-[#8899AA] mt-2">{fmtNum(filteredProcessos.length)} processo(s) encontrado(s)</p>
      </div>

      {/* Table */}
      <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-xl overflow-hidden">
        <div className="overflow-auto max-h-[600px]">
          <table className="w-full text-sm">
            <thead className="text-[#8899AA] text-xs sticky top-0 bg-[#1A2332] z-10">
              <tr>
                <th className="text-left p-3 w-8"></th>
                <th className="text-left p-3">Processo</th>
                <th className="text-left p-3">Reclamante</th>
                <th className="text-left p-3">Filial</th>
                <th className="text-left p-3">Fase</th>
                <th className="text-left p-3">Status</th>
                <th className="text-right p-3">Valor Causa</th>
                <th className="text-center p-3">Risco</th>
              </tr>
            </thead>
            <tbody>
              {filteredProcessos.map((p, i) => {
                const risk = risco.find(r => r.processo_id === p.processo_id);
                const isExpanded = expanded === p.processo_id;
                return (
                  <React.Fragment key={p.processo_id || i}>
                    <tr
                      onClick={() => setExpanded(isExpanded ? null : p.processo_id)}
                      className={`border-t border-[#2A3A4E] cursor-pointer transition-colors ${isExpanded ? 'bg-[#1E2A3A]' : i % 2 === 0 ? '' : 'bg-[#162029]'} hover:bg-[#1E2A3A]`}
                    >
                      <td className="p-3">
                        <ChevronRight size={14} className={`text-[#8899AA] transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                      </td>
                      <td className="p-3 font-mono text-xs">{p.numero_processo || p.processo_id}</td>
                      <td className="p-3">{p.reclamante_nome || '—'}</td>
                      <td className="p-3">{p.filial_unidade || '—'}</td>
                      <td className="p-3 text-xs">{p.fase_processual || '—'}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-xs"
                          style={{ backgroundColor: (STATUS_COLORS[p.status_processo] || '#6B7280') + '20', color: STATUS_COLORS[p.status_processo] || '#6B7280' }}>
                          {p.status_processo || '—'}
                        </span>
                      </td>
                      <td className="p-3 text-right">{fmt(parseNum(p.valor_causa_original))}</td>
                      <td className="p-3 text-center">
                        <span className="px-2 py-0.5 rounded text-xs font-medium"
                          style={{ backgroundColor: (RISK_COLORS[risk?.classificacao_risco] || '#6B7280') + '20', color: RISK_COLORS[risk?.classificacao_risco] || '#6B7280' }}>
                          {risk?.classificacao_risco || '—'}
                        </span>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-[#0F1419]">
                        <td colSpan={8} className="p-4">
                          <ExpandedDetail processId={p.processo_id} data={data} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ExpandedDetail({ processId, data }) {
  const { reclamantes, pedidos, sentenca, atos, risco, atualizacao } = data;
  const recl = reclamantes.find(r => r.processo_id === processId);
  const peds = pedidos.filter(p => p.processo_id === processId);
  const sent = sentenca.find(s => s.processo_id === processId);
  const risk = risco.find(r => r.processo_id === processId);
  const atosProc = atos.filter(a => a.processo_id === processId).slice(0, 5);
  const atual = atualizacao.find(a => a.processo_id === processId);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm fade-in">
      {/* Reclamante */}
      {recl && (
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg p-3">
          <h5 className="text-xs font-semibold text-[#3B82F6] mb-2 uppercase">Reclamante</h5>
          <div className="space-y-1">
            <InfoRow label="Cargo" value={recl.cargo} />
            <InfoRow label="Depto" value={recl.departamento} />
            <InfoRow label="Desligamento" value={recl.tipo_desligamento} />
            <InfoRow label="Motivo" value={recl.motivo_reclamacao_principal} />
          </div>
        </div>
      )}

      {/* Pedidos */}
      {peds.length > 0 && (
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg p-3">
          <h5 className="text-xs font-semibold text-[#F59E0B] mb-2 uppercase">Pedidos ({peds.length})</h5>
          <div className="space-y-1 max-h-[150px] overflow-auto">
            {peds.map((p, i) => (
              <div key={i} className="flex justify-between text-xs">
                <span className="text-[#8899AA] truncate max-w-[60%]">{p.tipo_verba}</span>
                <span>{fmt(parseNum(p.valor_pedido))}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sentença */}
      {sent && (
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg p-3">
          <h5 className="text-xs font-semibold text-[#8B5CF6] mb-2 uppercase">Sentença</h5>
          <div className="space-y-1">
            <InfoRow label="Resultado" value={sent.resultado_sentenca} />
            <InfoRow label="Condenação" value={fmt(parseNum(sent.valor_total_condenacao))} />
            <InfoRow label="Data" value={fmtDate(parseDate(sent.data_sentenca))} />
          </div>
        </div>
      )}

      {/* Risco */}
      {risk && (
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg p-3">
          <h5 className="text-xs font-semibold mb-2 uppercase" style={{ color: RISK_COLORS[risk.classificacao_risco] || '#8899AA' }}>Risco</h5>
          <div className="space-y-1">
            <InfoRow label="Classificação" value={risk.classificacao_risco} />
            <InfoRow label="Provisionado" value={fmt(parseNum(risk.valor_provisionado))} />
            <InfoRow label="Recomendação" value={risk.recomendacao} />
          </div>
        </div>
      )}

      {/* Atualização */}
      {atual && (
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg p-3">
          <h5 className="text-xs font-semibold text-[#10B981] mb-2 uppercase">Atualização Financeira</h5>
          <div className="space-y-1">
            <InfoRow label="Atualizado" value={fmt(parseNum(atual.valor_total_atualizado))} />
            <InfoRow label="Líquido Est." value={fmt(parseNum(atual.valor_liquido_estimado))} />
          </div>
        </div>
      )}

      {/* Últimos Atos */}
      {atosProc.length > 0 && (
        <div className="bg-[#1A2332] border border-[#2A3A4E] rounded-lg p-3">
          <h5 className="text-xs font-semibold text-[#EC4899] mb-2 uppercase">Últimos Atos</h5>
          <div className="space-y-1 max-h-[150px] overflow-auto">
            {atosProc.map((a, i) => (
              <div key={i} className="text-xs">
                <span className="text-[#8899AA]">{fmtDate(parseDate(a.data_ato))}</span>
                <span className="ml-2 text-[#E8ECF1]">{a.tipo_ato}: {a.resumo_padronizado || '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════
const PAGES = [
  { id: 'executiva', label: 'Visão Executiva', icon: BarChart3 },
  { id: 'financeira', label: 'Análise Financeira', icon: DollarSign },
  { id: 'verbas', label: 'Ranking de Verbas', icon: Scale },
  { id: 'timeline', label: 'Timeline', icon: Clock },
  { id: 'prevencao', label: 'Prevenção', icon: Shield },
  { id: 'detalhe', label: 'Detalhamento', icon: Table2 },
];

const SHEET_NAMES = {
  '1_Processos': 'processos',
  '2_Reclamante': 'reclamantes',
  '3_Pedidos': 'pedidos',
  '4_Atos_Decisorios': 'atos',
  '5_Sentenca': 'sentenca',
  '6_Atualizacao': 'atualizacao',
  '7_Risco': 'risco',
};

export default function App() {
  const [page, setPage] = useState('executiva');
  const [rawData, setRawData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Auto-load o arquivo Excel da MedMais ao iniciar
  useEffect(() => {
    (async () => {
      try {
        const resp = await fetch('/Medmais_processos.xlsx');
        if (!resp.ok) throw new Error('Arquivo não encontrado');
        const ab = await resp.arrayBuffer();
        const wb = XLSX.read(ab, { type: 'array', cellDates: true });
        const sheetName = wb.SheetNames.find(n => n.toLowerCase().includes('resultado')) || wb.SheetNames[0];
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
        const normalizedRows = rows.map(row => {
          const norm = {};
          Object.keys(row).forEach(col => {
            norm[col.trim().toLowerCase().replace(/\s+/g, '_')] = row[col];
          });
          return norm;
        });
        setRawData(parseFlatData(normalizedRows));
      } catch {
        // fallback para mock data se o arquivo não estiver disponível
        setRawData(generateMockData());
      }
      setLoading(false);
    })();
  }, []);
  const [globalFilters, setGlobalFilters] = useState({
    filial: '', departamento: '', risco: '', fase: '', status: '', desligamento: '', dataFrom: '', dataTo: ''
  });
  const fileRef = useRef(null);

  // Parse uploaded file
  const handleFile = useCallback(async (file) => {
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const ab = await file.arrayBuffer();
      const wb = XLSX.read(ab, { type: 'array', cellDates: true });

      // ─── Detectar formato: flat (aba única) vs multi-abas ───
      const hasResultados = wb.SheetNames.some(n => n.toLowerCase().includes('resultado'));
      const hasMultiTabs = wb.SheetNames.some(n => /^[1-7]_/.test(n));

      let data;

      if (hasResultados && !hasMultiTabs) {
        // FORMATO FLAT: aba única "Resultados" (modelo MedMais)
        const sheetName = wb.SheetNames.find(n => n.toLowerCase().includes('resultado')) || wb.SheetNames[0];
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
        // Normalizar nomes de colunas
        const normalizedRows = rows.map(row => {
          const norm = {};
          Object.keys(row).forEach(col => {
            norm[col.trim().toLowerCase().replace(/\s+/g, '_')] = row[col];
          });
          return norm;
        });
        data = parseFlatData(normalizedRows);
      } else {
        // FORMATO MULTI-ABAS: modelo original (7 abas)
        data = {};
        for (const [sheetName, key] of Object.entries(SHEET_NAMES)) {
          const ws = wb.Sheets[sheetName];
          if (ws) {
            data[key] = XLSX.utils.sheet_to_json(ws, { defval: '' });
          } else {
            const found = wb.SheetNames.find(n =>
              n.toLowerCase().replace(/[^a-z0-9]/g, '').includes(key.toLowerCase().replace(/[^a-z0-9]/g, ''))
            );
            data[key] = found ? XLSX.utils.sheet_to_json(wb.Sheets[found], { defval: '' }) : [];
          }
        }
        Object.values(SHEET_NAMES).forEach(k => { if (!data[k]) data[k] = []; });
        // Normalize campo names
        Object.keys(data).forEach(key => {
          data[key] = data[key].map(row => {
            const normalized = {};
            Object.keys(row).forEach(col => {
              normalized[col.trim().toLowerCase().replace(/\s+/g, '_')] = row[col];
            });
            return normalized;
          });
        });
      }

      setRawData(data);
      setPage('executiva');
    } catch (e) {
      setError(`Erro ao ler arquivo: ${e.message}`);
    }
    setLoading(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  // Apply global filters
  const filteredData = useMemo(() => {
    if (!rawData) return null;
    const gf = globalFilters;
    const hasFilter = Object.values(gf).some(v => v !== '');
    if (!hasFilter) return rawData;

    const filteredProcessIds = new Set();
    rawData.processos.forEach(p => {
      if (gf.filial && p.filial_unidade !== gf.filial) return;
      if (gf.fase && p.fase_processual !== gf.fase) return;
      if (gf.status && p.status_processo !== gf.status) return;

      if (gf.departamento) {
        const recl = rawData.reclamantes.find(r => r.processo_id === p.processo_id);
        if (recl?.departamento !== gf.departamento) return;
      }
      if (gf.risco) {
        const risk = rawData.risco.find(r => r.processo_id === p.processo_id);
        if (risk?.classificacao_risco !== gf.risco) return;
      }
      if (gf.desligamento) {
        const recl = rawData.reclamantes.find(r => r.processo_id === p.processo_id);
        if (recl?.tipo_desligamento !== gf.desligamento) return;
      }
      if (gf.dataFrom || gf.dataTo) {
        const d = parseDate(p.data_distribuicao);
        if (!d) return;
        if (gf.dataFrom && d < new Date(gf.dataFrom)) return;
        if (gf.dataTo && d > new Date(gf.dataTo + 'T23:59:59')) return;
      }
      filteredProcessIds.add(p.processo_id);
    });

    const filterByIds = (arr) => arr.filter(item => filteredProcessIds.has(item.processo_id));

    return {
      processos: filterByIds(rawData.processos),
      reclamantes: filterByIds(rawData.reclamantes),
      pedidos: filterByIds(rawData.pedidos),
      atos: filterByIds(rawData.atos),
      sentenca: filterByIds(rawData.sentenca),
      atualizacao: filterByIds(rawData.atualizacao),
      risco: filterByIds(rawData.risco),
    };
  }, [rawData, globalFilters]);

  // Unique values for global filters
  const filterOptions = useMemo(() => {
    if (!rawData) return {};
    return {
      filiais: [...new Set(rawData.processos.map(p => p.filial_unidade).filter(Boolean))].sort(),
      deptos: [...new Set(rawData.reclamantes.map(r => r.departamento).filter(Boolean))].sort(),
      fases: [...new Set(rawData.processos.map(p => p.fase_processual).filter(Boolean))].sort(),
      status: [...new Set(rawData.processos.map(p => p.status_processo).filter(Boolean))].sort(),
      deslig: [...new Set(rawData.reclamantes.map(r => r.tipo_desligamento).filter(Boolean))].sort(),
    };
  }, [rawData]);

  const clearFilters = () => setGlobalFilters({ filial: '', departamento: '', risco: '', fase: '', status: '', desligamento: '', dataFrom: '', dataTo: '' });
  const activeFilterCount = Object.values(globalFilters).filter(v => v !== '').length;

  const selectCls = "bg-[#0F1419] border border-[#2A3A4E] rounded-lg px-3 py-2 text-sm text-[#E8ECF1] focus:outline-none focus:border-[#3B82F6] min-w-[140px]";

  // ─── Welcome Screen ──────────────────────────────────────
  if (!rawData || (loading && !rawData)) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div
          onDragOver={e => e.preventDefault()}
          onDrop={handleDrop}
          className="bg-[#1A2332] border-2 border-dashed border-[#2A3A4E] rounded-2xl p-12 max-w-lg w-full text-center hover:border-[#3B82F6] transition-colors cursor-pointer"
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden"
            onChange={e => handleFile(e.target.files?.[0])}
          />
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-[#3B82F6]/10 flex items-center justify-center">
            <FileSpreadsheet size={32} className="text-[#3B82F6]" />
          </div>
          <h1 className="text-2xl font-bold text-[#E8ECF1] mb-2">Dashboard Jurídico</h1>
          <p className="text-lg text-[#8899AA] mb-6">Análise de Processos Trabalhistas</p>

          {loading ? (
            <div className="flex items-center justify-center gap-3">
              <div className="w-5 h-5 border-2 border-[#3B82F6] border-t-transparent rounded-full animate-spin"></div>
              <span className="text-[#8899AA]">Processando arquivo...</span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-center gap-2 mb-4">
                <Upload size={20} className="text-[#3B82F6]" />
                <span className="text-[#E8ECF1] font-medium">Arraste o arquivo Excel ou clique para selecionar</span>
              </div>
              <p className="text-xs text-[#8899AA]">
                Aceita arquivos .xlsx com as abas: 1_Processos, 2_Reclamante, 3_Pedidos, 4_Atos_Decisorios, 5_Sentenca, 6_Atualizacao, 7_Risco
              </p>
            </>
          )}

          {error && (
            <div className="mt-4 p-3 bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg text-[#EF4444] text-sm">
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── Main Dashboard ───────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0F1419]">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0F1419]/95 backdrop-blur border-b border-[#2A3A4E]">
        <div className="max-w-[1600px] mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <Scale size={22} className="text-[#3B82F6]" />
              <h1 className="text-base font-bold text-[#E8ECF1]">Dashboard Jurídico</h1>
              <span className="text-xs bg-[#3B82F6]/20 text-[#3B82F6] px-2 py-0.5 rounded-full">
                {fmtNum(filteredData.processos.length)} processos
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors
                  ${showFilters || activeFilterCount > 0 ? 'bg-[#3B82F6]/20 text-[#3B82F6]' : 'text-[#8899AA] hover:text-[#E8ECF1]'}`}>
                <Filter size={16} />
                Filtros
                {activeFilterCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[#3B82F6] text-white text-xs flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <button onClick={() => { setRawData(null); clearFilters(); }}
                className="text-[#8899AA] hover:text-[#EF4444] text-sm transition-colors">
                Novo Upload
              </button>
            </div>
          </div>

          {/* Nav tabs */}
          <div className="flex gap-1 overflow-x-auto pb-2 -mb-px">
            {PAGES.map(p => (
              <TabButton key={p.id} active={page === p.id} onClick={() => setPage(p.id)} icon={p.icon} label={p.label} />
            ))}
          </div>
        </div>

        {/* Global filters panel */}
        {showFilters && (
          <div className="border-t border-[#2A3A4E] bg-[#1A2332]">
            <div className="max-w-[1600px] mx-auto px-4 py-3">
              <div className="flex flex-wrap gap-3 items-center">
                <select value={globalFilters.filial} onChange={e => setGlobalFilters(f => ({ ...f, filial: e.target.value }))} className={selectCls}>
                  <option value="">Todas Filiais</option>
                  {filterOptions.filiais?.map(v => <option key={v}>{v}</option>)}
                </select>
                <select value={globalFilters.departamento} onChange={e => setGlobalFilters(f => ({ ...f, departamento: e.target.value }))} className={selectCls}>
                  <option value="">Todos Deptos</option>
                  {filterOptions.deptos?.map(v => <option key={v}>{v}</option>)}
                </select>
                <select value={globalFilters.risco} onChange={e => setGlobalFilters(f => ({ ...f, risco: e.target.value }))} className={selectCls}>
                  <option value="">Todos Riscos</option>
                  <option>Provável</option><option>Possível</option><option>Remoto</option>
                </select>
                <select value={globalFilters.fase} onChange={e => setGlobalFilters(f => ({ ...f, fase: e.target.value }))} className={selectCls}>
                  <option value="">Todas Fases</option>
                  {filterOptions.fases?.map(v => <option key={v}>{v}</option>)}
                </select>
                <select value={globalFilters.status} onChange={e => setGlobalFilters(f => ({ ...f, status: e.target.value }))} className={selectCls}>
                  <option value="">Todos Status</option>
                  {filterOptions.status?.map(v => <option key={v}>{v}</option>)}
                </select>
                <select value={globalFilters.desligamento} onChange={e => setGlobalFilters(f => ({ ...f, desligamento: e.target.value }))} className={selectCls}>
                  <option value="">Todos Deslig.</option>
                  {filterOptions.deslig?.map(v => <option key={v}>{v}</option>)}
                </select>
                <div className="flex items-center gap-2 text-xs text-[#8899AA]">
                  <span>De:</span>
                  <input type="date" value={globalFilters.dataFrom}
                    onChange={e => setGlobalFilters(f => ({ ...f, dataFrom: e.target.value }))}
                    className="bg-[#0F1419] border border-[#2A3A4E] rounded-lg px-2 py-1.5 text-sm text-[#E8ECF1] focus:outline-none focus:border-[#3B82F6]" />
                  <span>Até:</span>
                  <input type="date" value={globalFilters.dataTo}
                    onChange={e => setGlobalFilters(f => ({ ...f, dataTo: e.target.value }))}
                    className="bg-[#0F1419] border border-[#2A3A4E] rounded-lg px-2 py-1.5 text-sm text-[#E8ECF1] focus:outline-none focus:border-[#3B82F6]" />
                </div>
                {activeFilterCount > 0 && (
                  <button onClick={clearFilters}
                    className="flex items-center gap-1 px-3 py-1.5 bg-[#EF4444]/20 text-[#EF4444] rounded-lg text-sm hover:bg-[#EF4444]/30 transition-colors">
                    <X size={14} /> Limpar
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Content */}
      <main className="max-w-[1600px] mx-auto px-4 py-6">
        {page === 'executiva' && <PageExecutiva data={filteredData} />}
        {page === 'financeira' && <PageFinanceira data={filteredData} />}
        {page === 'verbas' && <PageVerbas data={filteredData} />}
        {page === 'timeline' && <PageTimeline data={filteredData} />}
        {page === 'prevencao' && <PagePrevencao data={filteredData} />}
        {page === 'detalhe' && <PageDetalhamento data={filteredData} />}
      </main>
    </div>
  );
}
