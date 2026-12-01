/**
 * Relógio & Sincronização HTTP de Alta Precisão (Herdado do NovoPainelSesi)
 * 
 * Sincroniza o relógio do cliente com o servidor web via HTTP HEAD/GET,
 * calculando a latência de rede (end - start) / 2 a partir do cabeçalho Date.
 * Mantém um relógio interno incrementado a cada 1s e ressincroniza a cada 5 min.
 */

let timeOffsetMs = 0;
let isSynced = false;
let lastSyncTime = null;

export async function syncTimeWithServer() {
  const startTime = Date.now();
  try {
    // Usamos parâmetro anti-cache _t=timestamp e fallback para GET se HEAD não for suportado pelo webserver
    let response;
    try {
      response = await fetch(`./avisos.json?_t=${startTime}`, { method: 'HEAD' });
      if (!response.ok) {
        response = await fetch(`./avisos.json?_t=${startTime}`, { method: 'GET' });
      }
    } catch (e) {
      response = await fetch(`./avisos.json?_t=${startTime}`, { method: 'GET' });
    }

    const endTime = Date.now();
    const serverDateHeader = response.headers ? response.headers.get('date') : null;

    if (serverDateHeader) {
      const serverTimeMs = new Date(serverDateHeader).getTime();
      const roundTripLatencyMs = (endTime - startTime) / 2;
      const accurateServerTime = serverTimeMs + roundTripLatencyMs;
      
      timeOffsetMs = accurateServerTime - endTime;
      isSynced = true;
      lastSyncTime = new Date(accurateServerTime);
      console.log(`[TimeSync] Sincronizado com sucesso! Latência: ${roundTripLatencyMs.toFixed(1)}ms | Offset: ${timeOffsetMs.toFixed(0)}ms`);
      return { success: true, offset: timeOffsetMs, latency: roundTripLatencyMs };
    }
  } catch (error) {
    console.warn('[TimeSync] Falha na sincronização com servidor HTTP. Usando relógio local:', error);
  }
  return { success: false, offset: 0, latency: 0 };
}

export function getSyncedDate() {
  return new Date(Date.now() + timeOffsetMs);
}

export function formatTimeBR(date) {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function formatDateExtenso(date) {
  const opcoes = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const str = date.toLocaleDateString('pt-BR', opcoes);
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export const DIAS_SEMANA_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado'
];

/**
 * Converte uma Date para os componentes de data/hora no fuso fixo de Brasília (UTC-3, sem horário de verão).
 */
export function getBrasiliaTimeParts(date = getSyncedDate()) {
  const baseDate = date instanceof Date ? date : new Date(date);
  const brasiliaMs = baseDate.getTime() - 3 * 60 * 60 * 1000;
  const brDate = new Date(brasiliaMs);

  const dayOfWeek = brDate.getUTCDay();
  const hours = brDate.getUTCHours();
  const minutes = brDate.getUTCMinutes();
  const seconds = brDate.getUTCSeconds();

  return {
    dayOfWeek,
    diaSemanaNome: DIAS_SEMANA_PT[dayOfWeek],
    hours,
    minutes,
    seconds,
    totalMinutes: hours * 60 + minutes
  };
}

/**
 * Determina o período de refeição atual pelo horário de Brasília (UTC-3):
 * - Antes das 09:30 -> 'MANHÃ'
 * - 09:30 às 12:29  -> 'ALMOÇO'
 * - A partir de 12:30 -> 'TARDE'
 */
export function getPeriodoRefeicaoAtual(date = getSyncedDate()) {
  const { totalMinutes } = getBrasiliaTimeParts(date);

  if (totalMinutes < 9 * 60 + 30) {
    return { chave: 'manha', label: 'MANHÃ', titulo: 'CAFÉ DA MANHÃ' };
  }
  if (totalMinutes < 12 * 60 + 30) {
    return { chave: 'almoco', label: 'ALMOÇO', titulo: 'ALMOÇO' };
  }
  return { chave: 'tarde', label: 'TARDE', titulo: 'CAFÉ DA TARDE' };
}

export function getDiaSemanaChave(date) {
  const dias = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
  const { dayOfWeek } = getBrasiliaTimeParts(date);
  return dias[dayOfWeek];
}

export function isTimeSyncActive() {
  return isSynced;
}

export function getLastSyncTime() {
  return lastSyncTime;
}
