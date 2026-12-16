const SUPABASE_URL = 'https://ttnlrezqwaebooltxlnl.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_cyf4sZk8JJzwbsLqhuVLpA_KDOmxopI';
const supabaseClient = (window.supabase && window.supabase.createClient)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
window.supabaseClient = supabaseClient;

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// ================= UTILITÁRIOS DE DATA, SEGURANÇA E FORMATAÇÃO =================
function obterDataHojeISO() {
  const d = new Date();
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function parseDataISOLocal(isoStr) {
  if (!isoStr || typeof isoStr !== 'string' || !isoStr.includes('-')) {
    const hoje = new Date();
    return new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  }
  const [ano, mes, dia] = isoStr.slice(0, 10).split('-').map(Number);
  if (!ano || !mes || !dia) {
    const hoje = new Date();
    return new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  }
  return new Date(ano, mes - 1, dia);
}

function formatarDataBR(isoStr) {
  if (!isoStr || !isoStr.includes('-')) return isoStr || '--';
  const [ano, mes, dia] = isoStr.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

function deslocarDataISO(isoStr, diasDelta) {
  const base = isoStr && isoStr.includes('-') ? isoStr : obterDataHojeISO();
  const [ano, mes, dia] = base.slice(0, 10).split('-').map(Number);
  const dt = new Date(ano, mes - 1, dia + diasDelta);
  const a = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${a}-${m}-${d}`;
}

function normalizarAlturaCm(valor) {
  const n = parseFloat(String(valor ?? '').replace(',', '.'));
  if (!isFinite(n) || n <= 0) return 0;
  // Converte altura digitada em metros (ex: 1.75) para centímetros (175)
  if (n < 3) return Number((n * 100).toFixed(1));
  return Number(n.toFixed(1));
}

function formatarDelta(v1, v2, unidade, casas = 1) {
  const n1 = Number(v1);
  const n2 = Number(v2);
  if (!isFinite(n1) || !isFinite(n2) || n1 <= 0 || n2 <= 0) return '--';
  let diff = Number((n2 - n1).toFixed(casas));
  if (Object.is(diff, -0) || diff === 0) diff = 0;
  const sinal = diff > 0 ? '+' : '';
  return `${sinal}${diff.toFixed(casas)}${unidade ? ' ' + unidade : ''}`;
}

function gerarIdRegistro(prefixo = 'reg') {
  return `${prefixo}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function setTextSafe(id, texto) {
  const el = document.getElementById(id);
  if (el) el.textContent = texto;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function aplicarMascaraTelefone(input) {
  if (!input) return;
  let v = input.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 6) {
    input.value = `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
  } else if (v.length > 2) {
    input.value = `(${v.slice(0, 2)}) ${v.slice(2)}`;
  } else if (v.length > 0) {
    input.value = `(${v}`;
  }
}
window.aplicarMascaraTelefone = aplicarMascaraTelefone;

// ================= TEMA CLARO / ESCURO & MENU MOBILE =================
function aplicarTemaSalvo() {
  const tema = localStorage.getItem('v3_theme') || 'dark';
  const isLight = tema === 'light';
  document.body.classList.toggle('light-theme', isLight);
  const btnLogin = document.getElementById('btn-tema-login');
  const btnTopbar = document.getElementById('btn-tema-topbar');
  if (btnLogin) btnLogin.textContent = isLight ? '🌙 Tema Escuro' : '☀️ Tema Claro';
  if (btnTopbar) btnTopbar.textContent = isLight ? '🌙 Escuro' : '☀️ Claro';
}

function alternarTema() {
  const isLightNow = document.body.classList.toggle('light-theme');
  localStorage.setItem('v3_theme', isLightNow ? 'light' : 'dark');
  aplicarTemaSalvo();
  if (activeStudentId) atualizarTudo();
}

function toggleMenuMobile() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('mobile-overlay');
  if (!sidebar) return;
  const aberto = sidebar.classList.toggle('open');
  if (overlay) overlay.classList.toggle('active', aberto);
}

function fecharMenuMobile() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('mobile-overlay');
  if (sidebar) sidebar.classList.remove('open');
  if (overlay) overlay.classList.remove('active');
}

function limparCamposLogin() {
  const emailEl = document.getElementById('login-email');
  const senhaEl = document.getElementById('login-senha');
  if (emailEl) emailEl.value = '';
  if (senhaEl) senhaEl.value = '';
}

// ================= CAPTURA DE MÍDIA (CÂMERA & GALERIA) =================
function sincronizarFotoInput(camInput, targetInputId, statusId) {
  const target = document.getElementById(targetInputId);
  if (target && camInput.files && camInput.files.length > 0) {
    const dt = new DataTransfer();
    dt.items.add(camInput.files[0]);
    target.files = dt.files;
  }
  marcarFotoSelecionada(camInput, statusId);
}

function marcarFotoSelecionada(inputEl, statusId) {
  const badge = document.getElementById(statusId);
  if (!badge) return;
  if (inputEl && inputEl.files && inputEl.files.length > 0) {
    badge.classList.add('visible');
  } else {
    badge.classList.remove('visible');
  }
}

function limparStatusFoto(statusId) {
  const badge = document.getElementById(statusId);
  if (badge) badge.classList.remove('visible');
}

// ================= BASE ZERADA PARA NOVOS USUÁRIOS =================
function criarAlunoBase(nome, email, pesoInicial = null, metaPeso = '', telefone = '') {
  const hoje = obterDataHojeISO();
  const avaliacoesIniciais = (pesoInicial && Number(pesoInicial) > 0)
    ? [{
        id: gerarIdRegistro('av'),
        data: hoje,
        origem: 'casa',
        peso: Number(pesoInicial),
        bf: 0,
        cintura: 0,
        quadril: 0,
        braco: 0,
        fotos: {}
      }]
    : [];
  return {
    xp: 0,
    updatedAt: new Date().toISOString(),
    perfil: {
      nome: nome || 'Atleta V3',
      email: email || '',
      telefone: telefone || '',
      foto: '',
      sexo: 'masculino',
      idade: '',
      altura: '',
      metaPeso: metaPeso || '',
      metaAgua: 2500,
      metaProt: 150,
      metaCal: 2200,
      eventoNome: 'Projeto Evolução 360',
      eventoData: '2026-12-31',
      objetivos: '',
      lesoes: '',
      restricoes: '',
      rotina: ''
    },
    avaliacoes: avaliacoesIniciais,
    galeria: [],
    treinos: [],
    historicoTreinos: [],
    corridas: [],
    refeicoes: [],
    aguaHoje: 0,
    aguaDataRef: hoje,
    aguaPorData: {},
    calendario: [],
    diagnosticoIA: null
  };
}

let currentUser = null;
let currentProfile = null;
let listaPerfisAutorizados = [];
let activeStudentId = null;
let db = criarAlunoBase('Carregando...', '');
let fotosTempAvaliacao = {};
let pdfTempAvaliacao = null;
let chartPeso = null, chartComp = null, chartHidratacao = null, chartCorrida = null, chartAnBF = null, chartAnVol = null;
let timerInterval = null, segundosTreino = 0;
let syncTimeout = null;
let pendingSyncStudentId = null;
let pendingSyncSnapshot = null;

// Estado de Navegação por Data e Relatórios
let dataRotinaSelecionada = obterDataHojeISO();
let periodoRelatorioAtual = 'semanal';

// Estado do Visualizador 360°
let indice360Atual = 0;
let autoGiro360Interval = null;
let arrastando360 = false;
let inicioArrastoX = 0;

// Estado do Módulo de IA
let abaVisaoDiagnosticoIA = 'aluno';
let carregandoDiagnosticoIA = false;
let carregandoChatIA = false;
let chatHistoricoIA = [];

function limparCachesLocais(studentIdEspecifico = null) {
  if (studentIdEspecifico) {
    localStorage.removeItem('v3_cache_' + studentIdEspecifico);
    localStorage.removeItem('v3_dirty_' + studentIdEspecifico);
    return;
  }
  Object.keys(localStorage).forEach((chave) => {
    if (
      chave.startsWith('v3_cache_') ||
      chave.startsWith('v3_dirty_') ||
      chave === 'v3_enterprise_db'
    ) {
      localStorage.removeItem(chave);
    }
  });
}

function isPerfilAdmin() {
  return currentProfile && currentProfile.role === 'admin';
}

function isPerfilTreinador() {
  return currentProfile && currentProfile.role === 'trainer';
}

function isPerfilGestor() {
  return isPerfilAdmin() || isPerfilTreinador();
}

function mostrarFeedbackAuth(msg, isError = true) {
  let el = document.getElementById('auth-feedback');
  if (!el) {
    const form = document.getElementById('form-login');
    if (form) {
      el = document.createElement('div');
      el.id = 'auth-feedback';
      el.style.marginTop = '12px';
      el.style.fontSize = '13px';
      el.style.textAlign = 'center';
      form.appendChild(el);
    }
  }
  if (!el) return;
  el.style.color = isError ? '#ef4444' : '#10b981';
  el.textContent = msg;
}

// ================= NAVEGAÇÃO POR DATA (DASHBOARD & ALIMENTAÇÃO) =================
function sincronizarInputsDataRotina() {
  const hoje = obterDataHojeISO();
  if (!dataRotinaSelecionada) dataRotinaSelecionada = hoje;
  const ehHoje = dataRotinaSelecionada === hoje;
  const dataBR = formatarDataBR(dataRotinaSelecionada);

  const inpDash = document.getElementById('rotina-data-selecionada');
  const inpAlim = document.getElementById('alim-data-selecionada');
  if (inpDash) inpDash.value = dataRotinaSelecionada;
  if (inpAlim) inpAlim.value = dataRotinaSelecionada;

  const lblDash = document.getElementById('rotina-data-label');
  const lblAlim = document.getElementById('alim-data-label');
  if (lblDash) lblDash.textContent = ehHoje ? '📅 Rotina de Hoje' : `📅 Rotina de ${dataBR}`;
  if (lblAlim) lblAlim.textContent = ehHoje ? '🥗 Diário Alimentar de Hoje' : `🥗 Diário Alimentar de ${dataBR}`;
}

function selecionarDataRotina(novaData) {
  dataRotinaSelecionada = novaData || obterDataHojeISO();
  sincronizarInputsDataRotina();
  atualizarTudo();
}

function navegarDataRotina(deltaDias) {
  const proxima = deslocarDataISO(dataRotinaSelecionada, deltaDias);
  selecionarDataRotina(proxima);
}

function irParaHojeRotina() {
  selecionarDataRotina(obterDataHojeISO());
}

function obterAguaNaData(dataISO) {
  const d = dataISO || dataRotinaSelecionada || obterDataHojeISO();
  if (db.aguaPorData && typeof db.aguaPorData[d] === 'number' && isFinite(db.aguaPorData[d])) {
    return Math.max(0, db.aguaPorData[d]);
  }
  if (
    d === obterDataHojeISO() &&
    db.aguaDataRef === d &&
    typeof db.aguaHoje === 'number' &&
    isFinite(db.aguaHoje)
  ) {
    return Math.max(0, db.aguaHoje);
  }
  return 0;
}

// ================= AUTENTICAÇÃO SUPABASE (GOOGLE OAUTH + 3 NÍVEIS) =================
async function fazerLoginGoogle() {
  try {
    if (!supabaseClient) {
      throw new Error('Conexão com Supabase não carregou. Atualize a página.');
    }
    mostrarFeedbackAuth('Redirecionando para o login seguro do Google...', false);
    const { error } = await supabaseClient.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + window.location.pathname
      }
    });
    if (error) {
      mostrarFeedbackAuth('Erro ao conectar com Google: ' + error.message);
    }
  } catch (err) {
    mostrarFeedbackAuth('Falha no login Google: ' + (err && err.message ? err.message : err));
  }
}
window.fazerLoginGoogle = fazerLoginGoogle;

async function verificarSessao() {
  try {
    aplicarTemaSalvo();
    limparCamposLogin();
    setTimeout(limparCamposLogin, 250);
    inicializarEventosArrasto360();
    inicializarListenersAvaliacao();
    sincronizarInputsDataRotina();
    if (!supabaseClient) return;

    const { data: { session }, error: sessionErr } = await supabaseClient.auth.getSession();
    if (sessionErr || !session || !session.user) {
      const authScreen = document.getElementById('auth-screen');
      const appScreen = document.getElementById('app-screen');
      if (authScreen) authScreen.style.display = 'flex';
      if (appScreen) appScreen.style.display = 'none';
      return;
    }

    currentUser = session.user;
    let { data: profile, error } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', currentUser.id)
      .maybeSingle();

    if (!profile && !error) {
      const nomeGoogle = currentUser.user_metadata?.full_name || currentUser.user_metadata?.name || currentUser.email.split('@')[0];
      const { data: novoPerfil, error: insertErr } = await supabaseClient
        .from('profiles')
        .insert({
          id: currentUser.id,
          email: currentUser.email,
          full_name: nomeGoogle,
          role: 'student',
          active: true
        })
        .select('*')
        .maybeSingle();
      if (!insertErr && novoPerfil) {
        profile = novoPerfil;
      }
    }

    if (error || !profile || profile.active === false) {
      limparCachesLocais();
      await supabaseClient.auth.signOut();
      const authScreen = document.getElementById('auth-screen');
      const appScreen = document.getElementById('app-screen');
      if (authScreen) authScreen.style.display = 'flex';
      if (appScreen) appScreen.style.display = 'none';
      mostrarFeedbackAuth(
        error
          ? 'Perfil não encontrado no banco (' + error.message + ').'
          : 'Acesso bloqueado ou perfil não autorizado pelo administrador.'
      );
      return;
    }

    currentProfile = {
      ...profile,
      role: ['admin', 'trainer', 'student'].includes(profile.role) ? profile.role : 'student'
    };

    const authScreen = document.getElementById('auth-screen');
    const appScreen = document.getElementById('app-screen');
    if (authScreen) authScreen.style.display = 'none';
    if (appScreen) appScreen.style.display = 'flex';

    const gestor = isPerfilGestor();
    abaVisaoDiagnosticoIA = gestor ? 'treinador' : 'aluno';

    const badge = document.getElementById('sidebar-role-badge');
    if (badge) {
      badge.textContent = currentProfile.role === 'admin'
        ? 'DONO PRINCIPAL • ADMIN'
        : currentProfile.role === 'trainer'
          ? 'TREINADOR • PRO'
          : 'ATLETA • V3';
    }

    const switcherBox = document.getElementById('student-switcher-box');
    const menuAlunos = document.getElementById('menu-btn-alunos');
    if (switcherBox) switcherBox.style.display = gestor ? 'block' : 'none';
    if (menuAlunos) menuAlunos.style.display = gestor ? 'block' : 'none';

    const dataHoje = obterDataHojeISO();
    const eDataEl = document.getElementById('e-data');
    if (eDataEl && !eDataEl.value) eDataEl.value = dataHoje;
    const calDataEl = document.getElementById('cal-data');
    if (calDataEl && !calDataEl.value) calDataEl.value = dataHoje;
    const galDataEl = document.getElementById('gal-data');
    if (galDataEl && !galDataEl.value) galDataEl.value = dataHoje;

    await carregarListaAlunosSupabase();
  } catch (err) {
    mostrarFeedbackAuth('Erro ao iniciar sessão: ' + (err && err.message ? err.message : err));
  }
}

async function fazerLogin(e) {
  if (e) e.preventDefault();
  const emailEl = document.getElementById('login-email') || document.querySelector('#form-login input[type="email"]');
  const senhaEl = document.getElementById('login-senha') || document.querySelector('#form-login input[type="password"]');
  const btn = document.getElementById('btn-login-submit') || document.querySelector('#form-login button[type="submit"]');
  const email = emailEl ? emailEl.value.trim() : '';
  const password = senhaEl ? senhaEl.value : '';

  if (!email || !password) {
    mostrarFeedbackAuth('Digite seu e-mail e sua senha para entrar.');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Autenticando...';
  }
  mostrarFeedbackAuth('Conectando ao servidor...', false);

  try {
    if (!supabaseClient) {
      throw new Error('Conexão com Supabase não carregou. Atualize a página com Ctrl + Shift + R.');
    }
    limparCachesLocais();
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      mostrarFeedbackAuth(
        error.message === 'Invalid login credentials'
          ? 'E-mail ou senha incorretos.'
          : 'Erro ao entrar: ' + error.message
      );
      return;
    }
    if (!data || !data.session) {
      mostrarFeedbackAuth('Login sem sessão ativa. Verifique se o usuário está confirmado no Supabase.');
      return;
    }
    limparCamposLogin();
    await verificarSessao();
  } catch (err) {
    mostrarFeedbackAuth('Falha na autenticação: ' + (err && err.message ? err.message : err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Entrar na Plataforma';
    }
  }
}

async function recuperarSenha() {
  const emailEl = document.getElementById('login-email') || document.querySelector('#form-login input[type="email"]');
  const email = emailEl ? emailEl.value.trim() : '';
  if (!email) return mostrarFeedbackAuth('Digite seu e-mail acima antes de clicar em Esqueci minha senha.');
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname });
  if (error) return mostrarFeedbackAuth('Não foi possível enviar o e-mail de recuperação: ' + error.message);
  mostrarFeedbackAuth('Link de redefinição enviado para o seu e-mail!', false);
}

async function sairConta() {
  fecharMenuMobile();
  pararAutoGiro360();
  await flushSyncImediato();
  limparCachesLocais();
  if (supabaseClient) await supabaseClient.auth.signOut();
  currentUser = null;
  currentProfile = null;
  listaPerfisAutorizados = [];
  activeStudentId = null;
  chatHistoricoIA = [];
  fotosTempAvaliacao = {};
  pdfTempAvaliacao = null;
  db = criarAlunoBase('', '');
  limparCamposLogin();
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('app-screen').style.display = 'none';
}

// ================= PERSISTÊNCIA NUVEM ISOLADA POR ALUNO (SUPABASE) =================
function salvarDB() {
  if (!activeStudentId) return;
  const targetId = activeStudentId;
  db.updatedAt = new Date().toISOString();
  const snapshot = JSON.parse(JSON.stringify(db));

  try {
    localStorage.setItem('v3_cache_' + targetId, JSON.stringify(snapshot));
    localStorage.setItem('v3_dirty_' + targetId, '1');
  } catch (e) {}

  pendingSyncStudentId = targetId;
  pendingSyncSnapshot = snapshot;

  clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
    const idExec = pendingSyncStudentId;
    const snapExec = pendingSyncSnapshot;
    pendingSyncStudentId = null;
    pendingSyncSnapshot = null;
    sincronizarEstadoSupabase(idExec, snapExec);
  }, 500);
}

async function flushSyncImediato() {
  clearTimeout(syncTimeout);
  syncTimeout = null;
  if (pendingSyncStudentId && pendingSyncSnapshot) {
    const idExec = pendingSyncStudentId;
    const snapExec = pendingSyncSnapshot;
    pendingSyncStudentId = null;
    pendingSyncSnapshot = null;
    await sincronizarEstadoSupabase(idExec, snapExec);
  }
}

window.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    flushSyncImediato();
  }
});

window.addEventListener('beforeunload', () => {
  if (pendingSyncStudentId && pendingSyncSnapshot) {
    try {
      localStorage.setItem('v3_cache_' + pendingSyncStudentId, JSON.stringify(pendingSyncSnapshot));
      localStorage.setItem('v3_dirty_' + pendingSyncStudentId, '1');
    } catch (e) {}
    flushSyncImediato();
  }
});

window.addEventListener('online', () => {
  if (activeStudentId && localStorage.getItem('v3_dirty_' + activeStudentId) === '1') {
    sincronizarEstadoSupabase(activeStudentId, db);
  }
});

async function sincronizarEstadoSupabase(targetStudentId = activeStudentId, customDb = null) {
  if (!targetStudentId || !supabaseClient) return false;
  const estadoParaSalvar = customDb || JSON.parse(JSON.stringify(db));
  const hoje = obterDataHojeISO();
  const aguaPorDataLimpa = (estadoParaSalvar.aguaPorData && typeof estadoParaSalvar.aguaPorData === 'object')
    ? { ...estadoParaSalvar.aguaPorData }
    : {};
  const aguaHojeSync = typeof aguaPorDataLimpa[hoje] === 'number' ? Math.max(0, aguaPorDataLimpa[hoje]) : 0;

  const workoutPayload = {
    treinos: estadoParaSalvar.treinos || [],
    historicoTreinos: estadoParaSalvar.historicoTreinos || [],
    corridas: estadoParaSalvar.corridas || [],
    calendario: estadoParaSalvar.calendario || [],
    xp: estadoParaSalvar.xp || 0,
    updatedAt: estadoParaSalvar.updatedAt || new Date().toISOString(),
    perfil: estadoParaSalvar.perfil,
    avaliacoes: estadoParaSalvar.avaliacoes || [],
    diagnosticoIA: estadoParaSalvar.diagnosticoIA || null
  };

  const dietPayload = {
    refeicoes: estadoParaSalvar.refeicoes || [],
    aguaHoje: aguaHojeSync,
    aguaDataRef: hoje,
    aguaPorData: aguaPorDataLimpa,
    galeria: estadoParaSalvar.galeria || []
  };

  const trainerId = isPerfilGestor() ? currentProfile.id : null;

  try {
    const { data: existingW, error: errSelW } = await supabaseClient
      .from('workouts')
      .select('id')
      .eq('student_id', targetStudentId)
      .eq('title', 'V3_STATE_WORKOUTS')
      .maybeSingle();

    if (errSelW) throw errSelW;

    if (existingW) {
      const { error: errUpdW } = await supabaseClient
        .from('workouts')
        .update({ exercises: workoutPayload, updated_at: new Date().toISOString() })
        .eq('id', existingW.id);
      if (errUpdW) throw errUpdW;
    } else {
      const { error: errInsW } = await supabaseClient.from('workouts').insert({
        student_id: targetStudentId,
        trainer_id: trainerId,
        title: 'V3_STATE_WORKOUTS',
        exercises: workoutPayload
      });
      if (errInsW) throw errInsW;
    }

    const { data: existingD, error: errSelD } = await supabaseClient
      .from('diets')
      .select('id')
      .eq('student_id', targetStudentId)
      .eq('title', 'V3_STATE_DIETS')
      .maybeSingle();

    if (errSelD) throw errSelD;

    if (existingD) {
      const { error: errUpdD } = await supabaseClient
        .from('diets')
        .update({
          meals: dietPayload,
          calories_target: Number(estadoParaSalvar.perfil.metaCal) || 2200,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingD.id);
      if (errUpdD) throw errUpdD;
    } else {
      const { error: errInsD } = await supabaseClient.from('diets').insert({
        student_id: targetStudentId,
        trainer_id: trainerId,
        title: 'V3_STATE_DIETS',
        meals: dietPayload,
        calories_target: Number(estadoParaSalvar.perfil.metaCal) || 2200
      });
      if (errInsD) throw errInsD;
    }

    try {
      localStorage.removeItem('v3_dirty_' + targetStudentId);
    } catch (e) {}
    return true;
  } catch (err) {
    console.warn('Falha ao sincronizar com Supabase (mantido em cache local para reenvio):', err);
    try {
      localStorage.setItem('v3_cache_' + targetStudentId, JSON.stringify(estadoParaSalvar));
      localStorage.setItem('v3_dirty_' + targetStudentId, '1');
    } catch (e) {}
    return false;
  }
}

async function carregarDadosAlunoSupabase(studentId) {
  if (!studentId) return;
  if (!isPerfilGestor() && currentProfile && studentId !== currentProfile.id) {
    studentId = currentProfile.id;
  }

  await flushSyncImediato();
  activeStudentId = studentId;
  chatHistoricoIA = [];
  fotosTempAvaliacao = {};
  pdfTempAvaliacao = null;

  const perfilMeta = listaPerfisAutorizados.find(p => p.id === studentId) || currentProfile;
  const nomePadrao = perfilMeta.full_name || perfilMeta.email.split('@')[0];
  const hoje = obterDataHojeISO();

  const { data: wRow } = await supabaseClient
    .from('workouts')
    .select('exercises, updated_at')
    .eq('student_id', studentId)
    .eq('title', 'V3_STATE_WORKOUTS')
    .maybeSingle();

  const { data: dRow } = await supabaseClient
    .from('diets')
    .select('meals, updated_at')
    .eq('student_id', studentId)
    .eq('title', 'V3_STATE_DIETS')
    .maybeSingle();

  let restauradoDoCacheLocal = false;
  let cacheLocalPendente = null;
  try {
    if (localStorage.getItem('v3_dirty_' + studentId) === '1') {
      const rawCache = localStorage.getItem('v3_cache_' + studentId);
      if (rawCache) {
        const parsedCache = JSON.parse(rawCache);
        if (parsedCache && parsedCache.perfil) {
          cacheLocalPendente = parsedCache;
        }
      }
    }
  } catch (e) {}

  if (wRow && wRow.exercises && wRow.exercises.perfil) {
    const w = wRow.exercises;
    const d = (dRow && dRow.meals) || {};
    let avs = Array.isArray(w.avaliacoes) ? w.avaliacoes : [];
    if (avs.length === 1 && avs[0].bf === 20 && avs[0].cintura === 88 && avs[0].quadril === 102 && avs[0].braco === 36) {
      avs = [];
    }

    const aguaPorData = (d.aguaPorData && typeof d.aguaPorData === 'object') ? { ...d.aguaPorData } : {};
    const temHistoricoAgua = Object.keys(aguaPorData).length > 0;
    // Só migra aguaHoje legado se for do mesmo dia (aguaDataRef === hoje) ou conta antiga sem aguaPorData
    if (
      typeof d.aguaHoje === 'number' &&
      d.aguaHoje > 0 &&
      aguaPorData[hoje] === undefined &&
      (!temHistoricoAgua || d.aguaDataRef === hoje)
    ) {
      aguaPorData[hoje] = d.aguaHoje;
    }

    const refeicoesNorm = Array.isArray(d.refeicoes)
      ? d.refeicoes.map(r => ({
          ...r,
          id: r.id || gerarIdRegistro('ref'),
          data: r.data || hoje,
          kcal: Math.max(0, Number(r.kcal) || 0),
          prot: Math.max(0, Number(r.prot) || 0),
          carb: Math.max(0, Number(r.carb) || 0)
        }))
      : [];

    const perfilBase = criarAlunoBase(nomePadrao, perfilMeta.email, null, '', perfilMeta.phone || '').perfil;
    const perfilCombinado = { ...perfilBase, ...w.perfil };
    if (perfilCombinado.altura) {
      perfilCombinado.altura = normalizarAlturaCm(perfilCombinado.altura);
    }

    db = {
      ...criarAlunoBase(nomePadrao, perfilMeta.email, null, '', perfilMeta.phone || ''),
      xp: Number(w.xp) || 0,
      updatedAt: w.updatedAt || wRow.updated_at || new Date().toISOString(),
      perfil: perfilCombinado,
      avaliacoes: avs,
      treinos: Array.isArray(w.treinos) ? w.treinos : [],
      historicoTreinos: Array.isArray(w.historicoTreinos) ? w.historicoTreinos : [],
      corridas: Array.isArray(w.corridas) ? w.corridas : [],
      calendario: Array.isArray(w.calendario) ? w.calendario : [],
      refeicoes: refeicoesNorm,
      aguaHoje: aguaPorData[hoje] || 0,
      aguaDataRef: hoje,
      aguaPorData,
      galeria: Array.isArray(d.galeria) ? d.galeria : [],
      diagnosticoIA: w.diagnosticoIA || null
    };

    // Se havia alterações locais não enviadas mais recentes do que o servidor, recupera e reenvia
    if (cacheLocalPendente && cacheLocalPendente.updatedAt && (!db.updatedAt || cacheLocalPendente.updatedAt > db.updatedAt)) {
      db = { ...db, ...cacheLocalPendente };
      restauradoDoCacheLocal = true;
    }
  } else if (cacheLocalPendente) {
    db = {
      ...criarAlunoBase(nomePadrao, perfilMeta.email, null, '', perfilMeta.phone || ''),
      ...cacheLocalPendente
    };
    restauradoDoCacheLocal = true;
  } else {
    db = criarAlunoBase(nomePadrao, perfilMeta.email, null, '', perfilMeta.phone || '');
    await sincronizarEstadoSupabase(studentId, db);
  }

  if (restauradoDoCacheLocal) {
    await sincronizarEstadoSupabase(studentId, db);
  }

  carregarFormularioPerfil();
  if (db.perfil.altura) {
    const eAlt = document.getElementById('e-altura');
    if (eAlt && !eAlt.value) eAlt.value = db.perfil.altura;
  }
  atualizarTudo();
}

// ================= GESTÃO DE ALUNOS E PERMISSÕES (ADMIN / TREINADOR / ALUNO) =================
async function carregarListaAlunosSupabase() {
  if (!isPerfilGestor()) {
    listaPerfisAutorizados = [currentProfile];
    activeStudentId = currentProfile.id;
    await carregarDadosAlunoSupabase(activeStudentId);
    return;
  }

  let query = supabaseClient
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true });

  if (isPerfilTreinador()) {
    query = query.or(`id.eq.${currentProfile.id},trainer_id.eq.${currentProfile.id}`);
  }

  const { data: profiles } = await query;
  listaPerfisAutorizados = (profiles && profiles.length > 0) ? profiles : [currentProfile];

  const sel = document.getElementById('active-student-select');
  if (sel) {
    sel.innerHTML = listaPerfisAutorizados
      .map(p => `<option value="${p.id}">${escapeHtml(p.full_name || p.email)} (${p.role === 'admin' ? 'Admin' : p.role === 'trainer' ? 'Treinador' : 'Aluno'})</option>`)
      .join('');
    if (!activeStudentId || !listaPerfisAutorizados.some(p => p.id === activeStudentId)) {
      activeStudentId = currentProfile.id;
    }
    sel.value = activeStudentId;
  }

  renderizarAlunos();
  await carregarDadosAlunoSupabase(activeStudentId);
}

async function trocarAlunoAtivo(studentId) {
  if (!isPerfilGestor() && currentProfile && studentId !== currentProfile.id) return;
  fecharMenuMobile();
  pararAutoGiro360();
  await flushSyncImediato();
  const sel = document.getElementById('active-student-select');
  if (sel) sel.value = studentId;
  await carregarDadosAlunoSupabase(studentId);
}

async function cadastrarNovoAluno() {
  if (!isPerfilGestor()) return alert('Apenas administradores ou treinadores podem vincular usuários.');
  const nome = document.getElementById('novo-aluno-nome').value.trim();
  const email = document.getElementById('novo-aluno-email').value.trim().toLowerCase();
  const telefoneEl = document.getElementById('novo-aluno-telefone');
  const telefone = telefoneEl ? telefoneEl.value.trim() : '';
  const roleSel = document.getElementById('novo-aluno-role');
  const roleDesejado = roleSel ? roleSel.value : 'student';
  const pesoInput = document.getElementById('novo-aluno-peso').value.trim();
  const metaInput = document.getElementById('novo-aluno-meta').value.trim();

  if (!email) return alert('Informe o e-mail do usuário já criado no Supabase ou logado com Google.');

  if (roleDesejado === 'trainer' && !isPerfilAdmin()) {
    return alert('Apenas o Dono Principal (Admin) pode promover um usuário a Treinador.');
  }

  const { data: perfilExistente, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('email', email)
    .maybeSingle();

  if (error || !perfilExistente) {
    return alert(
      `O e-mail "${email}" ainda não foi criado no Supabase Auth.\n\n` +
      `1. Clique no botão verde "+ Criar Login no Supabase" acima (ou peça para o usuário entrar com Google).\n` +
      `2. Crie o usuário com ${email} e marque "Auto Confirm User".\n` +
      `3. Volte aqui e clique em "Vincular Usuário".`
    );
  }

  if (perfilExistente.role === 'admin' && !isPerfilAdmin()) {
    return alert('Você não tem permissão para vincular ou alterar uma conta de Administrador.');
  }

  const nomeFinal = nome || perfilExistente.full_name || email.split('@')[0];
  const roleFinal = isPerfilAdmin() && ['student', 'trainer'].includes(roleDesejado) ? roleDesejado : 'student';

  await supabaseClient
    .from('profiles')
    .update({
      full_name: nomeFinal,
      role: roleFinal,
      trainer_id: currentProfile.id,
      active: true
    })
    .eq('id', perfilExistente.id);

  await carregarListaAlunosSupabase();
  await trocarAlunoAtivo(perfilExistente.id);

  db.perfil.nome = nomeFinal;
  if (telefone) db.perfil.telefone = telefone;
  db.perfil.metaPeso = metaInput && Number(metaInput) > 0 ? Number(metaInput) : '';
  db.avaliacoes = pesoInput && Number(pesoInput) > 0
    ? [{ id: gerarIdRegistro('av'), data: obterDataHojeISO(), origem: 'casa', peso: Number(pesoInput), bf: 0, cintura: 0, quadril: 0, braco: 0, fotos: {} }]
    : [];

  await sincronizarEstadoSupabase(perfilExistente.id, db);
  carregarFormularioPerfil();
  atualizarTudo();

  document.getElementById('novo-aluno-nome').value = '';
  document.getElementById('novo-aluno-email').value = '';
  if (telefoneEl) telefoneEl.value = '';
  document.getElementById('novo-aluno-peso').value = '';
  document.getElementById('novo-aluno-meta').value = '';
  alert(`Usuário ${nomeFinal} vinculado com sucesso!`);
}

async function zerarDadosAluno(studentId, nomeAluno) {
  if (!isPerfilGestor()) return alert('Apenas administradores ou treinadores podem zerar dados de alunos.');
  const alvo = listaPerfisAutorizados.find(p => p.id === studentId);
  if (!alvo) return alert('Aluno não encontrado na sua lista autorizada.');
  if (alvo.role === 'admin' && !isPerfilAdmin()) {
    return alert('Treinadores não podem zerar dados do Administrador.');
  }

  if (!confirm(`Tem certeza que deseja zerar todas as avaliações, fotos, treinos, corridas, agenda e refeições de "${nomeAluno}"? Os demais alunos permanecerão intactos.`)) {
    return;
  }

  clearTimeout(syncTimeout);
  if (pendingSyncStudentId === studentId) {
    pendingSyncStudentId = null;
    pendingSyncSnapshot = null;
  }
  limparCachesLocais(studentId);

  const telAtual = activeStudentId === studentId ? db.perfil.telefone : (alvo.phone || '');
  const baseZerada = criarAlunoBase(alvo.full_name || nomeAluno, alvo.email || '', null, '', telAtual);
  await supabaseClient.from('assessments').delete().eq('student_id', studentId);
  await sincronizarEstadoSupabase(studentId, baseZerada);

  if (activeStudentId === studentId) {
    db = baseZerada;
    chatHistoricoIA = [];
    fotosTempAvaliacao = {};
    pdfTempAvaliacao = null;
    carregarFormularioPerfil();
    atualizarTudo();
  }

  alert(`Todos os dados de "${nomeAluno}" foram zerados com isolamento total.`);
}

async function alterarNivelAcesso(id, novoRole) {
  if (!isPerfilAdmin()) return alert('Apenas o Dono Principal (Admin) pode alterar o nível de acesso.');
  if (id === currentProfile.id) return alert('Você não pode alterar o seu próprio nível de Administrador.');
  if (!['admin', 'trainer', 'student'].includes(novoRole)) return;
  await supabaseClient.from('profiles').update({ role: novoRole }).eq('id', id);
  await carregarListaAlunosSupabase();
}

async function alternarStatusAluno(id, statusAtual) {
  if (!isPerfilGestor()) return;
  if (id === currentProfile.id) return alert('Você não pode desativar sua própria conta.');
  const alvo = listaPerfisAutorizados.find(p => p.id === id);
  if (alvo && alvo.role === 'admin' && !isPerfilAdmin()) {
    return alert('Você não pode bloquear o Administrador principal.');
  }
  await supabaseClient.from('profiles').update({ active: !statusAtual }).eq('id', id);
  await carregarListaAlunosSupabase();
}

function renderizarAlunos() {
  const meuNivelEl = document.getElementById('gestao-meu-nivel');
  const totalUsersEl = document.getElementById('gestao-total-usuarios');
  const totalAlunosEl = document.getElementById('gestao-total-alunos');

  if (meuNivelEl && currentProfile) {
    meuNivelEl.textContent = currentProfile.role === 'admin'
      ? '👑 Dono Principal (Admin)'
      : currentProfile.role === 'trainer'
        ? '🏋️ Treinador Profissional'
        : '🏃 Aluno';
  }
  if (totalUsersEl) totalUsersEl.textContent = listaPerfisAutorizados.length;
  if (totalAlunosEl) {
    totalAlunosEl.textContent = listaPerfisAutorizados.filter(p => p.role === 'student' && p.active !== false).length;
  }

  const tbody = document.getElementById('tabela-alunos');
  if (!tbody) return;
  const souAdmin = isPerfilAdmin();

  tbody.innerHTML = listaPerfisAutorizados.map(p => {
    const nomeSeguro = escapeHtml(p.full_name || p.email).replace(/'/g, '');
    const podeGerenciar = p.id !== currentProfile?.id && (souAdmin || p.role === 'student');
    const respObj = listaPerfisAutorizados.find(x => x.id === p.trainer_id);
    const respNome = respObj ? escapeHtml(respObj.full_name || respObj.email) : (p.role === 'admin' ? 'Sistema' : 'Direto');

    let telAluno = p.phone || '';
    if (!telAluno) {
      try {
        const cached = JSON.parse(localStorage.getItem('v3_cache_' + p.id) || 'null');
        if (cached && cached.perfil && cached.perfil.telefone) telAluno = cached.perfil.telefone;
      } catch (e) {}
    }
    if (p.id === activeStudentId && db.perfil.telefone) {
      telAluno = db.perfil.telefone;
    }

    const whatsCell = telAluno
      ? `<button type="button" class="btn-whatsapp" style="padding:4px 9px; font-size:11.5px;" onclick="abrirLinkWhatsAppDireto('${escapeHtml(telAluno)}', 'Olá ${nomeSeguro}! Aqui é da equipe V3 Fitness.')">📲 ${escapeHtml(telAluno)}</button>`
      : '<span class="text-muted">--</span>';

    const roleCell = souAdmin && p.id !== currentProfile?.id
      ? `<select onchange="alterarNivelAcesso('${p.id}', this.value)" style="padding:4px 8px; border-radius:6px; font-size:12px;">
          <option value="student" ${p.role === 'student' ? 'selected' : ''}>🏃 Aluno</option>
          <option value="trainer" ${p.role === 'trainer' ? 'selected' : ''}>🏋️ Treinador</option>
          <option value="admin" ${p.role === 'admin' ? 'selected' : ''}>👑 Admin</option>
        </select>`
      : (p.role === 'admin' ? '👑 Dono Principal' : p.role === 'trainer' ? '🏋️ Treinador' : '🏃 Aluno');

    return `
      <tr>
        <td><strong>${escapeHtml(p.full_name || '-')}</strong></td>
        <td>${escapeHtml(p.email)}</td>
        <td>${whatsCell}</td>
        <td>${roleCell}</td>
        <td>${respNome}</td>
        <td>${p.active !== false ? '✅ Ativo' : '⛔ Bloqueado'}</td>
        <td style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn-outline" onclick="trocarAlunoAtivo('${p.id}'); document.querySelector('[onclick*=\\'dashboard\\']').click();">Abrir Painel</button>
          <button class="btn-outline" onclick="zerarDadosAluno('${p.id}', '${nomeSeguro}')">Zerar Dados</button>
          ${podeGerenciar ? `<button class="btn-danger-sm" onclick="alternarStatusAluno('${p.id}', ${p.active !== false})">${p.active !== false ? 'Bloquear' : 'Ativar'}</button>` : ''}
        </td>
      </tr>
    `;
  }).join('');
}

// ================= COMPRESSÃO DE IMAGENS =================
function comprimirImagem(file, callback) {
  if (!file) return callback('');
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 480 / img.width);
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      callback(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function uploadFotoPerfil(e) {
  comprimirImagem(e.target.files[0], (b64) => {
    if (b64) {
      db.perfil.foto = b64;
      salvarDB();
      atualizarTudo();
    }
  });
}

function carregarSlotFoto(e, angulo) {
  comprimirImagem(e.target.files[0], (b64) => {
    if (!b64) return;
    fotosTempAvaliacao[angulo] = b64;
    const img = document.getElementById('prev-' + angulo);
    const lbl = document.getElementById('lbl-' + angulo);
    if (img) {
      img.src = b64;
      img.style.display = 'block';
    }
    if (lbl) lbl.style.display = 'none';
  });
}

function adicionarFotoGaleria() {
  const fileInput = document.getElementById('gal-file');
  const file = fileInput && fileInput.files[0];
  if (!file) return alert('Selecione uma imagem ou tire uma foto.');
  comprimirImagem(file, (b64) => {
    db.galeria.unshift({
      id: gerarIdRegistro('gal'),
      data: document.getElementById('gal-data').value || obterDataHojeISO(),
      angulo: document.getElementById('gal-angulo').value,
      peso: document.getElementById('gal-peso').value || '--',
      foto: b64
    });
    fileInput.value = '';
    limparStatusFoto('gal-foto-status');
    ganharXP(30);
    atualizarTudo();
  });
}

// ================= VISUALIZADOR INTERATIVO 360° =================
function inicializarEventosArrasto360() {
  const stage = document.getElementById('v360-stage');
  if (!stage || stage.dataset.bound === 'true') return;
  stage.dataset.bound = 'true';
  stage.addEventListener('pointerdown', (e) => {
    arrastando360 = true;
    inicioArrastoX = e.clientX;
    pararAutoGiro360();
  });
  window.addEventListener('pointermove', (e) => {
    if (!arrastando360) return;
    const deltaX = e.clientX - inicioArrastoX;
    if (Math.abs(deltaX) >= 42) {
      const passo = deltaX > 0 ? 1 : -1;
      girarPasso360(passo);
      inicioArrastoX = e.clientX;
    }
  });
  window.addEventListener('pointerup', () => {
    arrastando360 = false;
  });
}

function obterFrames360() {
  const selFonte = document.getElementById('v360-fonte');
  const fonte = selFonte ? selFonte.value : 'galeria';
  const angulosOrdem = [
    { key: 'frente', nome: 'Frente', grau: '0°' },
    { key: 'dir', nome: 'Lado Direito', grau: '90°' },
    { key: 'costas', nome: 'Costas', grau: '180°' },
    { key: 'esq', nome: 'Lado Esquerdo', grau: '270°' }
  ];
  if (fonte.startsWith('av_') && db.avaliacoes) {
    const idx = Number(fonte.replace('av_', ''));
    const av = db.avaliacoes[idx];
    if (av) {
      return angulosOrdem.map(a => ({
        ...a,
        foto: (av.fotos && av.fotos[a.key]) || '',
        info: `${av.data} • ${av.peso} kg`
      }));
    }
  }
  return angulosOrdem.map(a => {
    const item = (db.galeria || []).find(g => g.angulo === a.nome);
    return {
      ...a,
      foto: item ? item.foto : '',
      info: item ? `${item.data} • ${item.peso} kg` : 'Sem foto neste ângulo'
    };
  });
}

function atualizarSeletorFonte360() {
  const sel = document.getElementById('v360-fonte');
  if (!sel) return;
  const valorAtual = sel.value;
  let html = '<option value="galeria">Últimas Fotos de Cada Ângulo (Galeria)</option>';
  (db.avaliacoes || []).forEach((av, i) => {
    const qtdFotos = av.fotos ? Object.keys(av.fotos).filter(k => av.fotos[k]).length : 0;
    if (qtdFotos > 0) {
      html += `<option value="av_${i}">Avaliação ${av.data} (${av.peso} kg • ${qtdFotos} fotos)</option>`;
    }
  });
  sel.innerHTML = html;
  if ([...sel.options].some(o => o.value === valorAtual)) {
    sel.value = valorAtual;
  }
}

function renderizarVisualizador360() {
  atualizarSeletorFonte360();
  const frames = obterFrames360();
  const frame = frames[indice360Atual] || frames[0];
  const badgeAngulo = document.getElementById('v360-angulo-badge');
  const badgeData = document.getElementById('v360-data-badge');
  const conteudo = document.getElementById('v360-conteudo');
  const slider = document.getElementById('v360-slider');
  if (!conteudo) return;
  if (badgeAngulo) badgeAngulo.textContent = `${frame.grau} • ${frame.nome}`;
  if (badgeData) badgeData.textContent = frame.info;
  if (slider) slider.value = indice360Atual;
  if (frame.foto) {
    conteudo.style.padding = '0';
    conteudo.innerHTML = `<img src="${frame.foto}" alt="${frame.nome}">`;
  } else {
    conteudo.style.padding = '20px';
    conteudo.innerHTML = `
      <div>
        <div style="font-size:34px; margin-bottom:8px;">🧍</div>
        <strong>Ângulo "${frame.nome}" (${frame.grau}) ainda sem foto</strong>
        <p class="text-muted" style="font-size:12.5px; margin-top:6px;">
          Publique uma foto com o ângulo <strong>${frame.nome}</strong> abaixo ou anexe os 4 ângulos na aba <strong>Avaliação & PDF</strong> para completar o giro 360°.
        </p>
      </div>
    `;
  }
}

function definirIndice360(idx) {
  indice360Atual = ((idx % 4) + 4) % 4;
  renderizarVisualizador360();
}

function girarPasso360(passo) {
  definirIndice360(indice360Atual + passo);
}

function pararAutoGiro360() {
  if (autoGiro360Interval) {
    clearInterval(autoGiro360Interval);
    autoGiro360Interval = null;
  }
  const btn = document.getElementById('btn-auto-360');
  if (btn) btn.textContent = '▶ Girar 360° Automático';
}

function alternarAutoGiro360() {
  const btn = document.getElementById('btn-auto-360');
  if (autoGiro360Interval) {
    pararAutoGiro360();
    return;
  }
  if (btn) btn.textContent = '⏸ Pausar Giro 360°';
  autoGiro360Interval = setInterval(() => {
    girarPasso360(1);
  }, 750);
}

function renderizarGaleria() {
  renderizarVisualizador360();
  const grid = document.getElementById('galeria-grid');
  if (!grid) return;
  grid.innerHTML = db.galeria.length === 0
    ? '<div class="card text-muted">Nenhuma foto na galeria ainda. Anexe acima!</div>'
    : db.galeria.map((g, i) => `
      <div class="card">
        <img src="${g.foto}" class="galeria-img">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div><strong>${escapeHtml(g.angulo)}</strong> • <small class="text-muted">${escapeHtml(g.data)} (${escapeHtml(g.peso)} kg)</small></div>
          <button class="btn-danger-sm" onclick="db.galeria.splice(${i},1); salvarDB(); atualizarTudo();">✕</button>
        </div>
      </div>
    `).join('');
}

// ================= BUSCA GLOBAL & XP =================
function executarBuscaGlobal(termo) {
  const box = document.getElementById('search-results');
  if (!box) return;
  if (!termo.trim()) {
    box.style.display = 'none';
    return;
  }
  const q = termo.toLowerCase();
  const res = [];
  db.treinos.forEach(t => {
    if (t.exercicio.toLowerCase().includes(q)) res.push({ txt: `🏋️ ${escapeHtml(t.exercicio)}`, aba: 'treinos' });
  });
  db.refeicoes.forEach(r => {
    if (r.alimento.toLowerCase().includes(q)) res.push({ txt: `🥗 ${escapeHtml(r.alimento)}`, aba: 'alimentacao' });
  });
  (db.calendario || []).forEach(ev => {
    if (ev.titulo.toLowerCase().includes(q)) res.push({ txt: `📅 ${escapeHtml(ev.titulo)} (${ev.data})`, aba: 'calendario' });
  });
  box.style.display = 'block';
  box.innerHTML = res.length
    ? res.map(r => `<div class="search-item" onclick="document.getElementById('search-results').style.display='none'; document.querySelector('[onclick*=\\'${r.aba}\\']').click();">${r.txt}</div>`).join('')
    : '<div class="search-item text-muted">Nada encontrado</div>';
}

function ganharXP(pts) {
  const ganho = Math.max(0, Number(pts) || 0);
  db.xp = (Number(db.xp) || 0) + ganho;
  salvarDB();
}

function mudarAba(nomeAba, botao) {
  if (nomeAba !== 'evolucao') pararAutoGiro360();
  document.querySelectorAll('.aba').forEach(a => a.classList.remove('ativa'));
  document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
  const abaEl = document.getElementById('aba-' + nomeAba);
  if (abaEl) abaEl.classList.add('ativa');
  if (botao) botao.classList.add('active');
  const tituloEl = document.getElementById('titulo-pagina');
  if (tituloEl) tituloEl.textContent = botao ? botao.textContent.replace(/^[^\wÀ-ÿ]+/, '') : nomeAba;
  fecharMenuMobile();
  atualizarTudo();
}

// ================= CRONÔMETRO =================
function atualizarDisplayTimer() {
  const h = String(Math.floor(segundosTreino / 3600)).padStart(2, '0');
  const m = String(Math.floor((segundosTreino % 3600) / 60)).padStart(2, '0');
  const s = String(segundosTreino % 60).padStart(2, '0');
  setTextSafe('timer-display', `${h}:${m}:${s}`);
}

function iniciarCronometro() {
  if (!timerInterval) {
    timerInterval = setInterval(() => {
      segundosTreino++;
      atualizarDisplayTimer();
    }, 1000);
  }
}

function pausarCronometro() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function zerarCronometro() {
  pausarCronometro();
  if (segundosTreino > 5) {
    ganharXP(40);
    alert(`Sessão concluída (${document.getElementById('timer-display')?.textContent || '00:00:00'})! +40 XP`);
  }
  segundosTreino = 0;
  atualizarDisplayTimer();
  atualizarTudo();
}

// ================= TREINOS, CORRIDA, ALIMENTAÇÃO =================
function adicionarExercicio() {
  const divisao = document.getElementById('t-divisao').value;
  const exercicio = document.getElementById('t-exercicio').value.trim();
  const series = Number(document.getElementById('t-series').value);
  const reps = Number(document.getElementById('t-reps').value);
  const cargaRaw = Number(document.getElementById('t-carga').value);
  const carga = isFinite(cargaRaw) && cargaRaw >= 0 ? cargaRaw : 0;
  const fileInput = document.getElementById('t-foto');
  const file = fileInput && fileInput.files[0];

  if (!exercicio || !isFinite(series) || series <= 0 || !isFinite(reps) || reps <= 0) {
    return alert('Preencha exercício, séries e repetições com valores maiores que zero.');
  }

  comprimirImagem(file, (foto) => {
    db.treinos.push({
      id: gerarIdRegistro('tr'),
      divisao,
      exercicio,
      series: Math.round(series),
      reps: Math.round(reps),
      carga,
      foto
    });
    salvarDB();
    document.getElementById('t-exercicio').value = '';
    if (fileInput) fileInput.value = '';
    limparStatusFoto('t-foto-status');
    renderizarTreinos();
  });
}

function concluirExercicio(idx) {
  const t = db.treinos[idx];
  if (!t) return;
  const rpeStr = prompt(`Esforço percebido para ${t.exercicio} (RPE 1 a 10):`, '8');
  if (rpeStr === null) return;
  const rpeNum = Math.min(10, Math.max(1, Number(rpeStr.replace(',', '.')) || 8));
  const series = Math.max(1, Number(t.series) || 1);
  const reps = Math.max(1, Number(t.reps) || 1);
  const carga = Math.max(0, Number(t.carga) || 0);

  db.historicoTreinos.unshift({
    id: gerarIdRegistro('htr'),
    data: dataRotinaSelecionada || obterDataHojeISO(),
    divisao: t.divisao,
    exercicio: t.exercicio,
    detalhe: `${series}x${reps} (${carga}kg)`,
    volume: Number((series * reps * (carga > 0 ? carga : 1)).toFixed(1)),
    rpe: rpeNum
  });
  ganharXP(50);
  atualizarTudo();
}

function renderizarTreinos() {
  const filtroEl = document.getElementById('filtro-divisao');
  const filtro = filtroEl ? filtroEl.value : 'TODOS';
  const lista = document.getElementById('lista-treinos');
  if (lista) {
    lista.innerHTML = db.treinos
      .map((t, i) => ({ ...t, idx: i }))
      .filter(t => filtro === 'TODOS' || t.divisao === filtro)
      .map(t => `
        <div class="card">
          ${t.foto ? `<img src="${t.foto}" class="exercise-card-img">` : ''}
          <div style="display:flex; justify-content:space-between;"><span class="card-label">${escapeHtml(t.divisao)}</span><button class="btn-danger-sm" onclick="db.treinos.splice(${t.idx},1); salvarDB(); renderizarTreinos();">✕</button></div>
          <h3 style="margin:6px 0;">${escapeHtml(t.exercicio)}</h3>
          <p class="text-muted">${t.series}x${t.reps} • Carga: ${t.carga} kg</p>
          <button class="btn-concluir" onclick="concluirExercicio(${t.idx})">✓ Registrar Execução (+50 XP)</button>
        </div>
      `).join('') || '<div class="card text-muted">Nenhum exercício cadastrado ainda. Adicione acima!</div>';
  }
  const hist = document.getElementById('historico-treinos');
  if (hist) {
    hist.innerHTML = db.historicoTreinos.length
      ? db.historicoTreinos.map(h => `
        <tr><td>${escapeHtml(h.data)}</td><td>${escapeHtml(h.divisao)}</td><td>${escapeHtml(h.exercicio)}</td><td>${escapeHtml(h.detalhe)}</td><td><strong>${h.volume} kg</strong></td><td>RPE ${h.rpe}/10</td></tr>
      `).join('')
      : '<tr><td colspan="6" style="text-align:center; color:#71717a;">Nenhuma sessão registrada ainda.</td></tr>';
  }
}

function enviarTreinoWhatsApp() {
  const filtro = document.getElementById('filtro-divisao')?.value || 'TODOS';
  const itens = db.treinos.filter(t => filtro === 'TODOS' || t.divisao === filtro);
  if (!itens.length) {
    return alert('Nenhum exercício cadastrado nesta divisão para enviar.');
  }
  const grupos = {};
  itens.forEach(t => {
    if (!grupos[t.divisao]) grupos[t.divisao] = [];
    grupos[t.divisao].push(`• *${t.exercicio}* — ${t.series}x${t.reps} (${t.carga} kg)`);
  });
  const linhas = [
    `*V3 FITNESS — FICHA DE TREINO* 🏋️`,
    `👤 *Atleta:* ${db.perfil.nome}`,
    ``
  ];
  Object.entries(grupos).forEach(([div, exs]) => {
    linhas.push(`📌 *${div}*`);
    linhas.push(...exs);
    linhas.push(``);
  });
  linhas.push(`_Prescrição gerada via V3 Fitness._`);
  abrirLinkWhatsApp(linhas.join('\n'));
}

function exportarTreinoPDF() {
  const filtro = document.getElementById('filtro-divisao')?.value || 'TODOS';
  const itens = db.treinos.filter(t => filtro === 'TODOS' || t.divisao === filtro);
  if (!itens.length) {
    return alert('Cadastre pelo menos um exercício antes de exportar o PDF de treino.');
  }
  const html = `
    <div style="font-family:Arial,sans-serif; padding:24px; color:#0f172a;">
      <h2 style="color:#073b3a; margin-bottom:4px;">V3 FITNESS — FICHA DE TREINAMENTO</h2>
      <p style="font-size:13px; color:#475569; margin-bottom:16px;">
        <strong>Atleta:</strong> ${escapeHtml(db.perfil.nome)} | <strong>Filtro:</strong> ${escapeHtml(filtro)} | <strong>Data:</strong> ${formatarDataBR(obterDataHojeISO())}
      </p>
      <table style="width:100%; border-collapse:collapse; font-size:13px;">
        <thead>
          <tr style="background:#073b3a; color:#ffffff;">
            <th style="padding:8px; text-align:left;">Divisão</th>
            <th style="padding:8px; text-align:left;">Exercício</th>
            <th style="padding:8px; text-align:center;">Séries</th>
            <th style="padding:8px; text-align:center;">Repetições</th>
            <th style="padding:8px; text-align:center;">Carga</th>
          </tr>
        </thead>
        <tbody>
          ${itens.map((t, i) => `
            <tr style="background:${i % 2 === 0 ? '#f8fafc' : '#ffffff'}; border-bottom:1px solid #cbd5e1;">
              <td style="padding:8px;">${escapeHtml(t.divisao)}</td>
              <td style="padding:8px;"><strong>${escapeHtml(t.exercicio)}</strong></td>
              <td style="padding:8px; text-align:center;">${t.series}</td>
              <td style="padding:8px; text-align:center;">${t.reps}</td>
              <td style="padding:8px; text-align:center;">${t.carga} kg</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  gerarArquivoPDFDireto(html, `v3-treino-${db.perfil.nome.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}

function formatarPace(m) {
  if (!m || !isFinite(m) || m <= 0) return '0:00 /km';
  const totalSeg = Math.round(m * 60);
  const min = Math.floor(totalSeg / 60);
  const sec = totalSeg % 60;
  return `${min}:${String(sec).padStart(2, '0')} /km`;
}

function registrarCorrida() {
  const tipo = document.getElementById('c-tipo').value;
  const distancia = parseFloat(String(document.getElementById('c-distancia').value || '').replace(',', '.'));
  const tempo = parseFloat(String(document.getElementById('c-tempo').value || '').replace(',', '.'));
  const fcVal = parseFloat(String(document.getElementById('c-fc').value || '').replace(',', '.'));
  const fc = isFinite(fcVal) && fcVal > 0 ? Math.round(fcVal) : '-';
  const fileInput = document.getElementById('c-foto');
  const file = fileInput && fileInput.files[0];

  if (!isFinite(distancia) || distancia <= 0 || !isFinite(tempo) || tempo <= 0) {
    return alert('Informe distância e tempo válidos (maiores que zero).');
  }

  comprimirImagem(file, (foto) => {
    db.corridas.push({
      id: gerarIdRegistro('cor'),
      data: dataRotinaSelecionada || obterDataHojeISO(),
      tipo,
      distancia: Number(distancia.toFixed(2)),
      tempo: Number(tempo.toFixed(1)),
      fc,
      foto
    });
    ganharXP(60);
    document.getElementById('c-distancia').value = '';
    document.getElementById('c-tempo').value = '';
    document.getElementById('c-fc').value = '';
    if (fileInput) fileInput.value = '';
    limparStatusFoto('c-foto-status');
    atualizarTudo();
  });
}

function renderizarCorridas() {
  const km = db.corridas.reduce((a, c) => a + (Number(c.distancia) || 0), 0);
  const tmp = db.corridas.reduce((a, c) => a + (Number(c.tempo) || 0), 0);
  setTextSafe('c-total-km', `${km.toFixed(1)} km`);
  setTextSafe('c-total-tempo', `${Number(tmp.toFixed(1))} min`);
  setTextSafe('c-pace-medio', formatarPace(km > 0 ? tmp / km : 0));
  setTextSafe('c-qtd', String(db.corridas.length));

  const tbody = document.getElementById('historico-corridas');
  if (tbody) {
    tbody.innerHTML = db.corridas.length
      ? [...db.corridas].reverse().map(c => {
          const dist = Number(c.distancia) || 0;
          const temp = Number(c.tempo) || 0;
          return `
            <tr>
              <td>${escapeHtml(c.data)}</td><td>${escapeHtml(c.tipo)}</td><td>${dist.toFixed(1)} km</td><td>${temp} min</td>
              <td><strong>${formatarPace(dist > 0 ? temp / dist : 0)}</strong></td><td>${escapeHtml(c.fc)} bpm</td>
              <td>${c.foto ? `<img src="${c.foto}" class="thumb-mini">` : '-'}</td>
            </tr>
          `;
        }).join('')
      : '<tr><td colspan="7" style="text-align:center; color:#71717a;">Nenhuma corrida registrada ainda.</td></tr>';
  }

  const isLight = document.body.classList.contains('light-theme');
  const tickColor = isLight ? '#475569' : '#a1a1aa';
  const ctx = document.getElementById('graficoCorrida');
  if (ctx) {
    if (chartCorrida) chartCorrida.destroy();
    chartCorrida = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: db.corridas.map(c => c.data),
        datasets: [{ data: db.corridas.map(c => Number(c.distancia) || 0), backgroundColor: '#10b981', borderRadius: 6 }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } }
      }
    });
  }
}

function adicionarAgua(ml, evt) {
  if (evt && typeof evt.stopPropagation === 'function') {
    evt.stopPropagation();
  }
  const delta = Number(ml) || 0;
  if (!isFinite(delta) || delta === 0) return;

  const d = dataRotinaSelecionada || obterDataHojeISO();
  if (!db.aguaPorData || typeof db.aguaPorData !== 'object') {
    db.aguaPorData = {};
  }
  const atual = obterAguaNaData(d);
  const novoTotal = Math.max(0, Math.round(atual + delta));
  db.aguaPorData[d] = novoTotal;
  if (d === obterDataHojeISO()) {
    db.aguaHoje = novoTotal;
    db.aguaDataRef = d;
  }
  if (delta > 0) {
    ganharXP(5);
  } else {
    salvarDB();
  }
  atualizarTudo();
}

function registrarRefeicao() {
  const refeicao = document.getElementById('a-refeicao').value;
  const alimento = document.getElementById('a-alimento').value.trim();
  const kcal = Math.max(0, Number(document.getElementById('a-kcal').value) || 0);
  const prot = Math.max(0, Number(document.getElementById('a-prot').value) || 0);
  const carb = Math.max(0, Number(document.getElementById('a-carb').value) || 0);
  const fileInput = document.getElementById('a-foto');
  const file = fileInput && fileInput.files[0];
  if (!alimento) return alert('Descreva a refeição.');
  comprimirImagem(file, (foto) => {
    db.refeicoes.push({
      id: gerarIdRegistro('ref'),
      data: dataRotinaSelecionada || obterDataHojeISO(),
      refeicao,
      alimento,
      kcal,
      prot,
      carb,
      foto
    });
    ganharXP(15);
    document.getElementById('a-alimento').value = '';
    document.getElementById('a-kcal').value = '';
    document.getElementById('a-prot').value = '';
    document.getElementById('a-carb').value = '';
    if (fileInput) fileInput.value = '';
    limparStatusFoto('a-foto-status');
    atualizarTudo();
  });
}

function renderizarAlimentacao() {
  const dSel = dataRotinaSelecionada || obterDataHojeISO();
  const hoje = obterDataHojeISO();
  const refeicoesDia = db.refeicoes
    .map((r, idx) => ({ r, idx }))
    .filter(({ r }) => (r.data || hoje) === dSel);

  const kcal = Math.round(refeicoesDia.reduce((a, { r }) => a + (Number(r.kcal) || 0), 0));
  const prot = Number(refeicoesDia.reduce((a, { r }) => a + (Number(r.prot) || 0), 0).toFixed(1));
  const carb = Number(refeicoesDia.reduce((a, { r }) => a + (Number(r.carb) || 0), 0).toFixed(1));
  const aguaDia = obterAguaNaData(dSel);

  const metaCal = Math.max(1, Number(db.perfil.metaCal) || 2200);
  const metaProt = Math.max(1, Number(db.perfil.metaProt) || 150);
  const metaAgua = Math.max(1, Number(db.perfil.metaAgua) || 2500);

  setTextSafe('a-calorias', `${kcal} / ${metaCal} kcal`);
  setTextSafe('a-proteina', `${prot} / ${metaProt} g`);
  setTextSafe('a-carbo', `${carb} g`);
  setTextSafe('a-agua', `${aguaDia} / ${metaAgua} ml`);

  const barCal = document.getElementById('bar-cal');
  const barProt = document.getElementById('bar-prot');
  const barAgua = document.getElementById('bar-agua');
  if (barCal) barCal.style.width = Math.min(100, (kcal / metaCal) * 100) + '%';
  if (barProt) barProt.style.width = Math.min(100, (prot / metaProt) * 100) + '%';
  if (barAgua) barAgua.style.width = Math.min(100, (aguaDia / metaAgua) * 100) + '%';

  const banner = document.getElementById('nutri-sync-banner');
  if (banner) {
    banner.innerHTML = `<span>🥗 <strong>Metas Nutricionais Sincronizadas (${formatarDataBR(dSel)}):</strong> Meta de <strong>${metaCal} kcal</strong> • <strong>${metaProt}g proteína</strong> • <strong>${metaAgua}ml água</strong>.</span>`;
  }

  const tbody = document.getElementById('lista-refeicoes');
  if (tbody) {
    tbody.innerHTML = refeicoesDia.length
      ? refeicoesDia.map(({ r, idx }) => `
        <tr>
          <td>${r.foto ? `<img src="${r.foto}" class="thumb-mini">` : '🍽️'}</td>
          <td>${escapeHtml(r.refeicao)}</td><td>${escapeHtml(r.alimento)}</td><td>${r.kcal} kcal</td><td>${r.prot} g</td><td>${r.carb} g</td>
          <td><button class="btn-danger-sm" onclick="db.refeicoes.splice(${idx},1); salvarDB(); atualizarTudo();">✕</button></td>
        </tr>
      `).join('')
      : `<tr><td colspan="7" style="text-align:center; color:#71717a;">Nenhuma refeição registrada em ${formatarDataBR(dSel)}.</td></tr>`;
  }
}

// ================= AVALIAÇÃO FÍSICA (MODO CASA + MODO COMPLETO / PDF COM IA) =================
function inicializarListenersAvaliacao() {
  const idsAutoCalculados = new Set([
    'e-massa-magra', 'e-massa-gorda', 'e-imc', 'e-imc-class', 'e-rcq', 'e-rcq-risco'
  ]);
  const idsPreview = [
    'e-peso', 'e-altura', 'e-bf', 'e-pescoco', 'e-cintura', 'e-quadril',
    'e-massa-magra', 'e-massa-gorda', 'e-imc', 'e-imc-class', 'e-rcq', 'e-rcq-risco'
  ];
  idsPreview.forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.dataset.boundPreview) {
      el.dataset.boundPreview = 'true';
      el.addEventListener('input', () => {
        if (idsAutoCalculados.has(id)) {
          el.dataset.manual = el.value.trim() ? 'true' : '';
        }
        recalcularPreviewAvaliacao();
      });
    }
  });

  const somaEl = document.getElementById('e-soma-dobras');
  if (somaEl && !somaEl.dataset.boundManual) {
    somaEl.dataset.boundManual = 'true';
    somaEl.addEventListener('input', () => {
      somaEl.dataset.manual = somaEl.value.trim() ? 'true' : '';
    });
  }

  const idsDobras = [
    'e-dobra-tricipital', 'e-dobra-subescapular', 'e-dobra-axilar',
    'e-dobra-toracica', 'e-dobra-abdominal', 'e-dobra-suprailiaca', 'e-dobra-coxa'
  ];
  idsDobras.forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.dataset.boundDobra) {
      el.dataset.boundDobra = 'true';
      el.addEventListener('input', somarDobrasAutomatico);
    }
  });
}

