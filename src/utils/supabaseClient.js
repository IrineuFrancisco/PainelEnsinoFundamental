import { createClient } from '@supabase/supabase-js';
import { savePanelDataToLocal } from './mediaHelpers';
import { getBrasiliaTimeParts } from './timeSync';

// Credenciais do Supabase (Vite / React env + proxy local /supabase para evitar erro de SSL em Android TV antiga)
const envSupabaseUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  (typeof process !== 'undefined' && process.env?.REACT_APP_SUPABASE_URL) ||
  '';

const useLocalSupabaseProxy =
  !envSupabaseUrl &&
  typeof window !== 'undefined' &&
  window.location &&
  window.location.protocol === 'http:';

const supabaseUrl =
  envSupabaseUrl ||
  (useLocalSupabaseProxy
    ? `${window.location.origin}/supabase`
    : 'https://qfnibnhjdnczxoublxif.supabase.co');

const supabaseAnonKey =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) ||
  (typeof process !== 'undefined' && process.env?.REACT_APP_SUPABASE_ANON_KEY) ||
  'sb_publishable_rZf4HnUkAiO16oaQwserjg_Axj-2BwL';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Converte links de compartilhamento do Google Drive (/file/d/<ID> ou id=<ID>)
 * para URL direta de imagem (https://lh3.googleusercontent.com/d/<ID>).
 */
export function normalizeMediaUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (trimmed.includes('drive.google.com') || trimmed.includes('docs.google.com')) {
    const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch && fileMatch[1]) {
      return `https://lh3.googleusercontent.com/d/${fileMatch[1]}`;
    }

    const idMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (idMatch && idMatch[1]) {
      return `https://lh3.googleusercontent.com/d/${idMatch[1]}`;
    }
  }

  return trimmed;
}

