import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import ModalSenhaAdmin from './components/ModalSenhaAdmin';
import AdminAvisos from './components/AdminAvisos';
import CardapioEscolar from './components/CardapioEscolar';
import PortalProfessores from './components/PortalProfessores';

import { syncTimeWithServer, getSyncedDate, formatDateExtenso, formatTimeBR, formatTimeHMBR, getDiaSemanaChave, getBrasiliaTimeParts } from './utils/timeSync';
import { loadPanelData, playChimeWithFadeIn, playAlertAudio, stopAlertAudio } from './utils/mediaHelpers';
import { fetchCardapioSupabase, fetchAvisosSupabase, fetchLembretesSalaSupabase } from './utils/supabaseClient';
import { fetchAulasLocal } from './utils/aulasApi';
import { getMateriaInfo, getCorCardHex } from './utils/materiasCatalog';
import { Volume2, Settings, X, Bell, RefreshCw, BookOpen, NotebookPen } from 'lucide-react';

import './App.css';

export function getAlertDetails(keyOrTitle, customLabel = null, displayTime = null) {
  const str = String(keyOrTitle || '').toLowerCase();

  if (str.includes('bomdia') || str.includes('bom_dia') || str.includes('entrada') || displayTime === '07:00' || displayTime === '7:00') {
    return {
      key: 'entrada',
      titulo: 'Alerta bom dia',
      label: 'BOM DIA!',
      displayTime: displayTime || '7:00',
      audio: './sons/bom dia.mp3',
      cropImg: './images/crop_bom_dia.png',
      fullImg: './images/crop_bom_dia.png'
    };
  }

  if (str.includes('manhã') || str.includes('manha') || str.includes('cafe_manha') || displayTime === '07:50' || displayTime === '7:50') {
    return {
      key: 'cafe_manha',
      titulo: 'Alerta café da manhã',
      label: 'CAFÉ DA MANHÃ',
      displayTime: displayTime || '7:50',
      audio: './sons/comer comer.mp3',
      cropImg: './images/crop_cafe_manha.png',
      fullImg: './images/Alerta café da manhã.png'
    };
  }

  if (str.includes('segunda') || str.includes('aula') || str.includes('segunda_aula') || displayTime === '09:00' || displayTime === '9:00') {
    return {
      key: 'segunda_aula',
      titulo: 'Alerta segunda aula',
      label: 'FIM DA 2º AULA',
      displayTime: displayTime || '9:00',
      audio: null,
      cropImg: './images/crop_segunda_aula.png',
      fullImg: './images/Alerta segunda aula.png'
    };
  }

  if (str.includes('almoço') || str.includes('almoco') || displayTime === '10:40') {
    return {
      key: 'almoco',
      titulo: 'Alerta almoço',
      label: 'ALMOÇO',
      displayTime: displayTime || '10:40',
      audio: './sons/taNaHoraDoPaPa.mp3',
      cropImg: './images/crop_almoco.png',
      fullImg: './images/Alerta almoço.png'
    };
  }

  if (str.includes('tarde') || str.includes('cafe_tarde') || displayTime === '14:00') {
    return {
      key: 'cafe_tarde',
      titulo: 'Alerta café da tarde',
      label: 'CAFÉ DA TARDE',
      displayTime: displayTime || '14:00',
      audio: './sons/comer comer.mp3',
      cropImg: './images/crop_cafe_tarde.png',
      fullImg: './images/Alerta café da tarde.png'
    };
  }

  if (str.includes('saida') || str.includes('saída') || displayTime === '16:00') {
    return {
      key: 'saida',
      titulo: 'Alerta saida',
      label: 'HORA DA SAÍDA',
      displayTime: displayTime || '16:00',
      audio: './sons/tchau.mp3',
      cropImg: './images/crop_saida.png',
      fullImg: './images/Alerta saida.png'
    };
  }

  if (str.includes('saida_quarta') || str.includes('quarta') || displayTime === '11:30') {
    return {
      key: 'saida_quarta',
      titulo: 'Saída Quarta-Feira',
      label: 'HORA DA SAÍDA – QUARTA-FEIRA',
      displayTime: displayTime || '11:30',
      audio: '/sons/tchau.mp3',
      cropImg: '/images/crop_saida.png',
      fullImg: '/images/Alerta saida.png'
    };
  }

  return {
    key: 'custom',
    titulo: keyOrTitle || 'Alerta',
    label: customLabel || 'ALERTA ESCOLAR',
    displayTime: displayTime || '00:00',
    audio: null,
    cropImg: './images/crop_segunda_aula.png',
    fullImg: './images/Alerta segunda aula.png'
  };
}