function alternarModoAvaliacao(modo) {
  const isCompleto = modo === 'completo' || modo === 'profissional';
  const btnCasa = document.getElementById('btn-modo-casa');
  const btnCompleto = document.getElementById('btn-modo-completo') || document.getElementById('btn-modo-profissional');
  const blocoProf = document.getElementById('bloco-avaliacao-profissional');

  if (btnCasa) btnCasa.classList.toggle('active', !isCompleto);
  if (btnCompleto) btnCompleto.classList.toggle('active', isCompleto);
  if (blocoProf) {
    blocoProf.style.display = isCompleto ? 'block' : 'none';
    blocoProf.dataset.modoAtual = isCompleto ? 'profissional' : 'casa';
  }
}

function somarDobrasAutomatico() {
  const ids = [
    'e-dobra-tricipital',
    'e-dobra-subescapular',
    'e-dobra-axilar',
    'e-dobra-toracica',
    'e-dobra-abdominal',
    'e-dobra-suprailiaca',
    'e-dobra-coxa'
  ];
  let soma = 0;
  let contou = 0;
  ids.forEach(id => {
    const val = parseFloat(document.getElementById(id)?.value);
    if (!isNaN(val) && val > 0) {
      soma += val;
      contou++;
    }
  });
  const somaEl = document.getElementById('e-soma-dobras');
  if (somaEl) {
    if (contou > 0) {
      somaEl.value = Number(soma.toFixed(1));
      somaEl.dataset.manual = '';
    } else if (!somaEl.dataset.manual) {
      somaEl.value = '';
    }
  }
}

function calcularGorduraMarinhaEUA(sexo, alturaRaw, pescocoCm, cinturaCm, quadrilCm) {
  const alturaCm = normalizarAlturaCm(alturaRaw);
  if (!alturaCm || !pescocoCm || !cinturaCm) return null;
  if (sexo === 'feminino') {
    if (!quadrilCm) return null;
    const diff = cinturaCm + quadrilCm - pescocoCm;
    if (diff <= 0) return null;
    const denom = 1.29579 - 0.35004 * Math.log10(diff) + 0.22100 * Math.log10(alturaCm);
    if (!isFinite(denom) || denom <= 0) return null;
    const bf = (495 / denom) - 450;
    return isFinite(bf) ? Math.min(60, Math.max(3, Number(bf.toFixed(1)))) : null;
  } else {
    const diff = cinturaCm - pescocoCm;
    if (diff <= 0) return null;
    const denom = 1.0324 - 0.19077 * Math.log10(diff) + 0.15456 * Math.log10(alturaCm);
    if (!isFinite(denom) || denom <= 0) return null;
    const bf = (495 / denom) - 450;
    return isFinite(bf) ? Math.min(60, Math.max(3, Number(bf.toFixed(1)))) : null;
  }
}

function classificarIMC(imc) {
  if (!imc || !isFinite(imc) || imc <= 0) return '--';
  if (imc < 18.5) return 'Abaixo do peso';
  if (imc < 25) return 'Peso Normal';
  if (imc < 30) return 'Sobrepeso';
  if (imc < 35) return 'Obesidade Grau I';
  if (imc < 40) return 'Obesidade Grau II';
  return 'Obesidade Grau III';
}

function classificarRCQ(rcq, sexo) {
  if (!rcq || !isFinite(rcq) || rcq <= 0) return '';
  if (sexo === 'feminino') {
    if (rcq < 0.80) return 'Baixo';
    if (rcq < 0.85) return 'Moderado';
    return 'Alto';
  }
  if (rcq < 0.90) return 'Baixo';
  if (rcq < 1.00) return 'Moderado';
  return 'Alto';
}

function calcularMacrosRecomendados(peso, alturaRaw, idade, sexo, metaPeso) {
  if (!peso || !isFinite(peso) || peso <= 0) return null;
  const alt = normalizarAlturaCm(alturaRaw) || 170;
  const idd = (Number(idade) > 0 && Number(idade) < 120) ? Number(idade) : 30;
  const tmbCalc = sexo === 'feminino'
    ? (10 * peso) + (6.25 * alt) - (5 * idd) - 161
    : (10 * peso) + (6.25 * alt) - (5 * idd) + 5;
  const tmb = Math.max(1000, Math.round(tmbCalc));
  const gasto = Math.round(tmb * 1.55);

  let kcalAlvo = gasto;
  if (metaPeso && metaPeso > 0 && metaPeso < peso) {
    kcalAlvo = Math.max(1200, tmb, gasto - 400);
  } else if (metaPeso && metaPeso > peso) {
    kcalAlvo = gasto + 300;
  }

  const protG = Math.round(peso * 2.0);
  const gordG = Math.round(peso * 0.8);
  const kcalProtGord = (protG * 4) + (gordG * 9);
  const carbG = Math.max(60, Math.round((kcalAlvo - kcalProtGord) / 4));
  // Alinha o total calórico final para bater exatamente com P*4 + C*4 + G*9
  kcalAlvo = kcalProtGord + (carbG * 4);
  const aguaMl = Math.round(peso * 35);

  return {
    tmb,
    gasto,
    kcalAlvo,
    protG,
    carbG,
    gordG,
    aguaMl
  };
}

function atualizarCardsCalculadoraMetabolica(peso, alturaRaw, bf, bfOrigemTxt) {
  const tmbEl = document.getElementById('calc-tmb');
  const gastoEl = document.getElementById('calc-gasto');
  const imcEl = document.getElementById('calc-imc-status');
  const bfOrigEl = document.getElementById('calc-bf-origem');
  const kcalEl = document.getElementById('calc-macro-kcal');
  const protEl = document.getElementById('calc-macro-prot');
  const carbEl = document.getElementById('calc-macro-carb');
  const gordEl = document.getElementById('calc-macro-gord');

  if (!peso || peso <= 0) {
    if (tmbEl) tmbEl.textContent = '-- kcal';
    if (gastoEl) gastoEl.textContent = '-- kcal';
    if (imcEl) imcEl.textContent = '--';
    if (bfOrigEl) bfOrigEl.textContent = '--';
    if (kcalEl) kcalEl.textContent = '-- kcal';
    if (protEl) protEl.textContent = '-- g';
    if (carbEl) carbEl.textContent = '-- g';
    if (gordEl) gordEl.textContent = '-- g / -- ml';
    return;
  }

  const alturaCm = normalizarAlturaCm(alturaRaw);
  const altM = alturaCm / 100;
  if (imcEl) {
    if (altM > 0) {
      const imc = peso / (altM * altM);
      imcEl.textContent = `${imc.toFixed(1)} (${classificarIMC(imc)})`;
    } else {
      imcEl.textContent = '--';
    }
  }

  if (bfOrigEl) {
    bfOrigEl.textContent = bf > 0 ? `${bf.toFixed(1)}% • ${bfOrigemTxt || 'Registrado'}` : 'Aguardando medidas';
  }

  const calc = calcularMacrosRecomendados(
    peso,
    alturaCm,
    Number(db.perfil.idade) || 30,
    db.perfil.sexo,
    Number(db.perfil.metaPeso) || 0
  );

  if (calc) {
    if (tmbEl) tmbEl.textContent = `${calc.tmb} kcal`;
    if (gastoEl) gastoEl.textContent = `${calc.gasto} kcal`;
    if (kcalEl) kcalEl.textContent = `${calc.kcalAlvo} kcal`;
    if (protEl) protEl.textContent = `${calc.protG} g`;
    if (carbEl) carbEl.textContent = `${calc.carbG} g`;
    if (gordEl) gordEl.textContent = `${calc.gordG} g / ${calc.aguaMl} ml`;
  }
}

