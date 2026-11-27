const SUPABASE_URL = 'https://ttnlrezqwaebooltxlnl.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_cyf4sZk8JJzwbsLqhuVLpA_KDOmxopI';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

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

// ================= BASE ZERADA PARA NOVOS USUÁRIOS =================
function criarAlunoBase(nome, email, pesoInicial = null, metaPeso = '') {
  const avaliacoesIniciais = (pesoInicial && Number(pesoInicial) > 0)
    ? [{ data: new Date().toISOString().split('T')[0], peso: Number(pesoInicial), bf: 0, cintura: 0, quadril: 0, braco: 0, fotos: {} }]
    : [];

  return {
    xp: 0,
    perfil: {
      nome: nome || 'Atleta V3',
      email: email || '',
      telefone: '',
      foto: '',
      sexo: 'masculino',
      idade: '',
      altura: '',
      metaPeso: metaPeso || '',
      metaAgua: 2500,
      metaProt: 150,
      metaCal: 2200,
      eventoNome: 'Meu Objetivo',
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
    calendario: []
  };
}

let currentUser = null;
let currentProfile = null;
let listaPerfisAutorizados = [];
let activeStudentId = null;
let db = criarAlunoBase('Carregando...', '');
let fotosTempAvaliacao = {};
let chartPeso = null, chartComp = null, chartCorrida = null, chartAnBF = null, chartAnVol = null;
let timerInterval = null, segundosTreino = 0;
let syncTimeout = null;

// Estado do Visualizador 360°
let indice360Atual = 0;
let autoGiro360Interval = null;
let arrastando360 = false;
let inicioArrastoX = 0;

function limparCachesLocais() {
  Object.keys(localStorage).forEach((chave) => {
    if (chave.startsWith('v3_cache_') || chave === 'v3_enterprise_db') {
      localStorage.removeItem(chave);
    }
  });
}

function mostrarFeedbackAuth(msg, isError = true) {
  const el = document.getElementById('auth-feedback');
  if (!el) return;
  el.style.color = isError ? '#ef4444' : '#10b981';
  el.textContent = msg;
}

// ================= AUTENTICAÇÃO SUPABASE =================
async function verificarSessao() {
  aplicarTemaSalvo();
  inicializarEventosArrasto360();
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (!session || !session.user) {
    document.getElementById('auth-screen').style.display = 'flex';
    document.getElementById('app-screen').style.display = 'none';
    return;
  }

  currentUser = session.user;
  const { data: profile, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', currentUser.id)
    .single();

  if (error || !profile || profile.active === false) {
    limparCachesLocais();
    await supabaseClient.auth.signOut();
    document.getElementById('auth-screen').style.display = 'flex';
    document.getElementById('app-screen').style.display = 'none';
    mostrarFeedbackAuth('Acesso bloqueado ou perfil não autorizado pelo administrador.');
    return;
  }

  currentProfile = profile;
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app-screen').style.display = 'flex';

  const isGestor = currentProfile.role === 'admin' || currentProfile.role === 'trainer';
  const badge = document.getElementById('sidebar-role-badge');
  if (badge) {
    badge.textContent = currentProfile.role === 'admin'
      ? 'DONO PRINCIPAL • ADMIN'
      : currentProfile.role === 'trainer'
        ? 'TREINADOR • PRO'
        : 'ATLETA • V3';
  }

  document.getElementById('student-switcher-box').style.display = isGestor ? 'block' : 'none';
  document.getElementById('menu-btn-alunos').style.display = isGestor ? 'block' : 'none';

  await carregarListaAlunosSupabase();
}

async function fazerLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-senha').value;
  const btn = document.getElementById('btn-login-submit');

  btn.disabled = true;
  btn.textContent = 'Autenticando...';
  mostrarFeedbackAuth('', false);

  limparCachesLocais();
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

  btn.disabled = false;
  btn.textContent = 'Entrar na Plataforma';

  if (error) {
    mostrarFeedbackAuth('E-mail ou senha inválidos, ou conta não autorizada.');
    return;
  }

  await verificarSessao();
}

async function recuperarSenha() {
  const email = document.getElementById('login-email').value.trim();
  if (!email) return mostrarFeedbackAuth('Digite seu e-mail acima antes de clicar em Esqueci minha senha.');
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  if (error) return mostrarFeedbackAuth('Não foi possível enviar o e-mail de recuperação: ' + error.message);
  mostrarFeedbackAuth('Link de redefinição enviado para o seu e-mail!', false);
}

async function sairConta() {
  fecharMenuMobile();
  pararAutoGiro360();
  clearTimeout(syncTimeout);
  limparCachesLocais();
  await supabaseClient.auth.signOut();
  currentUser = null;
  currentProfile = null;
  activeStudentId = null;
  db = criarAlunoBase('', '');
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('app-screen').style.display = 'none';
}

// ================= PERSISTÊNCIA NUVEM (SUPABASE) =================
function salvarDB() {
  if (!activeStudentId) return;
  try {
    localStorage.setItem('v3_cache_' + activeStudentId, JSON.stringify(db));
  } catch (e) {}

  clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => sincronizarEstadoSupabase(), 500);
}

async function sincronizarEstadoSupabase() {
  if (!activeStudentId) return;

  const workoutPayload = {
    treinos: db.treinos,
    historicoTreinos: db.historicoTreinos,
    corridas: db.corridas,
    calendario: db.calendario,
    xp: db.xp,
    perfil: db.perfil,
    avaliacoes: db.avaliacoes
  };

  const dietPayload = {
    refeicoes: db.refeicoes,
    aguaHoje: db.aguaHoje,
    galeria: db.galeria
  };

  const trainerId = currentProfile && (currentProfile.role === 'admin' || currentProfile.role === 'trainer')
    ? currentProfile.id
    : null;

  const { data: existingW } = await supabaseClient
    .from('workouts')
    .select('id')
    .eq('student_id', activeStudentId)
    .eq('title', 'V3_STATE_WORKOUTS')
    .maybeSingle();

  if (existingW) {
    await supabaseClient.from('workouts').update({ exercises: workoutPayload, updated_at: new Date().toISOString() }).eq('id', existingW.id);
  } else {
    await supabaseClient.from('workouts').insert({
      student_id: activeStudentId,
      trainer_id: trainerId,
      title: 'V3_STATE_WORKOUT