function normalizeText(value = '') {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function normalizarPeriodoChave(periodo = '') {
  const norm = normalizeText(periodo);
  if (norm.includes('manha')) return 'manha';
  if (norm.includes('almoco')) return 'almoco';
  if (norm.includes('tarde') || norm.includes('lanche')) return 'tarde';
  return norm;
}

/**
 * Faz o parse da mensagem no formato:
 * "MANHÃ: itens | ALMOÇO: itens | TARDE: itens"
 */
export function parseCardapioRefeicoes(mensagem = '') {
  if (!mensagem || typeof mensagem !== 'string') return [];

  return mensagem
    .split('|')
    .map((bloco) => bloco.trim())
    .filter(Boolean)
    .map((bloco) => {
      const colonIdx = bloco.indexOf(':');
      if (colonIdx === -1) {
        const itens = bloco.trim();
        return {
          periodo: 'CARDÁPIO',
          chave: 'geral',
          itens,
          itensLista: itens
            .split(/[,;\n]+/)
            .map((item) => item.trim())
            .filter(Boolean)
        };
      }

      const periodo = bloco.slice(0, colonIdx).trim();
      const itens = bloco.slice(colonIdx + 1).trim();
      return {
        periodo,
        chave: normalizarPeriodoChave(periodo),
        itens,
        itensLista: itens
          .split(/[,;\n]+/)
          .map((item) => item.trim())
          .filter(Boolean)
      };
    })
    .filter((entry) => entry.itens.length > 0);
}

/**
 * Busca exclusivamente o cardápio ativo do dia atual no Supabase (tabela 'avisos').
 * Usa horário de Brasília (UTC-3 fixo) para determinar o dia da semana.
 */
export async function fetchCardapioHojeSupabase(referenceDate) {
  const { diaSemanaNome } = getBrasiliaTimeParts(referenceDate);

  try {
    const { data, error } = await supabase
      .from('avisos')
      .select('*')
      .eq('tipo', 'cardapio')
      .eq('ativo', true)
      .order('ordem', { ascending: true });

    if (error) {
      throw error;
    }

    const registrosAtivos = (data || []).filter((item) => item && item.ativo !== false);
    const diaHojeNorm = normalizeText(diaSemanaNome);

    const registroHoje =
      registrosAtivos.find((item) => typeof item.titulo === 'string' && item.titulo.includes(diaSemanaNome)) ||
      registrosAtivos.find((item) => normalizeText(item.titulo).includes(diaHojeNorm)) ||
      null;

    if (!registroHoje) {
      return {
        success: true,
        cardapio: null,
        diaHoje: diaSemanaNome
      };
    }

    const rawMediaUrl = registroHoje.imagem_url || registroHoje.midia_url || null;
    const imagemUrl = normalizeMediaUrl(rawMediaUrl);
    const refeicoes = parseCardapioRefeicoes(registroHoje.mensagem);

    return {
      success: true,
      diaHoje: diaSemanaNome,
      cardapio: {
        id: registroHoje.id,
        titulo: registroHoje.titulo || diaSemanaNome,
        diaSemana: diaSemanaNome,
        mensagem: registroHoje.mensagem || '',
        refeicoes,
        imagemUrl,
        icone: registroHoje.icone || '🍽️',
        cor: registroHoje.cor || '#10B981',
        ordem: registroHoje.ordem,
        raw: registroHoje
      }
    };
  } catch (err) {
    console.warn('[Supabase] Erro ao buscar cardápio do dia:', err);
    return {
      success: false,
      cardapio: null,
      diaHoje: diaSemanaNome,
      error: err?.message || 'Erro ao consultar o cardápio no Supabase'
    };
  }
}
function normalizarDiaChave(titulo = '') {
  const t = String(titulo).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (t.includes('segunda')) return 'segunda';
  if (t.includes('terca')) return 'terca';
  if (t.includes('quarta')) return 'quarta';
  if (t.includes('quinta')) return 'quinta';
  if (t.includes('sexta')) return 'sexta';
  return null;
}
function parseMensagemCardapio(mensagem = '') {
  const result = {
    cafe_manha: { prato: '' },
    almoco: { prato: '' },
    cafe_tarde: { prato: '' }
  };
  if (!mensagem) return result;
  const partes = mensagem.split('|').map((p) => p.trim());
  partes.forEach((parte) => {
    const parteLower = parte.toLowerCase();
    if (parteLower.startsWith('manhã:') || parteLower.startsWith('manha:')) {
      result.cafe_manha.prato = parte.replace(/^manh[ãa]:\s*/i, '').trim();
    } else if (parteLower.startsWith('almoço:') || parteLower.startsWith('almoco:')) {
      result.almoco.prato = parte.replace(/^almo[çc]o:\s*/i, '').trim();
    } else if (parteLower.startsWith('tarde:')) {
      result.cafe_tarde.prato = parte.replace(/^tarde:\s*/i, '').trim();
    }
  });
  // Se não foi separado por |, tenta extração por regex
  if (!result.cafe_manha.prato && !result.almoco.prato && !result.cafe_tarde.prato) {
    const manhaMatch = mensagem.match(/MANH[ÃA]:\s*([^|]+?)(?=(ALMO[ÇC]O:|TARDE:|$))/i);
    const almocoMatch = mensagem.match(/ALMO[ÇC]O:\s*([^|]+?)(?=(TARDE:|$))/i);
    const tardeMatch = mensagem.match(/TARDE:\s*([^|]+?)$/i);
    if (manhaMatch) result.cafe_manha.prato = manhaMatch[1].trim();
    if (almocoMatch) result.almoco.prato = almocoMatch[1].trim();
    if (tardeMatch) result.cafe_tarde.prato = tardeMatch[1].trim();
  }
  // Fallback se a mensagem não tiver marcadores
  if (!result.cafe_manha.prato && !result.almoco.prato && !result.cafe_tarde.prato) {
    result.almoco.prato = mensagem;
  }
  return result;
}
/**
 * Busca o Cardápio atualizado no banco de dados Supabase (tabela 'avisos' com tipo = 'cardapio').
 * Se a requisição falhar ou estiver offline, mantém o cache local intacto.
 */
export async function fetchCardapioSupabase(currentPanelData) {
  try {
    console.log('[Supabase] Consultando cardápio na tabela avisos (tipo = cardapio)...');
    // 1. Tenta buscar na tabela 'avisos' onde tipo = 'cardapio' e ativo = true
    const { data: avisosData, error: avisosError } = await supabase
      .from('avisos')
      .select('*')
      .eq('tipo', 'cardapio')
      .eq('ativo', true)
      .order('ordem', { ascending: true });
    if (!avisosError && avisosData && avisosData.length > 0) {
      const cardapioFormatado = { ...currentPanelData?.cardapio };
      avisosData.forEach((item) => {
        const dia = normalizarDiaChave(item.titulo);
        if (dia) {
          const parsed = parseMensagemCardapio(item.mensagem);
          cardapioFormatado[dia] = {
            cafe_manha: {
              prato: parsed.cafe_manha.prato || cardapioFormatado[dia]?.cafe_manha?.prato || '',
              suco: cardapioFormatado[dia]?.cafe_manha?.suco || '',
              fruta: cardapioFormatado[dia]?.cafe_manha?.fruta || ''
            },
            almoco: {
              prato: parsed.almoco.prato || cardapioFormatado[dia]?.almoco?.prato || '',
              salada: cardapioFormatado[dia]?.almoco?.salada || '',
              sobremesa: cardapioFormatado[dia]?.almoco?.sobremesa || ''
            },
            cafe_tarde: {
              prato: parsed.cafe_tarde.prato || cardapioFormatado[dia]?.cafe_tarde?.prato || '',
              bebida: cardapioFormatado[dia]?.cafe_tarde?.bebida || '',
              fruta: cardapioFormatado[dia]?.cafe_tarde?.fruta || ''
            }
          };
        }
      });
      // Atualiza o cache offline local
      const updatedFullData = {
        ...currentPanelData,
        cardapio: cardapioFormatado,
        ultimaAtualizacaoCardapio: new Date().toISOString()
      };
      savePanelDataToLocal(updatedFullData);
      console.log('[Supabase] Cardápio sincronizado da tabela avisos com sucesso!');
      return { success: true, data: cardapioFormatado };
    }
    // 2. Fallback: Tenta buscar na tabela 'cardapio' direta caso exista
    const { data: cardapioData, error: cardapioError } = await supabase
      .from('cardapio')
      .select('*');
    if (!cardapioError && cardapioData && cardapioData.length > 0) {
      const cardapioFormatado = { ...currentPanelData?.cardapio };
      cardapioData.forEach((item) => {
        const dia = String(item.dia_semana || item.dia || '').toLowerCase();
        if (dia) {
          cardapioFormatado[dia] = {
            cafe_manha: {
              prato: item.cafe_manha_prato || item.cafe_prato || cardapioFormatado[dia]?.cafe_manha?.prato,
              suco: item.cafe_manha_suco || item.cafe_suco || cardapioFormatado[dia]?.cafe_manha?.suco,
              fruta: item.cafe_manha_fruta || item.cafe_fruta || cardapioFormatado[dia]?.cafe_manha?.fruta
            },
            almoco: {
              prato: item.almoco_prato || item.prato_principal || cardapioFormatado[dia]?.almoco?.prato,
              salada: item.almoco_salada || item.salada || cardapioFormatado[dia]?.almoco?.salada,
              sobremesa: item.almoco_sobremesa || item.sobremesa || cardapioFormatado[dia]?.almoco?.sobremesa
            },
            cafe_tarde: {
              prato: item.cafe_tarde_prato || item.lanche_prato || cardapioFormatado[dia]?.cafe_tarde?.prato,
              bebida: item.cafe_tarde_bebida || item.lanche_bebida || cardapioFormatado[dia]?.cafe_tarde?.bebida,
              fruta: item.cafe_tarde_fruta || item.lanche_fruta || cardapioFormatado[dia]?.cafe_tarde?.fruta
            }
          };
        }
      });
      const updatedFullData = {
        ...currentPanelData,
        cardapio: cardapioFormatado,
        ultimaAtualizacaoCardapio: new Date().toISOString()
      };
      savePanelDataToLocal(updatedFullData);
      console.log('[Supabase] Cardápio sincronizado da tabela cardapio com sucesso!');
      return { success: true, data: cardapioFormatado };
    }
  } catch (err) {
    console.warn('[Supabase] Erro ao sincronizar cardápio:', err);
  }
  return { success: false, data: currentPanelData?.cardapio };
}

/**
 * Busca avisos ativos no Supabase (tipo != 'cardapio').
 * Mantém os avisos locais se offline ou em caso de falha.
 */
export async function fetchAvisosSupabase(currentPanelData) {
  try {
    console.log('[Supabase] Consultando avisos ativos...');
    const { data, error } = await supabase
      .from('avisos')
      .select('*')
      .neq('tipo', 'cardapio')
      .eq('ativo', true)
      .order('ordem', { ascending: true });

    if (!error && data && data.length > 0) {
      const avisosFormatados = data.map((item) => ({
        id: item.id,
        titulo: item.titulo || '',
        mensagem: item.mensagem || '',
        categoria: item.tipo || 'Informativo',
        cor: item.cor || '#20B2AA',
        duracao: item.duracao || 8,
        icone: item.icone || 'sparkles',
        ativo: item.ativo,
        imagem_url: item.imagem_url,
        video_url: item.video_url,
        tipo_midia: item.tipo_midia || (item.imagem_url ? 'imagem' : 'nenhum')
      }));

      console.log(`[Supabase] ${avisosFormatados.length} avisos sincronizados com sucesso!`);
      return { success: true, data: avisosFormatados };
    }
  } catch (err) {
    console.warn('[Supabase] Erro ao sincronizar avisos:', err);
  }
  return { success: false, data: currentPanelData?.avisos };
}

/**
 * Envia/importa as informações do Cardápio local para a tabela 'avisos' no Supabase.
 */
export async function uploadCardapioToSupabase(cardapioData) {
  if (!cardapioData) return { success: false, error: 'Sem dados de cardápio' };
  try {
    const diasMap = [
      { chave: 'segunda', titulo: 'Segunda-feira', ordem: 2 },
      { chave: 'terca', titulo: 'Terça-feira', ordem: 3 },
      { chave: 'quarta', titulo: 'Quarta-feira', ordem: 4 },
      { chave: 'quinta', titulo: 'Quinta-feira', ordem: 5 },
      { chave: 'sexta', titulo: 'Sexta-feira', ordem: 6 }
    ];
    // Busca IDs das linhas existentes na tabela 'avisos'
    const { data: existingRows } = await supabase
      .from('avisos')
      .select('*')
      .eq('tipo', 'cardapio');
    for (const d of diasMap) {
      const info = cardapioData[d.chave] || {};
      const manha = info.cafe_manha?.prato || '';
      const almoco = info.almoco?.prato || '';
      const tarde = info.cafe_tarde?.prato || '';
      const mensagemText = `MANHÃ: ${manha} | ALMOÇO: ${almoco} | TARDE: ${tarde}`;
      const matched = existingRows?.find((r) => normalizarDiaChave(r.titulo) === d.chave);
      if (matched) {
        // Atualiza a linha existente no Supabase
        await supabase
          .from('avisos')
          .update({
            mensagem: mensagemText,
            updated_at: new Date().toISOString()
          })
          .eq('id', matched.id);
      } else {
        // Insere nova linha se não existir
        await supabase.from('avisos').insert({
          tipo: 'cardapio',
          icone: '🍽️',
          titulo: d.titulo,
          mensagem: mensagemText,
          cor: '#06D6A0',
          ativo: true,
          ordem: d.ordem,
          duracao: 10
        });
      }
    }
    console.log('[Supabase Import] Cardápio atualizado na tabela avisos do Supabase!');
    return { success: true };
  } catch (err) {
    console.error('[Supabase Import Exception]:', err);
    return { success: false, error: err.message };
  }
}

// ===================================================================
// LEMBRETES DA SALA (Ambiente dos Professores -> tabela 'lembretes_sala')
// ===================================================================

/**
 * Busca lembretes da sala cadastrados pelos professores na tabela 'lembretes_sala'.
 */
export async function fetchLembretesSalaSupabase({ onlyActive = true } = {}) {
  try {
    let query = supabase
      .from('lembretes_sala')
      .select('*')
      .order('created_at', { ascending: false });

    if (onlyActive) {
      query = query.eq('ativo', true);
    }

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    const formatted = (data || []).map((item) => ({
      id: item.id,
      titulo: item.titulo || '',
      mensagem: item.mensagem || '',
      professor: item.professor || '',
      sala: item.sala || '',
      cor: item.cor || '#0284C7',
      ativo: item.ativo !== false,
      created_at: item.created_at,
      updated_at: item.updated_at,
      origem: 'lembretes_sala'
    }));

    return { success: true, data: formatted };
  } catch (err) {
    console.warn('[Supabase] Erro ao buscar lembretes_sala:', err);
    return {
      success: false,
      data: [],
      error: err?.message || 'Erro ao consultar lembretes no Supabase'
    };
  }
}

/**
 * Insere um novo lembrete da sala na tabela 'lembretes_sala'.
 */
export async function createLembreteSalaSupabase({
  titulo,
  mensagem,
  professor = '',
  sala = '',
  cor = '#0284C7',
  ativo = true
}) {
  try {
    const payload = {
      titulo: String(titulo || '').trim(),
      mensagem: String(mensagem || '').trim(),
      professor: String(professor || '').trim(),
      sala: String(sala || '').trim(),
      cor: cor || '#0284C7',
      ativo: Boolean(ativo)
    };

    const { data, error } = await supabase
      .from('lembretes_sala')
      .insert(payload)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (err) {
    console.error('[Supabase] Erro ao criar lembrete_sala:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível salvar o lembrete no Supabase'
    };
  }
}

/**
 * Atualiza um lembrete existente na tabela 'lembretes_sala'.
 */
export async function updateLembreteSalaSupabase(id, updates) {
  try {
    const payload = {
      ...updates,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('lembretes_sala')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (err) {
    console.error('[Supabase] Erro ao atualizar lembrete_sala:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível atualizar o lembrete no Supabase'
    };
  }
}

/**
 * Exclui um lembrete da tabela 'lembretes_sala'.
 */
export async function deleteLembreteSalaSupabase(id) {
  try {
    const { error } = await supabase
      .from('lembretes_sala')
      .delete()
      .eq('id', id);

    if (error) {
      throw error;
    }

    return { success: true };
  } catch (err) {
    console.error('[Supabase] Erro ao excluir lembrete_sala:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível excluir o lembrete no Supabase'
    };
  }
}

// ===================================================================
// AUTENTICAÇÃO DOS PROFESSORES (tabela 'professores_acesso')
// ===================================================================

export const SENHA_INICIAL_PROFESSOR = 'sesisenaisp';

function sha256Fallback(ascii) {
  const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
  const maxWord = Math.pow(2, 32);
  let result = '';
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;

  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }
    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export async function hashSenhaProfessor(senha) {
  const input = `sesi_prof::${String(senha || '')}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const encoded = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch (err) {
    console.warn('[Auth] Web Crypto indisponível, usando SHA-256 JS:', err);
  }
  const utf8 = unescape(encodeURIComponent(input));
  return sha256Fallback(utf8);
}

function normalizeLogin(login = '') {
  return String(login || '').trim().toLowerCase();
}

/**
 * Autentica o professor via tabela 'professores_acesso'.
 * Se o login ainda não existir e a senha for 'sesisenaisp', cria o acesso inicial
 * marcando precisa_trocar_senha = true.
 */
export async function loginProfessorSupabase({ login, senha }) {
  const loginNorm = normalizeLogin(login);
  const senhaStr = String(senha || '');

  if (!loginNorm || !senhaStr) {
    return { success: false, error: 'Informe o login e a senha.' };
  }

  try {
    const { data: existing, error: fetchError } = await supabase
      .from('professores_acesso')
      .select('*')
      .eq('login', loginNorm)
      .maybeSingle();

    if (fetchError) {
      throw fetchError;
    }

    const senhaHash = await hashSenhaProfessor(senhaStr);

    if (!existing) {
      if (senhaStr !== SENHA_INICIAL_PROFESSOR) {
        return {
          success: false,
          error: 'Login não encontrado ou senha inicial incorreta.'
        };
      }

      const { data: created, error: insertError } = await supabase
        .from('professores_acesso')
        .insert({
          login: loginNorm,
          nome: String(login || '').trim(),
          senha_hash: senhaHash,
          precisa_trocar_senha: true
        })
        .select()
        .single();

      if (insertError) {
        throw insertError;
      }

      return {
        success: true,
        professor: {
          id: created.id,
          login: created.login,
          nome: created.nome || created.login,
          precisaTrocarSenha: true
        }
      };
    }

    if (existing.senha_hash !== senhaHash) {
      return { success: false, error: 'Login ou senha incorretos.' };
    }

    return {
      success: true,
      professor: {
        id: existing.id,
        login: existing.login,
        nome: existing.nome || existing.login,
        precisaTrocarSenha: Boolean(existing.precisa_trocar_senha)
      }
    };
  } catch (err) {
    console.error('[Supabase Auth] Erro ao autenticar professor:', err);
    return {
      success: false,
      error: err?.message || 'Erro ao verificar credenciais no Supabase.'
    };
  }
}

/**
 * Atualiza a senha do professor na tabela 'professores_acesso' e libera o acesso.
 */
export async function alterarSenhaProfessorSupabase({ login, novaSenha, nome }) {
  const loginNorm = normalizeLogin(login);
  const senhaStr = String(novaSenha || '');

  if (!loginNorm) {
    return { success: false, error: 'Login inválido.' };
  }
  if (senhaStr.length < 6) {
    return { success: false, error: 'A nova senha deve ter pelo menos 6 caracteres.' };
  }
  if (senhaStr === SENHA_INICIAL_PROFESSOR) {
    return {
      success: false,
      error: 'A nova senha não pode ser igual à senha padrão (sesisenaisp).'
    };
  }

  try {
    const novaSenhaHash = await hashSenhaProfessor(senhaStr);
    const updates = {
      senha_hash: novaSenhaHash,
      precisa_trocar_senha: false,
      updated_at: new Date().toISOString()
    };

    if (typeof nome === 'string' && nome.trim()) {
      updates.nome = nome.trim();
    }

    const { data, error } = await supabase
      .from('professores_acesso')
      .update(updates)
      .eq('login', loginNorm)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return {
      success: true,
      professor: {
        id: data.id,
        login: data.login,
        nome: data.nome || data.login,
        precisaTrocarSenha: false
      }
    };
  } catch (err) {
    console.error('[Supabase Auth] Erro ao alterar senha do professor:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível atualizar a senha no Supabase.'
    };
  }
}

/**
 * Cadastra um novo professor validando a senha inicial padrão ('sesisenaisp')
 * e já registrando sua senha pessoal definitiva.
 */
export async function cadastrarProfessorSupabase({ login, nome = '', senhaInicial, novaSenha }) {
  const loginNorm = normalizeLogin(login);
  const senhaInicialStr = String(senhaInicial || '');
  const novaSenhaStr = String(novaSenha || '');

  if (!loginNorm) {
    return { success: false, error: 'Informe um login para o cadastro.' };
  }
  if (senhaInicialStr !== SENHA_INICIAL_PROFESSOR) {
    return { success: false, error: 'Senha inicial de autorização incorreta.' };
  }
  if (novaSenhaStr.length < 6) {
    return { success: false, error: 'A nova senha deve ter pelo menos 6 caracteres.' };
  }
  if (novaSenhaStr === SENHA_INICIAL_PROFESSOR) {
    return {
      success: false,
      error: 'A nova senha pessoal deve ser diferente da senha inicial.'
    };
  }

  try {
    const { data: existing, error: checkError } = await supabase
      .from('professores_acesso')
      .select('id')
      .eq('login', loginNorm)
      .maybeSingle();

    if (checkError) {
      throw checkError;
    }

    if (existing) {
      return {
        success: false,
        error: 'Este login já está cadastrado. Volte e faça login normalmente.'
      };
    }

    const novaSenhaHash = await hashSenhaProfessor(novaSenhaStr);
    const { data: created, error: insertError } = await supabase
      .from('professores_acesso')
      .insert({
        login: loginNorm,
        nome: String(nome || '').trim() || String(login || '').trim(),
        senha_hash: novaSenhaHash,
        precisa_trocar_senha: false
      })
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    return {
      success: true,
      professor: {
        id: created.id,
        login: created.login,
        nome: created.nome || created.login,
        precisaTrocarSenha: false
      }
    };
  } catch (err) {
    console.error('[Supabase Auth] Erro ao cadastrar professor:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível concluir o cadastro no Supabase.'
    };
  }
}

// ===================================================================
// AULAS DOS PERÍODOS (Manhã / Tarde -> tabela 'aulas_periodo')
// ===================================================================

export async function fetchAulasPeriodoSupabase({ periodo = null, onlyActive = true } = {}) {
  try {
    let query = supabase
      .from('aulas_periodo')
      .select('*')
      .order('ordem', { ascending: true })
      .order('id', { ascending: true });

    if (periodo === 'manha' || periodo === 'tarde') {
      query = query.eq('periodo', periodo);
    }
    if (onlyActive) {
      query = query.eq('ativo', true);
    }

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    const formatted = (data || []).map((item) => ({
      id: item.id,
      periodo: item.periodo === 'tarde' ? 'tarde' : 'manha',
      ordem: Number(item.ordem) || 1,
      materia: item.materia || 'portugues',
      disciplina: item.disciplina || '',
      horario: item.horario || '',
      cor: item.cor || 'pink',
      ativo: item.ativo !== false
    }));

    return { success: true, data: formatted };
  } catch (err) {
    console.warn('[Supabase] Erro ao buscar aulas_periodo:', err);
    return {
      success: false,
      data: [],
      error: err?.message || 'Erro ao consultar aulas no Supabase'
    };
  }
}

export async function createAulaPeriodoSupabase({
  periodo = 'manha',
  ordem = 1,
  materia = 'portugues',
  disciplina = '',
  horario = '',
  cor = 'pink',
  ativo = true
}) {
  try {
    const payload = {
      periodo: periodo === 'tarde' ? 'tarde' : 'manha',
      ordem: Number(ordem) || 1,
      materia: String(materia || 'portugues').trim(),
      disciplina: String(disciplina || '').trim(),
      horario: String(horario || '').trim(),
      cor: cor || 'pink',
      ativo: Boolean(ativo)
    };

    const { data, error } = await supabase
      .from('aulas_periodo')
      .insert(payload)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (err) {
    console.error('[Supabase] Erro ao criar aula_periodo:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível salvar a aula no Supabase'
    };
  }
}

export async function updateAulaPeriodoSupabase(id, updates) {
  try {
    const payload = {
      ...updates,
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('aulas_periodo')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return { success: true, data };
  } catch (err) {
    console.error('[Supabase] Erro ao atualizar aula_periodo:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível atualizar a aula no Supabase'
    };
  }
}

export async function deleteAulaPeriodoSupabase(id) {
  try {
    const { error } = await supabase
      .from('aulas_periodo')
      .delete()
      .eq('id', id);

    if (error) {
      throw error;
    }

    return { success: true };
  } catch (err) {
    console.error('[Supabase] Erro ao excluir aula_periodo:', err);
    return {
      success: false,
      error: err?.message || 'Não foi possível excluir a aula no Supabase'
    };
  }
}