function recalcularPreviewAvaliacao() {
  const peso = parseFloat(document.getElementById('e-peso')?.value) || 0;
  const altura = normalizarAlturaCm(document.getElementById('e-altura')?.value) || normalizarAlturaCm(db.perfil.altura);
  const pescoco = parseFloat(document.getElementById('e-pescoco')?.value) || 0;
  const cintura = parseFloat(document.getElementById('e-cintura')?.value) || 0;
  const quadril = parseFloat(document.getElementById('e-quadril')?.value) || 0;
  const bfManual = parseFloat(document.getElementById('e-bf')?.value) || 0;

  let bf = bfManual > 0 && bfManual < 100 ? bfManual : 0;
  let bfOrigem = bf > 0 ? (pdfTempAvaliacao ? 'Laudo PDF' : 'Manual / Bioimpedância') : '';

  if (!bf && altura > 0 && pescoco > 0 && cintura > 0) {
    const bfEstimado = calcularGorduraMarinhaEUA(db.perfil.sexo, altura, pescoco, cintura, quadril);
    if (bfEstimado) {
      bf = bfEstimado;
      bfOrigem = 'Marinha EUA (Casa)';
    }
  }

  const mgEl = document.getElementById('e-massa-gorda');
  const mmEl = document.getElementById('e-massa-magra');
  if (peso > 0 && bf > 0) {
    const mg = Number((peso * (bf / 100)).toFixed(1));
    const mm = Number((peso - mg).toFixed(1));
    if (mgEl && !mgEl.dataset.manual) mgEl.value = mg;
    if (mmEl && !mmEl.dataset.manual) mmEl.value = mm;
  } else {
    if (mgEl && !mgEl.dataset.manual) mgEl.value = '';
    if (mmEl && !mmEl.dataset.manual) mmEl.value = '';
  }

  const imcIn = document.getElementById('e-imc');
  const imcClassIn = document.getElementById('e-imc-class');
  if (peso > 0 && altura > 0) {
    const imc = peso / Math.pow(altura / 100, 2);
    if (imcIn && !imcIn.dataset.manual) imcIn.value = imc.toFixed(1);
    if (imcClassIn && !imcClassIn.dataset.manual) imcClassIn.value = classificarIMC(imc);
  } else {
    if (imcIn && !imcIn.dataset.manual) imcIn.value = '';
    if (imcClassIn && !imcClassIn.dataset.manual) imcClassIn.value = '';
  }

  const rcqIn = document.getElementById('e-rcq');
  const rcqRiscoIn = document.getElementById('e-rcq-risco');
  if (cintura > 0 && quadril > 0) {
    const rcq = cintura / quadril;
    if (rcqIn && !rcqIn.dataset.manual) rcqIn.value = rcq.toFixed(2);
    if (rcqRiscoIn && !rcqRiscoIn.dataset.manual) rcqRiscoIn.value = classificarRCQ(rcq, db.perfil.sexo);
  } else {
    if (rcqIn && !rcqIn.dataset.manual) rcqIn.value = '';
    if (rcqRiscoIn && !rcqRiscoIn.dataset.manual) rcqRiscoIn.value = '';
  }

  atualizarCardsCalculadoraMetabolica(peso, altura, bf, bfOrigem);
}

function aplicarMacrosSugeridosNoPerfil() {
  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const u = temAv ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const pesoRef = parseFloat(document.getElementById('e-peso')?.value) || (u ? u.peso : 0);
  if (!pesoRef || pesoRef <= 0) {
    return alert('Informe ou registre pelo menos o seu Peso (kg) para calcular e aplicar as metas.');
  }
  const alturaRef =
    normalizarAlturaCm(document.getElementById('e-altura')?.value) ||
    normalizarAlturaCm(u && u.altura) ||
    normalizarAlturaCm(db.perfil.altura) ||
    170;

  const calc = calcularMacrosRecomendados(
    pesoRef,
    alturaRef,
    Number(db.perfil.idade) || 30,
    db.perfil.sexo,
    Number(db.perfil.metaPeso) || 0
  );
  if (!calc) return;

  db.perfil.metaCal = calc.kcalAlvo;
  db.perfil.metaProt = calc.protG;
  db.perfil.metaAgua = calc.aguaMl;

  salvarDB();
  carregarFormularioPerfil();
  atualizarTudo();
  alert(
    `Metas sincronizadas com a aba Alimentação!\n` +
    `• Calorias: ${db.perfil.metaCal} kcal/dia\n` +
    `• Proteína: ${db.perfil.metaProt} g/dia\n` +
    `• Água: ${db.perfil.metaAgua} ml/dia`
  );
}
window.aplicarMacrosSugeridosNoPerfil = aplicarMacrosSugeridosNoPerfil;
window.aplicarMacrosSugeridosNaDieta = aplicarMacrosSugeridosNoPerfil;

async function lerPdfAvaliacao(event) {
  const file = event.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById('status-pdf');
  const anexoStatusEl = document.getElementById('pdf-anexo-status');
  const summaryEl = document.getElementById('ai-extract-summary');
  if (statusEl) statusEl.textContent = '⏳ Lendo documento e extraindo medidas clínicas...';

  try {
    const arrayBuffer = await file.arrayBuffer();

    const readerDataUrl = new FileReader();
    readerDataUrl.onload = () => {
      pdfTempAvaliacao = {
        nome: file.name,
        dataUrl: file.size <= 2600000 ? readerDataUrl.result : ''
      };
      if (anexoStatusEl) {
        anexoStatusEl.innerHTML = `<span class="pdf-attachment-badge">📎 Anexo pronto: ${escapeHtml(file.name)}</span>`;
      }
    };
    readerDataUrl.readAsDataURL(file);

    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let texto = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const content = await (await pdf.getPage(i)).getTextContent();
      texto += content.items.map(it => it.str).join(' ') + '\n';
    }

    const extrairNum = (rgx) => {
      const m = texto.match(rgx);
      return m ? parseFloat(m[1].replace(',', '.')) : null;
    };
    const extrairTxt = (rgx) => {
      const m = texto.match(rgx);
      return m ? m[1].trim() : null;
    };

    alternarModoAvaliacao('completo');

    const matchData = texto.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    const dataIso = matchData
      ? `${matchData[3]}-${matchData[2]}-${matchData[1]}`
      : obterDataHojeISO();
    document.getElementById('e-data').value = dataIso;

    // Principais medidas & composição
    const peso = extrairNum(/(?:peso atual|peso|massa corporal total|massa corporal)[^\d]{0,25}(\d{2,3}[.,]\d{1,2})/i);
    const alturaRaw = extrairNum(/(?:altura atual|estatura|altura)[^\d]{0,20}(\d{1,3}(?:[.,]\d{1,2})?)/i);
    const altura = alturaRaw ? normalizarAlturaCm(alturaRaw) : null;
    const bf = extrairNum(/(?:percentual de gordura|gordura corporal|%\s*gordura|bf|pgc)[^\d]{0,25}(\d{1,2}[.,]\d{1,2})/i);
    const bfClass = extrairTxt(/(?:classif[,.]?\s*do\s*%\s*de\s*gordura|classifica[çc][ãa]o\s*(?:do\s*)?%\s*gordura)[\s:|]+([A-Za-zÀ-ÿ\s]{3,25}?)(?=\s+(?:massa|peso|circ|dobra|somatório|\d))/i);
    const massaGorda = extrairNum(/(?:massa de gordura|massa gordurosa)[^\d]{0,25}(\d{1,3}[.,]\d{1,2})/i);
    const massaMagra = extrairNum(/(?:massa livre de gordura|massa magra)[^\d]{0,25}(\d{1,3}[.,]\d{1,2})/i);
    const massaResidual = extrairNum(/(?:massa residual)[^\d]{0,25}(\d{1,3}[.,]\d{1,2})/i);
    const imc = extrairNum(/(?:imc|índice de massa corporal)[^\d]{0,25}(\d{2}[.,]\d{1,2})/i);
    const imcClass = extrairTxt(/(?:classifica[çc][ãa]o\s*(?:do\s*)?imc)[\s:|]+([A-Za-zÀ-ÿ\s]{3,25}?)(?=\s+(?:rcq|massa|peso|circ|\d))/i);
    const rcq = extrairNum(/(?:rcq|rela[çc][ãa]o cintura[- ]quadril)[^\d]{0,25}(0[.,]\d{2}|1[.,]\d{2})/i);
    const rcqRisco = extrairTxt(/(?:risco\s*(?:metab[óo]lico|rcq))[\s:|]+([A-Za-zÀ-ÿ\s]{3,25}?)(?=\s+(?:cmb|massa|peso|circ|\d))/i);
    const cmb = extrairNum(/(?:circ\.?\s*musc\.?\s*do\s*bra[çc]o|cmb)[^\d]{0,25}(\d{2}[.,]\d{1,2})/i);
    const cmbClass = extrairTxt(/(?:classifica[çc][ãa]o\s*(?:da\s*)?cmb)[\s:|]+([A-Za-zÀ-ÿ\s]{3,25}?)(?=\s+(?:densidade|massa|peso|circ|\d))/i);
    const densidade = extrairNum(/(?:densidade corporal)[^\d]{0,25}(1[.,]\d{2,4})/i);
    const somaDobras = extrairNum(/(?:somat[óo]rio de dobras)[^\d]{0,25}(\d{2,3}(?:[.,]\d{1,2})?)/i);

    // 7 Dobras cutâneas
    const dTricipital = extrairNum(/(?:dobra tricipital)[^\d]{0,20}(\d{1,3}(?:[.,]\d{1,2})?)/i);
    const dSubescapular = extrairNum(/(?:dobra subescapular)[^\d]{0,20}(\d{1,3}(?:[.,]\d{1,2})?)/i);
    const dAxilar = extrairNum(/(?:dobra axilar m[ée]dia|dobra axilar)[^\d]{0,20}(\d{1,3}(?:[.,]\d{1,2})?)/i);
    const dToracica = extrairNum(/(?:dobra tor[áa]cica|dobra peitoral)[^\d]{0,20}(\d{1,3}(?:[.,]\d{1,2})?)/i);
    const dAbdominal = extrairNum(/(?:dobra abdominal)[^\d]{0,20}(\d{1,3}(?:[.,]\d{1,2})?)/i);
    const dSuprailiaca = extrairNum(/(?:dobra suprail[íi]aca)[^\d]{0,20}(\d{1,3}(?:[.,]\d{1,2})?)/i);
    const dCoxa = extrairNum(/(?:dobra da coxa|dobra coxa)[^\d]{0,20}(\d{1,3}(?:[.,]\d{1,2})?)/i);

    // Circunferências
    const torax = extrairNum(/(?:circunfer[êe]ncia do t[óo]rax|t[óo]rax)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i);
    const ombro = extrairNum(/(?:circunfer[êe]ncia do ombro|ombro)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i);
    const cintura = extrairNum(/(?:circunfer[êe]ncia da cintura|cintura)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i);
    const quadril = extrairNum(/(?:circunfer[êe]ncia do quadril|quadril)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i);
    const abdomen = extrairNum(/(?:circunfer[êe]ncia do abd[ôo]men|abd[ôo]men)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i);
    const bracoEsqRel = extrairNum(/(?:bra[çc]o esq\.?\s*relaxado)[^\d]{0,20}(\d{2}(?:[.,]\d{1,2})?)/i);
    const bracoDirRel = extrairNum(/(?:bra[çc]o dir\.?\s*relaxado)[^\d]{0,20}(\d{2}(?:[.,]\d{1,2})?)/i)
      || extrairNum(/(?:circunfer[êe]ncia do bra[çc]o|bra[çc]o)[^\d]{0,20}(\d{2}(?:[.,]\d{1,2})?)/i);
    const bracoEsqCon = extrairNum(/(?:bra[çc]o esq\.?\s*contra[íi]do)[^\d]{0,20}(\d{2}(?:[.,]\d{1,2})?)/i);
    const bracoDirCon = extrairNum(/(?:bra[çc]o dir\.?\s*contra[íi]do)[^\d]{0,20}(\d{2}(?:[.,]\d{1,2})?)/i);
    const coxaEsq = extrairNum(/(?:coxa (?:medial )?esq\.?)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i);
    const coxaDir = extrairNum(/(?:coxa (?:medial )?dir\.?)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i)
      || extrairNum(/(?:coxa)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i);
    const pantEsq = extrairNum(/(?:panturrilha esq\.?)[^\d]{0,20}(\d{2}(?:[.,]\d{1,2})?)/i);
    const pantDir = extrairNum(/(?:panturrilha dir\.?)[^\d]{0,20}(\d{2}(?:[.,]\d{1,2})?)/i)
      || extrairNum(/(?:panturrilha)[^\d]{0,20}(\d{2}(?:[.,]\d{1,2})?)/i);

    const camposManualPdf = new Set([
      'e-massa-gorda', 'e-massa-magra', 'e-imc', 'e-imc-class', 'e-rcq', 'e-rcq-risco', 'e-soma-dobras'
    ]);

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el && val !== null && val !== undefined && !Number.isNaN(val)) {
        el.value = val;
        if (camposManualPdf.has(id)) el.dataset.manual = 'true';
        return true;
      }
      return false;
    };

    let camposPreenchidos = 0;
    [
      ['e-peso', peso],
      ['e-altura', altura],
      ['e-bf', bf],
      ['e-bf-class', bfClass],
      ['e-massa-gorda', massaGorda],
      ['e-massa-magra', massaMagra],
      ['e-massa-residual', massaResidual],
      ['e-imc', imc],
      ['e-imc-class', imcClass],
      ['e-rcq', rcq],
      ['e-rcq-risco', rcqRisco],
      ['e-cmb', cmb],
      ['e-cmb-class', cmbClass],
      ['e-densidade', densidade],
      ['e-soma-dobras', somaDobras],
      ['e-dobra-tricipital', dTricipital],
      ['e-dobra-subescapular', dSubescapular],
      ['e-dobra-axilar', dAxilar],
      ['e-dobra-toracica', dToracica],
      ['e-dobra-abdominal', dAbdominal],
      ['e-dobra-suprailiaca', dSuprailiaca],
      ['e-dobra-coxa', dCoxa],
      ['e-torax', torax],
      ['e-ombro', ombro],
      ['e-cintura', cintura],
      ['e-quadril', quadril],
      ['e-abdomen', abdomen],
      ['e-braco', bracoDirRel],
      ['e-braco-dir-rel', bracoDirRel],
      ['e-braco-esq-rel', bracoEsqRel],
      ['e-braco-dir-con', bracoDirCon],
      ['e-braco-esq-con', bracoEsqCon],
      ['e-coxa', coxaDir],
      ['e-coxa-dir', coxaDir],
      ['e-coxa-esq', coxaEsq],
      ['e-panturrilha', pantDir],
      ['e-panturrilha-dir', pantDir],
      ['e-panturrilha-esq', pantEsq]
    ].forEach(([id, v]) => {
      if (setVal(id, v)) camposPreenchidos++;
    });

    if (altura && !db.perfil.altura) {
      db.perfil.altura = altura;
    }

    recalcularPreviewAvaliacao();

    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#10b981; font-weight:700;">✓ PDF "${escapeHtml(file.name)}" importado! ${camposPreenchidos} campos preenchidos automaticamente.</span>`;
    }
    if (summaryEl) {
      summaryEl.classList.add('visible');
      summaryEl.innerHTML = `
        <strong>📄 Leitura Concluída (${escapeHtml(file.name)}):</strong><br>
        • Data: <strong>${dataIso}</strong> | Peso: <strong>${peso ?? '--'} kg</strong> | % Gordura: <strong>${bf ?? '--'}%</strong> | Massa Magra: <strong>${massaMagra ?? '--'} kg</strong><br>
        • Cintura: <strong>${cintura ?? '--'} cm</strong> | Quadril: <strong>${quadril ?? '--'} cm</strong> | Somatório Dobras: <strong>${somaDobras ?? '--'} mm</strong><br>
        <small class="text-muted">Revise se desejar e clique em <strong>"Salvar Avaliação & Sincronizar Plataforma"</strong> para gravar no histórico junto com o anexo PDF.</small>
      `;
    }
  } catch (err) {
    if (statusEl) statusEl.textContent = 'Erro ao ler PDF: ' + err.message;
  }
}

async function registrarAvaliacao() {
  const numVal = (id) => {
    const v = parseFloat(String(document.getElementById(id)?.value || '').replace(',', '.'));
    return !isNaN(v) && v > 0 ? v : 0;
  };
  const strVal = (id) => (document.getElementById(id)?.value || '').trim();

  const data = strVal('e-data') || obterDataHojeISO();
  const blocoProf = document.getElementById('bloco-avaliacao-profissional');
  const modoAtual = blocoProf && blocoProf.style.display !== 'none' ? 'profissional' : 'casa';
  const origem = pdfTempAvaliacao ? 'profissional' : modoAtual;

  const peso = numVal('e-peso');
  const altura = normalizarAlturaCm(document.getElementById('e-altura')?.value) || normalizarAlturaCm(db.perfil.altura);
  const pescoco = numVal('e-pescoco');
  const cintura = numVal('e-cintura');
  const abdomen = numVal('e-abdomen');
  const quadril = numVal('e-quadril');
  const torax = numVal('e-torax');
  const ombro = numVal('e-ombro');

  const bracoDirRel = numVal('e-braco-dir-rel');
  const bracoEsqRel = numVal('e-braco-esq-rel');
  const bracoDirCon = numVal('e-braco-dir-con');
  const bracoEsqCon = numVal('e-braco-esq-con');
  const braco = numVal('e-braco') || bracoDirRel || bracoEsqRel;

  const coxaDir = numVal('e-coxa-dir');
  const coxaEsq = numVal('e-coxa-esq');
  const coxa = numVal('e-coxa') || coxaDir || coxaEsq;

  const pantDir = numVal('e-panturrilha-dir');
  const pantEsq = numVal('e-panturrilha-esq');
  const panturrilha = numVal('e-panturrilha') || pantDir || pantEsq;

  const pesoFinal = peso || (db.avaliacoes.length ? db.avaliacoes[db.avaliacoes.length - 1].peso : 0);

  let bf = numVal('e-bf');
  if (bf >= 100) bf = 0;
  let bfOrigem = bf > 0 ? (pdfTempAvaliacao ? 'Laudo / PDF' : 'Manual / Bioimpedância') : '';

  let massaGorda = numVal('e-massa-gorda');
  let massaMagra = numVal('e-massa-magra');

  if (!bf && altura > 0 && pescoco > 0 && cintura > 0) {
    const bfCasa = calcularGorduraMarinhaEUA(db.perfil.sexo, altura, pescoco, cintura, quadril);
    if (bfCasa) {
      bf = bfCasa;
      bfOrigem = 'Fórmula Marinha EUA (Casa)';
    }
  }

  // Derivação coerente entre Peso, % Gordura, Massa Gorda e Massa Magra
  if (pesoFinal > 0) {
    if (bf > 0) {
      if (!massaGorda) massaGorda = Number((pesoFinal * (bf / 100)).toFixed(1));
      if (!massaMagra) massaMagra = Number(Math.max(0, pesoFinal - massaGorda).toFixed(1));
    } else if (massaGorda > 0 && massaGorda < pesoFinal) {
      bf = Number(((massaGorda / pesoFinal) * 100).toFixed(1));
      if (!massaMagra) massaMagra = Number((pesoFinal - massaGorda).toFixed(1));
      bfOrigem = 'Calculado (Massa Gorda)';
    } else if (massaMagra > 0 && massaMagra < pesoFinal) {
      massaGorda = Number((pesoFinal - massaMagra).toFixed(1));
      bf = Number(((massaGorda / pesoFinal) * 100).toFixed(1));
      bfOrigem = 'Calculado (Massa Magra)';
    }
  }

  const bfClass = strVal('e-bf-class');
  const massaResidual = numVal('e-massa-residual');
  const imc = numVal('e-imc') || (pesoFinal && altura ? Number((pesoFinal / Math.pow(altura / 100, 2)).toFixed(1)) : 0);
  const imcClass = strVal('e-imc-class') || (imc ? classificarIMC(imc) : '');
  const rcq = numVal('e-rcq') || (cintura && quadril ? Number((cintura / quadril).toFixed(2)) : 0);
  const rcqRisco = strVal('e-rcq-risco') || (rcq ? classificarRCQ(rcq, db.perfil.sexo) : '');
  const cmb = numVal('e-cmb');
  const cmbClass = strVal('e-cmb-class');
  const densidade = numVal('e-densidade');
  const somaDobras = numVal('e-soma-dobras');

  const dobras = {
    tricipital: numVal('e-dobra-tricipital'),
    subescapular: numVal('e-dobra-subescapular'),
    axilar: numVal('e-dobra-axilar'),
    toracica: numVal('e-dobra-toracica'),
    abdominal: numVal('e-dobra-abdominal'),
    suprailiaca: numVal('e-dobra-suprailiaca'),
    coxa: numVal('e-dobra-coxa')
  };

  const temAlgumaMedida = peso || cintura || quadril || braco || abdomen || torax || coxa || bf || pdfTempAvaliacao;
  if (!temAlgumaMedida) {
    return alert('Preencha pelo menos o Peso ou uma medida corporal para registrar a avaliação.');
  }

  if (altura > 0 && !db.perfil.altura) {
    db.perfil.altura = altura;
  }

  const fotosCopia = { ...fotosTempAvaliacao };
  const novaAvaliacao = {
    id: gerarIdRegistro('av'),
    data,
    origem,
    peso: pesoFinal,
    altura,
    pescoco,
    bf,
    bfOrigem,
    bfClass,
    massaMagra,
    massaGorda,
    massaResidual,
    imc,
    imcClass,
    rcq,
    rcqRisco,
    cmb,
    cmbClass,
    densidade,
    somaDobras,
    cintura,
    abdomen,
    quadril,
    torax,
    ombro,
    braco,
    bracoDirRel,
    bracoEsqRel,
    bracoDirCon,
    bracoEsqCon,
    coxa,
    coxaDir,
    coxaEsq,
    panturrilha,
    panturrilhaDir: pantDir,
    panturrilhaEsq: pantEsq,
    dobras,
    pdfNome: pdfTempAvaliacao ? pdfTempAvaliacao.nome : '',
    pdfDataUrl: pdfTempAvaliacao ? pdfTempAvaliacao.dataUrl : '',
    fotos: fotosCopia
  };

  db.avaliacoes.push(novaAvaliacao);
  db.avaliacoes.sort((a, b) => a.data.localeCompare(b.data));

  const mapaAngulos = { frente: 'Frente', dir: 'Lado Direito', esq: 'Lado Esquerdo', costas: 'Costas' };
  Object.entries(fotosCopia).forEach(([chave, b64]) => {
    if (b64) {
      db.galeria.unshift({
        id: gerarIdRegistro('gal'),
        data,
        angulo: mapaAngulos[chave] || chave,
        peso: pesoFinal,
        foto: b64
      });
    }
  });

  if (activeStudentId && supabaseClient) {
    await supabaseClient.from('assessments').insert({
      student_id: activeStudentId,
      trainer_id: isPerfilGestor() ? currentProfile?.id : null,
      weight: pesoFinal,
      body_fat: bf,
      notes: `[${origem.toUpperCase()}] Cintura: ${cintura}cm | Quadril: ${quadril}cm | Braço: ${braco}cm`,
      recorded_at: data
    });
  }

  fotosTempAvaliacao = {};
  pdfTempAvaliacao = null;
  ['frente', 'dir', 'esq', 'costas'].forEach(a => {
    const prev = document.getElementById('prev-' + a);
    const lbl = document.getElementById('lbl-' + a);
    const camIn = document.getElementById('cam-' + a);
    const galIn = document.getElementById('foto-' + a);
    if (prev) prev.style.display = 'none';
    if (lbl) lbl.style.display = 'block';
    if (camIn) camIn.value = '';
    if (galIn) galIn.value = '';
  });

  [
    'e-peso', 'e-pescoco', 'e-cintura', 'e-abdomen', 'e-quadril', 'e-torax', 'e-ombro',
    'e-braco', 'e-braco-dir-rel', 'e-braco-esq-rel', 'e-braco-dir-con', 'e-braco-esq-con',
    'e-coxa', 'e-coxa-dir', 'e-coxa-esq', 'e-panturrilha', 'e-panturrilha-dir', 'e-panturrilha-esq',
    'e-bf', 'e-bf-class', 'e-massa-magra', 'e-massa-gorda', 'e-massa-residual',
    'e-imc', 'e-imc-class', 'e-rcq', 'e-rcq-risco', 'e-cmb', 'e-cmb-class', 'e-densidade', 'e-soma-dobras',
    'e-dobra-tricipital', 'e-dobra-subescapular', 'e-dobra-axilar',
    'e-dobra-toracica', 'e-dobra-abdominal', 'e-dobra-suprailiaca', 'e-dobra-coxa',
    'pdf-input-avaliacao'
  ].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = '';
      if (el.dataset) el.dataset.manual = '';
    }
  });

  const statusPdf = document.getElementById('status-pdf');
  const anexoStatusPdf = document.getElementById('pdf-anexo-status');
  const summaryPdf = document.getElementById('ai-extract-summary');
  if (statusPdf) statusPdf.textContent = 'Nenhum PDF selecionado ainda.';
  if (anexoStatusPdf) anexoStatusPdf.innerHTML = '';
  if (summaryPdf) {
    summaryPdf.classList.remove('visible');
    summaryPdf.innerHTML = '';
  }

  ganharXP(100);
  carregarFormularioPerfil();
  atualizarTudo();
  alert('Avaliação salva e sincronizada com Dashboard, Comparativos, Dieta e IA!');
}

function abrirPdfAnexoAvaliacao(idx) {
  const av = db.avaliacoes[idx];
  if (!av || !av.pdfDataUrl) {
    return alert('Este documento PDF foi processado localmente (arquivo acima de 2,5 MB) e seus dados numéricos já estão salvos nesta avaliação.');
  }
  const win = window.open();
  if (win) {
    win.document.write(`<iframe src="${av.pdfDataUrl}" style="width:100%; height:100vh; border:none;"></iframe>`);
  }
}

function excluirAvaliacao(idx) {
  if (!confirm('Deseja excluir esta avaliação do histórico?')) return;
  db.avaliacoes.splice(idx, 1);
  salvarDB();
  atualizarTudo();
}

function renderizarAvaliacoes() {
  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const altM = normalizarAlturaCm(db.perfil.altura) / 100;

  if (!temAv) {
    atualizarCardsCalculadoraMetabolica(0, 0, 0, '');
    const histAv = document.getElementById('historico-avaliacoes');
    if (histAv) {
      histAv.innerHTML =
        '<tr><td colspan="10" style="text-align:center; color:#71717a;">Nenhuma avaliação física registrada ainda.</td></tr>';
    }
    const sel1 = document.getElementById('comp-av1'), sel2 = document.getElementById('comp-av2');
    if (sel1 && sel2) {
      sel1.innerHTML = '<option value="">Sem avaliações</option>';
      sel2.innerHTML = '<option value="">Sem avaliações</option>';
    }
    const resComp = document.getElementById('resultado-comparativo');
    if (resComp) {
      resComp.innerHTML =
        '<div class="card text-muted" style="grid-column: 1 / -1;">Nenhuma avaliação registrada para este atleta ainda.</div>';
    }
    const fotosBox = document.getElementById('comparativo-fotos-box');
    if (fotosBox) fotosBox.innerHTML = '';
    const analiseComp = document.getElementById('analise-automatica-comp');
    if (analiseComp) {
      analiseComp.innerHTML =
        '<h4>Diagnóstico Comparativo</h4><p class="text-muted">Adicione avaliações físicas na aba Avaliação & PDF para comparar métricas e fotos nos 4 ângulos.</p>';
    }
    atualizarSelectsComparativoGaleria();
    return;
  }

  const u = db.avaliacoes[db.avaliacoes.length - 1];
  const altEfetivaCm = normalizarAlturaCm(u.altura) || normalizarAlturaCm(db.perfil.altura);
  const origemTxt = u.bfOrigem || (u.origem === 'profissional' || u.pdfNome ? 'Laudo / Profissional' : 'Medição em Casa');
  atualizarCardsCalculadoraMetabolica(u.peso, altEfetivaCm, u.bf || 0, origemTxt);

  const histAv = document.getElementById('historico-avaliacoes');
  if (histAv) {
    histAv.innerHTML = db.avaliacoes
      .map((av, idx) => ({ av, idx }))
      .reverse()
      .map(({ av, idx }) => {
        const qtdFotos = av.fotos ? Object.keys(av.fotos).filter(k => av.fotos[k]).length : 0;
        const mMagra = av.massaMagra || (av.bf ? Number((av.peso * (1 - av.bf / 100)).toFixed(1)) : 0);
        const aM = av.altura ? normalizarAlturaCm(av.altura) / 100 : altM;
        const imcVal = av.imc || (aM > 0 && av.peso > 0 ? Number((av.peso / (aM * aM)).toFixed(1)) : 0);
        const rcqVal = av.rcq || (av.cintura && av.quadril ? Number((av.cintura / av.quadril).toFixed(2)) : 0);
        const cinturaRcqTxt = av.cintura
          ? `${av.cintura} cm${rcqVal ? ' • ' + rcqVal.toFixed(2) : ''}`
          : (rcqVal ? rcqVal.toFixed(2) : '--');

        const badgeOrigem = av.origem === 'profissional' || av.pdfNome
          ? '<span class="badge-emerald">🩺 Completo/PDF</span>'
          : '<span class="badge-emerald">🏠 Casa</span>';
        const pdfCell = av.pdfNome
          ? `<button type="button" class="pdf-attachment-badge" onclick="abrirPdfAnexoAvaliacao(${idx})" title="${escapeHtml(av.pdfNome)}">📄 Ver PDF</button>`
          : '<span class="text-muted">--</span>';

        return `
          <tr>
            <td>${escapeHtml(av.data)}</td>
            <td>${badgeOrigem}</td>
            <td><strong>${Number(av.peso).toFixed(1)} kg</strong></td>
            <td>${av.bf ? Number(av.bf).toFixed(1) + '%' : '--'}</td>
            <td>${mMagra ? Number(mMagra).toFixed(1) + ' kg' : '--'}</td>
            <td>${imcVal ? Number(imcVal).toFixed(1) : '--'}</td>
            <td>${cinturaRcqTxt}</td>
            <td>${qtdFotos} foto(s)</td>
            <td>${pdfCell}</td>
            <td><button type="button" class="btn-danger-sm" onclick="excluirAvaliacao(${idx})">✕</button></td>
          </tr>
        `;
      }).join('');
  }

  const sel1 = document.getElementById('comp-av1'), sel2 = document.getElementById('comp-av2');
  if (sel1 && sel2) {
    const opts = db.avaliacoes.map((a, i) => `<option value="${i}">${a.data} (${a.peso} kg${a.bf ? ' / ' + a.bf + '%' : ''})</option>`).join('');
    sel1.innerHTML = opts;
    sel2.innerHTML = opts;
    sel1.value = 0;
    sel2.value = db.avaliacoes.length - 1;
    gerarComparativo();
  }
  atualizarSelectsComparativoGaleria();
}

function enviarAvaliacaoWhatsApp() {
  if (!db.avaliacoes || db.avaliacoes.length === 0) {
    return alert('Registre pelo menos uma avaliação física antes de enviar pelo WhatsApp.');
  }
  const u = db.avaliacoes[db.avaliacoes.length - 1];
  const mMagra = u.massaMagra || (u.bf ? (u.peso * (1 - u.bf / 100)) : 0);
  const mGorda = u.massaGorda || (u.bf ? (u.peso * (u.bf / 100)) : 0);
  const linhas = [
    `*V3 FITNESS — RESUMO DA AVALIAÇÃO FÍSICA* 📏`,
    `👤 *Atleta:* ${db.perfil.nome}`,
    `📅 *Data:* ${formatarDataBR(u.data)} (${u.origem === 'profissional' ? 'Completa/Laudo' : 'Casa'})`,
    ``,
    `⚖️ *Peso:* ${Number(u.peso).toFixed(1)} kg`
  ];
  if (u.bf) linhas.push(`🔥 *% Gordura:* ${Number(u.bf).toFixed(1)}%`);
  if (mMagra) linhas.push(`💪 *Massa Magra:* ${Number(mMagra).toFixed(1)} kg`);
  if (mGorda) linhas.push(`📉 *Massa Gorda:* ${Number(mGorda).toFixed(1)} kg`);
  if (u.cintura) linhas.push(`📐 *Cintura:* ${u.cintura} cm`);
  if (u.quadril) linhas.push(`📐 *Quadril:* ${u.quadril} cm`);
  if (u.braco) linhas.push(`💪 *Braço:* ${u.braco} cm`);
  linhas.push(``);
  linhas.push(`_Gerado pela plataforma V3 Fitness._`);
  abrirLinkWhatsApp(linhas.join('\n'));
}

function exportarAvaliacaoPDF() {
  if (!db.avaliacoes || db.avaliacoes.length === 0) {
    return alert('Registre pelo menos uma avaliação física antes de exportar o PDF.');
  }
  const u = db.avaliacoes[db.avaliacoes.length - 1];
  const mMagra = u.massaMagra || (u.bf ? (u.peso * (1 - u.bf / 100)) : 0);
  const mGorda = u.massaGorda || (u.bf ? (u.peso * (u.bf / 100)) : 0);
  const html = `
    <div style="font-family:Arial,sans-serif; padding:24px; color:#0f172a;">
      <h2 style="color:#073b3a; margin-bottom:4px;">V3 FITNESS — FICHA DE AVALIAÇÃO FÍSICA</h2>
      <p style="font-size:13px; color:#475569; margin-bottom:16px;">
        <strong>Atleta:</strong> ${escapeHtml(db.perfil.nome)} | <strong>Data:</strong> ${formatarDataBR(u.data)} | <strong>Modo:</strong> ${u.origem === 'profissional' ? 'Completo / Nutricionista' : 'Medição em Casa'}
      </p>
      <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:16px;">
        <tr style="background:#073b3a; color:#fff;">
          <th style="padding:8px;">Peso</th>
          <th style="padding:8px;">% Gordura</th>
          <th style="padding:8px;">Massa Magra</th>
          <th style="padding:8px;">Massa Gorda</th>
          <th style="padding:8px;">Cintura</th>
          <th style="padding:8px;">Quadril</th>
        </tr>
        <tr style="text-align:center; border-bottom:1px solid #cbd5e1;">
          <td style="padding:8px;"><strong>${Number(u.peso).toFixed(1)} kg</strong></td>
          <td style="padding:8px;">${u.bf ? Number(u.bf).toFixed(1) + '%' : '--'}</td>
          <td style="padding:8px;">${mMagra ? Number(mMagra).toFixed(1) + ' kg' : '--'}</td>
          <td style="padding:8px;">${mGorda ? Number(mGorda).toFixed(1) + ' kg' : '--'}</td>
          <td style="padding:8px;">${u.cintura ? u.cintura + ' cm' : '--'}</td>
          <td style="padding:8px;">${u.quadril ? u.quadril + ' cm' : '--'}</td>
        </tr>
      </table>
      <p style="font-size:12.5px; color:#334155;">
        <strong>Demais Medidas:</strong> Pescoço: ${u.pescoco || '--'} cm | Abdômen: ${u.abdomen || '--'} cm | Tórax: ${u.torax || '--'} cm | Braço: ${u.braco || '--'} cm | Coxa: ${u.coxa || '--'} cm | Panturrilha: ${u.panturrilha || '--'} cm
      </p>
    </div>
  `;
  gerarArquivoPDFDireto(html, `v3-avaliacao-${db.perfil.nome.replace(/\s+/g, '-').toLowerCase()}-${u.data}.pdf`);
}

