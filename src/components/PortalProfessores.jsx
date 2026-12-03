import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Plus,
  Save,
  Trash2,
  Edit3,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  NotebookPen,
  Eye,
  EyeOff,
  X,
  Lock,
  KeyRound,
  LogOut,
  User,
  UserPlus,
  BookOpen,
  Sun,
  Sunset,
  Calendar
} from 'lucide-react';
import {
  fetchLembretesSalaSupabase,
  createLembreteSalaSupabase,
  updateLembreteSalaSupabase,
  deleteLembreteSalaSupabase,
  loginProfessorSupabase,
  alterarSenhaProfessorSupabase,
  cadastrarProfessorSupabase
} from '../utils/supabaseClient';
import {
  fetchAulasLocal,
  createAulaLocal,
  updateAulaLocal,
  deleteAulaLocal
} from '../utils/aulasApi';
import {
  MATERIAS_FUNDAMENTAL_1,
  DIAS_SEMANA_AULAS,
  CORES_CARD_AULA,
  getMateriaInfo,
  getDiaSemanaAulaInfo,
  getCorCardHex
} from '../utils/materiasCatalog';
import { getDiaSemanaChave, getSyncedDate } from '../utils/timeSync';
import './PortalProfessores.css';

const SESSION_STORAGE_KEY = 'sesi_portal_professor_session_v1';

function getDiaSemanaInicial() {
  const hoje = getDiaSemanaChave(getSyncedDate());
  return DIAS_SEMANA_AULAS.some((d) => d.key === hoje) ? hoje : 'segunda';
}

const CORES_PRESET = [
  { nome: 'Azul', hex: '#0284C7' },
  { nome: 'Verde', hex: '#10B981' },
  { nome: 'Roxo', hex: '#7C3AED' },
  { nome: 'Laranja', hex: '#F59E0B' },
  { nome: 'Rosa', hex: '#EC4899' },
  { nome: 'Vermelho SESI', hex: '#E30613' }
];

function loadSavedSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.login) return parsed;
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveSession(user) {
  try {
    if (user) {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export default function PortalProfessores({
  salaInicial = '1',
  onBackToPanel,
  onLembretesUpdated,
  onAulasUpdated
}) {
  const salaPadrao = salaInicial === '2' ? '2' : '1';
  const diaPadrao = getDiaSemanaInicial();
  // Aba ativa do portal ('lembretes' | 'aulas')
  const [activeTab, setActiveTab] = useState('lembretes');

  // Estados de autenticação e troca de senha
  const [authUser, setAuthUser] = useState(loadSavedSession);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [loginInput, setLoginInput] = useState('');
  const [senhaInput, setSenhaInput] = useState('');
  const [showSenhaLogin, setShowSenhaLogin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Estados de cadastro de professor
  const [cadLogin, setCadLogin] = useState('');
  const [cadNome, setCadNome] = useState('');
  const [cadSenhaInicial, setCadSenhaInicial] = useState('');
  const [cadNovaSenha, setCadNovaSenha] = useState('');
  const [cadConfirmarSenha, setCadConfirmarSenha] = useState('');
  const [showCadSenhas, setShowCadSenhas] = useState(false);

  // Estados de troca de senha
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [nomeExibicao, setNomeExibicao] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [showNovaSenha, setShowNovaSenha] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Estados dos lembretes
  const [lembretes, setLembretes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [form, setForm] = useState(() => ({
    titulo: '',
    mensagem: '',
    professor: loadSavedSession()?.nome || '',
    sala: '',
    cor: '#0284C7',
    ativo: true
  }));

  // Estados das aulas dos períodos
  const [aulas, setAulas] = useState([]);
  const [aulasLoading, setAulasLoading] = useState(true);
  const [aulaSaving, setAulaSaving] = useState(false);
  const [aulaBusyId, setAulaBusyId] = useState(null);
  const [editingAulaId, setEditingAulaId] = useState(null);
  const [salaListaFiltro, setSalaListaFiltro] = useState(salaPadrao);
  const [diaListaFiltro, setDiaListaFiltro] = useState(diaPadrao);
  const [periodoListaFiltro, setPeriodoListaFiltro] = useState('manha');
  const [aulaForm, setAulaForm] = useState({
    sala: salaPadrao,
    dia_semana: diaPadrao,
    dias_semana: [diaPadrao],
    periodo: 'manha',
    ordem: 1,
    materia: 'portugues',
    disciplina: 'PORTUGUÊS',
    horario: '7:00 ÀS 7:50',
    cor: 'pink',
    ativo: true
  });

  const isAuthenticatedAndReady = Boolean(authUser && !authUser.precisaTrocarSenha);

  const carregarLembretes = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    const res = await fetchLembretesSalaSupabase({ onlyActive: false });
    if (res.success) {
      setLembretes(res.data);
      if (onLembretesUpdated) {
        onLembretesUpdated(res.data.filter((item) => item.ativo !== false));
      }
    } else {
      const missingTable =
        String(res.error || '').includes('does not exist') ||
        String(res.error || '').includes('Could not find the table') ||
        String(res.error || '').includes('lembretes_sala');
      setFeedback({
        type: 'error',
        text: missingTable
          ? 'A tabela "lembretes_sala" ainda não foi criada no Supabase. Execute o script supabase_lembretes_schema.sql no SQL Editor do Supabase.'
          : `Erro ao carregar lembretes: ${res.error}`
      });
    }
    setLoading(false);
  }, [onLembretesUpdated]);

  const carregarAulas = useCallback(async (showSpinner = false) => {
    if (showSpinner) setAulasLoading(true);
    const res = await fetchAulasLocal({ onlyActive: false });
    if (res.success) {
      setAulas(res.data);
      if (onAulasUpdated) {
        onAulasUpdated(res.data.filter((item) => item.ativo !== false));
      }
    } else if (activeTab === 'aulas') {
      setFeedback({
        type: 'error',
        text: res.error || 'Erro ao carregar aulas do banco SQLite local.'
      });
    }
    setAulasLoading(false);
  }, [onAulasUpdated, activeTab]);

  useEffect(() => {
    if (!isAuthenticatedAndReady) return;
    let active = true;
    fetchLembretesSalaSupabase({ onlyActive: false }).then((res) => {
      if (!active) return;
      if (res.success) {
        setLembretes(res.data);
        if (onLembretesUpdated) {
          onLembretesUpdated(res.data.filter((item) => item.ativo !== false));
        }
      } else {
        const missingTable =
          String(res.error || '').includes('does not exist') ||
          String(res.error || '').includes('Could not find the table') ||
          String(res.error || '').includes('lembretes_sala');
        setFeedback({
          type: 'error',
          text: missingTable
            ? 'A tabela "lembretes_sala" ainda não foi criada no Supabase. Execute o script supabase_lembretes_schema.sql no SQL Editor do Supabase.'
            : `Erro ao carregar lembretes: ${res.error}`
        });
      }
      setLoading(false);
    });
    fetchAulasLocal({ onlyActive: false }).then((res) => {
      if (!active) return;
      if (res.success) {
        setAulas(res.data);
        if (onAulasUpdated) {
          onAulasUpdated(res.data.filter((item) => item.ativo !== false));
        }
      }
      setAulasLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isAuthenticatedAndReady, onLembretesUpdated, onAulasUpdated]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    const res = await loginProfessorSupabase({
      login: loginInput,
      senha: senhaInput
    });

    setAuthLoading(false);

    if (!res.success) {
      const missingTable =
        String(res.error || '').includes('does not exist') ||
        String(res.error || '').includes('Could not find the table') ||
        String(res.error || '').includes('professores_acesso');
      setAuthError(
        missingTable
          ? 'A tabela "professores_acesso" ainda não foi criada no Supabase. Execute o script supabase_lembretes_schema.sql no SQL Editor do Supabase.'
          : res.error
      );
      return;
    }

    const user = res.professor;
    setAuthUser(user);
    saveSession(user);
    setSenhaInput('');
    setNomeExibicao(user.nome || user.login);
    setForm((prev) => ({ ...prev, professor: user.nome || user.login }));
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (cadNovaSenha.length < 6) {
      setAuthError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (cadNovaSenha !== cadConfirmarSenha) {
      setAuthError('A confirmação da nova senha não confere.');
      return;
    }

    setAuthLoading(true);
    const res = await cadastrarProfessorSupabase({
      login: cadLogin,
      nome: cadNome,
      senhaInicial: cadSenhaInicial,
      novaSenha: cadNovaSenha
    });
    setAuthLoading(false);

    if (!res.success) {
      const missingTable =
        String(res.error || '').includes('does not exist') ||
        String(res.error || '').includes('Could not find the table') ||
        String(res.error || '').includes('professores_acesso');
      setAuthError(
        missingTable
          ? 'A tabela "professores_acesso" ainda não foi criada no Supabase. Execute o script supabase_lembretes_schema.sql no SQL Editor do Supabase.'
          : res.error
      );
      return;
    }

    const user = res.professor;
    setAuthUser(user);
    saveSession(user);
    setAuthMode('login');
    setCadLogin('');
    setCadNome('');
    setCadSenhaInicial('');
    setCadNovaSenha('');
    setCadConfirmarSenha('');
    setForm((prev) => ({ ...prev, professor: user.nome || user.login }));
    setFeedback({
      type: 'success',
      text: 'Cadastro concluído com sucesso! Você já pode publicar lembretes da sala.'
    });
  };

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (novaSenha.length < 6) {
      setPasswordError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setPasswordError('A confirmação de senha não confere.');
      return;
    }

    setPasswordLoading(true);
    const res = await alterarSenhaProfessorSupabase({
      login: authUser.login,
      novaSenha,
      nome: nomeExibicao
    });
    setPasswordLoading(false);

    if (!res.success) {
      setPasswordError(res.error);
      return;
    }

    const updatedUser = res.professor;
    setAuthUser(updatedUser);
    saveSession(updatedUser);
    setIsChangingPassword(false);
    setNovaSenha('');
    setConfirmarSenha('');
    setPasswordError('');
    setForm((prev) => ({ ...prev, professor: updatedUser.nome || updatedUser.login }));
    setFeedback({
      type: 'success',
      text: 'Senha alterada com sucesso! Agora você já pode gerenciar os lembretes da sala.'
    });
  };

  const handleLogout = () => {
    saveSession(null);
    setAuthUser(null);
    setIsChangingPassword(false);
    setLoginInput('');
    setSenhaInput('');
    setNovaSenha('');
    setConfirmarSenha('');
    setAuthError('');
    setPasswordError('');
    setFeedback(null);
  };

  const openChangePassword = () => {
    setNomeExibicao(authUser?.nome || authUser?.login || '');
    setNovaSenha('');
    setConfirmarSenha('');
    setPasswordError('');
    setIsChangingPassword(true);
  };

  const resetForm = () => {
    setForm({
      titulo: '',
      mensagem: '',
      professor: authUser?.nome || authUser?.login || '',
      sala: '',
      cor: '#0284C7',
      ativo: true
    });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim() || !form.mensagem.trim()) return;

    setSaving(true);
    setFeedback(null);

    let res;
    if (editingId) {
      res = await updateLembreteSalaSupabase(editingId, {
        titulo: form.titulo.trim(),
        mensagem: form.mensagem.trim(),
        professor: form.professor.trim(),
        sala: form.sala.trim(),
        cor: form.cor,
        ativo: form.ativo
      });
    } else {
      res = await createLembreteSalaSupabase(form);
    }

    setSaving(false);

    if (res.success) {
      setFeedback({
        type: 'success',
        text: editingId
          ? 'Lembrete atualizado no Supabase com sucesso!'
          : 'Lembrete publicado! Ele já vai aparecer no painel de Avisos / Lembretes.'
      });
      resetForm();
      await carregarLembretes(false);
    } else {
      setFeedback({
        type: 'error',
        text: `Não foi possível salvar no Supabase: ${res.error}`
      });
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      titulo: item.titulo || '',
      mensagem: item.mensagem || '',
      professor: item.professor || authUser?.nome || '',
      sala: item.sala || '',
      cor: item.cor || '#0284C7',
      ativo: item.ativo !== false
    });
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleAtivo = async (item) => {
    setBusyId(item.id);
    setFeedback(null);
    const novoStatus = !item.ativo;
    const res = await updateLembreteSalaSupabase(item.id, { ativo: novoStatus });
    setBusyId(null);

    if (res.success) {
      setFeedback({
        type: 'success',
        text: novoStatus
          ? `Lembrete "${item.titulo}" ativado no painel.`
          : `Lembrete "${item.titulo}" pausado.`
      });
      await carregarLembretes(false);
    } else {
      setFeedback({
        type: 'error',
        text: `Erro ao alterar status: ${res.error}`
      });
    }
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(`Deseja excluir o lembrete "${item.titulo}"?`);
    if (!confirmed) return;

    setBusyId(item.id);
    setFeedback(null);
    const res = await deleteLembreteSalaSupabase(item.id);
    setBusyId(null);

    if (res.success) {
      if (editingId === item.id) {
        resetForm();
      }
      setFeedback({
        type: 'success',
        text: 'Lembrete excluído do Supabase.'
      });
      await carregarLembretes(false);
    } else {
      setFeedback({
        type: 'error',
        text: `Erro ao excluir lembrete: ${res.error}`
      });
    }
  };

  // =========================================================================
  // HANDLERS DAS AULAS DOS PERÍODOS
  // =========================================================================
  const resetAulaForm = (
    periodoAlvo = aulaForm.periodo,
    salaAlvo = aulaForm.sala,
    diaAlvo = aulaForm.dia_semana || diaListaFiltro,
    listaAtual = aulas
  ) => {
    const qtdNoPeriodo = listaAtual.filter(
      (a) =>
        (a.sala === '2' ? '2' : '1') === salaAlvo &&
        (a.dia_semana || 'segunda') === diaAlvo &&
        a.periodo === periodoAlvo
    ).length;
    setEditingAulaId(null);
    setAulaForm({
      sala: salaAlvo,
      dia_semana: diaAlvo,
      dias_semana: [diaAlvo],
      periodo: periodoAlvo,
      ordem: qtdNoPeriodo + 1,
      materia: 'portugues',
      disciplina: 'PORTUGUÊS',
      horario: periodoAlvo === 'tarde' ? '13:00 ÀS 13:50' : '7:00 ÀS 7:50',
      cor: 'pink',
      ativo: true
    });
  };

  const handleToggleDiaAulaForm = (diaKey) => {
    if (editingAulaId) {
      setAulaForm((prev) => ({
        ...prev,
        dia_semana: diaKey,
        dias_semana: [diaKey]
      }));
      setDiaListaFiltro(diaKey);
      return;
    }

    setAulaForm((prev) => {
      const current = Array.isArray(prev.dias_semana) && prev.dias_semana.length > 0
        ? prev.dias_semana
        : [prev.dia_semana || diaListaFiltro];
      const exists = current.includes(diaKey);
      let next;
      if (exists) {
        if (current.length === 1) return prev; // mantém ao menos 1 dia selecionado
        next = current.filter((d) => d !== diaKey);
      } else {
        next = DIAS_SEMANA_AULAS.map((d) => d.key).filter((k) => k === diaKey || current.includes(k));
      }
      const primaryDia = next[0] || diaKey;
      const qtdNoDia = aulas.filter(
        (a) =>
          (a.sala === '2' ? '2' : '1') === prev.sala &&
          (a.dia_semana || 'segunda') === primaryDia &&
          a.periodo === prev.periodo
      ).length;
      if (next.length === 1) {
        setDiaListaFiltro(primaryDia);
      }
      return {
        ...prev,
        dia_semana: primaryDia,
        dias_semana: next,
        ordem: qtdNoDia + 1
      };
    });
  };

  const handleToggleTodosDiasForm = () => {
    const todos = DIAS_SEMANA_AULAS.map((d) => d.key);
    const todosMarcados = todos.every((d) => (aulaForm.dias_semana || []).includes(d));
    if (todosMarcados) {
      setAulaForm((prev) => ({
        ...prev,
        dia_semana: diaListaFiltro,
        dias_semana: [diaListaFiltro]
      }));
    } else {
      setAulaForm((prev) => ({
        ...prev,
        dia_semana: 'segunda',
        dias_semana: todos
      }));
    }
  };

  const handleSelectDiaLista = (diaKey) => {
    setDiaListaFiltro(diaKey);
    if (!editingAulaId && (aulaForm.dias_semana || []).length <= 1) {
      const qtdNoDia = aulas.filter(
        (a) =>
          (a.sala === '2' ? '2' : '1') === aulaForm.sala &&
          (a.dia_semana || 'segunda') === diaKey &&
          a.periodo === aulaForm.periodo
      ).length;
      setAulaForm((prev) => ({
        ...prev,
        dia_semana: diaKey,
        dias_semana: [diaKey],
        ordem: qtdNoDia + 1
      }));
    }
  };

  const handleSelectMateria = (materiaItem) => {
    setAulaForm((prev) => ({
      ...prev,
      materia: materiaItem.key,
      disciplina: materiaItem.disciplinaPadrao,
      cor: materiaItem.corPadrao
    }));
  };

  const handleAulaSubmit = async (e) => {
    e.preventDefault();
    if (!aulaForm.disciplina.trim() || !aulaForm.horario.trim()) return;

    setAulaSaving(true);
    setFeedback(null);

    const diasSelecionados =
      Array.isArray(aulaForm.dias_semana) && aulaForm.dias_semana.length > 0
        ? aulaForm.dias_semana
        : [aulaForm.dia_semana || diaListaFiltro];

    let res;
    if (editingAulaId) {
      res = await updateAulaLocal(editingAulaId, {
        sala: aulaForm.sala,
        dia_semana: aulaForm.dia_semana || diaListaFiltro,
        periodo: aulaForm.periodo,
        ordem: Number(aulaForm.ordem) || 1,
        materia: aulaForm.materia,
        disciplina: aulaForm.disciplina.trim().toUpperCase(),
        horario: aulaForm.horario.trim().toUpperCase(),
        cor: aulaForm.cor,
        ativo: aulaForm.ativo
      });
    } else {
      res = await createAulaLocal({
        ...aulaForm,
        dia_semana: diasSelecionados[0],
        dias_semana: diasSelecionados,
        disciplina: aulaForm.disciplina.trim().toUpperCase(),
        horario: aulaForm.horario.trim().toUpperCase()
      });
    }

    setAulaSaving(false);

    if (res.success) {
      const periodoSalvo = aulaForm.periodo;
      const salaSalva = aulaForm.sala;
      const diaSalvo = editingAulaId
        ? aulaForm.dia_semana || diaListaFiltro
        : diasSelecionados[0];
      const diaInfo = getDiaSemanaAulaInfo(diaSalvo);
      setSalaListaFiltro(salaSalva);
      setDiaListaFiltro(diaSalvo);
      setPeriodoListaFiltro(periodoSalvo);
      setFeedback({
        type: 'success',
        text: editingAulaId
          ? 'Aula atualizada no banco local (SQLite) com sucesso!'
          : diasSelecionados.length > 1
            ? `Aula adicionada ao ${salaSalva === '2' ? '2º Ano' : '1º Ano'} em ${diasSelecionados.length} dias da semana (${periodoSalvo === 'tarde' ? 'Tarde' : 'Manhã'})!`
            : `Aula adicionada ao ${salaSalva === '2' ? '2º Ano' : '1º Ano'} — ${diaInfo.label} (${periodoSalvo === 'tarde' ? 'Tarde' : 'Manhã'})!`
      });
      const reloadRes = await fetchAulasLocal({ onlyActive: false });
      const novaLista = reloadRes.success ? reloadRes.data : aulas;
      if (reloadRes.success) {
        setAulas(novaLista);
        if (onAulasUpdated) {
          onAulasUpdated(novaLista.filter((item) => item.ativo !== false));
        }
      }
      resetAulaForm(periodoSalvo, salaSalva, diaSalvo, novaLista);
    } else {
      setFeedback({
        type: 'error',
        text: res.error || 'Não foi possível salvar a aula no banco SQLite local.'
      });
    }
  };

  const handleEditAula = (item) => {
    const salaItem = item.sala === '2' ? '2' : '1';
    const diaItem = item.dia_semana || 'segunda';
    const periodoItem = item.periodo || 'manha';
    setEditingAulaId(item.id);
    setSalaListaFiltro(salaItem);
    setDiaListaFiltro(diaItem);
    setPeriodoListaFiltro(periodoItem);
    setAulaForm({
      sala: salaItem,
      dia_semana: diaItem,
      dias_semana: [diaItem],
      periodo: periodoItem,
      ordem: item.ordem || 1,
      materia: item.materia || 'portugues',
      disciplina: item.disciplina || '',
      horario: item.horario || '',
      cor: item.cor || 'pink',
      ativo: item.ativo !== false
    });
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleAulaAtivo = async (item) => {
    setAulaBusyId(item.id);
    setFeedback(null);
    const novoStatus = !item.ativo;
    const res = await updateAulaLocal(item.id, { ativo: novoStatus });
    setAulaBusyId(null);

    if (res.success) {
      setFeedback({
        type: 'success',
        text: novoStatus
          ? `Aula "${item.disciplina}" ativada no painel.`
          : `Aula "${item.disciplina}" pausada.`
      });
      await carregarAulas(false);
    } else {
      setFeedback({
        type: 'error',
        text: `Erro ao alterar status da aula: ${res.error}`
      });
    }
  };

  const handleDeleteAula = async (item) => {
    const confirmed = window.confirm(`Deseja excluir a aula "${item.disciplina} (${item.horario})"?`);
    if (!confirmed) return;

    setAulaBusyId(item.id);
    setFeedback(null);
    const res = await deleteAulaLocal(item.id);
    setAulaBusyId(null);

    if (res.success) {
      if (editingAulaId === item.id) {
        resetAulaForm(aulaForm.periodo);
      }
      setFeedback({
        type: 'success',
        text: 'Aula excluída do banco local (SQLite).'
      });
      await carregarAulas(false);
    } else {
      setFeedback({
        type: 'error',
        text: `Erro ao excluir aula: ${res.error}`
      });
    }
  };

  const formatDateShort = (iso) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  };

  // =========================================================================
  // TELA 1: LOGIN / CADASTRO DO PROFESSOR
  // =========================================================================
  if (!authUser) {
    if (authMode === 'register') {
      return (
        <div className="portal-prof-page portal-auth-wrapper">
          <div className="portal-auth-card">
            <div className="portal-auth-head">
              <div className="portal-prof-icon-badge" style={{ background: '#0284C7' }}>
                <UserPlus size={26} />
              </div>
              <div>
                <h1 className="portal-prof-title">Cadastro de Professor</h1>
                <p className="portal-prof-subtitle">
                  Crie seu acesso pessoal para gerenciar os lembretes da sala.
                </p>
              </div>
            </div>

            {authError && (
              <div className="portal-feedback error portal-feedback-inline">
                <AlertCircle size={18} />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="portal-form">
              <div className="portal-field">
                <label htmlFor="cad-login">Login *</label>
                <input
                  id="cad-login"
                  type="text"
                  placeholder="Ex: prof.ana"
                  value={cadLogin}
                  onChange={(e) => setCadLogin(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  required
                />
              </div>

              <div className="portal-field">
                <label htmlFor="cad-nome">Nome de Exibição</label>
                <input
                  id="cad-nome"
                  type="text"
                  placeholder="Ex: Prof.ª Ana Paula"
                  value={cadNome}
                  onChange={(e) => setCadNome(e.target.value)}
                  maxLength={60}
                />
              </div>

              <div className="portal-field">
                <label htmlFor="cad-senha-inicial">Senha Inicial *</label>
                <div className="portal-password-input-wrap">
                  <input
                    id="cad-senha-inicial"
                    type={showCadSenhas ? 'text' : 'password'}
                    placeholder="Digite a senha inicial"
                    value={cadSenhaInicial}
                    onChange={(e) => setCadSenhaInicial(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="portal-password-toggle"
                    onClick={() => setShowCadSenhas((prev) => !prev)}
                    aria-label={showCadSenhas ? 'Ocultar senhas' : 'Mostrar senhas'}
                  >
                    {showCadSenhas ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="portal-field">
                <label htmlFor="cad-nova-senha">Nova Senha Pessoal * (mínimo 6 caracteres)</label>
                <input
                  id="cad-nova-senha"
                  type={showCadSenhas ? 'text' : 'password'}
                  placeholder="Crie sua nova senha"
                  value={cadNovaSenha}
                  onChange={(e) => setCadNovaSenha(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </div>

              <div className="portal-field">
                <label htmlFor="cad-confirmar-senha">Confirmar Nova Senha *</label>
                <input
                  id="cad-confirmar-senha"
                  type={showCadSenhas ? 'text' : 'password'}
                  placeholder="Repita a nova senha"
                  value={cadConfirmarSenha}
                  onChange={(e) => setCadConfirmarSenha(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
              </div>

              <button type="submit" className="portal-submit-btn" disabled={authLoading}>
                {authLoading ? (
                  <>
                    <Loader2 size={18} className="portal-spin" />
                    Cadastrando...
                  </>
                ) : (
                  <>
                    <UserPlus size={18} />
                    Concluir Cadastro
                  </>
                )}
              </button>

              <button
                type="button"
                className="portal-btn portal-btn-secondary portal-btn-full"
                onClick={() => {
                  setAuthError('');
                  setAuthMode('login');
                }}
              >
                <ArrowLeft size={18} />
                Voltar ao Login
              </button>
            </form>
          </div>
        </div>
      );
    }

    return (
      <div className="portal-prof-page portal-auth-wrapper">
        <div className="portal-auth-card">
          <div className="portal-auth-head">
            <div className="portal-prof-icon-badge">
              <Lock size={26} />
            </div>
            <div>
              <h1 className="portal-prof-title">Acesso dos Professores</h1>
              <p className="portal-prof-subtitle">
                Entre com seu login e senha para publicar lembretes da sala.
              </p>
            </div>
          </div>

          {authError && (
            <div className="portal-feedback error portal-feedback-inline">
              <AlertCircle size={18} />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="portal-form">
            <div className="portal-field">
              <label htmlFor="login-professor">Login do Professor *</label>
              <input
                id="login-professor"
                type="text"
                placeholder="Digite seu login"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                autoComplete="username"
                autoFocus
                required
              />
            </div>

            <div className="portal-field">
              <label htmlFor="senha-professor">Senha *</label>
              <div className="portal-password-input-wrap">
                <input
                  id="senha-professor"
                  type={showSenhaLogin ? 'text' : 'password'}
                  placeholder="Digite sua senha"
                  value={senhaInput}
                  onChange={(e) => setSenhaInput(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="portal-password-toggle"
                  onClick={() => setShowSenhaLogin((prev) => !prev)}
                  aria-label={showSenhaLogin ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showSenhaLogin ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="portal-submit-btn" disabled={authLoading}>
              {authLoading ? (
                <>
                  <Loader2 size={18} className="portal-spin" />
                  Verificando...
                </>
              ) : (
                <>
                  <Lock size={18} />
                  Entrar no Ambiente
                </>
              )}
            </button>

            <button
              type="button"
              className="portal-btn portal-btn-register portal-btn-full"
              onClick={() => {
                setAuthError('');
                setAuthMode('register');
              }}
            >
              <UserPlus size={18} />
              Cadastrar
            </button>

            <button
              type="button"
              className="portal-btn portal-btn-secondary portal-btn-full"
              onClick={onBackToPanel}
            >
              <ArrowLeft size={18} />
              Voltar ao Painel da TV
            </button>
          </form>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TELA 2: TROCA DE SENHA OBRIGATÓRIA (OU VOLUNTÁRIA)
  // =========================================================================
  const obrigatorioTrocar = Boolean(authUser.precisaTrocarSenha);
  if (obrigatorioTrocar || isChangingPassword) {
    return (
      <div className="portal-prof-page portal-auth-wrapper">
        <div className="portal-auth-card">
          <div className="portal-auth-head">
            <div className="portal-prof-icon-badge" style={{ background: '#0284C7' }}>
              <KeyRound size={26} />
            </div>
            <div>
              <h1 className="portal-prof-title">
                {obrigatorioTrocar ? 'Defina sua Nova Senha' : 'Alterar Senha'}
              </h1>
              <p className="portal-prof-subtitle">
                {obrigatorioTrocar
                  ? `Bem-vindo(a), ${authUser.login}! Por segurança, troque a senha padrão antes de continuar.`
                  : `Alterando a senha do acesso: ${authUser.login}`}
              </p>
            </div>
          </div>

          {passwordError && (
            <div className="portal-feedback error portal-feedback-inline">
              <AlertCircle size={18} />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handlePasswordChangeSubmit} className="portal-form">
            <div className="portal-field">
              <label htmlFor="prof-nome-exibicao">Seu Nome (aparecerá nos lembretes)</label>
              <input
                id="prof-nome-exibicao"
                type="text"
                placeholder="Ex: Prof.ª Ana Paula"
                value={nomeExibicao}
                onChange={(e) => setNomeExibicao(e.target.value)}
                maxLength={60}
              />
            </div>

            <div className="portal-field">
              <label htmlFor="prof-nova-senha">Nova Senha * (mínimo 6 caracteres)</label>
              <div className="portal-password-input-wrap">
                <input
                  id="prof-nova-senha"
                  type={showNovaSenha ? 'text' : 'password'}
                  placeholder="Digite sua nova senha pessoal"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="portal-password-toggle"
                  onClick={() => setShowNovaSenha((prev) => !prev)}
                  aria-label={showNovaSenha ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showNovaSenha ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="portal-field">
              <label htmlFor="prof-confirmar-senha">Confirmar Nova Senha *</label>
              <input
                id="prof-confirmar-senha"
                type={showNovaSenha ? 'text' : 'password'}
                placeholder="Repita a nova senha"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </div>

            <button type="submit" className="portal-submit-btn" disabled={passwordLoading}>
              {passwordLoading ? (
                <>
                  <Loader2 size={18} className="portal-spin" />
                  Salvando nova senha...
                </>
              ) : (
                <>
                  <Save size={18} />
                  Salvar Nova Senha e Continuar
                </>
              )}
            </button>

            <div className="portal-auth-footer-row">
              {!obrigatorioTrocar && (
                <button
                  type="button"
                  className="portal-btn portal-btn-secondary"
                  onClick={() => setIsChangingPassword(false)}
                >
                  Cancelar
                </button>
              )}
              <button
                type="button"
                className="portal-btn portal-btn-secondary"
                onClick={handleLogout}
              >
                <LogOut size={16} />
                Sair
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TELA 3: AMBIENTE DE GERENCIAMENTO (LEMBRETES E AULAS DOS PERÍODOS)
  // =========================================================================
  const ativosCount = lembretes.filter((l) => l.ativo).length;
  const aulasDaSala = aulas.filter((a) => (a.sala === '2' ? '2' : '1') === salaListaFiltro);
  const aulasDoDia = aulasDaSala.filter((a) => (a.dia_semana || 'segunda') === diaListaFiltro);
  const aulasManhaCount = aulasDoDia.filter((a) => a.periodo === 'manha').length;
  const aulasTardeCount = aulasDoDia.filter((a) => a.periodo === 'tarde').length;
  const aulasFiltradas = aulasDoDia.filter((a) => a.periodo === periodoListaFiltro);
  const diaListaInfo = getDiaSemanaAulaInfo(diaListaFiltro);
  const todosDiasSelecionados = DIAS_SEMANA_AULAS.every((d) =>
    (aulaForm.dias_semana || []).includes(d.key)
  );
  const materiaPreview = getMateriaInfo(aulaForm.materia || aulaForm.disciplina);

  return (
    <div className="portal-prof-page">
      <header className="portal-prof-header">
        <div className="portal-prof-brand">
          <div className="portal-prof-icon-badge">
            <NotebookPen size={26} />
          </div>
          <div>
            <h1 className="portal-prof-title">Ambiente dos Professores</h1>
            <p className="portal-prof-subtitle">
              Gerencie os lembretes da sala e as aulas dos períodos (Manhã e Tarde) exibidos no painel.
            </p>
          </div>
        </div>

        <div className="portal-prof-header-actions">
          <span className="portal-user-pill" title={`Logado como ${authUser.login}`}>
            <User size={15} />
            {authUser.nome || authUser.login}
          </span>
          <button
            type="button"
            className="portal-btn portal-btn-secondary"
            onClick={openChangePassword}
          >
            <KeyRound size={16} />
            Alterar Senha
          </button>
          <button
            type="button"
            className="portal-btn portal-btn-secondary"
            onClick={() => (activeTab === 'aulas' ? carregarAulas(true) : carregarLembretes(true))}
            disabled={activeTab === 'aulas' ? aulasLoading : loading}
          >
            <RefreshCw size={16} className={(activeTab === 'aulas' ? aulasLoading : loading) ? 'portal-spin' : ''} />
            Atualizar
          </button>
          <button
            type="button"
            className="portal-btn portal-btn-secondary"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            Sair
          </button>
          <button
            type="button"
            className="portal-btn portal-btn-primary"
            onClick={onBackToPanel}
          >
            <ArrowLeft size={16} />
            Voltar ao Painel
          </button>
        </div>
      </header>

      {/* Navegação entre Lembretes e Aulas dos Períodos */}
      <nav className="portal-tabs-bar" aria-label="Seções do Ambiente dos Professores">
        <button
          type="button"
          className={`portal-tab-btn ${activeTab === 'lembretes' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('lembretes');
            setFeedback(null);
          }}
        >
          <NotebookPen size={18} />
          Lembretes da Sala ({lembretes.length})
        </button>
        <button
          type="button"
          className={`portal-tab-btn ${activeTab === 'aulas' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('aulas');
            setFeedback(null);
          }}
        >
          <BookOpen size={18} />
          Aulas dos Períodos ({aulas.length})
        </button>
      </nav>

      {feedback && (
        <div className={`portal-feedback ${feedback.type}`}>
          {feedback.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <span>{feedback.text}</span>
          <button
            type="button"
            className="portal-feedback-close"
            onClick={() => setFeedback(null)}
            aria-label="Fechar aviso"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {activeTab === 'lembretes' ? (
      <div className="portal-prof-grid">
        {/* Coluna esquerda: Formulário + Pré-visualização */}
        <section className="portal-card">
          <div className="portal-card-head">
            <h2>{editingId ? 'Editar Lembrete' : 'Novo Lembrete para a Sala'}</h2>
            {editingId && (
              <button type="button" className="portal-link-btn" onClick={resetForm}>
                Cancelar edição
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="portal-form">
            <div className="portal-field">
              <label htmlFor="prof-titulo">Título do Lembrete *</label>
              <input
                id="prof-titulo"
                type="text"
                placeholder="Ex: Trazer caderno de Artes"
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                maxLength={100}
                required
              />
            </div>

            <div className="portal-field">
              <label htmlFor="prof-mensagem">Mensagem para a Sala *</label>
              <textarea
                id="prof-mensagem"
                placeholder="Ex: Pegar os materiais ao chegar e guardar a garrafinha na mesa."
                value={form.mensagem}
                onChange={(e) => setForm({ ...form, mensagem: e.target.value })}
                rows={4}
                maxLength={350}
                required
              />
            </div>

            <div className="portal-field-row">
              <div className="portal-field">
                <label htmlFor="prof-nome">Professor(a) (opcional)</label>
                <input
                  id="prof-nome"
                  type="text"
                  placeholder="Ex: Prof.ª Ana"
                  value={form.professor}
                  onChange={(e) => setForm({ ...form, professor: e.target.value })}
                  maxLength={60}
                />
              </div>

              <div className="portal-field">
                <label htmlFor="prof-sala">Sala / Turma</label>
                <select
                  id="prof-sala"
                  value={form.sala}
                  onChange={(e) => setForm({ ...form, sala: e.target.value })}
                  className="portal-select"
                >
                  <option value="">Todas as salas (1º e 2º Ano)</option>
                  <option value="1º Ano">Somente 1º Ano</option>
                  <option value="2º Ano">Somente 2º Ano</option>
                </select>
              </div>
            </div>

            <div className="portal-field">
              <label>Cor de Destaque</label>
              <div className="portal-colors-row">
                {CORES_PRESET.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.nome}
                    className={`portal-color-dot ${form.cor === preset.hex ? 'selected' : ''}`}
                    style={{ backgroundColor: preset.hex }}
                    onClick={() => setForm({ ...form, cor: preset.hex })}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Escolher cor personalizada"
                  value={form.cor}
                  onChange={(e) => setForm({ ...form, cor: e.target.value })}
                  className="portal-color-picker"
                />
              </div>
            </div>

            <label className="portal-checkbox-row">
              <input
                type="checkbox"
                checked={form.ativo}
                onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
              />
              <span>Exibir imediatamente no painel da sala (Ativo)</span>
            </label>

            <button type="submit" className="portal-submit-btn" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={18} className="portal-spin" />
                  Salvando no Supabase...
                </>
              ) : editingId ? (
                <>
                  <Save size={18} />
                  Salvar Alterações
                </>
              ) : (
                <>
                  <Plus size={18} />
                  Publicar Lembrete
                </>
              )}
            </button>
          </form>

          {/* Pré-visualização de como aparecerá na TV */}
          <div className="portal-preview-section">
            <span className="portal-preview-label">Pré-visualização no Painel da TV</span>
            <div
              className="portal-preview-card"
              style={{ borderLeft: `6px solid ${form.cor}` }}
            >
              <div className="portal-preview-title" style={{ color: form.cor }}>
                {form.titulo.trim() || 'TÍTULO DO LEMBRETE'}
              </div>
              <div className="portal-preview-msg">
                {form.mensagem.trim() || 'A mensagem digitada aparecerá aqui no bloco AVISO / LEMBRETE.'}
              </div>
              {(form.professor.trim() || form.sala.trim()) && (
                <div className="portal-preview-meta">
                  {[form.sala.trim(), form.professor.trim()].filter(Boolean).join(' • ')}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Coluna direita: Lista de Lembretes no Supabase */}
        <section className="portal-card">
          <div className="portal-card-head">
            <h2>Lembretes Cadastrados ({lembretes.length})</h2>
            <span className="portal-active-pill">{ativosCount} ativos no painel</span>
          </div>

          {loading ? (
            <div className="portal-empty-state">
              <Loader2 size={32} className="portal-spin" />
              <p>Carregando lembretes do Supabase...</p>
            </div>
          ) : lembretes.length === 0 ? (
            <div className="portal-empty-state">
              <NotebookPen size={36} />
              <p>Nenhum lembrete cadastrado ainda.</p>
              <span>Use o formulário ao lado para publicar o primeiro lembrete da sala.</span>
            </div>
          ) : (
            <div className="portal-list">
              {lembretes.map((item) => {
                const isBusy = busyId === item.id;
                return (
                  <article
                    key={item.id}
                    className={`portal-item ${!item.ativo ? 'inactive' : ''}`}
                    style={{ borderLeft: `6px solid ${item.cor || '#0284C7'}` }}
                  >
                    <div className="portal-item-content">
                      <div className="portal-item-top">
                        <h3>{item.titulo}</h3>
                        <span className={`portal-status-badge ${item.ativo ? 'on' : 'off'}`}>
                          {item.ativo ? 'Ativo' : 'Pausado'}
                        </span>
                      </div>
                      <p className="portal-item-msg">{item.mensagem}</p>
                      <div className="portal-item-meta">
                        {item.sala && <span>🏫 {item.sala}</span>}
                        {item.professor && <span>👩‍🏫 {item.professor}</span>}
                        {item.created_at && <span>🕒 {formatDateShort(item.created_at)}</span>}
                      </div>
                    </div>

                    <div className="portal-item-actions">
                      <button
                        type="button"
                        className="portal-icon-btn"
                        title={item.ativo ? 'Pausar no painel' : 'Ativar no painel'}
                        onClick={() => handleToggleAtivo(item)}
                        disabled={isBusy}
                      >
                        {item.ativo ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                      <button
                        type="button"
                        className="portal-icon-btn"
                        title="Editar lembrete"
                        onClick={() => handleEdit(item)}
                        disabled={isBusy}
                      >
                        <Edit3 size={17} />
                      </button>
                      <button
                        type="button"
                        className="portal-icon-btn danger"
                        title="Excluir lembrete"
                        onClick={() => handleDelete(item)}
                        disabled={isBusy}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
      ) : (
      /* ===================================================================
         ABA 2: AULAS DOS PERÍODOS (MANHÃ E TARDE - FUNDAMENTAL 1)
         =================================================================== */
      <div className="portal-prof-grid">
        {/* Formulário + Pré-visualização da Aula */}
        <section className="portal-card">
          <div className="portal-card-head">
            <h2>{editingAulaId ? 'Editar Aula' : 'Inserir Aula do Período'}</h2>
            {editingAulaId && (
              <button
                type="button"
                className="portal-link-btn"
                onClick={() => resetAulaForm(aulaForm.periodo)}
              >
                Cancelar edição
              </button>
            )}
          </div>

          <form onSubmit={handleAulaSubmit} className="portal-form">
            <div className="portal-field">
              <label>Sala *</label>
              <div className="portal-periodo-toggle">
                <button
                  type="button"
                  className={`portal-periodo-btn ${aulaForm.sala === '1' ? 'active-sala' : ''}`}
                  onClick={() => {
                    setAulaForm((prev) => ({ ...prev, sala: '1' }));
                    setSalaListaFiltro('1');
                  }}
                >
                  🏫 1º Ano
                </button>
                <button
                  type="button"
                  className={`portal-periodo-btn ${aulaForm.sala === '2' ? 'active-sala' : ''}`}
                  onClick={() => {
                    setAulaForm((prev) => ({ ...prev, sala: '2' }));
                    setSalaListaFiltro('2');
                  }}
                >
                  🏫 2º Ano
                </button>
              </div>
            </div>

            <div className="portal-field">
              <div className="portal-field-label-row">
                <label>
                  <Calendar size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                  {editingAulaId ? 'Dia da Semana *' : 'Dia(s) da Semana *'}
                </label>
                {!editingAulaId && (
                  <button
                    type="button"
                    className="portal-link-btn portal-link-btn-sm"
                    onClick={handleToggleTodosDiasForm}
                  >
                    {todosDiasSelecionados ? 'Usar só este dia' : 'Selecionar Seg a Sex'}
                  </button>
                )}
              </div>
              <div className="portal-dias-grid">
                {DIAS_SEMANA_AULAS.map((dia) => {
                  const isSelected = editingAulaId
                    ? aulaForm.dia_semana === dia.key
                    : (aulaForm.dias_semana || []).includes(dia.key);
                  return (
                    <button
                      key={dia.key}
                      type="button"
                      title={dia.label}
                      className={`portal-dia-btn ${isSelected ? 'active' : ''}`}
                      onClick={() => handleToggleDiaAulaForm(dia.key)}
                    >
                      {dia.curto}
                    </button>
                  );
                })}
              </div>
              {!editingAulaId && (
                <span className="portal-field-hint">
                  Você pode marcar um dia específico ou vários dias para lançar a mesma aula de uma vez.
                </span>
              )}
            </div>

            <div className="portal-field">
              <label>Período *</label>
              <div className="portal-periodo-toggle">
                <button
                  type="button"
                  className={`portal-periodo-btn ${aulaForm.periodo === 'manha' ? 'active' : ''}`}
                  onClick={() => {
                    setAulaForm((prev) => ({
                      ...prev,
                      periodo: 'manha',
                      horario: prev.horario === '13:00 ÀS 13:50' ? '7:00 ÀS 7:50' : prev.horario
                    }));
                    setPeriodoListaFiltro('manha');
                  }}
                >
                  <Sun size={16} /> Manhã
                </button>
                <button
                  type="button"
                  className={`portal-periodo-btn ${aulaForm.periodo === 'tarde' ? 'active' : ''}`}
                  onClick={() => {
                    setAulaForm((prev) => ({
                      ...prev,
                      periodo: 'tarde',
                      horario: prev.horario === '7:00 ÀS 7:50' ? '13:00 ÀS 13:50' : prev.horario
                    }));
                    setPeriodoListaFiltro('tarde');
                  }}
                >
                  <Sunset size={16} /> Tarde
                </button>
              </div>
            </div>

            <div className="portal-field">
              <label>Matéria (Ensino Fundamental 1) *</label>
              <div className="portal-materias-grid">
                {MATERIAS_FUNDAMENTAL_1.map((mat) => (
                  <button
                    key={mat.key}
                    type="button"
                    className={`portal-materia-tile ${aulaForm.materia === mat.key ? 'selected' : ''}`}
                    onClick={() => handleSelectMateria(mat)}
                  >
                    <img src={mat.imagem} alt={mat.label} className="portal-materia-thumb" />
                    <span>{mat.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="portal-field">
              <label htmlFor="aula-disciplina">Nome exibido no Card *</label>
              <input
                id="aula-disciplina"
                type="text"
                placeholder="Ex: PORTUGUÊS, HISTÓRIA, ARTES"
                value={aulaForm.disciplina}
                onChange={(e) => setAulaForm({ ...aulaForm, disciplina: e.target.value })}
                maxLength={40}
                required
              />
            </div>

            <div className="portal-field-row">
              <div className="portal-field">
                <label htmlFor="aula-horario">Horário *</label>
                <input
                  id="aula-horario"
                  type="text"
                  placeholder="Ex: 7:00 ÀS 7:50"
                  value={aulaForm.horario}
                  onChange={(e) => setAulaForm({ ...aulaForm, horario: e.target.value })}
                  maxLength={30}
                  required
                />
              </div>

              <div className="portal-field">
                <label htmlFor="aula-ordem">Ordem no Painel</label>
                <input
                  id="aula-ordem"
                  type="number"
                  min={1}
                  max={10}
                  value={aulaForm.ordem}
                  onChange={(e) => setAulaForm({ ...aulaForm, ordem: Number(e.target.value) || 1 })}
                />
              </div>
            </div>

            <div className="portal-field">
              <label>Cor do Card</label>
              <div className="portal-colors-row">
                {CORES_CARD_AULA.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    title={c.label}
                    className={`portal-color-dot ${aulaForm.cor === c.key ? 'selected' : ''}`}
                    style={{ backgroundColor: c.hex, borderColor: aulaForm.cor === c.key ? '#0F172A' : '#CBD5E1' }}
                    onClick={() => setAulaForm({ ...aulaForm, cor: c.key })}
                  />
                ))}
              </div>
            </div>

            <label className="portal-checkbox-row">
              <input
                type="checkbox"
                checked={aulaForm.ativo}
                onChange={(e) => setAulaForm({ ...aulaForm, ativo: e.target.checked })}
              />
              <span>Exibir esta aula no painel da sala (Ativa)</span>
            </label>

            <button type="submit" className="portal-submit-btn" disabled={aulaSaving}>
              {aulaSaving ? (
                <>
                  <Loader2 size={18} className="portal-spin" />
                  Salvando no banco local...
                </>
              ) : editingAulaId ? (
                <>
                  <Save size={18} />
                  Salvar Alterações
                </>
              ) : (
                <>
                  <Plus size={18} />
                  Adicionar Aula
                </>
              )}
            </button>
          </form>

          {/* Pré-visualização do Card da Aula na TV */}
          <div className="portal-preview-section">
            <span className="portal-preview-label">Pré-visualização do Card na TV</span>
            <div
              className="portal-aula-preview-card"
              style={{ backgroundColor: getCorCardHex(aulaForm.cor) }}
            >
              <img
                src={materiaPreview.imagem}
                alt={materiaPreview.label}
                className="portal-aula-preview-img"
              />
              <div className="portal-aula-preview-text">
                {`${aulaForm.disciplina.trim() || 'DISCIPLINA'} ${aulaForm.horario.trim() || '7:00 ÀS 7:50'}`}
              </div>
            </div>
          </div>
        </section>

        {/* Lista de Aulas Cadastradas por Sala, Dia da Semana e Período */}
        <section className="portal-card">
          <div className="portal-card-head" style={{ flexWrap: 'wrap' }}>
            <h2>Aulas — {salaListaFiltro === '2' ? '2º Ano' : '1º Ano'}</h2>
            <div className="portal-periodo-filter">
              <button
                type="button"
                className={`portal-filter-pill ${salaListaFiltro === '1' ? 'active' : ''}`}
                onClick={() => setSalaListaFiltro('1')}
              >
                🏫 1º Ano
              </button>
              <button
                type="button"
                className={`portal-filter-pill ${salaListaFiltro === '2' ? 'active' : ''}`}
                onClick={() => setSalaListaFiltro('2')}
              >
                🏫 2º Ano
              </button>
            </div>
          </div>

          <div className="portal-dias-filter" role="tablist" aria-label="Filtrar aulas por dia da semana">
            {DIAS_SEMANA_AULAS.map((dia) => {
              const countDia = aulasDaSala.filter((a) => (a.dia_semana || 'segunda') === dia.key).length;
              return (
                <button
                  key={dia.key}
                  type="button"
                  role="tab"
                  aria-selected={diaListaFiltro === dia.key}
                  className={`portal-dia-tab ${diaListaFiltro === dia.key ? 'active' : ''}`}
                  onClick={() => handleSelectDiaLista(dia.key)}
                >
                  <span>{dia.curto}</span>
                  <span className="portal-dia-tab-count">{countDia}</span>
                </button>
              );
            })}
          </div>

          <div className="portal-periodo-filter" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={`portal-filter-pill ${periodoListaFiltro === 'manha' ? 'active' : ''}`}
              onClick={() => setPeriodoListaFiltro('manha')}
            >
              ☀️ Manhã ({aulasManhaCount})
            </button>
            <button
              type="button"
              className={`portal-filter-pill ${periodoListaFiltro === 'tarde' ? 'active' : ''}`}
              onClick={() => setPeriodoListaFiltro('tarde')}
            >
              🌤️ Tarde ({aulasTardeCount})
            </button>
          </div>

          {aulasLoading ? (
            <div className="portal-empty-state">
              <Loader2 size={32} className="portal-spin" />
              <p>Carregando aulas do banco local...</p>
            </div>
          ) : aulasFiltradas.length === 0 ? (
            <div className="portal-empty-state">
              <BookOpen size={36} />
              <p>
                Nenhuma aula cadastrada para {diaListaInfo.label} ({periodoListaFiltro === 'tarde' ? 'Tarde' : 'Manhã'}).
              </p>
              <span>Use o formulário ao lado para adicionar as aulas deste dia e período.</span>
            </div>
          ) : (
            <div className="portal-list">
              {aulasFiltradas.map((item) => {
                const isBusy = aulaBusyId === item.id;
                const matInfo = getMateriaInfo(item.materia || item.disciplina);
                return (
                  <article
                    key={item.id}
                    className={`portal-item portal-aula-item ${!item.ativo ? 'inactive' : ''}`}
                    style={{ backgroundColor: getCorCardHex(item.cor) }}
                  >
                    <img
                      src={matInfo.imagem}
                      alt={matInfo.label}
                      className="portal-aula-item-img"
                    />
                    <div className="portal-item-content">
                      <div className="portal-item-top">
                        <h3>{item.disciplina}</h3>
                        <span className={`portal-status-badge ${item.ativo ? 'on' : 'off'}`}>
                          {item.ativo ? 'Ativa' : 'Pausada'}
                        </span>
                      </div>
                      <p className="portal-item-msg" style={{ fontWeight: 800, marginBottom: 2 }}>
                        🕒 {item.horario}
                      </p>
                      <div className="portal-item-meta">
                        <span>Ordem: {item.ordem}º</span>
                        <span>Matéria: {matInfo.label}</span>
                      </div>
                    </div>

                    <div className="portal-item-actions">
                      <button
                        type="button"
                        className="portal-icon-btn"
                        title={item.ativo ? 'Pausar no painel' : 'Ativar no painel'}
                        onClick={() => handleToggleAulaAtivo(item)}
                        disabled={isBusy}
                      >
                        {item.ativo ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                      <button
                        type="button"
                        className="portal-icon-btn"
                        title="Editar aula"
                        onClick={() => handleEditAula(item)}
                        disabled={isBusy}
                      >
                        <Edit3 size={17} />
                      </button>
                      <button
                        type="button"
                        className="portal-icon-btn danger"
                        title="Excluir aula"
                        onClick={() => handleDeleteAula(item)}
                        disabled={isBusy}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
      )}
    </div>
  );
}