function checkIsPortalProfessoresUrl() {
  if (typeof window === 'undefined') return false;
  const hash = (window.location.hash || '').toLowerCase();
  const params = new URLSearchParams(window.location.search || '');
  return (
    hash === '#professores' ||
    hash === '#/professores' ||
    params.get('modo') === 'professores' ||
    params.has('professores')
  );
}

const TV_DESIGN_WIDTH = 1440;
const TV_DESIGN_HEIGHT = 810;
const SALA_STORAGE_KEY = 'painel_sala_atual_v1';

function detectInitialSala() {
  if (typeof window === 'undefined') return '1';
  try {
    const params = new URLSearchParams(window.location.search || '');
    const salaParam = (params.get('sala') || '').trim().toLowerCase();
    if (salaParam === '2' || salaParam.includes('2')) {
      localStorage.setItem(SALA_STORAGE_KEY, '2');
      return '2';
    }
    if (salaParam === '1' || salaParam.includes('1')) {
      localStorage.setItem(SALA_STORAGE_KEY, '1');
      return '1';
    }
    const saved = localStorage.getItem(SALA_STORAGE_KEY);
    if (saved === '2') return '2';
  } catch {
    // ignore storage errors
  }
  return '1';
}

function lembretePertenceASala(lembrete, salaAtual) {
  const s = String(lembrete?.sala || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  if (!s || s.includes('todas') || s.includes('geral') || s.includes('fundamental')) {
    return true;
  }
  const has1 = s.includes('1');
  const has2 = s.includes('2');
  if (has1 && !has2) return salaAtual === '1';
  if (has2 && !has1) return salaAtual === '2';
  return true;
}

function calcTvScale() {
  if (typeof window === 'undefined') return 1;
  return Math.min(window.innerWidth / TV_DESIGN_WIDTH, window.innerHeight / TV_DESIGN_HEIGHT);
}

export default function App() {
  const [syncedDate, setSyncedDate] = useState(getSyncedDate());
  const [isSynced, setIsSynced] = useState(false);
  const [panelData, setPanelData] = useState(null);
  const [salaAtual, setSalaAtual] = useState(detectInitialSala);
  const [lembretesSala, setLembretesSala] = useState([]);
  const [aulasPeriodo, setAulasPeriodo] = useState([]);
  const [tvScale, setTvScale] = useState(calcTvScale);
  const [isPortalProfessoresOpen, setIsPortalProfessoresOpen] = useState(checkIsPortalProfessoresUrl);
  const [selectedGradeGroup, setSelectedGradeGroup] = useState('1_2_ano');

  // Modals, Alerts & Avisos Carousel
  const [isModalSenhaOpen, setIsModalSenhaOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isAlertMenuOpen, setIsAlertMenuOpen] = useState(false);
  const logoMenuRef = useRef(null);
  const [currentAlert, setCurrentAlert] = useState(null);
  const [avisoIndex, setAvisoIndex] = useState(0);
  const [currentView, setCurrentView] = useState('principal'); // 'principal' | 'leitura'
  const [periodoOverride, setPeriodoOverride] = useState(null); // null (automático por horário) | 'manha' | 'tarde'

  // 1. Load panel data (Offline First via /avisos.json) + Supabase Sync (Cardápio & Avisos)
  useEffect(() => {
    async function fetchData() {
      const res = await loadPanelData();
      if (res.data) {
        let current = res.data;
        setPanelData(current);

        // Sincronização inicial do Cardápio via Supabase
        const supCardapio = await fetchCardapioSupabase(current);
        if (supCardapio.success && supCardapio.data) {
          current = { ...current, cardapio: supCardapio.data };
        }

        // Sincronização inicial dos Avisos via Supabase
        const supAvisos = await fetchAvisosSupabase(current);
        if (supAvisos.success && supAvisos.data) {
          current = { ...current, avisos: supAvisos.data };
        }

        setPanelData(current);
      }
    }
    fetchData();
  }, []);

  // Polling periódico para atualizar cardápio do Supabase (a cada 60 segundos)
  useEffect(() => {
    if (!panelData) return;

    const interval = setInterval(async () => {
      console.log('[Polling] Verificando atualizações de cardápio no Supabase...');
      const supRes = await fetchCardapioSupabase(panelData);
      if (supRes.success && supRes.data) {
        setPanelData((prev) => ({ ...prev, cardapio: supRes.data }));
      }
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  // Escuta mudanças no hash (#professores) para abrir/fechar o Ambiente dos Professores
  useEffect(() => {
    const handleHashChange = () => {
      setIsPortalProfessoresOpen(checkIsPortalProfessoresUrl());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const abrirPortalProfessores = () => {
    setIsAlertMenuOpen(false);
    setIsPortalProfessoresOpen(true);
    if (window.location.hash !== '#professores') {
      window.location.hash = '#professores';
    }
  };

  const trocarSala = (novaSala) => {
    const salaNorm = novaSala === '2' ? '2' : '1';
    setSalaAtual(salaNorm);
    setIsAlertMenuOpen(false);
    try {
      localStorage.setItem(SALA_STORAGE_KEY, salaNorm);
      const url = new URL(window.location.href);
      url.searchParams.set('sala', salaNorm);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch {
      // ignore
    }
  };

  const fecharPortalProfessores = async () => {
    setIsPortalProfessoresOpen(false);
    if (window.location.hash === '#professores' || window.location.hash === '#/professores') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const [resLembretes, resAulas] = await Promise.all([
      fetchLembretesSalaSupabase({ onlyActive: true }),
      fetchAulasLocal({ sala: salaAtual, onlyActive: true })
    ]);
    if (resLembretes.success) {
      setLembretesSala(resLembretes.data);
    }
    if (resAulas.success || resAulas.data.length > 0) {
      setAulasPeriodo(resAulas.data);
    }
  };

  // Busca inicial e polling periódico (a cada 15s) dos lembretes (Supabase) e aulas da sala atual (SQLite local)
  useEffect(() => {
    let isMounted = true;

    async function syncSalaDados() {
      const [resLembretes, resAulas] = await Promise.all([
        fetchLembretesSalaSupabase({ onlyActive: true }),
        fetchAulasLocal({ sala: salaAtual, onlyActive: true })
      ]);
      if (!isMounted) return;
      if (resLembretes.success) {
        setLembretesSala(resLembretes.data);
      }
      if (resAulas.success || resAulas.data.length > 0) {
        setAulasPeriodo(resAulas.data);
      }
    }

    syncSalaDados();
    const interval = setInterval(syncSalaDados, 15000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [salaAtual]);

  // Rotação dos avisos/lembretes ativos a cada 12 segundos no card Lembrete
  useEffect(() => {
    const activeList =
      lembretesSala.length > 0
        ? lembretesSala
        : (panelData?.avisos || []).filter((a) => a.ativo !== false);
    if (activeList.length <= 1) return;

    const interval = setInterval(() => {
      setAvisoIndex((prev) => (prev + 1) % activeList.length);
    }, 12000);

    return () => clearInterval(interval);
  }, [lembretesSala, panelData?.avisos]);

  // Alternância automática de exibição a cada 30 minutos (Painel Inicial <-> Treino de Leitura)
  useEffect(() => {
    const ROTATION_INTERVAL_MS = 30 * 1000; // 30 segundos
    const timer = setInterval(() => {
      setCurrentView((prev) => (prev === 'principal' ? 'leitura' : 'principal'));
    }, ROTATION_INTERVAL_MS);

    return () => clearInterval(timer);
  }, []);

  // 2. High-precision HTTP Time Sync (NovoPainelSesi Architecture)
  useEffect(() => {
    async function sync() {
      const res = await syncTimeWithServer();
      setIsSynced(res.success);
    }
    sync();
    const interval = setInterval(sync, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // 3. Smart TV Kiosk Mode Resilience (Screen WakeLock + Fully Kiosk API + Audio Autoplay Unlock + 03:00 AM Refresh)
  useEffect(() => {
    let wakeLock = null;

    // Integramos a API nativa do Fully Kiosk Browser se disponível no Android TV
    if (typeof window.fully !== 'undefined' && window.fully) {
      try {
        if (typeof window.fully.keepScreenOn === 'function') window.fully.keepScreenOn(true);
        if (typeof window.fully.turnScreenOn === 'function') window.fully.turnScreenOn();
        if (typeof window.fully.hideNavigationBar === 'function') window.fully.hideNavigationBar();
        if (typeof window.fully.hideStatusBar === 'function') window.fully.hideStatusBar();
        console.log('[FullyKiosk] API nativa acionada com sucesso!');
      } catch (e) {
        console.warn('[FullyKiosk] Aviso ao aplicar comandos nativos:', e);
      }
    }

    // HTML5 Screen WakeLock API com proteções contra exceções não tratadas
    async function requestWakeLock() {
      try {
        if ('wakeLock' in navigator && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch (err) {
        console.log('WakeLock HTML5 indisponível no navegador:', err);
      }
    }
    requestWakeLock();

    // Auto unlock audio on any touch/click/remote key press
    const unlockAudio = () => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const dummyCtx = new AudioCtx();
          if (dummyCtx.state === 'suspended') {
            dummyCtx.resume();
          }
        }
      } catch (e) {}
    };
    window.addEventListener('click', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    window.addEventListener('touchstart', unlockAudio, { once: true });

    return () => {
      if (wakeLock && typeof wakeLock.release === 'function') {
        wakeLock.release().catch(() => {});
      }
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  const handleCloseAlert = () => {
    stopAlertAudio();
    setCurrentAlert(null);
  };

  const triggerAlert = (key, customTime = null) => {
    const details = getAlertDetails(key, null, customTime);
    if (details.audio) {
      playAlertAudio(details.audio, {
        onEnded: () => {
          handleCloseAlert();
        }
      });
    } else {
      playChimeWithFadeIn({ durationSecs: 5 });
    }
    setCurrentAlert(details);
    setIsAlertMenuOpen(false);
  };

  // 4. Tick 1s + check event boundary at :00 seconds + Cardápio routines (07:10, 08:00, 11:00) + 03:00 AM reload (UTC-3 fixo, sem horário de verão)
  useEffect(() => {
    const timer = setInterval(() => {
      const now = getSyncedDate();
      setSyncedDate(now);

      const brNow = getBrasiliaTimeParts(now);

      // Memory flush & clean reload at 03:00 AM (Brasília UTC-3) for long-running Smart TVs
      if (brNow.hours === 3 && brNow.minutes === 0 && brNow.seconds === 0) {
        window.location.reload();
        return;
      }

      if (brNow.seconds === 0) {
        const hm = `${String(brNow.hours).padStart(2, '0')}:${String(brNow.minutes).padStart(2, '0')}`;

        // Rotinas de atualização do Cardápio via Supabase às 7:10, 8:00 e 11:00
        if (hm === '07:10' || hm === '08:00' || hm === '11:00') {
          console.log(`[Rotina Cardápio] Executando atualização programada das ${hm}h via Supabase...`);
          fetchCardapioSupabase(panelData).then((supRes) => {
            if (supRes.success && supRes.data) {
              setPanelData((prev) => ({
                ...prev,
                cardapio: supRes.data
              }));
            }
          });
        }

        let matchedAlert = null;
        const isWednesday = brNow.dayOfWeek === 3;

        if (hm === '07:00') {
          matchedAlert = getAlertDetails('entrada', 'BOM DIA!', '7:00');
        } else if (hm === '07:50') {
          matchedAlert = getAlertDetails('cafe_manha', 'CAFÉ DA MANHÃ', '7:50');
        } else if (hm === '09:00') {
          matchedAlert = getAlertDetails('segunda_aula', 'FIM DA 2º AULA', '9:00');
        } else if (hm === '10:40') {
          matchedAlert = getAlertDetails('almoco', 'ALMOÇO', '10:40');
        } else if (hm === '11:30' && isWednesday) {
          // Quarta-feira: saída antecipada às 11:30
          matchedAlert = getAlertDetails('saida_quarta', 'HORA DA SAÍDA', '11:30');
        } else if (hm === '14:00' && !isWednesday) {
          // Não dispara café da tarde em quarta-feira (saída às 11:30)
          matchedAlert = getAlertDetails('cafe_tarde', 'CAFÉ DA TARDE', '14:00');
        } else if (hm === '16:00' && !isWednesday) {
          // Não dispara saída normal em quarta-feira (saída às 11:30)
          matchedAlert = getAlertDetails('saida', 'HORA DA SAÍDA', '16:00');
        } else if (panelData?.horarios) {
          const match = panelData.horarios.find((h) => h.inicio === hm);
          if (match) {
            matchedAlert = getAlertDetails(
              match.chaveAlerta || match.tituloAlerta || match.evento,
              match.labelAlerta || match.evento,
              match.inicio
            );
          }
        }

        if (matchedAlert) {
          triggerAlert(matchedAlert.key, matchedAlert.displayTime);
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [panelData]);

  // Escala proporcional 16:9 para manter as proporções exatas em qualquer TV (540p, 720p, 1080p, 4K)
  useEffect(() => {
    const handleResize = () => setTvScale(calcTvScale());
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Fecha o menu oculto do logo SESI ao clicar fora
  useEffect(() => {
    if (!isAlertMenuOpen) return;
    const handleClickOutside = (event) => {
      if (logoMenuRef.current && !logoMenuRef.current.contains(event.target)) {
        setIsAlertMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isAlertMenuOpen]);

  // Auto close alert overlay after 30 seconds
  useEffect(() => {
    if (currentAlert) {
      const autoClose = setTimeout(() => {
        handleCloseAlert();
      }, 30000);
      return () => clearTimeout(autoClose);
    }
  }, [currentAlert]);

  if (isPortalProfessoresOpen) {
    return (
      <PortalProfessores
        salaInicial={salaAtual}
        onBackToPanel={fecharPortalProfessores}
        onLembretesUpdated={setLembretesSala}
        onAulasUpdated={(todasAulas) => {
          setAulasPeriodo((todasAulas || []).filter((a) => (a.sala === '2' ? '2' : '1') === salaAtual));
        }}
      />
    );
  }

  if (!panelData) {
    return (
      <div className="tv-viewport">
        <div
          className="tv-frame-container"
          style={{ transform: `scale(${tvScale})` }}
        >
          <div className="tv-canvas" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <img src="./images/Mascote.png" alt="Mascote" style={{ width: '100px', marginBottom: '16px' }} />
            <h2 style={{ fontFamily: 'MomoTrust, sans-serif', fontSize: '2rem' }}>Carregando Painel SESI...</h2>
          </div>
        </div>
      </div>
    );
  }

  const diaChave = getDiaSemanaChave(syncedDate);
  const lembretesDaSalaAtual = lembretesSala.filter((item) => lembretePertenceASala(item, salaAtual));
  const activeAvisos =
    lembretesDaSalaAtual.length > 0
      ? lembretesDaSalaAtual
      : (panelData.avisos || []).filter((a) => a.ativo !== false);
  const currentAviso = activeAvisos.length > 0 ? activeAvisos[avisoIndex % activeAvisos.length] : null;

  // Determina automaticamente o período pelo horário de Brasília (Manhã até 11:59 / Tarde a partir das 12:00)
  const isTardeAuto = getBrasiliaTimeParts(syncedDate).hours >= 12;
  const isTarde = periodoOverride !== null ? periodoOverride === 'tarde' : isTardeAuto;
  const periodoAtualChave = isTarde ? 'tarde' : 'manha';

  const aulasManhaDefault = [
    { id: 'def-m1', materia: 'portugues', disciplina: 'PORTUGUÊS', horario: '7:00 ÀS 7:50', cor: 'pink' },
    { id: 'def-m2', materia: 'ciencias', disciplina: 'CIÊNCIAS', horario: '8:10 ÀS 9:00', cor: 'green' },
    { id: 'def-m3', materia: 'matematica', disciplina: 'MATEMÁTICA', horario: '9:00 ÀS 9:50', cor: 'yellow' }
  ];

  const aulasTardeDefault = [
    { id: 'def-t1', materia: 'portugues', disciplina: 'PORTUGUÊS', horario: '13:00 ÀS 13:50', cor: 'pink' },
    { id: 'def-t2', materia: 'ciencias', disciplina: 'CIÊNCIAS', horario: '14:20 ÀS 15:10', cor: 'green' },
    { id: 'def-t3', materia: 'matematica', disciplina: 'MATEMÁTICA', horario: '15:10 ÀS 16:00', cor: 'yellow' }
  ];

  const diaAulasChave = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'].includes(diaChave)
    ? diaChave
    : 'segunda';
  const aulasDoPeriodoDia = aulasPeriodo.filter(
    (a) =>
      a.periodo === periodoAtualChave &&
      (a.dia_semana || 'segunda') === diaAulasChave
  );
  const aulasExibidas =
    aulasDoPeriodoDia.length > 0
      ? aulasDoPeriodoDia
      : isTarde
        ? aulasTardeDefault
        : aulasManhaDefault;

  return (
    <div className="tv-viewport">
      <div
        className="tv-frame-container"
        style={{ transform: `scale(${tvScale})` }}
      >
        <div className="tv-canvas">
        {/* Top Header Row */}
        <header className="header-row">
          <div className="sesi-logo-block" ref={logoMenuRef}>
            <button
              type="button"
              className="sesi-logo-trigger"
              onClick={() => setIsAlertMenuOpen((prev) => !prev)}
              aria-label="Abrir menu de serviços do painel"
              aria-expanded={isAlertMenuOpen}
            >
              <img src="./images/Sesi-SP.jpg" alt="Logo SESI" className="sesi-logo-img" />
            </button>

            {/* Menu de serviços escondido no logo do SESI */}
            {isAlertMenuOpen && (
              <div className="alert-dropdown-menu sesi-service-menu">
                <div className="dropdown-title">Sala desta TV</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <button
                    onClick={() => trocarSala('1')}
                    style={{
                      background: salaAtual === '1' ? '#0284C7' : '#F1F5F9',
                      color: salaAtual === '1' ? '#FFFFFF' : '#1E293B',
                      fontWeight: 800,
                      justifyContent: 'center'
                    }}
                  >
                    🏫 1º Ano
                  </button>
                  <button
                    onClick={() => trocarSala('2')}
                    style={{
                      background: salaAtual === '2' ? '#0284C7' : '#F1F5F9',
                      color: salaAtual === '2' ? '#FFFFFF' : '#1E293B',
                      fontWeight: 800,
                      justifyContent: 'center'
                    }}
                  >
                    🏫 2º Ano
                  </button>
                </div>

                <div className="dropdown-title" style={{ marginTop: 4 }}>Serviços e Telas</div>
                <button
                  onClick={abrirPortalProfessores}
                  style={{ background: '#E0F2FE', color: '#0369A1', fontWeight: 800 }}
                >
                  <NotebookPen size={16} /> Ambiente dos Professores
                </button>
                <button
                  onClick={() => {
                    setCurrentView((prev) => (prev === 'principal' ? 'leitura' : 'principal'));
                    setIsAlertMenuOpen(false);
                  }}
                  style={{ background: '#F3E8FF', color: '#6B21A8', fontWeight: 800 }}
                >
                  <BookOpen size={16} /> {currentView === 'principal' ? 'Exibir Treino de Leitura' : 'Exibir Painel Principal'}
                </button>
                <button
                  onClick={() => {
                    setIsAlertMenuOpen(false);
                    setIsModalSenhaOpen(true);
                  }}
                  style={{ background: '#F1F5F9', color: '#1E293B', fontWeight: 800 }}
                >
                  <Settings size={16} /> Gerenciador Administrativo
                </button>

                <div className="dropdown-title" style={{ marginTop: 4 }}>Testar Alertas Programados</div>
                <button onClick={() => triggerAlert('entrada', '7:00')}>
                  ☀️ 07:00 - Entrada (bom dia.mp3)
                </button>
                <button onClick={() => triggerAlert('cafe_manha', '7:50')}>
                  ☕ 07:50 - Café da Manhã (comer comer.mp3)
                </button>
                <button onClick={() => triggerAlert('segunda_aula', '9:00')}>
                  🔔 09:00 - Fim da 2ª Aula (Sinal Escolar)
                </button>
                <button onClick={() => triggerAlert('almoco', '10:40')}>
                  🍲 10:40 - Almoço (taNaHoraDoPaPa.mp3)
                </button>
                <button onClick={() => triggerAlert('cafe_tarde', '14:00')}>
                  🍎 14:00 - Café da Tarde (comer comer.mp3)
                </button>
                <button onClick={() => triggerAlert('saida', '16:00')}>
                  🚌 16:00 - Hora da Saída (tchau.mp3)
                </button>
                <button
                  onClick={() => triggerAlert('saida_quarta', '11:30')}
                  style={{ background: '#FEF3C7', color: '#92400E', fontWeight: 800 }}
                >
                  📅 11:30 - Saída Quarta-Feira (tchau.mp3)
                </button>
              </div>
            )}
          </div>

          <div className="header-pill-container">
            <div className="date-time-pill date-only-pill">
              <span className="date-pill-text">
                {formatDateExtenso(syncedDate)}
              </span>
            </div>

            <div className="clock-pill-standalone" aria-label="Relógio atual">
              <span className="clock-standalone-text">
                {formatTimeHMBR(syncedDate)}
              </span>
            </div>
          </div>
        </header>

        {/* Main View: Alternates every 30 minutes between Principal and Treino de Leitura */}
        {currentView === 'principal' ? (
          <main className="principal-grid">
          {/* Column 1: AULAS DA MANHÃ / TARDE (dinâmico por sala via SQLite) */}
          <section className="column-section">
            <h2 className="section-title">
              {`${isTarde ? 'AULAS DA TARDE' : 'AULAS DA MANHÃ'} — ${salaAtual === '2' ? '2º ANO' : '1º ANO'}:`}
            </h2>
            <div className={`aulas-stack ${aulasExibidas.length >= 4 ? 'compact' : ''}`}>
              {aulasExibidas.map((aula, idx) => {
                const matInfo = getMateriaInfo(aula.materia || aula.disciplina);
                const bgColor = getCorCardHex(aula.cor || matInfo.corPadrao);
                return (
                  <div
                    key={aula.id || idx}
                    className="aula-card"
                    style={{ backgroundColor: bgColor }}
                  >
                    <div className="aula-icon-wrapper">
                      <img
                        src={matInfo.imagem}
                        alt={aula.disciplina || matInfo.label}
                        className="aula-icon-img"
                      />
                    </div>
                    <div className="aula-card-text">
                      {`${aula.disciplina} ${aula.horario}`.trim()}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Column 2: CARDÁPIO: */}
          <section className="column-section">
            <h2 className="section-title">CARDÁPIO:</h2>
            <CardapioEscolar syncedDate={syncedDate} />
          </section>

          {/* Column 3: LEMBRETE: & Mascote */}
          <section className="column-section">
            <h2 className="section-title">
              {currentAviso ? 'AVISO / LEMBRETE:' : 'LEMBRETE:'}
            </h2>

            <div 
              className="lembrete-card"
              style={currentAviso?.cor ? { borderLeft: `6px solid ${currentAviso.cor}`, transition: 'all 0.4s ease' } : {}}
            >
              <div className="lembrete-text">
                {currentAviso ? (
                  <>
                    <div style={{ fontSize: '0.88rem', color: currentAviso.cor || '#0284C7', marginBottom: '6px', fontWeight: 900 }}>
                      {currentAviso.titulo}
                    </div>
                    <div style={{ fontSize: '1.05rem', lineHeight: 1.35 }}>
                      {currentAviso.mensagem}
                    </div>
                    {(currentAviso.sala || currentAviso.professor) && (
                      <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '8px', fontWeight: 800 }}>
                        {[currentAviso.sala, currentAviso.professor].filter(Boolean).join(' • ')}
                      </div>
                    )}
                  </>
                ) : (
                  panelData?.lembreteMaterial?.[diaChave]
                    ? `LEMBRETE: ${panelData.lembreteMaterial[diaChave].toUpperCase()}`
                    : 'PEGAR OS MATERIAS AO CHEGAR!!'
                )}
              </div>
            </div>

            <div className="mascote-container-bottom">
              <img
                src="./images/Mascote.png"
                alt="Mascote SESI"
                className="mascote-img-full"
              />
            </div>
          </section>
        </main>
        ) : (
          <main className="leitura-view-container">
            <h2 className="section-title">VAMOS TREINAR A LEITURA:</h2>
            <div className="leitura-card-large">
              <div className="leitura-row">
                <div className="leitura-pill">BOM DIA</div>
                <div className="leitura-pill">BOA TARDE</div>
                <div className="leitura-pill">ORGANIZE A SALA</div>
              </div>
              <div className="leitura-row">
                <div className="leitura-pill">RESPEITE OS COLEGAS</div>
                <div className="leitura-pill">RESPEITE A PROFESSORA</div>
              </div>
              <div className="leitura-row">
                <div className="leitura-pill">BOA AULA HOJE</div>
                <div className="leitura-pill">FOCO NOS ESTUDOS</div>
              </div>
            </div>
          </main>
        )}

        {/* Fullscreen Event Overlay Alert matching Alerta café da manhã.png, Alerta segunda aula.png, etc */}
        {currentAlert && (
          <div className="alert-fullscreen-overlay">
            <div className="alert-canvas">
              <header className="header-row">
                <div className="sesi-logo-block">
                  <img src="./images/Sesi-SP.jpg" alt="Logo SESI" className="sesi-logo-img" />
                </div>
                <div className="date-time-pill">
                  <span className="date-pill-text">
                    {formatDateExtenso(syncedDate)}
                  </span>
                  <span className="time-pill-text">
                    {currentAlert.displayTime || formatTimeBR(syncedDate)}
                  </span>
                </div>
              </header>

              <div className="alert-center-circle">
                <img
                  src={currentAlert.cropImg}
                  alt={currentAlert.label}
                  className="alert-cropped-circle-img"
                />
              </div>

              <button
                className="alert-close-btn"
                onClick={handleCloseAlert}
              >
                Entendido <X size={20} style={{ marginLeft: 6 }} />
              </button>
            </div>
          </div>
        )}

        {/* Password Modal for Admin */}
        <ModalSenhaAdmin
          isOpen={isModalSenhaOpen}
          onClose={() => setIsModalSenhaOpen(false)}
          onSuccess={() => {
            setIsModalSenhaOpen(false);
            setIsAdminOpen(true);
          }}
        />

        {/* Admin Management Panel */}
        {isAdminOpen && (
          <AdminAvisos
            data={panelData}
            onSaveData={(updated) => setPanelData(updated)}
            onClose={() => setIsAdminOpen(false)}
            onSimulateAlert={(alertKey) => triggerAlert(alertKey)}
          />
        )}
        </div>
      </div>
    </div>
  );
}