function gerarComparativo() {
  if (!db.avaliacoes || db.avaliacoes.length === 0) return;
  const av1 = db.avaliacoes[Number(document.getElementById('comp-av1')?.value)];
  const av2 = db.avaliacoes[Number(document.getElementById('comp-av2')?.value)];
  if (!av1 || !av2) return;

  const mm1 = av1.massaMagra || (av1.bf ? av1.peso * (1 - av1.bf / 100) : 0);
  const mm2 = av2.massaMagra || (av2.bf ? av2.peso * (1 - av2.bf / 100) : 0);

  const deltaPesoTxt = formatarDelta(av1.peso, av2.peso, 'kg');
  const deltaBfTxt = formatarDelta(av1.bf, av2.bf, '%');
  const deltaMmTxt = formatarDelta(mm1, mm2, 'kg');
  const deltaCinturaTxt = formatarDelta(av1.cintura, av2.cintura, 'cm');

  const printSub = document.getElementById('print-comp-subtitle');
  if (printSub) {
    printSub.textContent = `Atleta: ${db.perfil.nome} | Período: ${av1.data} (${av1.peso} kg) → ${av2.data} (${av2.peso} kg)`;
  }

  document.getElementById('resultado-comparativo').innerHTML = `
    <div class="card"><span class="card-label">Peso</span><h3 class="card-valor">${deltaPesoTxt}</h3></div>
    <div class="card"><span class="card-label">% Gordura</span><h3 class="card-valor">${deltaBfTxt}</h3></div>
    <div class="card"><span class="card-label">Massa Magra</span><h3 class="card-valor">${deltaMmTxt}</h3></div>
    <div class="card"><span class="card-label">Cintura</span><h3 class="card-valor">${deltaCinturaTxt}</h3></div>
  `;

  const angulos = [
    { key: 'frente', titulo: '📷 Frente' },
    { key: 'dir', titulo: '📷 Lado Direito' },
    { key: 'esq', titulo: '📷 Lado Esquerdo' },
    { key: 'costas', titulo: '📷 Costas' }
  ];

  document.getElementById('comparativo-fotos-box').innerHTML = angulos.map(ang => {
    const f1 = av1.fotos && av1.fotos[ang.key];
    const f2 = av2.fotos && av2.fotos[ang.key];
    return `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h4>${ang.titulo}</h4>
          <span class="badge-emerald">ANTES vs DEPOIS</span>
        </div>
        <div class="comp-pair-grid">
          <div class="comp-photo-slot">
            <small class="text-muted"><strong>Antes:</strong> ${av1.data} (${av1.peso} kg)</small>
            ${f1 ? `<img src="${f1}" alt="Antes ${ang.titulo}">` : '<p class="text-muted" style="font-size:12px; margin-top:8px;">Sem foto registrada</p>'}
          </div>
          <div class="comp-photo-slot">
            <small class="text-muted"><strong>Depois:</strong> ${av2.data} (${av2.peso} kg)</small>
            ${f2 ? `<img src="${f2}" alt="Depois ${ang.titulo}">` : '<p class="text-muted" style="font-size:12px; margin-top:8px;">Sem foto registrada</p>'}
          </div>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('analise-automatica-comp').innerHTML = `
    <h4>Diagnóstico Comparativo</h4>
    <p class="text-muted">Período de <strong>${av1.data}</strong> a <strong>${av2.data}</strong>: variação de <strong>${deltaPesoTxt}</strong> no peso${deltaMmTxt !== '--' ? ` e <strong>${deltaMmTxt}</strong> em massa magra` : ''}.</p>
  `;
}

// ================= COMPARTILHAMENTO WHATSAPP & EXPORTAÇÃO PDF DIRETA =================
function gerarArquivoPDFDireto(htmlConteudo, nomeArquivo) {
  if (typeof window.html2pdf === 'function') {
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.width = '800px';
    container.style.background = '#ffffff';
    container.innerHTML = htmlConteudo;
    document.body.appendChild(container);

    window.html2pdf()
      .set({
        margin: 10,
        filename: nomeArquivo,
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      })
      .from(container)
      .save()
      .then(() => {
        document.body.removeChild(container);
      })
      .catch(() => {
        document.body.removeChild(container);
        window.print();
      });
  } else {
    window.print();
  }
}

function abrirLinkWhatsAppDireto(telefone, textoMensagem) {
  const telLimpo = (telefone || '').replace(/\D/g, '');
  const telComDDI = telLimpo
    ? (telLimpo.startsWith('55') ? telLimpo : '55' + telLimpo)
    : '';
  const url = telComDDI
    ? `https://wa.me/${telComDDI}?text=${encodeURIComponent(textoMensagem)}`
    : `https://api.whatsapp.com/send?text=${encodeURIComponent(textoMensagem)}`;
  window.open(url, '_blank');
}

function abrirLinkWhatsApp(textoMensagem) {
  abrirLinkWhatsAppDireto(db.perfil.telefone || '', textoMensagem);
}

function abrirWhatsAppAlunoAtivo() {
  const tel = (db.perfil.telefone || '').trim();
  if (!tel) {
    alert('Este atleta ainda não possui telefone/WhatsApp cadastrado. Preencha o campo na aba Perfil & Anamnese.');
    const btnPerfil = document.querySelector("[onclick*='perfil']");
    if (btnPerfil) btnPerfil.click();
    return;
  }
  abrirLinkWhatsAppDireto(tel, `Olá ${db.perfil.nome}! Aqui é da equipe V3 Fitness.`);
}

function compartilharComparativoWhatsApp() {
  if (!db.avaliacoes || db.avaliacoes.length === 0) {
    return alert('Registre pelo menos uma avaliação física antes de enviar o comparativo.');
  }
  const av1 = db.avaliacoes[Number(document.getElementById('comp-av1')?.value)] || db.avaliacoes[0];
  const av2 = db.avaliacoes[Number(document.getElementById('comp-av2')?.value)] || db.avaliacoes[db.avaliacoes.length - 1];
  const mm1 = av1.massaMagra || (av1.bf ? av1.peso * (1 - av1.bf / 100) : 0);
  const mm2 = av2.massaMagra || (av2.bf ? av2.peso * (1 - av2.bf / 100) : 0);

  const deltaPesoTxt = formatarDelta(av1.peso, av2.peso, 'kg');
  const deltaBfTxt = formatarDelta(av1.bf, av2.bf, '%');
  const deltaMmTxt = formatarDelta(mm1, mm2, 'kg');
  const deltaCinturaTxt = formatarDelta(av1.cintura, av2.cintura, 'cm');

  let linhas = [
    `*V3 FITNESS — COMPARATIVO DE EVOLUÇÃO* 📊`,
    `👤 *Atleta:* ${db.perfil.nome}`,
    `📅 *Período:* ${av1.data} ➔ ${av2.data}`,
    ``,
    `⚖️ *Peso:* ${Number(av1.peso).toFixed(1)} kg ➔ ${Number(av2.peso).toFixed(1)} kg (*${deltaPesoTxt}*)`
  ];
  if (av1.bf > 0 && av2.bf > 0) {
    linhas.push(`🔥 *% Gordura:* ${Number(av1.bf).toFixed(1)}% ➔ ${Number(av2.bf).toFixed(1)}% (*${deltaBfTxt}*)`);
  }
  if (mm1 > 0 && mm2 > 0) {
    linhas.push(`💪 *Massa Magra:* ${mm1.toFixed(1)} kg ➔ ${mm2.toFixed(1)} kg (*${deltaMmTxt}*)`);
  }
  if (av1.cintura > 0 && av2.cintura > 0) {
    linhas.push(`📏 *Cintura:* ${av1.cintura} cm ➔ ${av2.cintura} cm (*${deltaCinturaTxt}*)`);
  }
  if (db.perfil.metaPeso) {
    const faltaMeta = formatarDelta(Number(db.perfil.metaPeso), av2.peso, 'kg');
    linhas.push(``);
    linhas.push(`🎯 *Meta de Peso:* ${Number(db.perfil.metaPeso).toFixed(1)} kg (Diferença atual: ${faltaMeta})`);
  }
  linhas.push(``);
  linhas.push(`_Acompanhamento gerado pelo sistema V3 Fitness._`);
  abrirLinkWhatsApp(linhas.join('\n'));
}

function baixarComparativoPDFDireto() {
  if (!db.avaliacoes || db.avaliacoes.length === 0) {
    return alert('Registre pelo menos uma avaliação física antes de baixar o PDF.');
  }
  gerarComparativo();
  const av1 = db.avaliacoes[Number(document.getElementById('comp-av1')?.value)] || db.avaliacoes[0];
  const av2 = db.avaliacoes[Number(document.getElementById('comp-av2')?.value)] || db.avaliacoes[db.avaliacoes.length - 1];
  const mm1 = av1.massaMagra || (av1.bf ? av1.peso * (1 - av1.bf / 100) : 0);
  const mm2 = av2.massaMagra || (av2.bf ? av2.peso * (1 - av2.bf / 100) : 0);

  const html = `
    <div style="font-family:Arial,sans-serif; padding:24px; color:#0f172a;">
      <h2 style="color:#073b3a; margin-bottom:4px;">V3 FITNESS — COMPARATIVO DE EVOLUÇÃO FÍSICA</h2>
      <p style="font-size:13px; color:#475569; margin-bottom:16px;">
        <strong>Atleta:</strong> ${escapeHtml(db.perfil.nome)} | <strong>Período:</strong> ${formatarDataBR(av1.data)} (${av1.peso} kg) ➔ ${formatarDataBR(av2.data)} (${av2.peso} kg)
      </p>
      <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:18px;">
        <thead>
          <tr style="background:#073b3a; color:#fff;">
            <th style="padding:8px; text-align:left;">Indicador</th>
            <th style="padding:8px;">Antes (${formatarDataBR(av1.data)})</th>
            <th style="padding:8px;">Depois (${formatarDataBR(av2.data)})</th>
            <th style="padding:8px;">Variação</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom:1px solid #cbd5e1;">
            <td style="padding:8px;"><strong>Peso Corporal</strong></td>
            <td style="padding:8px; text-align:center;">${Number(av1.peso).toFixed(1)} kg</td>
            <td style="padding:8px; text-align:center;">${Number(av2.peso).toFixed(1)} kg</td>
            <td style="padding:8px; text-align:center;"><strong>${formatarDelta(av1.peso, av2.peso, 'kg')}</strong></td>
          </tr>
          <tr style="border-bottom:1px solid #cbd5e1; background:#f8fafc;">
            <td style="padding:8px;"><strong>% Gordura</strong></td>
            <td style="padding:8px; text-align:center;">${av1.bf ? Number(av1.bf).toFixed(1) + '%' : '--'}</td>
            <td style="padding:8px; text-align:center;">${av2.bf ? Number(av2.bf).toFixed(1) + '%' : '--'}</td>
            <td style="padding:8px; text-align:center;"><strong>${formatarDelta(av1.bf, av2.bf, '%')}</strong></td>
          </tr>
          <tr style="border-bottom:1px solid #cbd5e1;">
            <td style="padding:8px;"><strong>Massa Magra</strong></td>
            <td style="padding:8px; text-align:center;">${mm1 ? mm1.toFixed(1) + ' kg' : '--'}</td>
            <td style="padding:8px; text-align:center;">${mm2 ? mm2.toFixed(1) + ' kg' : '--'}</td>
            <td style="padding:8px; text-align:center;"><strong>${formatarDelta(mm1, mm2, 'kg')}</strong></td>
          </tr>
          <tr style="border-bottom:1px solid #cbd5e1; background:#f8fafc;">
            <td style="padding:8px;"><strong>Cintura</strong></td>
            <td style="padding:8px; text-align:center;">${av1.cintura ? av1.cintura + ' cm' : '--'}</td>
            <td style="padding:8px; text-align:center;">${av2.cintura ? av2.cintura + ' cm' : '--'}</td>
            <td style="padding:8px; text-align:center;"><strong>${formatarDelta(av1.cintura, av2.cintura, 'cm')}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
  gerarArquivoPDFDireto(html, `v3-comparativo-${db.perfil.nome.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}

function imprimirComparativoPDF() {
  if (!db.avaliacoes || db.avaliacoes.length === 0) {
    return alert('Registre pelo menos uma avaliação física antes de gerar o PDF.');
  }
  gerarComparativo();
  document.body.classList.add('print-comparativo-mode');
  const limparModoImpressao = () => {
    document.body.classList.remove('print-comparativo-mode');
  };
  window.addEventListener('afterprint', limparModoImpressao, { once: true });
  setTimeout(() => {
    window.print();
    setTimeout(limparModoImpressao, 1500);
  }, 150);
}

function compartilharRelatorioWhatsApp() {
  const u = db.avaliacoes && db.avaliacoes.length ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const mm = u ? (u.massaMagra ? Number(u.massaMagra).toFixed(1) + ' kg' : (u.bf ? (u.peso * (1 - u.bf / 100)).toFixed(1) + ' kg' : '--')) : '--';
  const nomePeriodo = periodoRelatorioAtual === 'diario' ? 'Diário' : periodoRelatorioAtual === 'mensal' ? 'Mensal (30d)' : 'Semanal (7d)';
  const msg = [
    `*V3 FITNESS — RELATÓRIO ${nomePeriodo.toUpperCase()}* 📋`,
    `👤 *Atleta:* ${db.perfil.nome}`,
    `🎯 *Objetivo:* ${db.perfil.objetivos || 'Evolução Física'}`,
    ``,
    `⚖️ *Peso Atual:* ${u ? Number(u.peso).toFixed(1) + ' kg' : '--'}`,
    `🔥 *% Gordura:* ${u && u.bf ? Number(u.bf).toFixed(1) + '%' : '--'}`,
    `💪 *Massa Magra:* ${mm}`,
    `📏 *Cintura:* ${u && u.cintura ? u.cintura + ' cm' : '--'}`,
    `🏆 *XP Acumulado:* ${db.xp} XP`,
    ``,
    `_Enviado via V3 Fitness_`
  ].join('\n');
  abrirLinkWhatsApp(msg);
}

function atualizarSelectsComparativoGaleria() {
  const s1 = document.getElementById('comp-gal-1');
  const s2 = document.getElementById('comp-gal-2');
  const box = document.getElementById('comparativo-galeria-box');
  if (!s1 || !s2 || !box) return;
  if (!db.galeria || db.galeria.length === 0) {
    s1.innerHTML = '<option value="">Nenhuma foto na galeria</option>';
    s2.innerHTML = '<option value="">Nenhuma foto na galeria</option>';
    box.innerHTML = '<div class="text-muted" style="grid-column: 1 / -1; font-size:13px;">Publique fotos na aba <strong>Evolução Corporal</strong> para compará-las aqui lado a lado.</div>';
    return;
  }
  const opts = db.galeria.map((g, idx) => `<option value="${idx}">${g.data} — ${escapeHtml(g.angulo)} (${escapeHtml(g.peso)} kg)</option>`).join('');
  s1.innerHTML = opts;
  s2.innerHTML = opts;
  s1.value = db.galeria.length > 1 ? db.galeria.length - 1 : 0;
  s2.value = 0;
  gerarComparativoGaleria();
}

function gerarComparativoGaleria() {
  const s1 = document.getElementById('comp-gal-1');
  const s2 = document.getElementById('comp-gal-2');
  const box = document.getElementById('comparativo-galeria-box');
  if (!s1 || !s2 || !box || !db.galeria.length) return;
  const g1 = db.galeria[Number(s1.value)];
  const g2 = db.galeria[Number(s2.value)];
  if (!g1 || !g2) return;
  box.innerHTML = `
    <div class="card">
      <span class="badge-emerald">ANTES • ${escapeHtml(g1.angulo)}</span>
      <p class="text-muted" style="margin:6px 0;">Data: <strong>${escapeHtml(g1.data)}</strong> • Peso: <strong>${escapeHtml(g1.peso)} kg</strong></p>
      <img src="${g1.foto}" class="galeria-img" style="margin-bottom:0;">
    </div>
    <div class="card">
      <span class="badge-emerald">DEPOIS • ${escapeHtml(g2.angulo)}</span>
      <p class="text-muted" style="margin:6px 0;">Data: <strong>${escapeHtml(g2.data)}</strong> • Peso: <strong>${escapeHtml(g2.peso)} kg</strong></p>
      <img src="${g2.foto}" class="galeria-img" style="margin-bottom:0;">
    </div>
  `;
}

// ================= ANALÍTICO & ASSISTENTE IA AVANÇADO =================
function renderizarAnalitico(dias = 365) {
  const isLight = document.body.classList.contains('light-theme');
  const tickColor = isLight ? '#475569' : '#a1a1aa';
  const limiteMs = dias * 86400000;
  const hojeLocalMs = parseDataISOLocal(obterDataHojeISO()).getTime();

  const avsFiltradas = dias >= 365
    ? db.avaliacoes
    : db.avaliacoes.filter(a => {
        const diff = hojeLocalMs - parseDataISOLocal(a.data).getTime();
        return diff >= 0 && diff <= limiteMs;
      });
  const treinosFiltrados = dias >= 365
    ? db.historicoTreinos
    : db.historicoTreinos.filter(h => {
        const diff = hojeLocalMs - parseDataISOLocal(h.data).getTime();
        return diff >= 0 && diff <= limiteMs;
      });

  const ctx1 = document.getElementById('chartAnaliticoBF');
  if (ctx1) {
    if (chartAnBF) chartAnBF.destroy();
    chartAnBF = new Chart(ctx1, {
      type: 'line',
      data: {
        labels: avsFiltradas.map(a => a.data),
        datasets: [{ label: '% Gordura', data: avsFiltradas.map(a => a.bf), borderColor: '#10b981', tension: 0.3 }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } }
      }
    });
  }

  const ctx2 = document.getElementById('chartAnaliticoVol');
  if (ctx2) {
    if (chartAnVol) chartAnVol.destroy();
    const hist = [...treinosFiltrados].reverse();
    chartAnVol = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: hist.map(h => h.data),
        datasets: [{ label: 'Volume (kg)', data: hist.map(h => h.volume), backgroundColor: '#10b981', borderRadius: 5 }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } }
      }
    });
  }
}

function coletarResumoDadosParaIA() {
  const hoje = obterDataHojeISO();
  const avs = (db.avaliacoes || []).map(a => ({
    data: a.data,
    origem: a.origem || 'casa',
    peso: a.peso,
    bf: a.bf,
    massaMagra: a.massaMagra,
    cintura: a.cintura,
    abdomen: a.abdomen,
    quadril: a.quadril,
    braco: a.braco,
    somaDobras: a.somaDobras,
    qtdFotos: a.fotos ? Object.keys(a.fotos).filter(k => a.fotos[k]).length : 0
  }));
  const treinos = (db.treinos || []).map(t => ({
    divisao: t.divisao,
    exercicio: t.exercicio,
    series: t.series,
    reps: t.reps,
    carga: t.carga
  }));
  const corridas = (db.corridas || []).slice(-10).map(c => ({
    data: c.data,
    tipo: c.tipo,
    distanciaKm: c.distancia,
    tempoMin: c.tempo,
    fc: c.fc
  }));
  const refeicoes = (db.refeicoes || []).filter(r => (r.data || hoje) === hoje).map(r => ({
    refeicao: r.refeicao,
    alimento: r.alimento,
    kcal: r.kcal,
    prot: r.prot,
    carb: r.carb
  }));
  return {
    perfil: {
      nome: db.perfil.nome,
      sexo: db.perfil.sexo,
      idade: db.perfil.idade,
      alturaCm: normalizarAlturaCm(db.perfil.altura) || '',
      metaPesoKg: db.perfil.metaPeso,
      metaAguaMl: db.perfil.metaAgua,
      metaProtG: db.perfil.metaProt,
      metaCalKcal: db.perfil.metaCal,
      eventoNome: db.perfil.eventoNome,
      eventoData: db.perfil.eventoData,
      objetivos: db.perfil.objetivos,
      lesoes: db.perfil.lesoes,
      restricoes: db.perfil.restricoes,
      rotina: db.perfil.rotina
    },
    avaliacoes: avs,
    fichaTreinoAtual: treinos,
    historicoTreinosRecentes: (db.historicoTreinos || []).slice(0, 15),
    corridasRecentes: corridas,
    alimentacaoHoje: {
      aguaMl: obterAguaNaData(hoje),
      refeicoes
    },
    agendaProxima: (db.calendario || []).filter(ev => !ev.concluido).slice(0, 10),
    xp: db.xp
  };
}

function alternarVisaoDiagnosticoIA(visao) {
  abaVisaoDiagnosticoIA = visao;
  gerarAnaliseIA();
}

async function executarDiagnosticoIA() {
  if (carregandoDiagnosticoIA) return;
  carregandoDiagnosticoIA = true;
  gerarAnaliseIA();
  try {
    const resp = await fetch('/api/ia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'diagnostico',
        role: currentProfile?.role || 'student',
        studentData: coletarResumoDadosParaIA()
      })
    });
    const data = await resp.json();
    if (!resp.ok || !data.diagnostico) {
      throw new Error(data.error || 'Falha ao gerar diagnóstico com IA.');
    }
    db.diagnosticoIA = {
      geradoEm: new Date().toLocaleString('pt-BR'),
      ...data.diagnostico
    };
    salvarDB();
  } catch (err) {
    alert('Não foi possível gerar o diagnóstico agora: ' + err.message);
  } finally {
    carregandoDiagnosticoIA = false;
    gerarAnaliseIA();
  }
}

function formatarTextoIA(texto) {
  if (!texto) return '';
  return escapeHtml(texto)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

function gerarAnaliseIA() {
  const hoje = obterDataHojeISO();
  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const u = temAv ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const protHoje = Number(db.refeicoes.filter(r => (r.data || hoje) === hoje).reduce((a, r) => a + (Number(r.prot) || 0), 0).toFixed(1));
  const aguaHojeVal = obterAguaNaData(hoje);
  const totalKm = db.corridas.reduce((a, c) => a + (Number(c.distancia) || 0), 0).toFixed(1);
  const compTxt = u
    ? `Peso em <strong>${u.peso} kg</strong>${u.bf ? ` com <strong>${u.bf}%</strong> de gordura corporal` : ''}.`
    : 'Nenhuma avaliação física registrada ainda.';

  const el = document.getElementById('ia-relatorio-automatico');
  if (el) {
    const diag = db.diagnosticoIA;
    const corStatus = !diag
      ? '#10b981'
      : diag.statusGeral === 'Risco Elevado'
        ? '#ef4444'
        : diag.statusGeral === 'Atenção Necessária'
          ? '#f59e0b'
          : '#10b981';

    let blocoDiagnostico = '';
    if (carregandoDiagnosticoIA) {
      blocoDiagnostico = `
        <div style="margin-top:14px; padding:16px; border-radius:10px; border:1px solid rgba(16,185,129,0.35); background:rgba(16,185,129,0.06);">
          <strong>⏳ Analisando histórico completo de avaliações, cargas, RPE, macros e lesões...</strong>
          <p class="text-muted" style="margin-top:6px; font-size:13px;">A IA está cruzando os indicadores do atleta para gerar o parecer técnico e o plano da semana.</p>
        </div>
      `;
    } else if (diag) {
      const riscosHtml = Array.isArray(diag.riscos) && diag.riscos.length
        ? diag.riscos.map(r => {
            const corRisco = r.nivel === 'alto' ? '#ef4444' : r.nivel === 'moderado' ? '#f59e0b' : '#10b981';
            const labelRisco = r.nivel === 'alto' ? 'RISCO ALTO' : r.nivel === 'moderado' ? 'ATENÇÃO' : 'SEGURO';
            return `
              <div style="padding:10px 12px; border-radius:8px; border-left:3px solid ${corRisco}; background:rgba(255,255,255,0.03); margin-bottom:8px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                  <strong>${escapeHtml(r.titulo)}</strong>
                  <span style="font-size:11px; font-weight:700; color:${corRisco};">${labelRisco}</span>
                </div>
                <p class="text-muted" style="font-size:12.5px; margin-top:4px;">${escapeHtml(r.detalhe)}</p>
              </div>
            `;
          }).join('')
        : '<p class="text-muted">Nenhum risco crítico detectado nos registros atuais.</p>';

      const conteudoVisao = abaVisaoDiagnosticoIA === 'treinador' && diag.analiseTreinador
        ? `
          <div style="display:grid; gap:10px; margin-top:12px;">
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>📐 Composição Corporal & Evolução</strong>
              <p class="text-muted" style="margin-top:4px; font-size:13px;">${escapeHtml(diag.analiseTreinador.composicaoCorporal || '-')}</p>
            </div>
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>🏋️ Carga, Volume, Fadiga (RPE) & Lesões</strong>
              <p class="text-muted" style="margin-top:4px; font-size:13px;">${escapeHtml(diag.analiseTreinador.cargaEFadiga || '-')}</p>
            </div>
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>🥗 Nutrição (g/kg) & Recuperação</strong>
              <p class="text-muted" style="margin-top:4px; font-size:13px;">${escapeHtml(diag.analiseTreinador.nutricaoERecuperacao || '-')}</p>
            </div>
            <div style="padding:12px; border-radius:8px; border:1px solid rgba(16,185,129,0.3); background:rgba(16,185,129,0.06);">
              <strong>🎯 Ajustes Técnicos Recomendados ao Treinador</strong>
              <ul style="margin:6px 0 0 18px; font-size:13px;">
                ${(diag.analiseTreinador.ajustesSugeridos || []).map(item => `<li style="margin-bottom:4px;">${escapeHtml(item)}</li>`).join('')}
              </ul>
            </div>
          </div>
        `
        : `
          <div style="display:grid; gap:10px; margin-top:12px;">
            <div style="padding:12px; border-radius:8px; background:rgba(16,185,129,0.06); border:1px solid rgba(16,185,129,0.25);">
              <strong>✅ O que está funcionando bem</strong>
              <ul style="margin:6px 0 0 18px; font-size:13px;">
                ${(diag.analiseAluno?.pontosFortes || []).map(item => `<li style="margin-bottom:4px;">${escapeHtml(item)}</li>`).join('')}
              </ul>
            </div>
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>⚠️ Pontos de Atenção</strong>
              <ul style="margin:6px 0 0 18px; font-size:13px;">
                ${(diag.analiseAluno?.pontosMelhoria || []).map(item => `<li style="margin-bottom:4px;">${escapeHtml(item)}</li>`).join('')}
              </ul>
            </div>
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>🚀 Plano de Ação para esta Semana</strong>
              <ol style="margin:6px 0 0 18px; font-size:13px;">
                ${(diag.analiseAluno?.planoAcaoSemana || []).map(item => `<li style="margin-bottom:4px;">${escapeHtml(item)}</li>`).join('')}
              </ol>
            </div>
          </div>
        `;

      blocoDiagnostico = `
        <div style="margin-top:16px; padding-top:14px; border-top:1px solid rgba(255,255,255,0.08);">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
            <div>
              <span style="display:inline-block; padding:4px 10px; border-radius:999px; font-size:12px; font-weight:700; color:#fff; background:${corStatus};">
                ${escapeHtml(diag.statusGeral || 'Diagnóstico Concluído')} • Nota ${diag.score ?? '--'}/100
              </span>
              <small class="text-muted" style="display:block; margin-top:4px;">Gerado em ${escapeHtml(diag.geradoEm || 'agora')}</small>
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="${abaVisaoDiagnosticoIA === 'aluno' ? 'btn-concluir' : 'btn-outline'}" style="padding:6px 12px; font-size:12px;" onclick="alternarVisaoDiagnosticoIA('aluno')">🏃 Visão do Aluno</button>
              <button type="button" class="${abaVisaoDiagnosticoIA === 'treinador' ? 'btn-concluir' : 'btn-outline'}" style="padding:6px 12px; font-size:12px;" onclick="alternarVisaoDiagnosticoIA('treinador')">📋 Parecer Técnico (Treinador)</button>
            </div>
          </div>
          <p style="font-size:13.5px; margin-bottom:12px;">${escapeHtml(diag.resumoExecutivo || '')}</p>
          <div style="margin-bottom:12px;">
            <strong style="display:block; margin-bottom:6px; font-size:13px;">🛡️ Radar de Riscos e Alertas</strong>
            ${riscosHtml}
          </div>
          ${conteudoVisao}
        </div>
      `;
    }

    el.innerHTML = `
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
        <div>
          • <strong>Composição Atual:</strong> ${compTxt}<br>
          • <strong>Aderência Nutricional:</strong> Consumiu <strong>${protHoje}g</strong> de proteína hoje (meta: ${db.perfil.metaProt || 150}g) e <strong>${aguaHojeVal}ml</strong> de água.<br>
          • <strong>Volume de Treino:</strong> ${db.historicoTreinos.length} sessões de força concluídas e ${totalKm} km acumulados na corrida.
        </div>
      </div>
      ${blocoDiagnostico}
    `;
  }
  renderizarChatIA();
}

function renderizarChatIA() {
  const box = document.getElementById('ia-resposta-chat');
  if (!box) return;
  const mensagensHtml = chatHistoricoIA.length
    ? chatHistoricoIA.map(m => `
        <div style="padding:10px 12px; border-radius:10px; margin-bottom:8px; ${
          m.autor === 'user'
            ? 'background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.3); margin-left:18px;'
            : 'background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); margin-right:18px;'
        }">
          <small style="font-weight:700; color:${m.autor === 'user' ? '#10b981' : '#a1a1aa'}; display:block; margin-bottom:4px;">
            ${m.autor === 'user' ? 'Você' : '🤖 Consultor IA V3'}
          </small>
          <div style="font-size:13.5px; line-height:1.5;">${formatarTextoIA(m.texto)}</div>
        </div>
      `).join('')
    : '<p class="text-muted" style="font-size:13px; margin-bottom:10px;">Pergunte qualquer dúvida sobre treino, dieta, suplementação, substituição de alimentos ou sobre a evolução atual do aluno.</p>';

  box.innerHTML = `
    <div style="max-height:320px; overflow-y:auto; margin-bottom:10px; padding-right:4px;">
      ${mensagensHtml}
      ${carregandoChatIA ? '<div class="text-muted" style="font-size:13px;">⏳ Analisando dados do atleta e formulando resposta...</div>' : ''}
    </div>
    <div style="display:flex; gap:8px; flex-wrap:wrap;">
      <input
        type="text"
        id="ia-chat-input"
        placeholder="Digite sua dúvida aqui (ex: Posso trocar arroz por batata? Como melhorar meu treino A?)..."
        style="flex:1; min-width:220px;"
        onkeydown="if(event.key==='Enter'){ event.preventDefault(); enviarPerguntaLivreIA(); }"
        ${carregandoChatIA ? 'disabled' : ''}
      >
      <button type="button" class="btn-concluir" style="width:auto; padding:10px 18px;" onclick="enviarPerguntaLivreIA()" ${carregandoChatIA ? 'disabled' : ''}>
        Enviar
      </button>
    </div>
  `;
}

async function enviarPerguntaLivreIA(perguntaPronta = null) {
  if (carregandoChatIA) return;
  const input = document.getElementById('ia-chat-input');
  const texto = (perguntaPronta || (input ? input.value : '')).trim();
  if (!texto) return;
  if (input) input.value = '';
  chatHistoricoIA.push({ autor: 'user', texto });
  carregandoChatIA = true;
  renderizarChatIA();
  try {
    const resp = await fetch('/api/ia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'chat',
        role: currentProfile?.role || 'student',
        studentData: coletarResumoDadosParaIA(),
        question: texto,
        history: chatHistoricoIA
      })
    });
    const data = await resp.json();
    if (!resp.ok || !data.reply) {
      throw new Error(data.error || 'Erro ao obter resposta da IA.');
    }
    chatHistoricoIA.push({ autor: 'ai', texto: data.reply });
  } catch (err) {
    chatHistoricoIA.push({
      autor: 'ai',
      texto: '⚠️ Não foi possível conectar com a IA: ' + err.message
    });
  } finally {
    carregandoChatIA = false;
    renderizarChatIA();
  }
}

function perguntarIA(tema) {
  const projecaoMeta = 'Com base no meu peso atual e na minha meta de peso, qual é a projeção realista de prazo e o que preciso manter na rotina?';
  const mapaPerguntas = {
    overtraining: 'Analise meu volume de treino e meu RPE médio atual. Estou com risco de fadiga excessiva ou overtraining?',
    macros: 'Avalie minha ingestão de proteínas e calorias de hoje em relação ao meu peso e objetivo. O que devo ajustar?',
    evolucao: projecaoMeta,
    meta: projecaoMeta
  };
  enviarPerguntaLivreIA(mapaPerguntas[tema] || tema);
}

// ================= CALENDÁRIO / AGENDA COMPLETA =================
function adicionarEventoCalendario() {
  const dataEl = document.getElementById('cal-data');
  const horaEl = document.getElementById('cal-hora');
  const tipoEl = document.getElementById('cal-tipo');
  const localEl = document.getElementById('cal-local');
  const tituloEl = document.getElementById('cal-titulo');
  const obsEl = document.getElementById('cal-obs');

  const data = dataEl ? dataEl.value : '';
  const hora = horaEl ? horaEl.value : '';
  const tipo = tipoEl ? tipoEl.value : 'Treino';
  const local = localEl ? localEl.value : 'Presencial';
  const titulo = tituloEl ? tituloEl.value.trim() : '';
  const obs = obsEl ? obsEl.value.trim() : '';

  if (!data || !titulo) return alert('Informe a data e a atividade para agendar.');

  if (!Array.isArray(db.calendario)) db.calendario = [];
  db.calendario.push({
    id: gerarIdRegistro('ev'),
    data,
    hora,
    tipo,
    local,
    titulo,
    obs,
    concluido: false,
    xpConcedido: false
  });

  db.calendario.sort((a, b) => {
    const ka = `${a.data} ${a.hora || '00:00'}`;
    const kb = `${b.data} ${b.hora || '00:00'}`;
    return ka.localeCompare(kb);
  });

  salvarDB();
  if (tituloEl) tituloEl.value = '';
  if (obsEl) obsEl.value = '';
  renderizarCalendario();
}

function alternarEventoCalendario(idx) {
  if (!db.calendario || !db.calendario[idx]) return;
  const ev = db.calendario[idx];
  const estavaConcluido = Boolean(ev.concluido);
  ev.concluido = !estavaConcluido;
  if (!estavaConcluido && !ev.xpConcedido) {
    ev.xpConcedido = true;
    ganharXP(15);
  } else {
    salvarDB();
  }
  atualizarTudo();
}

function excluirEventoCalendario(idx) {
  if (!db.calendario || !db.calendario[idx]) return;
  db.calendario.splice(idx, 1);
  salvarDB();
  renderizarCalendario();
}

function enviarAgendaWhatsApp() {
  const pendentes = (db.calendario || []).filter(ev => !ev.concluido);
  if (pendentes.length === 0) {
    return alert('Não há compromissos pendentes na agenda para enviar.');
  }
  const linhas = [
    `*V3 FITNESS — AGENDA DO ATLETA* 📅`,
    `👤 *Atleta:* ${db.perfil.nome}`,
    ``,
    ...pendentes.slice(0, 12).map(ev =>
      `• *${formatarDataBR(ev.data)}${ev.hora ? ' às ' + ev.hora : ''}* — ${ev.tipo}: ${ev.titulo}${ev.local ? ' (' + ev.local + ')' : ''}`
    ),
    ``,
    `_Enviado via V3 Fitness_`
  ];
  abrirLinkWhatsApp(linhas.join('\n'));
}

