/**
 * Cliente da API local SQLite (/api/aulas) para as Aulas dos Períodos (Manhã e Tarde).
 * Mantém todo o tráfego na rede interna do servidor (zero tráfego externo)
 * e guarda cache em localStorage como resiliência caso o serviço reinicie.
 */

const AULAS_CACHE_PREFIX = 'painel_aulas_sqlite_cache_v2_';

const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_AULAS_API_URL) || '/api/aulas';

function getCacheKey(sala) {
  return `${AULAS_CACHE_PREFIX}${sala || 'all'}`;
}

function readCachedAulas(sala) {
  try {
    const raw = localStorage.getItem(getCacheKey(sala));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCachedAulas(sala, list) {
  try {
    localStorage.setItem(getCacheKey(sala), JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

async function parseApiResponse(response) {
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!response.ok) {
    const msg =
      json?.error ||
      (response.status === 404 || response.status === 502
        ? 'API local de aulas (SQLite) indisponível. Verifique o serviço painel-aulas-api e o proxy /api no Nginx.'
        : `Erro HTTP ${response.status}`);
    throw new Error(msg);
  }

  return json || { success: true };
}

export async function fetchAulasLocal({ sala = null, periodo = null, onlyActive = true } = {}) {
  try {
    const params = new URLSearchParams();
    params.set('onlyActive', onlyActive ? 'true' : 'false');
    if (sala === '1' || sala === '2') {
      params.set('sala', sala);
    }
    if (periodo === 'manha' || periodo === 'tarde') {
      params.set('periodo', periodo);
    }

    const res = await fetch(`${API_BASE}?${params.toString()}`, {
      cache: 'no-store'
    });
    const payload = await parseApiResponse(res);
    const list = Array.isArray(payload.data) ? payload.data : [];

    if (!periodo && onlyActive) {
      writeCachedAulas(sala, list);
    }

    return { success: true, data: list, source: 'sqlite' };
  } catch (err) {
    console.warn('[Aulas SQLite API] Erro ao buscar aulas:', err);
    const cached = readCachedAulas(sala);
    const filtered = cached.filter((item) => {
      if (onlyActive && item.ativo === false) return false;
      if (sala && item.sala !== sala) return false;
      if (periodo && item.periodo !== periodo) return false;
      return true;
    });

    return {
      success: false,
      data: filtered,
      source: 'cache',
      error: err?.message || 'Não foi possível conectar à API local SQLite.'
    };
  }
}

export async function createAulaLocal({
  sala = '1',
  periodo = 'manha',
  ordem = 1,
  materia = 'portugues',
  disciplina = '',
  horario = '',
  cor = 'pink',
  ativo = true
}) {
  try {
    const res = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sala: sala === '2' ? '2' : '1',
        periodo,
        ordem: Number(ordem) || 1,
        materia,
        disciplina,
        horario,
        cor,
        ativo: Boolean(ativo)
      })
    });
    const payload = await parseApiResponse(res);
    return { success: true, data: payload.data };
  } catch (err) {
    console.error('[Aulas SQLite API] Erro ao criar aula:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível salvar a aula no SQLite local.'
    };
  }
}

export async function updateAulaLocal(id, updates) {
  try {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    const payload = await parseApiResponse(res);
    return { success: true, data: payload.data };
  } catch (err) {
    console.error('[Aulas SQLite API] Erro ao atualizar aula:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível atualizar a aula no SQLite local.'
    };
  }
}

export async function deleteAulaLocal(id) {
  try {
    const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    await parseApiResponse(res);
    return { success: true };
  } catch (err) {
    console.error('[Aulas SQLite API] Erro ao excluir aula:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível excluir a aula no SQLite local.'
    };
  }
}