function exportarAgendaPDF() {
  const todos = Array.isArray(db.calendario) ? db.calendario : [];
  if (!todos.length) {
    return alert('Agende pelo menos uma atividade antes de exportar a agenda em PDF.');
  }
  const html = `
    <div style="font-family:Arial,sans-serif; padding:24px; color:#0f172a;">
      <h2 style="color:#073b3a; margin-bottom:4px;">V3 FITNESS — CRONOGRAMA E AGENDA</h2>
      <p style="font-size:13px; color:#475569; margin-bottom:16px;">
        <strong>Atleta:</strong> ${escapeHtml(db.perfil.nome)} | <strong>Emitido em:</strong> ${formatarDataBR(obterDataHojeISO())}
      </p>
      <table style="width:100%; border-collapse:collapse; font-size:13px;">
        <thead>
          <tr style="background:#073b3a; color:#ffffff;">
            <th style="padding:8px; text-align:left;">Data / Hora</th>
            <th style="padding:8px; text-align:left;">Tipo</th>
            <th style="padding:8px; text-align:left;">Atividade</th>
            <th style="padding:8px; text-align:center;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${todos.map((ev, i) => `
            <tr style="background:${i % 2 === 0 ? '#f8fafc' : '#ffffff'}; border-bottom:1px solid #cbd5e1;">
              <td style="padding:8px;">${formatarDataBR(ev.data)} ${ev.hora ? '• ' + escapeHtml(ev.hora) : ''}</td>
              <td style="padding:8px;">${escapeHtml(ev.tipo)}</td>
              <td style="padding:8px;"><strong>${escapeHtml(ev.titulo)}</strong> ${ev.local ? '(' + escapeHtml(ev.local) + ')' : ''}</td>
              <td style="padding:8px; text-align:center;">${ev.concluido ? 'Concluído' : 'Pendente'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  gerarArquivoPDFDireto(html, `v3-agenda-${db.perfil.nome.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}

function renderizarCalendario() {
  const todos = Array.isArray(db.calendario) ? db.calendario : [];
  const pendentes = todos.filter(e => !e.concluido);
  const concluidos = todos.filter(e => e.concluido);

  setTextSafe('ag-total', String(todos.length));
  setTextSafe('ag-pendentes', String(pendentes.length));
  setTextSafe('ag-concluidos', String(concluidos.length));
  setTextSafe(
    'ag-proximo',
    pendentes.length > 0
      ? `${formatarDataBR(pendentes[0].data)} • ${pendentes[0].titulo}`
      : 'Nenhum pendente'
  );

  const el = document.getElementById('lista-calendario');
  if (!el) return;
  const filtroStatus = document.getElementById('cal-filtro-status')?.value || 'TODOS';
  const filtroTipo = document.getElementById('cal-filtro-tipo')?.value || 'TODOS';
  const hojeStr = obterDataHojeISO();

  const filtrados = todos
    .map((ev, i) => ({ ev, i }))
    .filter(({ ev }) => {
      if (filtroStatus === 'PENDENTES' && ev.concluido) return false;
      if (filtroStatus === 'CONCLUIDOS' && !ev.concluido) return false;
      if (filtroTipo !== 'TODOS' && ev.tipo !== filtroTipo) return false;
      return true;
    });

  el.innerHTML = filtrados.length
    ? filtrados.map(({ ev, i }) => {
        const atrasado = !ev.concluido && ev.data < hojeStr;
        const dataFormatada = ev.hora ? `${formatarDataBR(ev.data)} • ${escapeHtml(ev.hora)}` : formatarDataBR(ev.data);
        const statusTxt = ev.concluido
          ? '✅ Concluído'
          : atrasado
            ? '⚠️ Atrasado'
            : '⏳ Planejado';
        return `
          <tr>
            <td>${dataFormatada}</td>
            <td>${escapeHtml(ev.tipo)}</td>
            <td style="${ev.concluido ? 'text-decoration:line-through;color:#71717a;' : ''}">
              <strong>${escapeHtml(ev.titulo)}</strong> ${ev.local ? `<small class="text-muted">(${escapeHtml(ev.local)})</small>` : ''}
              ${ev.obs ? `<div class="text-muted" style="font-size:12px;">${escapeHtml(ev.obs)}</div>` : ''}
            </td>
            <td>${statusTxt}</td>
            <td style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn-outline" onclick="alternarEventoCalendario(${i})">${ev.concluido ? 'Reabrir' : 'Concluir'}</button>
              <button class="btn-danger-sm" onclick="excluirEventoCalendario(${i})">✕</button>
            </td>
          </tr>
        `;
      }).join('')
    : '<tr><td colspan="5" style="text-align:center; color:#71717a;">Nenhuma atividade agendada para este filtro.</td></tr>';
}

// ================= GAMIFICAÇÃO, RELATÓRIOS & PERFIL =================
function renderizarGamificacao() {
  const xpAtual = Number(db.xp) || 0;
  const nivel = Math.floor(xpAtual / 200) + 1;
  const hoje = obterDataHojeISO();
  setTextSafe('side-nivel', `Nível ${nivel}`);
  setTextSafe('side-xp', `${xpAtual} XP`);
  const sideBar = document.getElementById('side-xp-bar');
  if (sideBar) sideBar.style.width = `${((xpAtual % 200) / 200) * 100}%`;

  const conquistas = [
    { nome: 'Primeiro Treino', desc: 'Registrou sua primeira sessão', ok: db.historicoTreinos.length >= 1 },
    { nome: 'Corredor Ativo', desc: 'Completou 1 corrida', ok: db.corridas.length >= 1 },
    { nome: 'Evolução Visual', desc: 'Publicou foto na galeria', ok: db.galeria.length >= 1 },
    { nome: 'Hidratação 100%', desc: 'Bateu a meta de água', ok: obterAguaNaData(hoje) >= (Number(db.perfil.metaAgua) || 2500) },
    { nome: 'Avaliação em Dia', desc: '2+ avaliações registradas', ok: db.avaliacoes.length >= 2 },
    { nome: 'Atleta Elite V3', desc: 'Alcançou 500 XP', ok: xpAtual >= 500 }
  ];

  setTextSafe('g-nivel', `Nível ${nivel}`);
  setTextSafe('g-xp', `${xpAtual} XP`);
  setTextSafe('g-medalhas-qtd', `${conquistas.filter(c => c.ok).length} / 6`);
  const grid = document.getElementById('grid-conquistas');
  if (grid) {
    grid.innerHTML = conquistas.map(c => `
      <div class="card medalha-card ${c.ok ? 'desbloqueada' : ''}">
        <span class="badge-emerald">${c.ok ? '🏆 CONQUISTADA' : '🔒 BLOQUEADA'}</span>
        <h3 style="margin-top:8px;">${c.nome}</h3><p class="text-muted">${c.desc}</p>
      </div>
    `).join('');
  }
}

function mudarPeriodoRelatorio(periodo) {
  periodoRelatorioAtual = periodo || 'semanal';
  renderizarRelatorio();
}

function renderizarRelatorio() {
  const el = document.getElementById('folha-impressao');
  if (!el) return;
  const selPeriodo = document.getElementById('relatorio-periodo');
  if (selPeriodo) selPeriodo.value = periodoRelatorioAtual;

  const dRef = dataRotinaSelecionada || obterDataHojeISO();
  const hoje = obterDataHojeISO();
  const diasJanela = periodoRelatorioAtual === 'diario' ? 1 : periodoRelatorioAtual === 'mensal' ? 30 : 7;
  const dataInicioJanela = deslocarDataISO(dRef, -(diasJanela - 1));
  const tituloPeriodo = periodoRelatorioAtual === 'diario'
    ? `Relatório Diário (${formatarDataBR(dRef)})`
    : periodoRelatorioAtual === 'mensal'
      ? `Relatório Mensal — 30 dias (${formatarDataBR(dataInicioJanela)} a ${formatarDataBR(dRef)})`
      : `Relatório Semanal — 7 dias (${formatarDataBR(dataInicioJanela)} a ${formatarDataBR(dRef)})`;

  const u = db.avaliacoes && db.avaliacoes.length ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const mMagra = u
    ? (u.massaMagra ? Number(u.massaMagra).toFixed(1) + ' kg' : (u.bf ? (u.peso * (1 - u.bf / 100)).toFixed(1) + ' kg' : '--'))
    : '--';

  const treinosPeriodo = db.historicoTreinos.filter(h => h.data >= dataInicioJanela && h.data <= dRef);
  const corridasPeriodo = db.corridas.filter(c => c.data >= dataInicioJanela && c.data <= dRef);
  const kmPeriodo = corridasPeriodo.reduce((acc, c) => acc + (Number(c.distancia) || 0), 0);

  let somaAgua = 0;
  let somaProt = 0;
  let somaKcal = 0;
  for (let i = 0; i < diasJanela; i++) {
    const diaI = deslocarDataISO(dRef, -i);
    somaAgua += obterAguaNaData(diaI);
    const refsDia = db.refeicoes.filter(r => (r.data || hoje) === diaI);
    somaProt += refsDia.reduce((acc, r) => acc + (Number(r.prot) || 0), 0);
    somaKcal += refsDia.reduce((acc, r) => acc + (Number(r.kcal) || 0), 0);
  }
  const mediaAgua = Math.round(somaAgua / diasJanela);
  const mediaProt = Math.round(somaProt / diasJanela);
  const mediaKcal = Math.round(somaKcal / diasJanela);

  el.innerHTML = `
    <div style="border-bottom:2px solid #073b3a; padding-bottom:10px; margin-bottom:14px;">
      <h2 style="margin-bottom:4px;">V3 FITNESS — RELATÓRIO OFICIAL DE ACOMPANHAMENTO</h2>
      <p style="font-size:13px;"><strong>Período:</strong> ${tituloPeriodo}</p>
    </div>
    <p style="margin-bottom:12px;">
      <strong>Atleta:</strong> ${escapeHtml(db.perfil.nome)} |
      <strong>Altura:</strong> ${db.perfil.altura ? normalizarAlturaCm(db.perfil.altura) + ' cm' : '--'} |
      <strong>Objetivo:</strong> ${escapeHtml(db.perfil.objetivos || '-')}
    </p>

    <h4 style="margin:14px 0 8px;">1. Composição Corporal Atual</h4>
    <table>
      <tr><th>Peso</th><th>% Gordura</th><th>Massa Magra</th><th>Cintura</th><th>XP Acumulado</th></tr>
      <tr>
        <td>${u ? Number(u.peso).toFixed(1) + ' kg' : '--'}</td>
        <td>${u && u.bf ? Number(u.bf).toFixed(1) + '%' : '--'}</td>
        <td>${mMagra}</td>
        <td>${u && u.cintura ? u.cintura + ' cm' : '--'}</td>
        <td>${db.xp} XP</td>
      </tr>
    </table>

    <h4 style="margin:16px 0 8px;">2. Consistência & Médias no Período</h4>
    <table>
      <tr><th>Treinos Realizados</th><th>Corrida Total</th><th>Média Calórica/Dia</th><th>Média Proteína/Dia</th><th>Média Hidratação/Dia</th></tr>
      <tr>
        <td>${treinosPeriodo.length} sessões</td>
        <td>${kmPeriodo.toFixed(1)} km (${corridasPeriodo.length} corridas)</td>
        <td>${mediaKcal} kcal</td>
        <td>${mediaProt} g</td>
        <td>${mediaAgua} ml</td>
      </tr>
    </table>
  `;
}

function baixarRelatorioPDF() {
  renderizarRelatorio();
  const el = document.getElementById('folha-impressao');
  if (!el) return window.print();
  const html = `<div style="font-family:Arial,sans-serif; padding:20px; color:#0f172a;">${el.innerHTML}</div>`;
  gerarArquivoPDFDireto(html, `v3-relatorio-${periodoRelatorioAtual}-${db.perfil.nome.replace(/\s+/g, '-').toLowerCase()}.pdf`);
}

function carregarFormularioPerfil() {
  const p = db.perfil;
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v;
  };
  setVal('p-nome', p.nome || '');
  setVal('p-sexo', p.sexo || 'masculino');
  setVal('p-idade', p.idade || '');
  setVal('p-telefone', p.telefone || '');
  setVal('p-altura', p.altura ? normalizarAlturaCm(p.altura) : '');
  setVal('p-meta-peso', p.metaPeso || '');
  setVal('p-meta-agua', p.metaAgua || 2500);
  setVal('p-meta-prot', p.metaProt || 150);
  setVal('p-meta-cal', p.metaCal || 2200);
  setVal('p-evento-nome', p.eventoNome || 'Projeto Evolução 360');
  setVal('p-evento-data', p.eventoData || '2026-12-31');
  setVal('p-objetivos', p.objetivos || '');
  setVal('p-lesoes', p.lesoes || '');
  setVal('p-restricoes', p.restricoes || '');
  setVal('p-rotina', p.rotina || '');
}

async function salvarPerfil() {
  const idadeNum = Number(document.getElementById('p-idade').value);
  const alturaNorm = normalizarAlturaCm(document.getElementById('p-altura').value);
  const metaPesoNum = Number(document.getElementById('p-meta-peso').value);
  const metaAguaNum = Number(document.getElementById('p-meta-agua').value);
  const metaProtNum = Number(document.getElementById('p-meta-prot').value);
  const metaCalNum = Number(document.getElementById('p-meta-cal').value);

  db.perfil = {
    ...db.perfil,
    nome: document.getElementById('p-nome').value.trim() || 'Atleta V3',
    sexo: document.getElementById('p-sexo').value,
    idade: idadeNum > 0 ? Math.round(idadeNum) : '',
    telefone: document.getElementById('p-telefone').value,
    altura: alturaNorm > 0 ? alturaNorm : '',
    metaPeso: metaPesoNum > 0 ? metaPesoNum : '',
    metaAgua: metaAguaNum > 0 ? Math.round(metaAguaNum) : 2500,
    metaProt: metaProtNum > 0 ? Math.round(metaProtNum) : 150,
    metaCal: metaCalNum > 0 ? Math.round(metaCalNum) : 2200,
    eventoNome: document.getElementById('p-evento-nome').value || 'Projeto Evolução 360',
    eventoData: document.getElementById('p-evento-data').value || '2026-12-31',
    objetivos: document.getElementById('p-objetivos').value,
    lesoes: document.getElementById('p-lesoes').value,
    restricoes: document.getElementById('p-restricoes').value,
    rotina: document.getElementById('p-rotina').value
  };
  if (activeStudentId && supabaseClient) {
    await supabaseClient.from('profiles').update({ full_name: db.perfil.nome }).eq('id', activeStudentId);
  }
  salvarDB();
  carregarFormularioPerfil();
  atualizarTudo();
  alert('Perfil salvo na nuvem com sucesso!');
}

function exportarBackup() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `v3-fitness-backup-${db.perfil.nome.replace(/\s+/g, '-').toLowerCase()}.json`;
  a.click();
}

function importarBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed.perfil || !Array.isArray(parsed.avaliacoes)) return alert('Arquivo de backup inválido.');
      if (parsed.perfil.altura) {
        parsed.perfil.altura = normalizarAlturaCm(parsed.perfil.altura);
      }
      db = {
        ...criarAlunoBase(parsed.perfil.nome, parsed.perfil.email || ''),
        ...parsed
      };
      salvarDB();
      carregarFormularioPerfil();
      atualizarTudo();
      alert('Backup restaurado e sincronizado com o Supabase!');
    } catch (err) {
      alert('Erro ao ler arquivo JSON: ' + err.message);
    }
  };
  reader.readAsText(file);
}

// ================= ATUALIZAÇÃO GERAL & GRÁFICOS =================
function atualizarTudo() {
  sincronizarInputsDataRotina();
  const dSel = dataRotinaSelecionada || obterDataHojeISO();
  const hoje = obterDataHojeISO();

  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const u = temAv ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const ant = temAv && db.avaliacoes.length > 1 ? db.avaliacoes[db.avaliacoes.length - 2] : u;
  const altM = normalizarAlturaCm(db.perfil.altura) / 100;

  const avatarUrl = db.perfil.foto || `https://ui-avatars.com/api/?name=${encodeURIComponent(db.perfil.nome)}&background=073B3A&color=00D2D3`;
  const headerAv = document.getElementById('header-avatar');
  const perfilPrev = document.getElementById('perfil-preview-foto');
  if (headerAv) headerAv.src = avatarUrl;
  if (perfilPrev) perfilPrev.src = avatarUrl;
  setTextSafe('header-nome-usuario', db.perfil.nome);

  const whatsActiveEl = document.getElementById('active-student-whats-text');
  if (whatsActiveEl) {
    whatsActiveEl.textContent = `📲 WhatsApp: ${db.perfil.telefone || 'Não informado'}`;
  }

  setTextSafe('dash-meta-nome', db.perfil.eventoNome || 'Projeto Evolução 360');
  setTextSafe('dash-meta-data', `Data alvo: ${formatarDataBR(db.perfil.eventoData || '2026-12-31')}`);
  const dtEvento = parseDataISOLocal(db.perfil.eventoData || '2026-12-31');
  const dtHoje = parseDataISOLocal(hoje);
  const dias = Math.max(0, Math.round((dtEvento - dtHoje) / 86400000));
  setTextSafe('dash-dias-restantes', String(dias));
  setTextSafe('d-meta-peso', db.perfil.metaPeso ? `${Number(db.perfil.metaPeso).toFixed(1)} kg` : '-- kg');

  let mGorda = 0;
  let mMagra = 0;

  if (temAv) {
    mGorda = u.massaGorda || (u.bf ? u.peso * (u.bf / 100) : 0);
    mMagra = u.massaMagra || (u.bf ? u.peso - mGorda : 0);
    const altEf = u.altura ? normalizarAlturaCm(u.altura) / 100 : altM;
    const imc = u.imc || (altEf > 0 && u.peso > 0 ? u.peso / (altEf * altEf) : 0);
    const rcq = u.rcq || (u.cintura && u.quadril ? (u.cintura / u.quadril) : 0);

    setTextSafe('d-peso', `${Number(u.peso).toFixed(1)} kg`);
    const diffPeso = Number((u.peso - ant.peso).toFixed(1));
    setTextSafe(
      'd-diff-peso',
      db.avaliacoes.length > 1
        ? (diffPeso !== 0 ? `${diffPeso > 0 ? '+' : ''}${diffPeso.toFixed(1)} kg vs anterior` : 'Estável vs anterior')
        : 'Base inicial'
    );
    setTextSafe('d-bf', u.bf ? `${Number(u.bf).toFixed(1)} %` : '-- %');
    setTextSafe('d-magra', mMagra ? `${Number(mMagra).toFixed(1)} kg` : '-- kg');
    setTextSafe('d-gorda', mGorda ? `${Number(mGorda).toFixed(1)} kg` : '-- kg');
    setTextSafe('d-imc', imc > 0 ? Number(imc).toFixed(1) : '--');
    setTextSafe('d-cintura', u.cintura ? `${u.cintura} cm` : '-- cm');
    setTextSafe('d-rcq', rcq > 0 ? Number(rcq).toFixed(2) : '--');
  } else {
    setTextSafe('d-peso', '-- kg');
    setTextSafe('d-diff-peso', 'Sem avaliação registrada');
    setTextSafe('d-bf', '-- %');
    setTextSafe('d-magra', '-- kg');
    setTextSafe('d-gorda', '-- kg');
    setTextSafe('d-imc', '--');
    setTextSafe('d-cintura', '-- cm');
    setTextSafe('d-rcq', '--');
  }

  // Consistência Diária + Médias 7d / 30d
  const d7Inicio = deslocarDataISO(dSel, -6);
  const d30Inicio = deslocarDataISO(dSel, -29);

  const treinosDia = db.historicoTreinos.filter(h => h.data === dSel).length;
  const treinos7d = db.historicoTreinos.filter(h => h.data >= d7Inicio && h.data <= dSel).length;
  const treinos30d = db.historicoTreinos.filter(h => h.data >= d30Inicio && h.data <= dSel).length;

  const kmDia = db.corridas.filter(c => c.data === dSel).reduce((a, c) => a + (Number(c.distancia) || 0), 0);
  const km7d = db.corridas.filter(c => c.data >= d7Inicio && c.data <= dSel).reduce((a, c) => a + (Number(c.distancia) || 0), 0);
  const km30d = db.corridas.filter(c => c.data >= d30Inicio && c.data <= dSel).reduce((a, c) => a + (Number(c.distancia) || 0), 0);

  const aguaDia = obterAguaNaData(dSel);
  const protDia = Number(db.refeicoes.filter(r => (r.data || hoje) === dSel).reduce((a, r) => a + (Number(r.prot) || 0), 0).toFixed(1));

  let somaAgua7 = 0, somaProt7 = 0;
  for (let i = 0; i < 7; i++) {
    const di = deslocarDataISO(dSel, -i);
    somaAgua7 += obterAguaNaData(di);
    somaProt7 += db.refeicoes.filter(r => (r.data || hoje) === di).reduce((a, r) => a + (Number(r.prot) || 0), 0);
  }
  let somaAgua30 = 0, somaProt30 = 0;
  for (let i = 0; i < 30; i++) {
    const di = deslocarDataISO(dSel, -i);
    somaAgua30 += obterAguaNaData(di);
    somaProt30 += db.refeicoes.filter(r => (r.data || hoje) === di).reduce((a, r) => a + (Number(r.prot) || 0), 0);
  }

  const metaAgua = Number(db.perfil.metaAgua) || 2500;
  const metaProt = Number(db.perfil.metaProt) || 150;

  setTextSafe('d-treinos', String(db.historicoTreinos.length));
  setTextSafe('d-treinos-meta', `No dia: ${treinosDia} sessões`);
  setTextSafe('d-treinos-media', `7d: ${treinos7d} sessões • 30d: ${treinos30d} sessões`);

  setTextSafe('d-km', `${db.corridas.reduce((a, c) => a + (Number(c.distancia) || 0), 0).toFixed(1)} km`);
  setTextSafe('d-km-meta', `No dia: ${kmDia.toFixed(1)} km`);
  setTextSafe('d-km-media', `7d: ${km7d.toFixed(1)} km • 30d: ${km30d.toFixed(1)} km`);

  setTextSafe('d-agua', `${aguaDia} ml`);
  setTextSafe('d-agua-meta', `Meta diária: ${metaAgua} ml`);
  setTextSafe('d-agua-media', `Média 7d: ${Math.round(somaAgua7 / 7)} ml • 30d: ${Math.round(somaAgua30 / 30)} ml`);

  setTextSafe('d-proteina', `${protDia} g`);
  setTextSafe('d-proteina-meta', `Meta diária: ${metaProt} g`);
  setTextSafe('d-proteina-media', `Média 7d: ${Math.round(somaProt7 / 7)} g • 30d: ${Math.round(somaProt30 / 30)} g`);

  const isLight = document.body.classList.contains('light-theme');
  const tickColor = isLight ? '#475569' : '#a1a1aa';
  const legendColor = isLight ? '#1e293b' : '#e4e4e7';
  const fatSliceColor = isLight ? '#cbd5e1' : '#27272a';

  const ctxPeso = document.getElementById('graficoPeso');
  if (ctxPeso) {
    if (chartPeso) chartPeso.destroy();
    chartPeso = new Chart(ctxPeso, {
      type: 'line',
      data: {
        labels: db.avaliacoes.map(a => a.data),
        datasets: [{
          label: 'Peso (kg)',
          data: db.avaliacoes.map(a => a.peso),
          borderColor: '#00d2d3',
          backgroundColor: 'rgba(0,210,211,0.15)',
          fill: true,
          tension: 0.35
        }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } }
      }
    });
  }

  const ctxComp = document.getElementById('graficoComposicao');
  if (ctxComp) {
    if (chartComp) chartComp.destroy();
    chartComp = new Chart(ctxComp, {
      type: 'doughnut',
      data: {
        labels: ['Massa Magra (kg)', 'Massa Gorda (kg)'],
        datasets: [{
          data: [Number(mMagra.toFixed(1)), Number(mGorda.toFixed(1))],
          backgroundColor: ['#10b981', fatSliceColor],
          borderWidth: 0
        }]
      },
      options: { plugins: { legend: { labels: { color: legendColor } } } }
    });
  }

  const ctxHidra = document.getElementById('graficoHidratacao');
  if (ctxHidra) {
    if (chartHidratacao) chartHidratacao.destroy();
    const labels7 = [];
    const dados7 = [];
    for (let i = 6; i >= 0; i--) {
      const di = deslocarDataISO(dSel, -i);
      labels7.push(di.slice(5).split('-').reverse().join('/'));
      dados7.push(obterAguaNaData(di));
    }
    chartHidratacao = new Chart(ctxHidra, {
      type: 'bar',
      data: {
        labels: labels7,
        datasets: [{
          label: 'Água (ml)',
          data: dados7,
          backgroundColor: '#00d2d3',
          borderRadius: 6
        }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } }
      }
    });
  }

  renderizarAvaliacoes();
  renderizarTreinos();
  renderizarCorridas();
  renderizarAlimentacao();
  renderizarGaleria();
  renderizarAnalitico();
  renderizarCalendario();
  renderizarGamificacao();
  gerarAnaliseIA();
  renderizarAlunos();
  renderizarRelatorio();
}

verificarSessao();
// =========================================================================
// MÓDULO ADICIONAL V3 — ALIMENTAÇÃO PRO (TACO, EDIÇÃO, CÓPIA, PDF/WHATS, AUDITORIA)
// =========================================================================

const BANCO_ALIMENTOS_V3 = [
  { nome: 'Peito de frango grelhado', kcal: 159, prot: 32.0, carb: 0.0, gord: 2.5, padrao: 150 },
  { nome: 'Arroz branco cozido', kcal: 128, prot: 2.5, carb: 28.1, gord: 0.2, padrao: 150 },
  { nome: 'Arroz integral cozido', kcal: 124, prot: 2.6, carb: 25.8, gord: 1.0, padrao: 150 },
  { nome: 'Feijão carioca cozido', kcal: 76, prot: 4.8, carb: 13.6, gord: 0.5, padrao: 100 },
  { nome: 'Feijão preto cozido', kcal: 77, prot: 4.5, carb: 14.0, gord: 0.5, padrao: 100 },
  { nome: 'Ovo de galinha cozido', kcal: 146, prot: 13.3, carb: 0.6, gord: 9.5, padrao: 100 },
  { nome: 'Clara de ovo cozida', kcal: 52, prot: 11.0, carb: 0.7, gord: 0.2, padrao: 100 },
  { nome: 'Patinho bovino moído grelhado', kcal: 219, prot: 35.9, carb: 0.0, gord: 7.3, padrao: 150 },
  { nome: 'Alcatra bovina grelhada', kcal: 241, prot: 31.9, carb: 0.0, gord: 11.6, padrao: 150 },
  { nome: 'Filé de tilápia grelhado', kcal: 128, prot: 26.2, carb: 0.0, gord: 2.7, padrao: 150 },
  { nome: 'Salmão grelhado', kcal: 208, prot: 20.4, carb: 0.0, gord: 13.4, padrao: 120 },
  { nome: 'Atum em água (escorrido)', kcal: 116, prot: 25.5, carb: 0.0, gord: 0.8, padrao: 120 },
  { nome: 'Whey Protein concentrado', kcal: 400, prot: 80.0, carb: 10.0, gord: 5.0, padrao: 30 },
  { nome: 'Batata-doce cozida', kcal: 77, prot: 0.6, carb: 18.4, gord: 0.1, padrao: 150 },
  { nome: 'Batata inglesa cozida', kcal: 52, prot: 1.2, carb: 11.9, gord: 0.0, padrao: 150 },
  { nome: 'Mandioca / Aipim cozido', kcal: 125, prot: 0.6, carb: 30.1, gord: 0.3, padrao: 150 },
  { nome: 'Macarrão cozido', kcal: 131, prot: 5.0, carb: 25.0, gord: 1.1, padrao: 150 },
  { nome: 'Cuscuz de milho cozido', kcal: 113, prot: 2.2, carb: 25.3, gord: 0.7, padrao: 120 },
  { nome: 'Tapioca (goma hidratada)', kcal: 240, prot: 0.0, carb: 60.0, gord: 0.0, padrao: 60 },
  { nome: 'Pão francês', kcal: 300, prot: 8.0, carb: 58.6, gord: 3.1, padrao: 50 },
  { nome: 'Pão de forma integral', kcal: 253, prot: 9.4, carb: 49.9, gord: 3.7, padrao: 50 },
  { nome: 'Aveia em flocos', kcal: 394, prot: 13.9, carb: 66.6, gord: 8.5, padrao: 40 },
  { nome: 'Granola tradicional', kcal: 421, prot: 10.2, carb: 70.0, gord: 12.0, padrao: 40 },
  { nome: 'Banana prata', kcal: 98, prot: 1.3, carb: 26.0, gord: 0.1, padrao: 100 },
  { nome: 'Maçã com casca', kcal: 56, prot: 0.3, carb: 15.2, gord: 0.0, padrao: 130 },
  { nome: 'Mamão papaia', kcal: 40, prot: 0.5, carb: 10.4, gord: 0.1, padrao: 150 },
  { nome: 'Morango', kcal: 30, prot: 0.9, carb: 6.8, gord: 0.3, padrao: 100 },
  { nome: 'Abacate', kcal: 96, prot: 1.2, carb: 6.0, gord: 8.4, padrao: 80 },
  { nome: 'Abacaxi', kcal: 48, prot: 0.9, carb: 12.3, gord: 0.1, padrao: 150 },
  { nome: 'Melancia', kcal: 33, prot: 0.9, carb: 8.1, gord: 0.0, padrao: 200 },
  { nome: 'Leite desnatado', kcal: 35, prot: 3.4, carb: 4.9, gord: 0.1, padrao: 200 },
  { nome: 'Leite integral', kcal: 61, prot: 3.2, carb: 4.7, gord: 3.3, padrao: 200 },
  { nome: 'Iogurte natural desnatado', kcal: 41, prot: 3.8, carb: 5.8, gord: 0.3, padrao: 170 },
  { nome: 'Iogurte grego natural', kcal: 97, prot: 9.0, carb: 4.0, gord: 5.0, padrao: 100 },
  { nome: 'Queijo minas frescal', kcal: 264, prot: 17.4, carb: 3.2, gord: 20.2, padrao: 40 },
  { nome: 'Queijo cottage', kcal: 98, prot: 11.1, carb: 3.4, gord: 4.3, padrao: 50 },
  { nome: 'Requeijão light', kcal: 180, prot: 10.5, carb: 4.5, gord: 13.0, padrao: 30 },
  { nome: 'Pasta de amendoim integral', kcal: 588, prot: 25.0, carb: 20.0, gord: 50.0, padrao: 20 },
  { nome: 'Azeite de oliva extra virgem', kcal: 884, prot: 0.0, carb: 0.0, gord: 100.0, padrao: 10 },
  { nome: 'Castanha-do-pará', kcal: 643, prot: 14.5, carb: 15.1, gord: 63.5, padrao: 15 },
  { nome: 'Brócolis cozido', kcal: 25, prot: 2.1, carb: 4.4, gord: 0.5, padrao: 100 },
  { nome: 'Salada verde (alface e tomate)', kcal: 16, prot: 1.1, carb: 3.0, gord: 0.2, padrao: 100 },
  { nome: 'Cenoura cozida', kcal: 30, prot: 0.8, carb: 6.7, gord: 0.2, padrao: 100 },
  { nome: 'Abobrinha refogada', kcal: 24, prot: 1.1, carb: 4.2, gord: 0.4, padrao: 100 },
  { nome: 'Café preto sem açúcar', kcal: 2, prot: 0.1, carb: 0.0, gord: 0.0, padrao: 100 }
];

let alimentoTacoSelecionadoV3 = null;
let campoModalRapidoAtualV3 = null;

function normalizarTextoBuscaV3(txt) {
  return String(txt || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function filtrarAlimentosV3(termo) {
  const listaEl = document.getElementById('a-taco-lista');
  if (!listaEl) return;
  const q = normalizarTextoBuscaV3(termo).trim();
  const encontrados = BANCO_ALIMENTOS_V3
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => !q || normalizarTextoBuscaV3(item.nome).includes(q))
    .slice(0, 12);

  if (!encontrados.length) {
    listaEl.innerHTML = '<div class="search-item text-muted">Nenhum alimento encontrado na base — digite manualmente abaixo.</div>';
    listaEl.style.display = 'block';
    return;
  }

  listaEl.innerHTML = encontrados.map(({ item, idx }) => `
    <div class="search-item" onclick="selecionarAlimentoV3(${idx})">
      <strong>${escapeHtml(item.nome)}</strong>
      <small class="text-muted" style="display:block;">100g: ${item.kcal} kcal • P: ${item.prot}g • C: ${item.carb}g • G: ${item.gord}g</small>
    </div>
  `).join('');
  listaEl.style.display = 'block';
}
window.filtrarAlimentosV3 = filtrarAlimentosV3;

function selecionarAlimentoV3(idx) {
  const item = BANCO_ALIMENTOS_V3[idx];
  if (!item) return;
  alimentoTacoSelecionadoV3 = item;

  const buscaEl = document.getElementById('a-taco-busca');
  const listaEl = document.getElementById('a-taco-lista');
  const gramasEl = document.getElementById('a-taco-gramas');

  if (buscaEl) buscaEl.value = item.nome;
  if (listaEl) listaEl.style.display = 'none';
  if (gramasEl && (!Number(gramasEl.value) || Number(gramasEl.value) <= 0)) {
    gramasEl.value = item.padrao || 100;
  } else if (gramasEl) {
    gramasEl.value = item.padrao || 100;
  }
  recalcularMacrosAlimentoV3();
}
window.selecionarAlimentoV3 = selecionarAlimentoV3;

function recalcularMacrosAlimentoV3() {
  if (!alimentoTacoSelecionadoV3) return;
  const gramas = Math.max(1, parseFloat(document.getElementById('a-taco-gramas')?.value) || 100);
  const fator = gramas / 100;

  const kcal = Math.round(alimentoTacoSelecionadoV3.kcal * fator);
  const prot = Number((alimentoTacoSelecionadoV3.prot * fator).toFixed(1));
  const carb = Number((alimentoTacoSelecionadoV3.carb * fator).toFixed(1));
  const gord = Number((alimentoTacoSelecionadoV3.gord * fator).toFixed(1));

  const elAlim = document.getElementById('a-alimento');
  const elKcal = document.getElementById('a-kcal');
  const elProt = document.getElementById('a-prot');
  const elCarb = document.getElementById('a-carb');
  const elGord = document.getElementById('a-gord');
  const elInfo = document.getElementById('a-taco-info');

  if (elAlim) elAlim.value = `${alimentoTacoSelecionadoV3.nome} (${gramas}g)`;
  if (elKcal) elKcal.value = kcal;
  if (elProt) elProt.value = prot;
  if (elCarb) elCarb.value = carb;
  if (elGord) elGord.value = gord;
  if (elInfo) {
    elInfo.innerHTML = `✅ Calculado para <strong>${gramas}g</strong> de <strong>${escapeHtml(alimentoTacoSelecionadoV3.nome)}</strong>: <strong>${kcal} kcal</strong> • P: <strong>${prot}g</strong> • C: <strong>${carb}g</strong> • G: <strong>${gord}g</strong>`;
  }
}
window.recalcularMacrosAlimentoV3 = recalcularMacrosAlimentoV3;

function limparSelecaoAlimentoV3() {
  alimentoTacoSelecionadoV3 = null;
  const buscaEl = document.getElementById('a-taco-busca');
  const listaEl = document.getElementById('a-taco-lista');
  const gramasEl = document.getElementById('a-taco-gramas');
  const elInfo = document.getElementById('a-taco-info');
  if (buscaEl) buscaEl.value = '';
  if (listaEl) listaEl.style.display = 'none';
  if (gramasEl) gramasEl.value = 100;
  if (elInfo) elInfo.textContent = 'Selecione um alimento acima ou preencha manualmente abaixo.';
}
window.limparSelecaoAlimentoV3 = limparSelecaoAlimentoV3;

document.addEventListener('click', (e) => {
  const listaEl = document.getElementById('a-taco-lista');
  const buscaEl = document.getElementById('a-taco-busca');
  if (listaEl && buscaEl && !listaEl.contains(e.target) && e.target !== buscaEl) {
    listaEl.style.display = 'none';
  }
});

// ================= AUDITORIA GLOBAL (QUEM E QUANDO EDITOU) =================
function registrarAuditoriaV3(aba, campo, antes, depois) {
  if (!db || !db.perfil) return;
  if (!Array.isArray(db.perfil.auditoria)) db.perfil.auditoria = [];
  const quem = (currentProfile && (currentProfile.full_name || currentProfile.email)) || 'Usuário V3';
  const papel = currentProfile?.role === 'admin'
    ? 'Admin'
    : currentProfile?.role === 'trainer'
      ? 'Treinador'
      : 'Aluno';

  db.perfil.auditoria.unshift({
    id: gerarIdRegistro('aud'),
    dataHora: new Date().toLocaleString('pt-BR'),
    quem: `${quem} (${papel})`,
    aba,
    campo,
    antes: String(antes ?? '--'),
    depois: String(depois ?? '--')
  });
  if (db.perfil.auditoria.length > 100) {
    db.perfil.auditoria = db.perfil.auditoria.slice(0, 100);
  }
}

function renderizarHistoricoAuditoria() {
  const tbody = document.getElementById('tabela-auditoria-global');
  if (!tbody) return;
  const filtro = document.getElementById('filtro-auditoria-aba')?.value || 'TODAS';
  const lista = Array.isArray(db?.perfil?.auditoria) ? db.perfil.auditoria : [];
  const filtrada = filtro === 'TODAS' ? lista : lista.filter(item => item.aba === filtro);

  tbody.innerHTML = filtrada.length
    ? filtrada.map(item => `
        <tr>
          <td><span class="audit-badge-when">${escapeHtml(item.dataHora)}</span></td>
          <td><span class="audit-badge-who">${escapeHtml(item.quem)}</span></td>
          <td><strong>${escapeHtml(item.aba)}</strong></td>
          <td>${escapeHtml(item.campo)}</td>
          <td><span class="audit-diff-pill">${escapeHtml(item.antes)} ➔ ${escapeHtml(item.depois)}</span></td>
        </tr>
      `).join('')
    : '<tr><td colspan="5" style="text-align:center; color:#71717a;">Nenhuma modificação registrada para este filtro ainda.</td></tr>';
}
window.renderizarHistoricoAuditoria = renderizarHistoricoAuditoria;

// ================= CRUD COMPLETO DE REFEIÇÕES (CRIAR, EDITAR, EXCLUIR, COPIAR) =================
function editarRefeicao(idx) {
  const r = db.refeicoes[idx];
  if (!r) return;
  document.getElementById('a-edit-index').value = String(idx);
  document.getElementById('a-refeicao').value = r.refeicao || 'Almoço';
  document.getElementById('a-alimento').value = r.alimento || '';
  document.getElementById('a-kcal').value = r.kcal || 0;
  document.getElementById('a-prot').value = r.prot || 0;
  document.getElementById('a-carb').value = r.carb || 0;
  const elGord = document.getElementById('a-gord');
  if (elGord) elGord.value = r.gord || 0;

  const banner = document.getElementById('banner-edicao-refeicao');
  if (banner) banner.classList.add('visible');
  const btn = document.getElementById('btn-salvar-refeicao');
  if (btn) btn.textContent = '💾 Salvar Alteração';

  const cardForm = banner ? banner.closest('.card') : null;
  if (cardForm) cardForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
window.editarRefeicao = editarRefeicao;

function cancelarEdicaoRefeicao() {
  const editEl = document.getElementById('a-edit-index');
  if (editEl) editEl.value = '';
  const banner = document.getElementById('banner-edicao-refeicao');
  if (banner) banner.classList.remove('visible');
  const btn = document.getElementById('btn-salvar-refeicao');
  if (btn) btn.textContent = '+ Registrar';

  ['a-alimento', 'a-kcal', 'a-prot', 'a-carb', 'a-gord'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const fileInput = document.getElementById('a-foto');
  if (fileInput) fileInput.value = '';
  limparStatusFoto('a-foto-status');
  limparSelecaoAlimentoV3();
}
window.cancelarEdicaoRefeicao = cancelarEdicaoRefeicao;

function excluirRefeicaoV3(idx) {
  const r = db.refeicoes[idx];
  if (!r) return;
  if (!confirm(`Remover "${r.alimento}" (${r.refeicao})?`)) return;
  registrarAuditoriaV3('Alimentação', `Refeição (${r.refeicao})`, `${r.alimento} (${r.kcal} kcal)`, 'Removida');
  db.refeicoes.splice(idx, 1);
  if (String(idx) === document.getElementById('a-edit-index')?.value) {
    cancelarEdicaoRefeicao();
  }
  salvarDB();
  atualizarTudo();
}
window.excluirRefeicaoV3 = excluirRefeicaoV3;

registrarRefeicao = function () {
  const refeicao = document.getElementById('a-refeicao').value;
  const alimento = document.getElementById('a-alimento').value.trim();
  const kcal = Math.max(0, Number(String(document.getElementById('a-kcal').value || '0').replace(',', '.')) || 0);
  const prot = Math.max(0, Number(String(document.getElementById('a-prot').value || '0').replace(',', '.')) || 0);
  const carb = Math.max(0, Number(String(document.getElementById('a-carb').value || '0').replace(',', '.')) || 0);
  const gordEl = document.getElementById('a-gord');
  const gord = gordEl ? Math.max(0, Number(String(gordEl.value || '0').replace(',', '.')) || 0) : 0;
  const fileInput = document.getElementById('a-foto');
  const file = fileInput && fileInput.files[0];
  const editIdxRaw = document.getElementById('a-edit-index')?.value ?? '';
  const estaEditando = editIdxRaw !== '' && db.refeicoes[Number(editIdxRaw)];

  if (!alimento) return alert('Descreva a refeição ou selecione um alimento na busca TACO.');

  comprimirImagem(file, (fotoNova) => {
    if (estaEditando) {
      const idx = Number(editIdxRaw);
      const antiga = db.refeicoes[idx];
      const resumoAntes = `${antiga.alimento} (${antiga.kcal} kcal | P:${antiga.prot}g C:${antiga.carb}g G:${antiga.gord || 0}g)`;
      const resumoDepois = `${alimento} (${kcal} kcal | P:${prot}g C:${carb}g G:${gord}g)`;

      db.refeicoes[idx] = {
        ...antiga,
        refeicao,
        alimento,
        kcal,
        prot,
        carb,
        gord,
        foto: fotoNova || antiga.foto || ''
      };
      registrarAuditoriaV3('Alimentação', `Edição (${refeicao})`, resumoAntes, resumoDepois);
      cancelarEdicaoRefeicao();
      salvarDB();
      atualizarTudo();
      return;
    }

    db.refeicoes.push({
      id: gerarIdRegistro('ref'),
      data: dataRotinaSelecionada || obterDataHojeISO(),
      refeicao,
      alimento,
      kcal,
      prot,
      carb,
      gord,
      foto: fotoNova || ''
    });
    registrarAuditoriaV3('Alimentação', `Nova Refeição (${refeicao})`, '--', `${alimento} (${kcal} kcal)`);
    ganharXP(15);
    cancelarEdicaoRefeicao();
    atualizarTudo();
  });
};
window.registrarRefeicao = registrarRefeicao;

renderizarAlimentacao = function () {
  const dSel = dataRotinaSelecionada || obterDataHojeISO();
  const hoje = obterDataHojeISO();
  const refeicoesDia = db.refeicoes
    .map((r, idx) => ({ r, idx }))
    .filter(({ r }) => (r.data || hoje) === dSel);

  const kcal = Math.round(refeicoesDia.reduce((a, { r }) => a + (Number(r.kcal) || 0), 0));
  const prot = Number(refeicoesDia.reduce((a, { r }) => a + (Number(r.prot) || 0), 0).toFixed(1));
  const carb = Number(refeicoesDia.reduce((a, { r }) => a + (Number(r.carb) || 0), 0).toFixed(1));
  const gord = Number(refeicoesDia.reduce((a, { r }) => a + (Number(r.gord) || 0), 0).toFixed(1));
  const aguaDia = obterAguaNaData(dSel);

  const metaCal = Math.max(1, Number(db.perfil.metaCal) || 2200);
  const metaProt = Math.max(1, Number(db.perfil.metaProt) || 150);
  const metaAgua = Math.max(1, Number(db.perfil.metaAgua) || 2500);

  setTextSafe('a-calorias', `${kcal} / ${metaCal} kcal`);
  setTextSafe('a-proteina', `${prot} / ${metaProt} g`);
  setTextSafe('a-carbo', `${carb} g`);
  setTextSafe('a-gordura', `Gorduras: ${gord} g`);
  setTextSafe('a-agua', `${aguaDia} / ${metaAgua} ml`);

  const barCal = document.getElementById('bar-cal');
  const barProt = document.getElementById('bar-prot');
  const barAgua = document.getElementById('bar-agua');
  if (barCal) barCal.style.width = Math.min(100, (kcal / metaCal) * 100) + '%';
  if (barProt) barProt.style.width = Math.min(100, (prot / metaProt) * 100) + '%';
  if (barAgua) barAgua.style.width = Math.min(100, (aguaDia / metaAgua) * 100) + '%';

  const banner = document.getElementById('nutri-sync-banner');
  if (banner) {
    const restanteKcal = metaCal - kcal;
    const statusKcal = restanteKcal >= 0 ? `Faltam ${restanteKcal} kcal` : `Excedeu ${Math.abs(restanteKcal)} kcal`;
    banner.innerHTML = `<span>🥗 <strong>Diário de ${formatarDataBR(dSel)}:</strong> Meta <strong>${metaCal} kcal</strong> (${statusKcal}) • <strong>${metaProt}g proteína</strong> • <strong>${gord}g gorduras</strong> • <strong>${metaAgua}ml água</strong>.</span>`;
  }

  const tbody = document.getElementById('lista-refeicoes');
  if (tbody) {
    tbody.innerHTML = refeicoesDia.length
      ? refeicoesDia.map(({ r, idx }) => `
        <tr>
          <td>${r.foto ? `<img src="${r.foto}" class="thumb-mini">` : '🍽️'}</td>
          <td>${escapeHtml(r.refeicao)}</td>
          <td>${escapeHtml(r.alimento)}</td>
          <td>${r.kcal} kcal</td>
          <td>${r.prot} g</td>
          <td>${r.carb} g</td>
          <td>${Number(r.gord || 0).toFixed(1)} g</td>
          <td style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn-edit-sm" onclick="editarRefeicao(${idx})" title="Editar refeição">✏️</button>
            <button type="button" class="btn-danger-sm" onclick="excluirRefeicaoV3(${idx})" title="Excluir refeição">✕</button>
          </td>
        </tr>
      `).join('')
      : `<tr><td colspan="8" style="text-align:center; color:#71717a;">Nenhuma refeição registrada em ${formatarDataBR(dSel)}.</td></tr>`;
  }
};
window.renderizarAlimentacao = renderizarAlimentacao;

function copiarRefeicoesDiaAnterior() {
  const dSel = dataRotinaSelecionada || obterDataHojeISO();
  const dAnterior = deslocarDataISO(dSel, -1);
  const hoje = obterDataHojeISO();
  const refsAnterior = db.refeicoes.filter(r => (r.data || hoje) === dAnterior);

  if (!refsAnterior.length) {
    return alert(`Não há refeições registradas no dia anterior (${formatarDataBR(dAnterior)}) para copiar.`);
  }
  if (!confirm(`Copiar ${refsAnterior.length} refeição(ões) de ${formatarDataBR(dAnterior)} para ${formatarDataBR(dSel)}?`)) {
    return;
  }

  refsAnterior.forEach(r => {
    db.refeicoes.push({
      ...r,
      id: gerarIdRegistro('ref'),
      data: dSel
    });
  });

  registrarAuditoriaV3('Alimentação', 'Cópia de Diário', formatarDataBR(dAnterior), `${refsAnterior.length} refeições copiadas para ${formatarDataBR(dSel)}`);
  salvarDB();
  atualizarTudo();
  alert(`${refsAnterior.length} refeição(ões) copiadas com sucesso!`);
}
window.copiarRefeicoesDiaAnterior = copiarRefeicoesDiaAnterior;

function enviarAlimentacaoWhatsApp() {
  const dSel = dataRotinaSelecionada || obterDataHojeISO();
  const hoje = obterDataHojeISO();
  const refsDia = db.refeicoes.filter(r => (r.data || hoje) === dSel);
  const aguaDia = obterAguaNaData(dSel);

  if (!refsDia.length && aguaDia <= 0) {
    return alert(`Nenhum registro alimentar ou de água encontrado em ${formatarDataBR(dSel)}.`);
  }

  const kcal = Math.round(refsDia.reduce((a, r) => a + (Number(r.kcal) || 0), 0));
  const prot = Number(refsDia.reduce((a, r) => a + (Number(r.prot) || 0), 0).toFixed(1));
  const carb = Number(refsDia.reduce((a, r) => a + (Number(r.carb) || 0), 0).toFixed(1));
  const gord = Number(refsDia.reduce((a, r) => a + (Number(r.gord) || 0), 0).toFixed(1));

  const linhas = [
    `*V3 FITNESS — DIÁRIO ALIMENTAR* 🥗`,
    `👤 *Atleta:* ${db.perfil.nome}`,
    `📅 *Data:* ${formatarDataBR(dSel)}`,
    ``,
    `🔥 *Calorias:* ${kcal} / ${db.perfil.metaCal || 2200} kcal`,
    `💪 *Proteína:* ${prot} / ${db.perfil.metaProt || 150} g`,
    `🍚 *Carboidratos:* ${carb} g`,
    `🥑 *Gorduras:* ${gord} g`,
    `💧 *Água:* ${aguaDia} / ${db.perfil.metaAgua || 2500} ml`,
    ``
  ];

  if (refsDia.length) {
    linhas.push(`🍽️ *Refeições Registradas:*`);
    refsDia.forEach(r => {
      linhas.push(`• *${r.refeicao}:* ${r.alimento} (${r.kcal} kcal | P:${r.prot}g C:${r.carb}g G:${r.gord || 0}g)`);
    });
    linhas.push(``);
  }
  linhas.push(`_Enviado via V3 Fitness._`);
  abrirLinkWhatsApp(linhas.join('\n'));
}
window.enviarAlimentacaoWhatsApp = enviarAlimentacaoWhatsApp;

function exportarAlimentacaoPDF() {
  const dSel = dataRotinaSelecionada || obterDataHojeISO();
  const hoje = obterDataHojeISO();
  const refsDia = db.refeicoes.filter(r => (r.data || hoje) === dSel);
  const aguaDia = obterAguaNaData(dSel);

  if (!refsDia.length && aguaDia <= 0) {
    return alert(`Nenhum registro alimentar encontrado em ${formatarDataBR(dSel)} para exportar.`);
  }

  const kcal = Math.round(refsDia.reduce((a, r) => a + (Number(r.kcal) || 0), 0));
  const prot = Number(refsDia.reduce((a, r) => a + (Number(r.prot) || 0), 0).toFixed(1));
  const carb = Number(refsDia.reduce((a, r) => a + (Number(r.carb) || 0), 0).toFixed(1));
  const gord = Number(refsDia.reduce((a, r) => a + (Number(r.gord) || 0), 0).toFixed(1));

  const html = `
    <div style="font-family:Arial,sans-serif; padding:24px; color:#0f172a;">
      <h2 style="color:#073b3a; margin-bottom:4px;">V3 FITNESS — DIÁRIO ALIMENTAR</h2>
      <p style="font-size:13px; color:#475569; margin-bottom:14px;">
        <strong>Atleta:</strong> ${escapeHtml(db.perfil.nome)} | <strong>Data:</strong> ${formatarDataBR(dSel)}
      </p>
      <p style="font-size:13px; margin-bottom:16px;">
        <strong>Totais do Dia:</strong> ${kcal} kcal | Proteína: ${prot} g | Carbo: ${carb} g | Gordura: ${gord} g | Água: ${aguaDia} ml
      </p>
      <table style="width:100%; border-collapse:collapse; font-size:13px;">
        <thead>
          <tr style="background:#073b3a; color:#ffffff;">
            <th style="padding:8px; text-align:left;">Refeição</th>
            <th style="padding:8px; text-align:left;">Descrição</th>
            <th style="padding:8px;">Kcal</th>
            <th style="padding:8px;">Prot</th>
            <th style="padding:8px;">Carbo</th>
            <th style="padding:8px;">Gord</th>
          </tr>
        </thead>
        <tbody>
          ${refsDia.map((r, i) => `
            <tr style="background:${i % 2 === 0 ? '#f8fafc' : '#ffffff'}; border-bottom:1px solid #cbd5e1;">
              <td style="padding:8px;"><strong>${escapeHtml(r.refeicao)}</strong></td>
              <td style="padding:8px;">${escapeHtml(r.alimento)}</td>
              <td style="padding:8px; text-align:center;">${r.kcal}</td>
              <td style="padding:8px; text-align:center;">${r.prot} g</td>
              <td style="padding:8px; text-align:center;">${r.carb} g</td>
              <td style="padding:8px; text-align:center;">${Number(r.gord || 0).toFixed(1)} g</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  gerarArquivoPDFDireto(html, `v3-alimentacao-${db.perfil.nome.replace(/\s+/g, '-').toLowerCase()}-${dSel}.pdf`);
}
window.exportarAlimentacaoPDF = exportarAlimentacaoPDF;

// ================= MODAL DE EDIÇÃO RÁPIDA (ÁGUA & DASHBOARD) =================
function editarCampoRapidoDashboard(campo) {
  const modal = document.getElementById('modal-edicao-rapida');
  const tituloEl = document.getElementById('quick-edit-titulo');
  const descEl = document.getElementById('quick-edit-desc');
  const camposEl = document.getElementById('quick-edit-campos');
  if (!modal || !camposEl) return;

  campoModalRapidoAtualV3 = campo;
  const dSel = dataRotinaSelecionada || obterDataHojeISO();
  const u = db.avaliacoes && db.avaliacoes.length ? db.avaliacoes[db.avaliacoes.length - 1] : null;

  if (campo === 'agua') {
    const atual = obterAguaNaData(dSel);
    if (tituloEl) tituloEl.textContent = `💧 Editar Hidratação (${formatarDataBR(dSel)})`;
    if (descEl) descEl.textContent = 'Informe o volume total de água ingerido nesta data (em ml).';
    camposEl.innerHTML = `<label>Água total (ml)</label><input type="number" id="qe-val-1" value="${atual}" min="0" step="50">`;
  } else if (campo === 'metaPeso') {
    if (tituloEl) tituloEl.textContent = '🎯 Editar Meta de Peso';
    if (descEl) descEl.textContent = 'Atualize sua meta de peso corporal (kg).';
    camposEl.innerHTML = `<label>Meta de Peso (kg)</label><input type="number" id="qe-val-1" value="${db.perfil.metaPeso || ''}" step="0.1">`;
  } else if (campo === 'evento') {
    if (tituloEl) tituloEl.textContent = '🏁 Editar Objetivo e Data Alvo';
    if (descEl) descEl.textContent = 'Ajuste o nome do objetivo e a data da contagem regressiva.';
    camposEl.innerHTML = `
      <label>Nome do Objetivo</label><input type="text" id="qe-val-1" value="${escapeHtml(db.perfil.eventoNome || '')}">
      <label>Data Alvo</label><input type="date" id="qe-val-2" value="${escapeHtml(db.perfil.eventoData || '2026-12-31')}">
    `;
  } else {
    const mapa = {
      peso: { titulo: '⚖️ Editar Peso Atual (kg)', prop: 'peso', val: u ? u.peso : '' },
      bf: { titulo: '🔥 Editar % de Gordura', prop: 'bf', val: u ? u.bf : '' },
      massaMagra: { titulo: '💪 Editar Massa Magra (kg)', prop: 'massaMagra', val: u ? u.massaMagra : '' },
      massaGorda: { titulo: '📉 Editar Massa Gorda (kg)', prop: 'massaGorda', val: u ? u.massaGorda : '' },
      imc: { titulo: '📊 Editar IMC', prop: 'imc', val: u ? u.imc : '' },
      cintura: { titulo: '📏 Editar Cintura (cm)', prop: 'cintura', val: u ? u.cintura : '' },
      rcq: { titulo: '📐 Editar RCQ', prop: 'rcq', val: u ? u.rcq : '' }
    };
    const cfg = mapa[campo];
    if (!cfg) return;
    if (tituloEl) tituloEl.textContent = cfg.titulo;
    if (descEl) descEl.textContent = 'Atualiza o valor na avaliação mais recente e registra no histórico de edições.';
    camposEl.innerHTML = `<label>Novo valor</label><input type="number" id="qe-val-1" value="${cfg.val || ''}" step="0.01">`;
  }

  modal.classList.add('open');
  setTimeout(() => document.getElementById('qe-val-1')?.focus(), 50);
}
window.editarCampoRapidoDashboard = editarCampoRapidoDashboard;

function fecharModalEdicaoRapida() {
  const modal = document.getElementById('modal-edicao-rapida');
  if (modal) modal.classList.remove('open');
  campoModalRapidoAtualV3 = null;
}
window.fecharModalEdicaoRapida = fecharModalEdicaoRapida;

function confirmarModalEdicaoRapida() {
  const campo = campoModalRapidoAtualV3;
  if (!campo) return;
  const v1 = document.getElementById('qe-val-1')?.value ?? '';
  const v2 = document.getElementById('qe-val-2')?.value ?? '';
  const dSel = dataRotinaSelecionada || obterDataHojeISO();

  if (campo === 'agua') {
    const antes = obterAguaNaData(dSel);
    const novo = Math.max(0, Math.round(Number(v1) || 0));
    if (!db.aguaPorData || typeof db.aguaPorData !== 'object') db.aguaPorData = {};
    db.aguaPorData[dSel] = novo;
    if (dSel === obterDataHojeISO()) {
      db.aguaHoje = novo;
      db.aguaDataRef = dSel;
    }
    registrarAuditoriaV3('Alimentação', `Hidratação (${formatarDataBR(dSel)})`, `${antes} ml`, `${novo} ml`);
  } else if (campo === 'metaPeso') {
    const antes = db.perfil.metaPeso || '--';
    const novo = Number(v1) > 0 ? Number(v1) : '';
    db.perfil.metaPeso = novo;
    registrarAuditoriaV3('Dashboard', 'Meta de Peso', `${antes} kg`, `${novo || '--'} kg`);
    carregarFormularioPerfil();
  } else if (campo === 'evento') {
    const antes = `${db.perfil.eventoNome} (${db.perfil.eventoData})`;
    db.perfil.eventoNome = v1.trim() || 'Projeto Evolução 360';
    db.perfil.eventoData = v2 || '2026-12-31';
    registrarAuditoriaV3('Dashboard', 'Objetivo / Data Alvo', antes, `${db.perfil.eventoNome} (${db.perfil.eventoData})`);
    carregarFormularioPerfil();
  } else {
    const novoNum = parseFloat(String(v1).replace(',', '.'));
    if (isNaN(novoNum) || novoNum < 0) return alert('Informe um número válido.');
    if (!db.avaliacoes.length) {
      db.avaliacoes.push({
        id: gerarIdRegistro('av'),
        data: dSel,
        origem: 'casa',
        peso: campo === 'peso' ? novoNum : 0,
        bf: 0,
        cintura: 0,
        quadril: 0,
        braco: 0,
        fotos: {}
      });
    }
    const u = db.avaliacoes[db.avaliacoes.length - 1];
    const antes = u[campo] ?? '--';
    u[campo] = novoNum;
    registrarAuditoriaV3('Dashboard', campo, antes, novoNum);
  }

  fecharModalEdicaoRapida();
  salvarDB();
  atualizarTudo();
}
window.confirmarModalEdicaoRapida = confirmarModalEdicaoRapida;

// ================= ACENTUAÇÃO AUTOMÁTICA NOS CAMPOS DE TEXTO =================
const DICIONARIO_ACENTOS_V3 = {
  acucar: 'açúcar', cafe: 'café', almoco: 'almoço', feijao: 'feijão',
  pao: 'pão', macarrao: 'macarrão', mamao: 'mamão', maca: 'maçã',
  limao: 'limão', brocolis: 'brócolis', proteina: 'proteína', agua: 'água',
  cha: 'chá', maracuja: 'maracujá', acai: 'açaí', iogurte: 'iogurte',
  pre: 'pré', pos: 'pós', avaliacao: 'avaliação', evolucao: 'evolução',
  abdomen: 'abdômen', torax: 'tórax', triceps: 'tríceps', biceps: 'bíceps',
  series: 'séries', repeticoes: 'repetições', saude: 'saúde', refeicao: 'refeição',
  porcao: 'porção', salmao: 'salmão', tilapia: 'tilápia', limaozinho: 'limãozinho'
};

function corrigirAcentosTextoV3(texto) {
  return String(texto || '').replace(/\b([A-Za-z]+)\b/g, (palavra) => {
    const chave = palavra.toLowerCase();
    const corrigida = DICIONARIO_ACENTOS_V3[chave];
    if (!corrigida) return palavra;
    if (palavra === palavra.toUpperCase()) return corrigida.toUpperCase();
    if (palavra[0] === palavra[0].toUpperCase()) {
      return corrigida.charAt(0).toUpperCase() + corrigida.slice(1);
    }
    return corrigida;
  });
}

document.addEventListener('blur', (e) => {
  const el = e.target;
  if (el && el.dataset && el.dataset.autoAcento === 'true' && typeof el.value === 'string') {
    el.value = corrigirAcentosTextoV3(el.value);
  }
}, true);

// Conecta a auditoria automaticamente ao ciclo de atualização sem alterar a função original
const _origAtualizarTudoV3 = atualizarTudo;
atualizarTudo = function () {
  _origAtualizarTudoV3();
  renderizarHistoricoAuditoria();
};
window.atualizarTudo = atualizarTudo;
// =========================================================================
// MÓDULO ADICIONAL V3 — AVALIAÇÃO FÍSICA 2.0 (PDF REAL, BILATERAL, EDIÇÃO & LAUDO PDF)
// =========================================================================

(function injetarEstilosAvaliacaoV3() {
  if (document.getElementById('v3-avaliacao-pro-styles')) return;
  const st = document.createElement('style');
  st.id = 'v3-avaliacao-pro-styles';
  st.textContent = `
    .v3-pdf-filled {
      border-color: #10b981 !important;
      box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.22) !important;
      color: #ffffff !important;
      font-weight: 700 !important;
      background-color: rgba(16, 185, 129, 0.08) !important;
    }
    body.light-theme .v3-pdf-filled {
      color: #0f172a !important;
      background-color: #ecfdf5 !important;
      border-color: #059669 !important;
    }
    .v3-laudo-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.78);
      backdrop-filter: blur(4px);
      z-index: 1300;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .v3-laudo-overlay.open {
      display: flex;
    }
    .v3-laudo-modal {
      width: 100%;
      max-width: 860px;
      max-height: 90vh;
      overflow-y: auto;
      background: #ffffff;
      color: #0f172a;
      border-radius: 16px;
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.75);
      border: 2px solid #073b3a;
    }
    .v3-laudo-topbar {
      position: sticky;
      top: 0;
      z-index: 5;
      background: #073b3a;
      color: #ffffff;
      padding: 12px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
    }
    .v3-laudo-body {
      padding: 20px 24px 28px;
    }
  `;
  document.head.appendChild(st);
})();

let ultimoTextoBrutoPdfV3 = '';
let indiceLaudoModalAtualV3 = null;

function auditarAvaliacaoSeguraV3(campo, antes, depois) {
  if (typeof registrarAuditoriaV3 === 'function') {
    registrarAuditoriaV3('Avaliação', campo, antes, depois);
    return;
  }
  if (!db || !db.perfil) return;
  if (!Array.isArray(db.perfil.auditoria)) db.perfil.auditoria = [];
  const quem = (currentProfile && (currentProfile.full_name || currentProfile.email)) || 'Usuário V3';
  db.perfil.auditoria.unshift({
    id: gerarIdRegistro('aud'),
    dataHora: new Date().toLocaleString('pt-BR'),
    quem,
    aba: 'Avaliação',
    campo,
    antes: String(antes ?? '--'),
    depois: String(depois ?? '--')
  });
}

function limparDestaquesPdfV3() {
  document.querySelectorAll('.v3-pdf-filled').forEach(el => el.classList.remove('v3-pdf-filled'));
}

function definirValorCampoAvaliacaoV3(id, val, marcarDestaque = true, marcarManual = false) {
  const el = document.getElementById(id);
  if (!el || val === null || val === undefined || val === '' || Number.isNaN(val)) return false;
  if (typeof val === 'number' && val <= 0) return false;
  el.value = String(val);
  if (marcarManual && el.dataset) el.dataset.manual = 'true';
  if (marcarDestaque) el.classList.add('v3-pdf-filled');
  return true;
}

// Reconstroi o PDF preservando linhas e colunas reais (evita que tabelas fiquem misturadas)
async function extrairTextoEstruturadoPdfV3(arrayBuffer) {
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const todasLinhas = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const gruposY = [];

    content.items.forEach(it => {
      const str = (it.str || '').trim();
      if (!str) return;
      const x = it.transform ? it.transform[4] : 0;
      const y = it.transform ? it.transform[5] : 0;
      let linha = gruposY.find(g => Math.abs(g.y - y) <= 4);
      if (!linha) {
        linha = { y, itens: [] };
        gruposY.push(linha);
      }
      linha.itens.push({ x, str });
    });

    gruposY.sort((a, b) => b.y - a.y);
    gruposY.forEach(g => {
      g.itens.sort((a, b) => a.x - b.x);
      const textoLinha = g.itens.map(i => i.str).join(' ').replace(/\s+/g, ' ').trim();
      if (textoLinha) todasLinhas.push(textoLinha);
    });
    todasLinhas.push('--- QUEBRA PAGINA ---');
  }

  return {
    linhas: todasLinhas,
    textoCompleto: todasLinhas.join('\n')
  };
}

function extrairNumerosDaLinhaV3(linha, min = 0.01, max = 999) {
  const matches = String(linha || '').match(/\d+(?:[.,]\d{1,3})?/g) || [];
  return matches
    .map(m => parseFloat(m.replace(',', '.')))
    .filter(n => isFinite(n) && n >= min && n <= max);
}

function extrairDadosEstruturadosDoTextoPdfV3(linhas, textoCompleto) {
  const out = {};

  // Detecta ordem das colunas bilaterais no documento (Esquerdo primeiro ou Direito primeiro)
  let ordemEsqPrimeiro = true;
  for (const ln of linhas) {
    const low = ln.toLowerCase();
    const posE = low.search(/esquerd|\besq\b|\(e\)/);
    const posD = low.search(/direit|\bdir\b|\(d\)/);
    if (posE >= 0 && posD >= 0) {
      ordemEsqPrimeiro = posE < posD;
      break;
    }
  }

  // Separa seções (Dobras vs Circunferências) para nunca confundir Dobra Abdominal (mm) com Circunferência Abdômen (cm)
  let secaoAtual = 'geral';
  const linhasAnotadas = linhas.map(ln => {
    const low = ln.toLowerCase();
    if (/dobras?\s+cut[âa]neas?|pregas?\s+cut[âa]neas?/i.test(low)) {
      secaoAtual = 'dobras';
    } else if (/circunfer[êe]ncias?|per[íi]metros?/i.test(low)) {
      secaoAtual = 'circunferencias';
    } else if (/composi[çc][ãa]o\s+corporal|resultados?\s+gerais?|antropometria/i.test(low)) {
      secaoAtual = 'composicao';
    }
    return { texto: ln, low, secao: secaoAtual };
  });

  const buscarNumEmLinhas = (regexes, filtroSecao = null, min = 0.1, max = 500, usarUltimo = false) => {
    for (const rgx of regexes) {
      for (const item of linhasAnotadas) {
        if (filtroSecao === 'dobras' && item.secao === 'circunferencias') continue;
        if (filtroSecao === 'circ' && item.secao === 'dobras') continue;
        if (filtroSecao === 'circ' && /\bdobra\b|\bprega\b|\bmm\b/i.test(item.low)) continue;
        if (filtroSecao === 'dobras' && /\bcircunfer|\bper[íi]metro|\bcm\b/i.test(item.low)) continue;

        const m = item.texto.match(rgx);
        if (m) {
          if (m[1]) {
            const val = parseFloat(m[1].replace(',', '.'));
            if (isFinite(val) && val >= min && val <= max) return val;
          } else {
            const nums = extrairNumerosDaLinhaV3(item.texto, min, max);
            if (nums.length) return usarUltimo ? nums[nums.length - 1] : nums[0];
          }
        }
      }
    }
    return null;
  };

  const buscarTxtEmLinhas = (regexes) => {
    for (const rgx of regexes) {
      for (const item of linhasAnotadas) {
        const m = item.texto.match(rgx);
        if (m && m[1]) {
          const limpo = m[1].replace(/[:|\-–]+$/g, '').trim();
          if (limpo.length >= 2) return limpo;
        }
      }
    }
    return null;
  };

  const buscarParBilateral = (regexBase, regexEsq, regexDir, min = 15, max = 120) => {
    let esq = buscarNumEmLinhas(regexEsq, 'circ', min, max);
    let dir = buscarNumEmLinhas(regexDir, 'circ', min, max);

    // Se a linha traz os dois lados juntos na tabela (ex: "Braço relaxado  34,5  35,0")
    if (!esq || !dir) {
      for (const item of linhasAnotadas) {
        if (item.secao === 'dobras' || /\bdobra\b|\bprega\b|\bmm\b/i.test(item.low)) continue;
        if (regexBase.test(item.texto) && !/esquerd|\besq\b|direit|\bdir\b/i.test(item.low)) {
          const nums = extrairNumerosDaLinhaV3(item.texto, min, max);
          if (nums.length >= 2) {
            const n1 = nums[0];
            const n2 = nums[1];
            if (ordemEsqPrimeiro) {
              if (!esq) esq = n1;
              if (!dir) dir = n2;
            } else {
              if (!dir) dir = n1;
              if (!esq) esq = n2;
            }
            break;
          } else if (nums.length === 1 && !dir && !esq) {
            dir = nums[0];
          }
        }
      }
    }
    return { esq, dir };
  };

  // Data
  const matchData = textoCompleto.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  out.data = matchData ? `${matchData[3]}-${matchData[2]}-${matchData[1]}` : obterDataHojeISO();

  // Composição & principais
  out.peso = buscarNumEmLinhas([
    /(?:peso atual|peso corporal|massa corporal total|peso)\s*[:|\-]?\s*(\d{2,3}[.,]\d{1,2})/i,
    /^(?:peso atual|peso)\b[^\d]{0,18}(\d{2,3}(?:[.,]\d{1,2})?)/i
  ], null, 25, 300);

  const altRaw = buscarNumEmLinhas([
    /(?:altura atual|estatura|altura)\s*[:|\-]?\s*(\d{1,3}(?:[.,]\d{1,2})?)/i
  ], null, 1, 250);
  out.altura = altRaw ? normalizarAlturaCm(altRaw) : null;

  out.bf = buscarNumEmLinhas([
    /(?:percentual de gordura|%\s*de\s*gordura|gordura corporal|%\s*gordura|\bbf\b|\bpgc\b)[^\d]{0,25}(\d{1,2}[.,]\d{1,2})/i,
    /(?:percentual de gordura|%\s*gordura)[^\d]{0,18}(\d{1,2})\s*%/i
  ], null, 2, 70);

  out.bfClass = buscarTxtEmLinhas([
    /(?:classif\.?\s*(?:do\s*)?%\s*(?:de\s*)?gordura|classifica[çc][ãa]o\s*(?:do\s*)?(?:%\s*)?gordura)\s*[:|\-]?\s*([A-Za-zÀ-ÿ\s]{3,28})/i
  ]);

  out.massaGorda = buscarNumEmLinhas([
    /(?:massa de gordura|massa gorda|massa gordurosa|peso gordo)[^\d]{0,22}(\d{1,3}[.,]\d{1,2})/i
  ], null, 1, 200);

  out.massaMagra = buscarNumEmLinhas([
    /(?:massa livre de gordura|massa magra|peso magro|massa muscular esquel[ée]tica)[^\d]{0,22}(\d{1,3}[.,]\d{1,2})/i
  ], null, 10, 200);

  out.massaResidual = buscarNumEmLinhas([
    /(?:massa residual|peso residual)[^\d]{0,22}(\d{1,3}[.,]\d{1,2})/i
  ], null, 1, 100);

  out.imc = buscarNumEmLinhas([
    /(?:\bimc\b|[íi]ndice de massa corporal)[^\d]{0,22}(\d{2}[.,]\d{1,2})/i
  ], null, 10, 80);

  out.imcClass = buscarTxtEmLinhas([
    /(?:classifica[çc][ãa]o\s*(?:do\s*)?imc)\s*[:|\-]?\s*([A-Za-zÀ-ÿ\s]{3,30})/i
  ]);

  out.rcq = buscarNumEmLinhas([
    /(?:\brcq\b|rela[çc][ãa]o cintura[\s\-\/]+quadril)[^\d]{0,22}(0[.,]\d{2}|1[.,]\d{2})/i
  ], null, 0.4, 1.8);

  out.rcqRisco = buscarTxtEmLinhas([
    /(?:risco\s*(?:metab[óo]lico|cardiovascular|rcq)|classifica[çc][ãa]o\s*(?:da\s*|do\s*)?rcq)\s*[:|\-]?\s*([A-Za-zÀ-ÿ\s]{3,28})/i
  ]);

  out.cmb = buscarNumEmLinhas([
    /(?:circ\.?\s*musc\.?\s*(?:do\s*)?bra[çc]o|\bcmb\b)[^\d]{0,22}(\d{2}(?:[.,]\d{1,2})?)/i
  ], null, 10, 70);

  out.cmbClass = buscarTxtEmLinhas([
    /(?:classifica[çc][ãa]o\s*(?:da\s*)?cmb)\s*[:|\-]?\s*([A-Za-zÀ-ÿ\s]{3,28})/i
  ]);

  out.densidade = buscarNumEmLinhas([
    /(?:densidade corporal)[^\d]{0,22}(1[.,]\d{2,4})/i
  ], null, 0.9, 1.2);

  out.somaDobras = buscarNumEmLinhas([
    /(?:somat[óo]rio\s*(?:das?\s*)?dobras?|soma\s*(?:das?\s*)?dobras?)[^\d]{0,22}(\d{2,3}(?:[.,]\d{1,2})?)/i
  ], null, 10, 500);

  // 7 Dobras Cutâneas (mm)
  out.dTricipital = buscarNumEmLinhas([
    /(?:dobra\s*)?(?:tricipital|tr[íi]ceps)[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)/i
  ], 'dobras', 2, 75);
  out.dSubescapular = buscarNumEmLinhas([
    /(?:dobra\s*)?(?:subescapular)[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)/i
  ], 'dobras', 2, 75);
  out.dAxilar = buscarNumEmLinhas([
    /(?:dobra\s*)?(?:axilar\s*m[ée]dia|axilar)[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)/i
  ], 'dobras', 2, 75);
  out.dToracica = buscarNumEmLinhas([
    /(?:dobra\s*)?(?:tor[áa]cica|peitoral)[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)/i
  ], 'dobras', 2, 75);
  out.dAbdominal = buscarNumEmLinhas([
    /(?:dobra\s*)?(?:abdominal)[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)/i
  ], 'dobras', 2, 85);
  out.dSuprailiaca = buscarNumEmLinhas([
    /(?:dobra\s*)?(?:suprail[íi]aca|supra[\-\s]il[íi]aca|crista\s*il[íi]aca)[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)/i
  ], 'dobras', 2, 85);
  out.dCoxa = buscarNumEmLinhas([
    /(?:dobra\s*(?:da\s*)?coxa|\bcoxa\b)[^\d]{0,20}(\d{1,2}(?:[.,]\d{1,2})?)/i
  ], 'dobras', 2, 85);

  // Circunferências Gerais (cm)
  out.pescoco = buscarNumEmLinhas([
    /(?:circunfer[êe]ncia\s*(?:do\s*)?pesco[çc]o|pesco[çc]o)[^\d]{0,20}(\d{2}(?:[.,]\d{1,2})?)/i
  ], 'circ', 20, 65);
  out.ombro = buscarNumEmLinhas([
    /(?:circunfer[êe]ncia\s*(?:do\s*)?ombro|ombros?)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i
  ], 'circ', 60, 180);
  out.torax = buscarNumEmLinhas([
    /(?:circunfer[êe]ncia\s*(?:do\s*)?t[óo]rax|t[óo]rax|peitoral)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i
  ], 'circ', 50, 170);
  out.cintura = buscarNumEmLinhas([
    /(?:circunfer[êe]ncia\s*(?:da\s*)?cintura|cintura)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i
  ], 'circ', 40, 180);
  out.abdomen = buscarNumEmLinhas([
    /(?:circunfer[êe]ncia\s*(?:do\s*)?abd[ôo]men|abd[ôo]men|abdominal)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i
  ], 'circ', 45, 190);
  out.quadril = buscarNumEmLinhas([
    /(?:circunfer[êe]ncia\s*(?:do\s*)?quadril|quadril)[^\d]{0,20}(\d{2,3}(?:[.,]\d{1,2})?)/i
  ], 'circ', 55, 190);

  // Circunferências Bilaterais Detalhadas (todas variações: Dir/Esq, D/E, Direito/Esquerdo, Tabela 2 colunas)
  const bracoRel = buscarParBilateral(
    /bra[çc]o.*relax/i,
    [
      /bra[çc]o\s*(?:esquerd[oa]?|esq\.?|\(e\)|e)\s*relax(?:ado)?[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i,
      /bra[çc]o\s*relax(?:ado)?\s*(?:esquerd[oa]?|esq\.?|\(e\)|e)[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i
    ],
    [
      /bra[çc]o\s*(?:direit[oa]?|dir\.?|\(d\)|d)\s*relax(?:ado)?[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i,
      /bra[çc]o\s*relax(?:ado)?\s*(?:direit[oa]?|dir\.?|\(d\)|d)[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i
    ],
    15, 65
  );

  const bracoCon = buscarParBilateral(
    /bra[çc]o.*contra/i,
    [
      /bra[çc]o\s*(?:esquerd[oa]?|esq\.?|\(e\)|e)\s*contra[íi]d[oa]?[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i,
      /bra[çc]o\s*contra[íi]d[oa]?\s*(?:esquerd[oa]?|esq\.?|\(e\)|e)[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i
    ],
    [
      /bra[çc]o\s*(?:direit[oa]?|dir\.?|\(d\)|d)\s*contra[íi]d[oa]?[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i,
      /bra[çc]o\s*contra[íi]d[oa]?\s*(?:direit[oa]?|dir\.?|\(d\)|d)[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i
    ],
    15, 70
  );

  const coxaPar = buscarParBilateral(
    /coxa(?:\s*medial|\s*proximal)?/i,
    [
      /coxa\s*(?:medial\s*|proximal\s*)?(?:esquerd[oa]?|esq\.?|\(e\)|e)[^\d]{0,18}(\d{2,3}(?:[.,]\d{1,2})?)/i,
      /coxa\s*(?:esquerd[oa]?|esq\.?)\s*(?:medial|proximal)?[^\d]{0,18}(\d{2,3}(?:[.,]\d{1,2})?)/i
    ],
    [
      /coxa\s*(?:medial\s*|proximal\s*)?(?:direit[oa]?|dir\.?|\(d\)|d)[^\d]{0,18}(\d{2,3}(?:[.,]\d{1,2})?)/i,
      /coxa\s*(?:direit[oa]?|dir\.?)\s*(?:medial|proximal)?[^\d]{0,18}(\d{2,3}(?:[.,]\d{1,2})?)/i
    ],
    30, 110
  );

  const pantPar = buscarParBilateral(
    /panturrilha|perna/i,
    [
      /(?:panturrilha|perna)\s*(?:esquerd[oa]?|esq\.?|\(e\)|e)[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i
    ],
    [
      /(?:panturrilha|perna)\s*(?:direit[oa]?|dir\.?|\(d\)|d)[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i
    ],
    20, 70
  );

  out.bracoEsqRel = bracoRel.esq;
  out.bracoDirRel = bracoRel.dir || buscarNumEmLinhas([/(?:circunfer[êe]ncia\s*(?:do\s*)?)?bra[çc]o(?!\s*esq)(?!\s*contra)[^\d]{0,18}(\d{2}(?:[.,]\d{1,2})?)/i], 'circ', 15, 65);
  out.bracoEsqCon = bracoCon.esq;
  out.bracoDirCon = bracoCon.dir;
  out.coxaEsq = coxaPar.esq;
  out.coxaDir = coxaPar.dir;
  out.pantEsq = pantPar.esq;
  out.pantDir = pantPar.dir;

  out.braco = out.bracoDirRel || out.bracoEsqRel || out.bracoDirCon || out.bracoEsqCon;
  out.coxa = out.coxaDir || out.coxaEsq;
  out.panturrilha = out.pantDir || out.pantEsq;

  return out;
}

function aplicarObjetoExtraidoNosCamposV3(dados, sobrescreverExistente = true) {
  const camposManual = new Set([
    'e-massa-gorda', 'e-massa-magra', 'e-imc', 'e-imc-class', 'e-rcq', 'e-rcq-risco', 'e-soma-dobras'
  ]);
  const mapa = [
    ['e-data', dados.data],
    ['e-peso', dados.peso],
    ['e-altura', dados.altura ? normalizarAlturaCm(dados.altura) : null],
    ['e-pescoco', dados.pescoco],
    ['e-bf', dados.bf],
    ['e-bf-class', dados.bfClass],
    ['e-massa-gorda', dados.massaGorda],
    ['e-massa-magra', dados.massaMagra],
    ['e-massa-residual', dados.massaResidual],
    ['e-imc', dados.imc],
    ['e-imc-class', dados.imcClass],
    ['e-rcq', dados.rcq],
    ['e-rcq-risco', dados.rcqRisco],
    ['e-cmb', dados.cmb],
    ['e-cmb-class', dados.cmbClass],
    ['e-densidade', dados.densidade],
    ['e-soma-dobras', dados.somaDobras],
    ['e-dobra-tricipital', dados.dTricipital],
    ['e-dobra-subescapular', dados.dSubescapular],
    ['e-dobra-axilar', dados.dAxilar],
    ['e-dobra-toracica', dados.dToracica],
    ['e-dobra-abdominal', dados.dAbdominal],
    ['e-dobra-suprailiaca', dados.dSuprailiaca],
    ['e-dobra-coxa', dados.dCoxa],
    ['e-torax', dados.torax],
    ['e-ombro', dados.ombro],
    ['e-cintura', dados.cintura],
    ['e-quadril', dados.quadril],
    ['e-abdomen', dados.abdomen],
    ['e-braco', dados.braco || dados.bracoDirRel || dados.bracoEsqRel],
    ['e-braco-dir-rel', dados.bracoDirRel],
    ['e-braco-esq-rel', dados.bracoEsqRel],
    ['e-braco-dir-con', dados.bracoDirCon],
    ['e-braco-esq-con', dados.bracoEsqCon],
    ['e-coxa', dados.coxa || dados.coxaDir || dados.coxaEsq],
    ['e-coxa-dir', dados.coxaDir],
    ['e-coxa-esq', dados.coxaEsq],
    ['e-panturrilha', dados.panturrilha || dados.pantDir || dados.pantEsq],
    ['e-panturrilha-dir', dados.pantDir],
    ['e-panturrilha-esq', dados.pantEsq]
  ];

  let preenchidos = 0;
  mapa.forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!sobrescreverExistente && el.value && el.value.trim() !== '') return;
    if (definirValorCampoAvaliacaoV3(id, val, true, camposManual.has(id))) {
      preenchidos++;
    }
  });

  if (dados.altura && !db.perfil.altura) {
    db.perfil.altura = normalizarAlturaCm(dados.altura);
  }
  if (typeof somarDobrasAutomatico === 'function') {
    const somaEl = document.getElementById('e-soma-dobras');
    if (somaEl && !somaEl.value) somarDobrasAutomatico();
  }
  recalcularPreviewAvaliacao();
  return preenchidos;
}

async function completarCamposPdfComIAV3() {
  if (!ultimoTextoBrutoPdfV3 || ultimoTextoBrutoPdfV3.trim().length < 20) {
    return alert('Nenhum texto de PDF disponível. Se o PDF for uma imagem escaneada, digite as medidas manualmente ou exporte o PDF original do nutricionista.');
  }
  const statusEl = document.getElementById('status-pdf');
  if (statusEl) statusEl.innerHTML = '⏳ <strong>IA analisando o texto do PDF para preencher campos faltantes...</strong>';

  const promptExtracao = [
    'Extraia os dados numéricos desta avaliação física e responda APENAS com um JSON válido (sem texto extra e sem markdown) contendo exatamente estas chaves (use null se não existir no texto):',
    '{"data":"YYYY-MM-DD","peso":null,"altura":null,"pescoco":null,"bf":null,"bfClass":null,"massaMagra":null,"massaGorda":null,"massaResidual":null,"imc":null,"imcClass":null,"rcq":null,"rcqRisco":null,"cmb":null,"cmbClass":null,"densidade":null,"somaDobras":null,"dTricipital":null,"dSubescapular":null,"dAxilar":null,"dToracica":null,"dAbdominal":null,"dSuprailiaca":null,"dCoxa":null,"torax":null,"ombro":null,"cintura":null,"quadril":null,"abdomen":null,"bracoDirRel":null,"bracoEsqRel":null,"bracoDirCon":null,"bracoEsqCon":null,"coxaDir":null,"coxaEsq":null,"pantDir":null,"pantEsq":null}',
    'TEXTO DO PDF:',
    ultimoTextoBrutoPdfV3.slice(0, 7000)
  ].join('\n');

  try {
    const resp = await fetch('/api/ia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'chat',
        role: currentProfile?.role || 'student',
        studentData: coletarResumoDadosParaIA(),
        question: promptExtracao,
        history: []
      })
    });
    const data = await resp.json();
    const raw = (data && data.reply) ? data.reply : '';
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('A IA não retornou JSON estruturado.');
    const parsed = JSON.parse(jsonMatch[0]);
    const novos = aplicarObjetoExtraidoNosCamposV3(parsed, false);
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#10b981; font-weight:700;">🤖 IA concluiu a leitura! +${novos} campo(s) extra(s) preenchido(s) automaticamente.</span>`;
    }
  } catch (err) {
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#f59e0b;">⚠️ Leitura IA indisponível agora (${escapeHtml(err.message)}). Os dados extraídos localmente permanecem preenchidos.</span>`;
    }
  }
}
window.completarCamposPdfComIAV3 = completarCamposPdfComIAV3;

// Sobrescreve lerPdfAvaliacao com extração estruturada + bilaterais + botão IA + destaque visual real
lerPdfAvaliacao = async function (event) {
  const file = event.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById('status-pdf');
  const anexoStatusEl = document.getElementById('pdf-anexo-status');
  const summaryEl = document.getElementById('ai-extract-summary');
  limparDestaquesPdfV3();

  if (statusEl) statusEl.textContent = '⏳ Lendo tabela e medidas completas do PDF...';

  try {
    const arrayBuffer = await file.arrayBuffer();

    const readerDataUrl = new FileReader();
    readerDataUrl.onload = () => {
      pdfTempAvaliacao = {
        nome: file.name,
        dataUrl: file.size <= 3500000 ? readerDataUrl.result : ''
      };
      if (anexoStatusEl) {
        anexoStatusEl.innerHTML = `<span class="pdf-attachment-badge">📎 PDF anexado: ${escapeHtml(file.name)}</span>`;
      }
    };
    readerDataUrl.readAsDataURL(file);

    const { linhas, textoCompleto } = await extrairTextoEstruturadoPdfV3(arrayBuffer);
    ultimoTextoBrutoPdfV3 = textoCompleto;

    alternarModoAvaliacao('completo');

    const extraido = extrairDadosEstruturadosDoTextoPdfV3(linhas, textoCompleto);
    const qtdLocal = aplicarObjetoExtraidoNosCamposV3(extraido, true);

    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#10b981; font-weight:700;">✓ PDF "${escapeHtml(file.name)}" lido! ${qtdLocal} campo(s) preenchido(s) automaticamente (destacados em verde).</span>`;
    }

    if (summaryEl) {
      summaryEl.classList.add('visible');
      summaryEl.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <strong>📄 Leitura Concluída (${escapeHtml(file.name)}) — ${qtdLocal} campos preenchidos</strong>
          <button type="button" class="btn-outline" style="padding:5px 10px; font-size:12px;" onclick="completarCamposPdfComIAV3()">🤖 Refinar / Completar com IA</button>
        </div>
        <div style="margin-top:6px;">
          • Data: <strong>${extraido.data || '--'}</strong> | Peso: <strong>${extraido.peso ?? '--'} kg</strong> | % Gordura: <strong>${extraido.bf ?? '--'}%</strong> | Massa Magra: <strong>${extraido.massaMagra ?? '--'} kg</strong><br>
          • Bilaterais lidas — Braço Rel (E/D): <strong>${extraido.bracoEsqRel ?? '--'} / ${extraido.bracoDirRel ?? '--'} cm</strong> | Coxa (E/D): <strong>${extraido.coxaEsq ?? '--'} / ${extraido.coxaDir ?? '--'} cm</strong> | Panturrilha (E/D): <strong>${extraido.pantEsq ?? '--'} / ${extraido.pantDir ?? '--'} cm</strong><br>
          <small class="text-muted">Os campos preenchidos de verdade estão destacados com borda verde abaixo. Confira e clique em <strong>Salvar Avaliação</strong>.</small>
        </div>
      `;
    }

    // Se o PDF tiver texto mas poucos campos casaram no regex, tenta completar automaticamente com a IA
    if (qtdLocal < 6 && textoCompleto.trim().length > 60) {
      completarCamposPdfComIAV3();
    }
  } catch (err) {
    if (statusEl) statusEl.textContent = 'Erro ao ler PDF: ' + err.message;
  }
};
window.lerPdfAvaliacao = lerPdfAvaliacao;

// ================= EDIÇÃO COMPLETA DE AVALIAÇÕES ANTIGAS =================
function editarAvaliacao(idx) {
  const av = db.avaliacoes[idx];
  if (!av) return;

  limparDestaquesPdfV3();
  const editIdxEl = document.getElementById('e-edit-index');
  if (editIdxEl) editIdxEl.value = String(idx);

  const temDadosProf = av.origem === 'profissional' || av.pdfNome || av.somaDobras || av.bracoDirRel || av.coxaDir || av.massaMagra;
  alternarModoAvaliacao(temDadosProf ? 'completo' : 'casa');

  const d = av.dobras || {};
  aplicarObjetoExtraidoNosCamposV3({
    data: av.data,
    peso: av.peso,
    altura: av.altura || db.perfil.altura,
    pescoco: av.pescoco,
    bf: av.bf,
    bfClass: av.bfClass,
    massaMagra: av.massaMagra,
    massaGorda: av.massaGorda,
    massaResidual: av.massaResidual,
    imc: av.imc,
    imcClass: av.imcClass,
    rcq: av.rcq,
    rcqRisco: av.rcqRisco,
    cmb: av.cmb,
    cmbClass: av.cmbClass,
    densidade: av.densidade,
    somaDobras: av.somaDobras,
    dTricipital: d.tricipital,
    dSubescapular: d.subescapular,
    dAxilar: d.axilar,
    dToracica: d.toracica,
    dAbdominal: d.abdominal,
    dSuprailiaca: d.suprailiaca,
    dCoxa: d.coxa,
    torax: av.torax,
    ombro: av.ombro,
    cintura: av.cintura,
    quadril: av.quadril,
    abdomen: av.abdomen,
    braco: av.braco,
    bracoDirRel: av.bracoDirRel,
    bracoEsqRel: av.bracoEsqRel,
    bracoDirCon: av.bracoDirCon,
    bracoEsqCon: av.bracoEsqCon,
    coxa: av.coxa,
    coxaDir: av.coxaDir,
    coxaEsq: av.coxaEsq,
    panturrilha: av.panturrilha,
    pantDir: av.panturrilhaDir,
    pantEsq: av.panturrilhaEsq
  }, true);

  fotosTempAvaliacao = { ...(av.fotos || {}) };
  ['frente', 'dir', 'esq', 'costas'].forEach(a => {
    const prev = document.getElementById('prev-' + a);
    const lbl = document.getElementById('lbl-' + a);
    if (fotosTempAvaliacao[a]) {
      if (prev) { prev.src = fotosTempAvaliacao[a]; prev.style.display = 'block'; }
      if (lbl) lbl.style.display = 'none';
    } else {
      if (prev) prev.style.display = 'none';
      if (lbl) lbl.style.display = 'block';
    }
  });

  pdfTempAvaliacao = av.pdfNome ? { nome: av.pdfNome, dataUrl: av.pdfDataUrl || '' } : null;
  const anexoEl = document.getElementById('pdf-anexo-status');
  if (anexoEl) {
    anexoEl.innerHTML = av.pdfNome
      ? `<span class="pdf-attachment-badge">📎 PDF atual mantido: ${escapeHtml(av.pdfNome)}</span>`
      : '';
  }

  const banner = document.getElementById('banner-edicao-avaliacao');
  const txtBanner = document.getElementById('texto-edicao-avaliacao');
  const btnSalvar = document.getElementById('btn-salvar-avaliacao');
  if (banner) banner.classList.add('visible');
  if (txtBanner) txtBanner.textContent = `✏️ Editando avaliação de ${formatarDataBR(av.data)} (${av.peso} kg) — ajuste os campos e salve.`;
  if (btnSalvar) btnSalvar.textContent = '💾 Salvar Alterações na Avaliação';

  const cardForm = banner ? banner.closest('.card') : null;
  if (cardForm) cardForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
window.editarAvaliacao = editarAvaliacao;

function cancelarEdicaoAvaliacao() {
  const editIdxEl = document.getElementById('e-edit-index');
  if (editIdxEl) editIdxEl.value = '';
  const banner = document.getElementById('banner-edicao-avaliacao');
  if (banner) banner.classList.remove('visible');
  const btnSalvar = document.getElementById('btn-salvar-avaliacao');
  if (btnSalvar) btnSalvar.textContent = '💾 Salvar Avaliação & Sincronizar Plataforma';

  limparDestaquesPdfV3();
  fotosTempAvaliacao = {};
  pdfTempAvaliacao = null;
  ['frente', 'dir', 'esq', 'costas'].forEach(a => {
    const prev = document.getElementById('prev-' + a);
    const lbl = document.getElementById('lbl-' + a);
    const camIn = document.getElementById('cam-' + a);
    const galIn = document.getElementById('foto-' + a);
    if (prev) prev.style.display = 'none';
    if (lbl) lbl.style.display = 'block';
    if (camIn) camIn.value = '';
    if (galIn) galIn.value = '';
  });

  [
    'e-peso', 'e-pescoco', 'e-cintura', 'e-abdomen', 'e-quadril', 'e-torax', 'e-ombro',
    'e-braco', 'e-braco-dir-rel', 'e-braco-esq-rel', 'e-braco-dir-con', 'e-braco-esq-con',
    'e-coxa', 'e-coxa-dir', 'e-coxa-esq', 'e-panturrilha', 'e-panturrilha-dir', 'e-panturrilha-esq',
    'e-bf', 'e-bf-class', 'e-massa-magra', 'e-massa-gorda', 'e-massa-residual',
    'e-imc', 'e-imc-class', 'e-rcq', 'e-rcq-risco', 'e-cmb', 'e-cmb-class', 'e-densidade', 'e-soma-dobras',
    'e-dobra-tricipital', 'e-dobra-subescapular', 'e-dobra-axilar',
    'e-dobra-toracica', 'e-dobra-abdominal', 'e-dobra-suprailiaca', 'e-dobra-coxa',
    'pdf-input-avaliacao'
  ].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.value = '';
      if (el.dataset) el.dataset.manual = '';
    }
  });

  const eData = document.getElementById('e-data');
  if (eData) eData.value = obterDataHojeISO();
  const statusPdf = document.getElementById('status-pdf');
  const anexoStatusPdf = document.getElementById('pdf-anexo-status');
  const summaryPdf = document.getElementById('ai-extract-summary');
  if (statusPdf) statusPdf.textContent = 'Nenhum PDF selecionado ainda.';
  if (anexoStatusPdf) anexoStatusPdf.innerHTML = '';
  if (summaryPdf) {
    summaryPdf.classList.remove('visible');
    summaryPdf.innerHTML = '';
  }
}
window.cancelarEdicaoAvaliacao = cancelarEdicaoAvaliacao;

// Sobrescreve registrarAvaliacao para suportar tanto NOVA avaliação quanto EDIÇÃO com auditoria
window._origRegistrarAvaliacaoV3_mod2 = registrarAvaliacao;
registrarAvaliacao = async function () {
  const editIdxRaw = document.getElementById('e-edit-index')?.value ?? '';
  if (editIdxRaw === '' || !db.avaliacoes[Number(editIdxRaw)]) {
    limparDestaquesPdfV3();
return window._origRegistrarAvaliacaoV3_mod2();
}
  const idx = Number(editIdxRaw);
  const antiga = db.avaliacoes[idx];
  const numVal = (id) => {
    const v = parseFloat(String(document.getElementById(id)?.value || '').replace(',', '.'));
    return !isNaN(v) && v > 0 ? v : 0;
  };
  const strVal = (id) => (document.getElementById(id)?.value || '').trim();

  const data = strVal('e-data') || antiga.data || obterDataHojeISO();
  const peso = numVal('e-peso') || antiga.peso || 0;
  const altura = normalizarAlturaCm(document.getElementById('e-altura')?.value) || normalizarAlturaCm(antiga.altura) || normalizarAlturaCm(db.perfil.altura);
  const pescoco = numVal('e-pescoco');
  const cintura = numVal('e-cintura');
  const abdomen = numVal('e-abdomen');
  const quadril = numVal('e-quadril');
  const torax = numVal('e-torax');
  const ombro = numVal('e-ombro');
  const bracoDirRel = numVal('e-braco-dir-rel');
  const bracoEsqRel = numVal('e-braco-esq-rel');
  const bracoDirCon = numVal('e-braco-dir-con');
  const bracoEsqCon = numVal('e-braco-esq-con');
  const braco = numVal('e-braco') || bracoDirRel || bracoEsqRel;
  const coxaDir = numVal('e-coxa-dir');
  const coxaEsq = numVal('e-coxa-esq');
  const coxa = numVal('e-coxa') || coxaDir || coxaEsq;
  const pantDir = numVal('e-panturrilha-dir');
  const pantEsq = numVal('e-panturrilha-esq');
  const panturrilha = numVal('e-panturrilha') || pantDir || pantEsq;

  let bf = numVal('e-bf');
  if (bf >= 100) bf = 0;
  if (!bf && altura > 0 && pescoco > 0 && cintura > 0) {
    bf = calcularGorduraMarinhaEUA(db.perfil.sexo, altura, pescoco, cintura, quadril) || 0;
  }
  let massaGorda = numVal('e-massa-gorda') || (peso && bf ? Number((peso * (bf / 100)).toFixed(1)) : 0);
  let massaMagra = numVal('e-massa-magra') || (peso && bf ? Number((peso - massaGorda).toFixed(1)) : 0);
  const imc = numVal('e-imc') || (peso && altura ? Number((peso / Math.pow(altura / 100, 2)).toFixed(1)) : 0);
  const rcq = numVal('e-rcq') || (cintura && quadril ? Number((cintura / quadril).toFixed(2)) : 0);

  db.avaliacoes[idx] = {
    ...antiga,
    data,
    peso,
    altura,
    pescoco,
    bf,
    bfClass: strVal('e-bf-class'),
    massaMagra,
    massaGorda,
    massaResidual: numVal('e-massa-residual'),
    imc,
    imcClass: strVal('e-imc-class') || (imc ? classificarIMC(imc) : ''),
    rcq,
    rcqRisco: strVal('e-rcq-risco') || (rcq ? classificarRCQ(rcq, db.perfil.sexo) : ''),
    cmb: numVal('e-cmb'),
    cmbClass: strVal('e-cmb-class'),
    densidade: numVal('e-densidade'),
    somaDobras: numVal('e-soma-dobras'),
    cintura,
    abdomen,
    quadril,
    torax,
    ombro,
    braco,
    bracoDirRel,
    bracoEsqRel,
    bracoDirCon,
    bracoEsqCon,
    coxa,
    coxaDir,
    coxaEsq,
    panturrilha,
    panturrilhaDir: pantDir,
    panturrilhaEsq: pantEsq,
    dobras: {
      tricipital: numVal('e-dobra-tricipital'),
      subescapular: numVal('e-dobra-subescapular'),
      axilar: numVal('e-dobra-axilar'),
      toracica: numVal('e-dobra-toracica'),
      abdominal: numVal('e-dobra-abdominal'),
      suprailiaca: numVal('e-dobra-suprailiaca'),
      coxa: numVal('e-dobra-coxa')
    },
    pdfNome: pdfTempAvaliacao ? pdfTempAvaliacao.nome : (antiga.pdfNome || ''),
    pdfDataUrl: pdfTempAvaliacao ? pdfTempAvaliacao.dataUrl : (antiga.pdfDataUrl || ''),
    fotos: { ...(antiga.fotos || {}), ...fotosTempAvaliacao }
  };

  db.avaliacoes.sort((a, b) => a.data.localeCompare(b.data));
  auditarAvaliacaoSeguraV3(
    `Edição Avaliação (${formatarDataBR(data)})`,
    `Peso ${antiga.peso}kg / BF ${antiga.bf || '--'}%`,
    `Peso ${peso}kg / BF ${bf || '--'}%`
  );
  cancelarEdicaoAvaliacao();
  salvarDB();
  atualizarTudo();
  alert('Avaliação atualizada com sucesso!');
};
window.registrarAvaliacao = registrarAvaliacao;

// ================= ABRIR PDF ORIGINAL DO NUTRICIONISTA (COMPATÍVEL COM MOBILE) =================
abrirPdfAnexoAvaliacao = function (idx) {
  const av = db.avaliacoes[idx];
  if (!av || !av.pdfDataUrl) {
    return alert('O arquivo PDF original não foi anexado (ou excedia 3,5 MB). Use o botão "Laudo V3" para visualizar ou baixar o relatório completo.');
  }
  try {
    const partes = av.pdfDataUrl.split(',');
    const bin = atob(partes[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(blob);
    const win = window.open(blobUrl, '_blank');
    if (!win) {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = av.pdfNome || `avaliacao-${av.data}.pdf`;
      a.click();
    }
  } catch (e) {
    const a = document.createElement('a');
    a.href = av.pdfDataUrl;
    a.download = av.pdfNome || `avaliacao-${av.data}.pdf`;
    a.click();
  }
};
window.abrirPdfAnexoAvaliacao = abrirPdfAnexoAvaliacao;

// ================= LAUDO COMPLETO V3 (CASA & NUTRICIONISTA): ANÁLISE + METABOLISMO + MACROS + PDF =================
function gerarAnaliseCorporalTextoV3(av, avAnterior) {
  const sexo = db.perfil.sexo || 'masculino';
  const altCm = normalizarAlturaCm(av.altura) || normalizarAlturaCm(db.perfil.altura);
  const altM = altCm / 100;
  const imc = av.imc || (altM > 0 && av.peso > 0 ? Number((av.peso / (altM * altM)).toFixed(1)) : 0);
  const rcq = av.rcq || (av.cintura && av.quadril ? Number((av.cintura / av.quadril).toFixed(2)) : 0);
  const rce = (av.cintura && altCm) ? Number((av.cintura / altCm).toFixed(2)) : 0;
  const pontos = [];

  if (imc > 0) {
    const clsImc = av.imcClass || classificarIMC(imc);
    pontos.push(`<strong>Índice de Massa Corporal (IMC ${imc.toFixed(1)}):</strong> Classificado como <strong>${escapeHtml(clsImc)}</strong>.`);
  }

  if (av.bf > 0) {
    let faixaBf = 'Adequado / Atlético';
    if (sexo === 'feminino') {
      if (av.bf < 16) faixaBf = 'Muito Baixo (Essencial/Atleta)';
      else if (av.bf <= 24) faixaBf = 'Atlético / Ótimo';
      else if (av.bf <= 31) faixaBf = 'Moderado / Adequado';
      else faixaBf = 'Elevado (Priorizar déficit calórico e treino de força)';
    } else {
      if (av.bf < 10) faixaBf = 'Muito Baixo (Atleta)';
      else if (av.bf <= 17) faixaBf = 'Atlético / Ótimo';
      else if (av.bf <= 24) faixaBf = 'Moderado / Adequado';
      else faixaBf = 'Elevado (Priorizar redução de gordura preservando massa magra)';
    }
    const mm = av.massaMagra || Number((av.peso * (1 - av.bf / 100)).toFixed(1));
    const mg = av.massaGorda || Number((av.peso * (av.bf / 100)).toFixed(1));
    pontos.push(`<strong>Composição Corporal (${Number(av.bf).toFixed(1)}% gordura):</strong> ${faixaBf}. Estimativa de <strong>${mm} kg</strong> de massa magra e <strong>${mg} kg</strong> de massa gorda.`);
  } else {
    pontos.push(`<strong>Composição Corporal:</strong> % de gordura ainda não calculado. Para estimativa automática em casa, informe altura, pescoço e cintura${sexo === 'feminino' ? ' e quadril' : ''}.`);
  }

  if (rcq > 0 || rce > 0) {
    const riscoRcq = av.rcqRisco || (rcq ? classificarRCQ(rcq, sexo) : '');
    const statusRce = rce > 0 ? (rce < 0.5 ? 'Saudável (< 0,50)' : rce < 0.55 ? 'Atenção (0,50–0,54)' : 'Risco aumentado (≥ 0,55)') : '';
    pontos.push(`<strong>Distribuição Abdominal & Saúde Metabólica:</strong> ${rcq ? `RCQ em <strong>${rcq.toFixed(2)}</strong> (${riscoRcq})` : ''}${rcq && rce ? ' • ' : ''}${rce ? `Relação Cintura/Altura em <strong>${rce.toFixed(2)}</strong> (${statusRce})` : ''}.`);
  }

  if (db.perfil.metaPeso && Number(db.perfil.metaPeso) > 0 && av.peso > 0) {
    const diffMeta = Number((av.peso - Number(db.perfil.metaPeso)).toFixed(1));
    if (Math.abs(diffMeta) <= 0.5) {
      pontos.push(`<strong>Meta de Peso (${db.perfil.metaPeso} kg):</strong> Você está na sua faixa alvo! Foco em recomposição e manutenção.`);
    } else if (diffMeta > 0) {
      pontos.push(`<strong>Meta de Peso (${db.perfil.metaPeso} kg):</strong> Faltam <strong>${diffMeta.toFixed(1)} kg</strong> para atingir sua meta (estratégia sugerida: déficit moderado com proteína alta).`);
    } else {
      pontos.push(`<strong>Meta de Peso (${db.perfil.metaPeso} kg):</strong> Faltam <strong>+${Math.abs(diffMeta).toFixed(1)} kg</strong> para atingir sua meta (estratégia sugerida: superávit controlado e progressão de carga).`);
    }
  }

  if (avAnterior) {
    const dPeso = formatarDelta(avAnterior.peso, av.peso, 'kg');
    const dCint = formatarDelta(avAnterior.cintura, av.cintura, 'cm');
    const dBf = formatarDelta(avAnterior.bf, av.bf, '%');
    pontos.push(`<strong>Evolução vs Avaliação Anterior (${formatarDataBR(avAnterior.data)}):</strong> Peso <strong>${dPeso}</strong>${dBf !== '--' ? ` • % Gordura <strong>${dBf}</strong>` : ''}${dCint !== '--' ? ` • Cintura <strong>${dCint}</strong>` : ''}.`);
  }

  return pontos;
}

function montarHtmlLaudoCompletoV3(idx) {
  const av = db.avaliacoes[idx];
  if (!av) return '';
  const avAnterior = idx > 0 ? db.avaliacoes[idx - 1] : null;
  const altCm = normalizarAlturaCm(av.altura) || normalizarAlturaCm(db.perfil.altura);
  const altM = altCm / 100;
  const mGorda = av.massaGorda || (av.bf ? Number((av.peso * (av.bf / 100)).toFixed(1)) : 0);
  const mMagra = av.massaMagra || (av.bf ? Number((av.peso - mGorda).toFixed(1)) : 0);
  const imc = av.imc || (altM > 0 && av.peso > 0 ? Number((av.peso / (altM * altM)).toFixed(1)) : 0);
  const rcq = av.rcq || (av.cintura && av.quadril ? Number((av.cintura / av.quadril).toFixed(2)) : 0);

  const macros = calcularMacrosRecomendados(
    av.peso,
    altCm,
    Number(db.perfil.idade) || 30,
    db.perfil.sexo,
    Number(db.perfil.metaPeso) || 0
  );

  const analisePontos = gerarAnaliseCorporalTextoV3(av, avAnterior);
  const medidas = [
    ['Pescoço', av.pescoco],
    ['Ombro', av.ombro],
    ['Tórax / Peitoral', av.torax],
    ['Cintura', av.cintura],
    ['Abdômen', av.abdomen],
    ['Quadril', av.quadril],
    ['Braço Geral', av.braco],
    ['Braço Dir. Relaxado', av.bracoDirRel],
    ['Braço Esq. Relaxado', av.bracoEsqRel],
    ['Braço Dir. Contraído', av.bracoDirCon],
    ['Braço Esq. Contraído', av.bracoEsqCon],
    ['Coxa Medial Geral', av.coxa],
    ['Coxa Medial Dir.', av.coxaDir],
    ['Coxa Medial Esq.', av.coxaEsq],
    ['Panturrilha Geral', av.panturrilha],
    ['Panturrilha Dir.', av.panturrilhaDir],
    ['Panturrilha Esq.', av.panturrilhaEsq]
  ].filter(([, v]) => Number(v) > 0);

  const d = av.dobras || {};
  const dobrasLista = [
    ['Tricipital', d.tricipital],
    ['Subescapular', d.subescapular],
    ['Axilar Média', d.axilar],
    ['Torácica', d.toracica],
    ['Abdominal', d.abdominal],
    ['Suprailíaca', d.suprailiaca],
    ['Coxa', d.coxa]
  ].filter(([, v]) => Number(v) > 0);

  return `
    <div style="font-family:Arial,sans-serif; color:#0f172a; line-height:1.5;">
      <div style="border-bottom:3px solid #073b3a; padding-bottom:12px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:8px;">
        <div>
          <div style="font-size:11px; font-weight:700; color:#0d9488; letter-spacing:1px;">V3 FITNESS • LAUDO DE AVALIAÇÃO FÍSICA</div>
          <h2 style="margin:2px 0 0; color:#073b3a; font-size:21px;">${escapeHtml(db.perfil.nome)}</h2>
        </div>
        <div style="font-size:12.5px; color:#475569; text-align:right;">
          <div><strong>Data:</strong> ${formatarDataBR(av.data)}</div>
          <div><strong>Origem:</strong> ${av.origem === 'profissional' || av.pdfNome ? 'Avaliação Completa / Nutricionista' : 'Medição em Casa (Fita Métrica)'}</div>
          <div><strong>Sexo/Idade/Altura:</strong> ${db.perfil.sexo === 'feminino' ? 'Fem' : 'Masc'} • ${db.perfil.idade || '--'} anos • ${altCm ? altCm + ' cm' : '--'}</div>
        </div>
      </div>

      <h3 style="color:#073b3a; font-size:14px; margin:0 0 8px; text-transform:uppercase;">1. Composição Corporal & Índices</h3>
      <table style="width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:16px;">
        <tr style="background:#073b3a; color:#ffffff;">
          <th style="padding:8px;">Peso</th>
          <th style="padding:8px;">% Gordura</th>
          <th style="padding:8px;">Massa Magra</th>
          <th style="padding:8px;">Massa Gorda</th>
          <th style="padding:8px;">IMC</th>
          <th style="padding:8px;">RCQ</th>
        </tr>
        <tr style="text-align:center; background:#f8fafc; border-bottom:1px solid #cbd5e1;">
          <td style="padding:8px;"><strong>${Number(av.peso).toFixed(1)} kg</strong></td>
          <td style="padding:8px;"><strong>${av.bf ? Number(av.bf).toFixed(1) + '%' : '--'}</strong></td>
          <td style="padding:8px;">${mMagra ? mMagra.toFixed(1) + ' kg' : '--'}</td>
          <td style="padding:8px;">${mGorda ? mGorda.toFixed(1) + ' kg' : '--'}</td>
          <td style="padding:8px;">${imc ? imc.toFixed(1) + ' (' + escapeHtml(av.imcClass || classificarIMC(imc)) + ')' : '--'}</td>
          <td style="padding:8px;">${rcq ? rcq.toFixed(2) + ' (' + escapeHtml(av.rcqRisco || classificarRCQ(rcq, db.perfil.sexo)) + ')' : '--'}</td>
        </tr>
      </table>

      <h3 style="color:#073b3a; font-size:14px; margin:0 0 8px; text-transform:uppercase;">2. Metabolismo & Sugestão Diária de Macros</h3>
      ${macros ? `
        <table style="width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:16px;">
          <tr style="background:#ecfeff; color:#073b3a; border:1px solid #a5f3fc;">
            <th style="padding:8px;">TMB (Basal)</th>
            <th style="padding:8px;">Gasto Diário</th>
            <th style="padding:8px;">Meta Calórica</th>
            <th style="padding:8px;">Proteína</th>
            <th style="padding:8px;">Carboidratos</th>
            <th style="padding:8px;">Gorduras / Água</th>
          </tr>
          <tr style="text-align:center; border:1px solid #cbd5e1;">
            <td style="padding:8px;">${macros.tmb} kcal</td>
            <td style="padding:8px;">${macros.gasto} kcal</td>
            <td style="padding:8px;"><strong>${macros.kcalAlvo} kcal</strong></td>
            <td style="padding:8px; color:#059669;"><strong>${macros.protG} g</strong></td>
            <td style="padding:8px;">${macros.carbG} g</td>
            <td style="padding:8px;">${macros.gordG} g / ${macros.aguaMl} ml</td>
          </tr>
        </table>
      ` : '<p style="font-size:12.5px; color:#64748b; margin-bottom:16px;">Informe peso e altura para gerar a estimativa metabólica.</p>'}

      <h3 style="color:#073b3a; font-size:14px; margin:0 0 8px; text-transform:uppercase;">3. Medidas Corporais Registradas (cm)</h3>
      ${medidas.length ? `
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px; margin-bottom:16px;">
          ${medidas.map(([nome, val]) => `
            <div style="padding:8px 10px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:12.5px;">
              <span style="color:#64748b; display:block; font-size:11px;">${escapeHtml(nome)}</span>
              <strong>${Number(val).toFixed(1)} cm</strong>
            </div>
          `).join('')}
        </div>
      ` : '<p style="font-size:12.5px; color:#64748b; margin-bottom:16px;">Nenhuma circunferência registrada nesta avaliação.</p>'}

      ${dobrasLista.length ? `
        <h3 style="color:#073b3a; font-size:14px; margin:0 0 8px; text-transform:uppercase;">4. Dobras Cutâneas (mm)${av.somaDobras ? ` — Somatório: ${av.somaDobras} mm` : ''}</h3>
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px; margin-bottom:16px;">
          ${dobrasLista.map(([nome, val]) => `
            <div style="padding:7px 9px; border:1px solid #cbd5e1; border-radius:8px; background:#f8fafc; font-size:12px;">
              <span style="color:#64748b; display:block; font-size:10.5px;">${escapeHtml(nome)}</span>
              <strong>${Number(val).toFixed(1)} mm</strong>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <h3 style="color:#073b3a; font-size:14px; margin:0 0 8px; text-transform:uppercase;">${dobrasLista.length ? '5' : '4'}. Parecer & Análise Corporal Automática</h3>
      <div style="padding:12px 14px; border-radius:10px; background:#f0fdf4; border:1px solid #86efac; font-size:12.5px;">
        <ul style="margin:0; padding-left:18px;">
          ${analisePontos.map(p => `<li style="margin-bottom:6px;">${p}</li>`).join('')}
        </ul>
      </div>

      <p style="margin-top:16px; font-size:11px; color:#64748b; text-align:center;">
        Documento gerado automaticamente pela plataforma V3 Fitness em ${new Date().toLocaleDateString('pt-BR')}. Cálculos estimativos para acompanhamento físico.
      </p>
    </div>
  `;
}

function garantirModalLaudoV3() {
  let overlay = document.getElementById('v3-laudo-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'v3-laudo-overlay';
    overlay.className = 'v3-laudo-overlay';
    overlay.onclick = (e) => { if (e.target === overlay) fecharModalLaudoV3(); };
    overlay.innerHTML = `
      <div class="v3-laudo-modal">
        <div class="v3-laudo-topbar">
          <strong>📄 Laudo Completo da Avaliação — V3 Fitness</strong>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn-emerald" style="padding:6px 12px; font-size:12px;" onclick="baixarLaudoAvaliacaoPDF(indiceLaudoModalAtualV3)">📥 Baixar PDF</button>
            <button type="button" class="btn-outline" style="padding:6px 12px; font-size:12px; color:#fff; border-color:rgba(255,255,255,0.4);" onclick="fecharModalLaudoV3()">✕ Fechar</button>
          </div>
        </div>
        <div id="v3-laudo-body" class="v3-laudo-body"></div>
      </div>
    `;
    document.body.appendChild(overlay);
  }
  return overlay;
}

function visualizarLaudoAvaliacao(idx) {
  if (!db.avaliacoes[idx]) return;
  indiceLaudoModalAtualV3 = idx;
  const overlay = garantirModalLaudoV3();
  const body = document.getElementById('v3-laudo-body');
  if (body) body.innerHTML = montarHtmlLaudoCompletoV3(idx);
  overlay.classList.add('open');
}
window.visualizarLaudoAvaliacao = visualizarLaudoAvaliacao;

function fecharModalLaudoV3() {
  const overlay = document.getElementById('v3-laudo-overlay');
  if (overlay) overlay.classList.remove('open');
}
window.fecharModalLaudoV3 = fecharModalLaudoV3;

function baixarLaudoAvaliacaoPDF(idx) {
  const av = db.avaliacoes[idx];
  if (!av) return;
  const html = `<div style="padding:18px; background:#ffffff;">${montarHtmlLaudoCompletoV3(idx)}</div>`;
  const nomeArq = `v3-laudo-${db.perfil.nome.replace(/\s+/g, '-').toLowerCase()}-${av.data}.pdf`;
  gerarArquivoPDFDireto(html, nomeArq);
}
window.baixarLaudoAvaliacaoPDF = baixarLaudoAvaliacaoPDF;

// Atualiza também o botão geral "Exportar PDF" da aba Avaliação para usar o laudo completo
exportarAvaliacaoPDF = function () {
  if (!db.avaliacoes || db.avaliacoes.length === 0) {
    return alert('Registre pelo menos uma avaliação física antes de exportar o PDF.');
  }
  baixarLaudoAvaliacaoPDF(db.avaliacoes.length - 1);
};
window.exportarAvaliacaoPDF = exportarAvaliacaoPDF;

// Sobrescreve renderizarAvaliacoes adicionando Ver/Baixar Laudo PDF em TODAS as linhas + Botão Editar
renderizarAvaliacoes = function () {
  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const altM = normalizarAlturaCm(db.perfil.altura) / 100;

  if (!temAv) {
    atualizarCardsCalculadoraMetabolica(0, 0, 0, '');
    const histAv = document.getElementById('historico-avaliacoes');
    if (histAv) {
      histAv.innerHTML = '<tr><td colspan="10" style="text-align:center; color:#71717a;">Nenhuma avaliação física registrada ainda.</td></tr>';
    }
    const sel1 = document.getElementById('comp-av1'), sel2 = document.getElementById('comp-av2');
    if (sel1 && sel2) {
      sel1.innerHTML = '<option value="">Sem avaliações</option>';
      sel2.innerHTML = '<option value="">Sem avaliações</option>';
    }
    const resComp = document.getElementById('resultado-comparativo');
    if (resComp) {
      resComp.innerHTML = '<div class="card text-muted" style="grid-column: 1 / -1;">Nenhuma avaliação registrada para este atleta ainda.</div>';
    }
    const fotosBox = document.getElementById('comparativo-fotos-box');
    if (fotosBox) fotosBox.innerHTML = '';
    const analiseComp = document.getElementById('analise-automatica-comp');
    if (analiseComp) {
      analiseComp.innerHTML = '<h4>Diagnóstico Comparativo</h4><p class="text-muted">Adicione avaliações físicas na aba Avaliação & PDF para comparar métricas e fotos nos 4 ângulos.</p>';
    }
    atualizarSelectsComparativoGaleria();
    return;
  }

  const u = db.avaliacoes[db.avaliacoes.length - 1];
  const altEfetivaCm = normalizarAlturaCm(u.altura) || normalizarAlturaCm(db.perfil.altura);
  const origemTxt = u.bfOrigem || (u.origem === 'profissional' || u.pdfNome ? 'Laudo / Profissional' : 'Medição em Casa');
  atualizarCardsCalculadoraMetabolica(u.peso, altEfetivaCm, u.bf || 0, origemTxt);

  const histAv = document.getElementById('historico-avaliacoes');
  if (histAv) {
    histAv.innerHTML = db.avaliacoes
      .map((av, idx) => ({ av, idx }))
      .reverse()
      .map(({ av, idx }) => {
        const qtdFotos = av.fotos ? Object.keys(av.fotos).filter(k => av.fotos[k]).length : 0;
        const mMagra = av.massaMagra || (av.bf ? Number((av.peso * (1 - av.bf / 100)).toFixed(1)) : 0);
        const aM = av.altura ? normalizarAlturaCm(av.altura) / 100 : altM;
        const imcVal = av.imc || (aM > 0 && av.peso > 0 ? Number((av.peso / (aM * aM)).toFixed(1)) : 0);
        const rcqVal = av.rcq || (av.cintura && av.quadril ? Number((av.cintura / av.quadril).toFixed(2)) : 0);
        const cinturaRcqTxt = av.cintura
          ? `${av.cintura} cm${rcqVal ? ' • ' + rcqVal.toFixed(2) : ''}`
          : (rcqVal ? rcqVal.toFixed(2) : '--');

        const badgeOrigem = av.origem === 'profissional' || av.pdfNome
          ? '<span class="badge-emerald">🩺 Completo/PDF</span>'
          : '<span class="badge-emerald">🏠 Casa</span>';

        const botoesPdf = `
          <div style="display:flex; gap:5px; flex-wrap:wrap;">
            ${av.pdfDataUrl ? `<button type="button" class="pdf-attachment-badge" onclick="abrirPdfAnexoAvaliacao(${idx})" title="Abrir PDF original: ${escapeHtml(av.pdfNome || '')}">📄 PDF Nutri</button>` : ''}
            <button type="button" class="pdf-attachment-badge" onclick="visualizarLaudoAvaliacao(${idx})" title="Visualizar laudo completo com metabolismo e análise">👁️ Ver</button>
            <button type="button" class="btn-edit-sm" onclick="baixarLaudoAvaliacaoPDF(${idx})" title="Baixar laudo em PDF">📥 PDF</button>
          </div>
        `;

        return `
          <tr>
            <td>${escapeHtml(av.data)}</td>
            <td>${badgeOrigem}</td>
            <td><strong>${Number(av.peso).toFixed(1)} kg</strong></td>
            <td>${av.bf ? Number(av.bf).toFixed(1) + '%' : '--'}</td>
            <td>${mMagra ? Number(mMagra).toFixed(1) + ' kg' : '--'}</td>
            <td>${imcVal ? Number(imcVal).toFixed(1) : '--'}</td>
            <td>${cinturaRcqTxt}</td>
            <td>${qtdFotos} foto(s)</td>
            <td>${botoesPdf}</td>
            <td style="display:flex; gap:5px; flex-wrap:wrap;">
              <button type="button" class="btn-edit-sm" onclick="editarAvaliacao(${idx})" title="Editar avaliação">✏️</button>
              <button type="button" class="btn-danger-sm" onclick="excluirAvaliacao(${idx})" title="Excluir avaliação">✕</button>
            </td>
          </tr>
        `;
      }).join('');
  }

  const sel1 = document.getElementById('comp-av1'), sel2 = document.getElementById('comp-av2');
  if (sel1 && sel2) {
    const opts = db.avaliacoes.map((a, i) => `<option value="${i}">${a.data} (${a.peso} kg${a.bf ? ' / ' + a.bf + '%' : ''})</option>`).join('');
    sel1.innerHTML = opts;
    sel2.innerHTML = opts;
    sel1.value = 0;
    sel2.value = db.avaliacoes.length - 1;
    gerarComparativo();
  }
  atualizarSelectsComparativoGaleria();
};
window.renderizarAvaliacoes = renderizarAvaliacoes;
// =========================================================================
// MÓDULO ADICIONAL V3 — GERADOR DE PDF NATIVO VETORIAL (ZERO PDF EM BRANCO + FOTOS + COMPARTILHAR)
// =========================================================================

(function () {
  let _idxLaudoNativoAtualV3 = 0;

  // Carrega jsPDF 2.5.1 sob demanda (funciona em PC, Android e iPhone sem depender do print do html2canvas)
  function carregarJsPdfV3() {
    if (window.jspdf && window.jspdf.jsPDF) {
      return Promise.resolve(window.jspdf.jsPDF);
    }
    if (window.jsPDF) {
      return Promise.resolve(window.jsPDF);
    }
    return new Promise((resolve, reject) => {
      const existente = document.getElementById('v3-jspdf-cdn');
      if (existente) {
        existente.addEventListener('load', () => resolve(window.jspdf?.jsPDF || window.jsPDF));
        existente.addEventListener('error', () => reject(new Error('Falha ao carregar biblioteca jsPDF.')));
        return;
      }
      const s = document.createElement('script');
      s.id = 'v3-jspdf-cdn';
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      s.onload = () => {
        const Ctor = window.jspdf?.jsPDF || window.jsPDF;
        if (Ctor) resolve(Ctor);
        else reject(new Error('jsPDF não inicializado.'));
      };
      s.onerror = () => reject(new Error('Sem conexão para carregar o gerador de PDF.'));
      document.head.appendChild(s);
    });
  }

  // Converte qualquer imagem (JPEG/PNG/WEBP/Base64) para JPEG limpo e retorna dimensões reais
  function prepararImagemParaPdfV3(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const maxDim = 900;
          let w = img.naturalWidth || img.width || 400;
          let h = img.naturalHeight || img.height || 400;
          const escala = Math.min(1, maxDim / Math.max(w, h));
          w = Math.max(1, Math.round(w * escala));
          h = Math.max(1, Math.round(h * escala));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve({
            dataUrl: canvas.toDataURL('image/jpeg', 0.90),
            w,
            h
          });
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  // Remove emojis para evitar caracteres corrompidos na fonte padrão do PDF mantendo todos os acentos em português
  function limparTextoPdfV3(txt) {
    return String(txt ?? '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
      .replace(/➔/g, '->')
      .replace(/•/g, '|')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function calcularMetabolismoNativoV3(av, altCm) {
    const peso = Number(av.peso) || 0;
    const altura = Number(altCm) || 0;
    const idade = Number(db?.perfil?.idade) || 30;
    const sexo = db?.perfil?.sexo || 'masculino';
    const metaPeso = Number(db?.perfil?.metaPeso) || 0;
    if (peso <= 0 || altura <= 0) return null;

    if (typeof calcularMacrosRecomendados === 'function') {
      const c = calcularMacrosRecomendados(peso, altura, idade, sexo, metaPeso);
      if (c && c.tmb) return c;
    }

    const tmb = sexo === 'feminino'
      ? Math.round(10 * peso + 6.25 * altura - 5 * idade - 161)
      : Math.round(10 * peso + 6.25 * altura - 5 * idade + 5);
    const gasto = Math.round(tmb * 1.55);
    let kcalAlvo = gasto;
    if (metaPeso > 0 && metaPeso < peso - 0.5) kcalAlvo = Math.max(1200, gasto - 400);
    else if (metaPeso > peso + 0.5) kcalAlvo = gasto + 300;
    const protG = Math.round(peso * 2.0);
    const gordG = Math.round(peso * 0.8);
    const carbG = Math.max(50, Math.round((kcalAlvo - (protG * 4 + gordG * 9)) / 4));
    const aguaMl = Math.round(peso * 35);
    return { tmb, gasto, kcalAlvo, protG, carbG, gordG, aguaMl };
  }

  function gerarLinhasAnaliseNativaV3(av, avAnterior, calc) {
    const sexo = db?.perfil?.sexo || 'masculino';
    const linhas = [];

    if (calc.imc > 0) {
      linhas.push(`IMC (${calc.imc.toFixed(1)}): Classificado como ${calc.imcClass}.`);
    }

    if (calc.bfVal > 0) {
      let faixa = 'Adequado / Atlético';
      if (sexo === 'feminino') {
        if (calc.bfVal < 16) faixa = 'Muito Baixo (Atleta)';
        else if (calc.bfVal <= 24) faixa = 'Atlético / Ótimo';
        else if (calc.bfVal <= 31) faixa = 'Moderado / Adequado';
        else faixa = 'Elevado (priorizar déficit calórico e treino de força)';
      } else {
        if (calc.bfVal < 10) faixa = 'Muito Baixo (Atleta)';
        else if (calc.bfVal <= 17) faixa = 'Atlético / Ótimo';
        else if (calc.bfVal <= 24) faixa = 'Moderado / Adequado';
        else faixa = 'Elevado (priorizar redução de gordura preservando massa magra)';
      }
      linhas.push(`Composição Corporal (${calc.bfVal.toFixed(1)}% gordura): ${faixa}. Estimativa de ${calc.mMagra.toFixed(1)} kg de massa magra e ${calc.mGorda.toFixed(1)} kg de massa gorda.`);
    } else {
      linhas.push(`Composição Corporal: % de gordura ainda não calculado. Informe altura, pescoço e cintura${sexo === 'feminino' ? ' e quadril' : ''} para estimativa automática.`);
    }

    if (calc.rcq > 0 || calc.rce > 0) {
      const partes = [];
      if (calc.rcq > 0) partes.push(`RCQ em ${calc.rcq.toFixed(2)} (${calc.rcqRisco})`);
      if (calc.rce > 0) {
        const stRce = calc.rce < 0.5 ? 'Saudável (< 0,50)' : calc.rce < 0.55 ? 'Atenção (0,50-0,54)' : 'Risco aumentado (>= 0,55)';
        partes.push(`Cintura/Altura em ${calc.rce.toFixed(2)} (${stRce})`);
      }
      linhas.push(`Saúde Metabólica e Abdominal: ${partes.join(' | ')}.`);
    }

    const metaPeso = Number(db?.perfil?.metaPeso) || 0;
    if (metaPeso > 0 && av.peso > 0) {
      const diff = Number((av.peso - metaPeso).toFixed(1));
      if (Math.abs(diff) <= 0.5) {
        linhas.push(`Meta de Peso (${metaPeso} kg): Você está na faixa alvo! Foco em recomposição e manutenção.`);
      } else if (diff > 0) {
        linhas.push(`Meta de Peso (${metaPeso} kg): Faltam ${diff.toFixed(1)} kg para atingir sua meta (estratégia: déficit moderado e proteína alta).`);
      } else {
        linhas.push(`Meta de Peso (${metaPeso} kg): Faltam +${Math.abs(diff).toFixed(1)} kg para atingir sua meta (estratégia: superávit controlado e progressão de carga).`);
      }
    }

    if (avAnterior) {
      const dPeso = formatarDelta(avAnterior.peso, av.peso, 'kg');
      const dBf = formatarDelta(avAnterior.bf, calc.bfVal, '%');
      const dCint = formatarDelta(avAnterior.cintura, av.cintura, 'cm');
      linhas.push(`Evolução vs Avaliação Anterior (${formatarDataBR(avAnterior.data)}): Peso ${dPeso}${dBf !== '--' ? ' | % Gordura ' + dBf : ''}${dCint !== '--' ? ' | Cintura ' + dCint : ''}.`);
    }

    return linhas;
  }

  async function construirDocumentoPdfLaudoV3(idx) {
    const av = db?.avaliacoes?.[idx];
    if (!av) throw new Error('Avaliação não encontrada.');

    const JsPDF = await carregarJsPdfV3();
    const doc = new JsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    const avAnterior = idx > 0 ? db.avaliacoes[idx - 1] : null;
    const sexo = db?.perfil?.sexo || 'masculino';
    const altCm = normalizarAlturaCm(av.altura) || normalizarAlturaCm(db?.perfil?.altura);
    const altM = altCm / 100;

    let bfVal = Number(av.bf) || 0;
    let bfNota = av.bfClass || '';
    if (!bfVal && altCm > 0 && Number(av.pescoco) > 0 && Number(av.cintura) > 0 && typeof calcularGorduraMarinhaEUA === 'function') {
      const est = calcularGorduraMarinhaEUA(sexo, altCm, Number(av.pescoco), Number(av.cintura), Number(av.quadril) || 0);
      if (est > 0) {
        bfVal = est;
        bfNota = 'Estimativa Marinha EUA';
      }
    }

    const mGorda = Number(av.massaGorda) || (bfVal && av.peso ? Number((av.peso * (bfVal / 100)).toFixed(1)) : 0);
    const mMagra = Number(av.massaMagra) || (bfVal && av.peso ? Number((av.peso - mGorda).toFixed(1)) : 0);
    const imc = Number(av.imc) || (altM > 0 && av.peso > 0 ? Number((av.peso / (altM * altM)).toFixed(1)) : 0);
    const imcClass = av.imcClass || (imc ? classificarIMC(imc) : '--');
    const rcq = Number(av.rcq) || (av.cintura && av.quadril ? Number((av.cintura / av.quadril).toFixed(2)) : 0);
    const rcqRisco = av.rcqRisco || (rcq ? classificarRCQ(rcq, sexo) : '--');
    const rce = (av.cintura && altCm) ? Number((av.cintura / altCm).toFixed(2)) : 0;

    const macros = calcularMetabolismoNativoV3(av, altCm);
    const metaPeso = Number(db?.perfil?.metaPeso) || 0;
    let estrategiaTxt = 'Manutenção';
    if (metaPeso > 0 && av.peso > 0) {
      if (metaPeso < av.peso - 0.5) estrategiaTxt = `Déficit (Meta: ${metaPeso} kg)`;
      else if (metaPeso > av.peso + 0.5) estrategiaTxt = `Superávit (Meta: ${metaPeso} kg)`;
      else estrategiaTxt = `Na Meta (${metaPeso} kg)`;
    }

    const M = 14;
    const W = 210 - M * 2; // 182 mm
    const MAX_Y = 278;
    let y = 14;

    const garantirEspaco = (alturaNecessaria) => {
      if (y + alturaNecessaria > MAX_Y) {
        doc.addPage();
        y = 16;
      }
    };

    const desenharTituloSecao = (titulo) => {
      garantirEspaco(12);
      doc.setFillColor(7, 59, 58);
      doc.rect(M, y, 3, 5.5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(7, 59, 58);
      doc.text(limparTextoPdfV3(titulo), M + 5.5, y + 4.2);
      y += 8;
    };

    const desenharCard = (x, cy, cw, ch, bg, border, labelColor, valColor, subColor, label, valor, sub) => {
      doc.setFillColor(bg[0], bg[1], bg[2]);
      doc.setDrawColor(border[0], border[1], border[2]);
      doc.setLineWidth(0.35);
      doc.roundedRect(x, cy, cw, ch, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.2);
      doc.setTextColor(labelColor[0], labelColor[1], labelColor[2]);
      doc.text(limparTextoPdfV3(label).toUpperCase(), x + 3.5, cy + 5.2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13.5);
      doc.setTextColor(valColor[0], valColor[1], valColor[2]);
      doc.text(limparTextoPdfV3(valor), x + 3.5, cy + 12.2);

      if (sub) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.4);
        doc.setTextColor(subColor[0], subColor[1], subColor[2]);
        const subLinhas = doc.splitTextToSize(limparTextoPdfV3(sub), cw - 7);
        doc.text(subLinhas[0] || '', x + 3.5, cy + 17.2);
      }
    };

    // ================= CABEÇALHO =================
    doc.setFillColor(7, 59, 58);
    doc.roundedRect(M, y, W, 24, 3, 3, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(110, 231, 183);
    doc.text('V3 FITNESS  |  LAUDO COMPLETO DE AVALIAÇÃO FÍSICA', M + 5, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text(limparTextoPdfV3(db?.perfil?.nome || 'Atleta V3'), M + 5, y + 14.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(226, 232, 240);
    const origemLabel = (av.origem === 'profissional' || av.pdfNome) ? 'Completa / Profissional' : 'Avaliação em Casa (Fita Métrica)';
    doc.text(limparTextoPdfV3(`Perfil: ${sexo === 'feminino' ? 'Feminino' : 'Masculino'} | ${db?.perfil?.idade || '--'} anos | ${altCm ? altCm + ' cm' : '--'}`), M + 5, y + 20.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(limparTextoPdfV3(`Data: ${formatarDataBR(av.data)}`), M + W - 5, y + 10.5, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(203, 213, 225);
    doc.text(limparTextoPdfV3(origemLabel), M + W - 5, y + 16.5, { align: 'right' });

    y += 30;

    // ================= 1. PAINEL DE COMPOSIÇÃO CORPORAL =================
    desenharTituloSecao('1. PAINEL DE COMPOSIÇÃO CORPORAL & ÍNDICES');
    const gap = 3.5;
    const cardW = (W - gap * 2) / 3;
    const cardH = 20.5;

    desenharCard(
      M, y, cardW, cardH,
      [7, 59, 58], [7, 59, 58], [167, 243, 208], [255, 255, 255], [203, 213, 225],
      'Peso Corporal',
      `${Number(av.peso || 0).toFixed(1)} kg`,
      metaPeso ? `Meta: ${metaPeso} kg` : 'Sem meta definida'
    );
    desenharCard(
      M + cardW + gap, y, cardW, cardH,
      [236, 253, 245], [110, 231, 183], [4, 120, 87], [6, 95, 70], [4, 120, 87],
      '% Gordura Corporal',
      bfVal ? `${bfVal.toFixed(1)}%` : '--',
      bfNota || (bfVal ? 'Calculado' : 'Informe pescoço e cintura')
    );
    desenharCard(
      M + (cardW + gap) * 2, y, cardW, cardH,
      [248, 250, 252], [203, 213, 225], [71, 85, 105], [15, 23, 42], [71, 85, 105],
      'IMC',
      imc ? imc.toFixed(1) : '--',
      imcClass
    );

    y += cardH + 3.5;

    desenharCard(
      M, y, cardW, cardH,
      [248, 250, 252], [203, 213, 225], [71, 85, 105], [5, 150, 105], [100, 116, 139],
      'Massa Magra',
      mMagra ? `${mMagra.toFixed(1)} kg` : '--',
      'Músculos, ossos e água'
    );
    desenharCard(
      M + cardW + gap, y, cardW, cardH,
      [248, 250, 252], [203, 213, 225], [71, 85, 105], [220, 38, 38], [100, 116, 139],
      'Massa Gorda',
      mGorda ? `${mGorda.toFixed(1)} kg` : '--',
      'Reserva adiposa estimada'
    );
    desenharCard(
      M + (cardW + gap) * 2, y, cardW, cardH,
      [248, 250, 252], [203, 213, 225], [71, 85, 105], [15, 23, 42], [71, 85, 105],
      'RCQ (Cintura / Quadril)',
      rcq ? rcq.toFixed(2) : '--',
      rcqRisco !== '--' ? `Risco: ${rcqRisco}` : 'Informe cintura e quadril'
    );

    y += cardH + 7;

    // ================= 2. METABOLISMO & META CALÓRICA =================
    desenharTituloSecao('2. ESTIMATIVA METABÓLICA, GASTO CALÓRICO & MACROS');
    if (macros) {
      garantirEspaco(34);
      desenharCard(
        M, y, cardW, cardH,
        [240, 253, 250], [153, 246, 228], [15, 118, 110], [17, 94, 89], [15, 118, 110],
        'Taxa Metabólica Basal (TMB)',
        `${macros.tmb} kcal`,
        'Energia mínima em repouso'
      );
      desenharCard(
        M + cardW + gap, y, cardW, cardH,
        [240, 253, 250], [153, 246, 228], [15, 118, 110], [17, 94, 89], [15, 118, 110],
        'Gasto Calórico Diário (GET)',
        `${macros.gasto} kcal`,
        'Estimativa com rotina ativa'
      );
      desenharCard(
        M + (cardW + gap) * 2, y, cardW, cardH,
        [7, 59, 58], [7, 59, 58], [167, 243, 208], [255, 255, 255], [203, 213, 225],
        'Meta Calórica Diária',
        `${macros.kcalAlvo} kcal`,
        estrategiaTxt
      );

      y += cardH + 3.5;

      // Barra de sugestão de macros
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(M, y, W, 10, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.6);
      doc.setTextColor(15, 23, 42);
      const txtMacros = `Sugestão Diária:  Proteína: ${macros.protG} g   |   Carboidratos: ${macros.carbG} g   |   Gorduras: ${macros.gordG} g   |   Água: ${macros.aguaMl} ml`;
      doc.text(limparTextoPdfV3(txtMacros), M + W / 2, y + 6.3, { align: 'center' });
      y += 15;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('Informe Peso e Altura no perfil/avaliação para calcular TMB, Gasto Calórico e Macros.', M, y + 4);
      y += 10;
    }

    // ================= 3. CIRCUNFERÊNCIAS & MEDIDAS (cm) =================
    const medidas = [
      ['Pescoço', av.pescoco],
      ['Ombro', av.ombro],
      ['Tórax / Peitoral', av.torax],
      ['Cintura', av.cintura],
      ['Abdômen', av.abdomen],
      ['Quadril', av.quadril],
      ['Braço Geral', av.braco],
      ['Braço Dir. Relaxado', av.bracoDirRel],
      ['Braço Esq. Relaxado', av.bracoEsqRel],
      ['Braço Dir. Contraído', av.bracoDirCon],
      ['Braço Esq. Contraído', av.bracoEsqCon],
      ['Coxa Medial Geral', av.coxa],
      ['Coxa Medial Dir.', av.coxaDir],
      ['Coxa Medial Esq.', av.coxaEsq],
      ['Panturrilha Geral', av.panturrilha],
      ['Panturrilha Dir.', av.panturrilhaDir],
      ['Panturrilha Esq.', av.panturrilhaEsq]
    ].filter(([, v]) => Number(v) > 0);

    desenharTituloSecao('3. CIRCUNFERÊNCIAS & MEDIDAS REGISTRADAS (cm)');
    if (medidas.length) {
      const mCols = 3;
      const mGap = 3;
      const mW = (W - mGap * (mCols - 1)) / mCols;
      const mH = 12.5;
      for (let i = 0; i < medidas.length; i += mCols) {
        garantirEspaco(mH + 3);
        for (let c = 0; c < mCols; c++) {
          const item = medidas[i + c];
          if (!item) continue;
          const cx = M + c * (mW + mGap);
          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(203, 213, 225);
          doc.roundedRect(cx, y, mW, mH, 2, 2, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.2);
          doc.setTextColor(100, 116, 139);
          doc.text(limparTextoPdfV3(item[0]).toUpperCase(), cx + 3, y + 4.6);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10.5);
          doc.setTextColor(15, 23, 42);
          doc.text(`${Number(item[1]).toFixed(1)} cm`, cx + 3, y + 10.2);
        }
        y += mH + 2.8;
      }
      y += 3;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('Nenhuma circunferência registrada nesta avaliação.', M, y + 4);
      y += 10;
    }

    // ================= DOBRAS CUTÂNEAS (SE HOUVER) =================
    const d = av.dobras || {};
    const dobrasLista = [
      ['Tricipital', d.tricipital],
      ['Subescapular', d.subescapular],
      ['Axilar Média', d.axilar],
      ['Torácica', d.toracica],
      ['Abdominal', d.abdominal],
      ['Suprailíaca', d.suprailiaca],
      ['Coxa', d.coxa]
    ].filter(([, v]) => Number(v) > 0);

    if (dobrasLista.length) {
      desenharTituloSecao(`DOBRAS CUTÂNEAS (mm)${av.somaDobras ? ' — SOMATÓRIO: ' + av.somaDobras + ' mm' : ''}`);
      const dCols = 4;
      const dGap = 2.8;
      const dW = (W - dGap * (dCols - 1)) / dCols;
      const dH = 12;
      for (let i = 0; i < dobrasLista.length; i += dCols) {
        garantirEspaco(dH + 3);
        for (let c = 0; c < dCols; c++) {
          const item = dobrasLista[i + c];
          if (!item) continue;
          const cx = M + c * (dW + dGap);
          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(203, 213, 225);
          doc.roundedRect(cx, y, dW, dH, 2, 2, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7);
          doc.setTextColor(100, 116, 139);
          doc.text(limparTextoPdfV3(item[0]).toUpperCase(), cx + 2.8, y + 4.5);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(15, 23, 42);
          doc.text(`${Number(item[1]).toFixed(1)} mm`, cx + 2.8, y + 9.8);
        }
        y += dH + 2.8;
      }
      y += 3;
    }

    // ================= 4. DIAGNÓSTICO & ANÁLISE CORPORAL =================
    const linhasAnalise = gerarLinhasAnaliseNativaV3(av, avAnterior, {
      imc, imcClass, bfVal, mMagra, mGorda, rcq, rcqRisco, rce
    });

    desenharTituloSecao('4. DIAGNÓSTICO & ANÁLISE CORPORAL');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);

    const blocosQuebrados = linhasAnalise.map(txt => doc.splitTextToSize(`- ${limparTextoPdfV3(txt)}`, W - 10));
    const totalLinhas = blocosQuebrados.reduce((acc, arr) => acc + arr.length, 0);
    const boxH = Math.max(14, totalLinhas * 4.5 + blocosQuebrados.length * 1.6 + 6);

    garantirEspaco(boxH + 4);
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(134, 239, 172);
    doc.roundedRect(M, y, W, boxH, 2.5, 2.5, 'FD');

    let ay = y + 6;
    doc.setTextColor(15, 23, 42);
    blocosQuebrados.forEach(arr => {
      arr.forEach(ln => {
        doc.text(ln, M + 4.5, ay);
        ay += 4.5;
      });
      ay += 1.6;
    });
    y += boxH + 7;

    // ================= 5. REGISTRO FOTOGRÁFICO DA AVALIAÇÃO =================
    const mapaAngulos = [
      ['frente', 'FRENTE'],
      ['dir', 'LADO DIREITO'],
      ['esq', 'LADO ESQUERDO'],
      ['costas', 'COSTAS']
    ];
    const fotosBrutas = mapaAngulos
      .filter(([k]) => av.fotos && av.fotos[k])
      .map(([k, label]) => ({ label, src: av.fotos[k] }));

    desenharTituloSecao(`5. REGISTRO FOTOGRÁFICO DA AVALIAÇÃO (${formatarDataBR(av.data)})`);

    if (!fotosBrutas.length) {
      garantirEspaco(14);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(M, y, W, 12, 2, 2, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Nenhuma foto corporal anexada nesta avaliação.', M + 4, y + 7.2);
      y += 16;
    } else {
      const fotosProntas = [];
      for (const f of fotosBrutas) {
        const info = await prepararImagemParaPdfV3(f.src);
        if (info) fotosProntas.push({ label: f.label, ...info });
      }

      const fGap = 6;
      const fBoxW = (W - fGap) / 2; // 88 mm
      const fBoxH = 92; // mm
      const imgMaxW = fBoxW - 6;
      const imgMaxH = fBoxH - 12;

      for (let i = 0; i < fotosProntas.length; i += 2) {
        garantirEspaco(fBoxH + 6);
        for (let c = 0; c < 2; c++) {
          const foto = fotosProntas[i + c];
          if (!foto) continue;
          const fx = M + c * (fBoxW + fGap);

          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(203, 213, 225);
          doc.roundedRect(fx, y, fBoxW, fBoxH, 2.5, 2.5, 'FD');

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(7, 59, 58);
          doc.text(foto.label, fx + fBoxW / 2, y + 6.2, { align: 'center' });

          const ratio = Math.min(imgMaxW / foto.w, imgMaxH / foto.h);
          const drawW = foto.w * ratio;
          const drawH = foto.h * ratio;
          const drawX = fx + (fBoxW - drawW) / 2;
          const drawY = y + 9 + (imgMaxH - drawH) / 2;

          doc.addImage(foto.dataUrl, 'JPEG', drawX, drawY, drawW, drawH);
        }
        y += fBoxH + 5;
      }
    }

    // ================= RODAPÉ EM TODAS AS PÁGINAS =================
    const totalPaginas = doc.getNumberOfPages();
    const hojeBR = new Date().toLocaleDateString('pt-BR');
    for (let p = 1; p <= totalPaginas; p++) {
      doc.setPage(p);
      doc.setDrawColor(226, 232, 240);
      doc.line(M, 286, 210 - M, 286);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`V3 Fitness  |  Relatório gerado em ${hojeBR}  |  Cálculos estimativos para acompanhamento físico`, M, 291);
      doc.text(`Página ${p} de ${totalPaginas}`, 210 - M, 291, { align: 'right' });
    }

    const nomeLimpo = String(db?.perfil?.nome || 'atleta')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'atleta';

    return {
      doc,
      nomeArquivo: `v3-laudo-${nomeLimpo}-${av.data || obterDataHojeISO()}.pdf`
    };
  }

  function mostrarToastPdfV3(msg) {
    let el = document.getElementById('v3-pdf-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v3-pdf-toast';
      el.style.cssText = 'position:fixed; bottom:24px; right:24px; background:#073b3a; color:#fff; padding:12px 18px; border-radius:10px; box-shadow:0 12px 32px rgba(0,0,0,0.45); border:1px solid #10b981; font-size:13px; font-weight:700; z-index:2147483647;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
  }

  function esconderToastPdfV3() {
    const el = document.getElementById('v3-pdf-toast');
    if (el) el.style.display = 'none';
  }

  // Substitui o botão Baixar PDF (tanto no histórico quanto dentro do modal Ver)
  baixarLaudoAvaliacaoPDF = async function (idx) {
    const i = (idx !== null && idx !== undefined) ? idx : _idxLaudoNativoAtualV3;
    if (!db?.avaliacoes?.[i]) return alert('Selecione uma avaliação válida.');
    mostrarToastPdfV3('⏳ Gerando PDF completo com dados e fotos...');
    try {
      const { doc, nomeArquivo } = await construirDocumentoPdfLaudoV3(i);
      doc.save(nomeArquivo);
    } catch (err) {
      console.error('Erro PDF nativo:', err);
      alert('Erro ao gerar o PDF: ' + err.message);
    } finally {
      esconderToastPdfV3();
    }
  };
  window.baixarLaudoAvaliacaoPDF = baixarLaudoAvaliacaoPDF;

  // Novo botão: Compartilhar PDF (WhatsApp/E-mail no celular ou Download no PC)
  async function compartilharLaudoAvaliacaoPDF(idx) {
    const i = (idx !== null && idx !== undefined) ? idx : _idxLaudoNativoAtualV3;
    if (!db?.avaliacoes?.[i]) return alert('Selecione uma avaliação válida.');
    mostrarToastPdfV3('⏳ Preparando PDF para compartilhamento...');
    try {
      const { doc, nomeArquivo } = await construirDocumentoPdfLaudoV3(i);
      const blob = doc.output('blob');
      const arquivo = new File([blob], nomeArquivo, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
        await navigator.share({
          title: 'Laudo de Avaliação Física — V3 Fitness',
          text: `Laudo completo de ${db?.perfil?.nome || 'Atleta'} (${formatarDataBR(db.avaliacoes[i].data)})`,
          files: [arquivo]
        });
      } else {
        doc.save(nomeArquivo);
        alert('PDF baixado no seu dispositivo! Agora você já pode anexá-lo e compartilhar no WhatsApp ou e-mail.');
      }
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        alert('Não foi possível compartilhar agora: ' + err.message);
      }
    } finally {
      esconderToastPdfV3();
    }
  }
  window.compartilharLaudoAvaliacaoPDF = compartilharLaudoAvaliacaoPDF;

  // Atualiza botão geral "Exportar PDF" da aba Avaliação
  exportarAvaliacaoPDF = function () {
    if (!db?.avaliacoes?.length) return alert('Registre pelo menos uma avaliação física antes de exportar o PDF.');
    baixarLaudoAvaliacaoPDF(db.avaliacoes.length - 1);
  };
  window.exportarAvaliacaoPDF = exportarAvaliacaoPDF;

  // Mantém o modal "👁️ Ver" perfeito e adiciona o botão "📤 Compartilhar PDF"
  const _prevVisualizar = visualizarLaudoAvaliacao;
  visualizarLaudoAvaliacao = function (idx) {
    _idxLaudoNativoAtualV3 = idx;
    if (typeof _prevVisualizar === 'function') _prevVisualizar(idx);
    const topbar = document.querySelector('#v3-laudo-overlay .v3-laudo-topbar > div');
    if (topbar && !document.getElementById('btn-share-laudo-v3')) {
      const btnShare = document.createElement('button');
      btnShare.id = 'btn-share-laudo-v3';
      btnShare.type = 'button';
      btnShare.className = 'btn-whatsapp';
      btnShare.style.cssText = 'padding:6px 12px; font-size:12px;';
      btnShare.textContent = '📤 Compartilhar PDF';
      btnShare.onclick = () => window.compartilharLaudoAvaliacaoPDF(_idxLaudoNativoAtualV3);
      topbar.insertBefore(btnShare, topbar.firstChild);
    }
  };
  window.visualizarLaudoAvaliacao = visualizarLaudoAvaliacao;
})();
