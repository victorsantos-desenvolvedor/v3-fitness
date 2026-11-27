const SUPABASE_URL = 'https://ttnlrezqwaebooltxlnl.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_cyf4sZk8JJzwbsLqhuVLpA_KDOmxopI';
const supabaseClient = (window.supabase && window.supabase.createClient)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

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

// ================= AUTENTICAÇÃO SUPABASE =================
async function verificarSessao() {
  try {
    aplicarTemaSalvo();
    inicializarEventosArrasto360();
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
    const { data: profile, error } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', currentUser.id)
      .single();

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

    currentProfile = profile;
    const authScreen = document.getElementById('auth-screen');
    const appScreen = document.getElementById('app-screen');
    if (authScreen) authScreen.style.display = 'none';
    if (appScreen) appScreen.style.display = 'flex';

    const isGestor = currentProfile.role === 'admin' || currentProfile.role === 'trainer';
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
    if (switcherBox) switcherBox.style.display = isGestor ? 'block' : 'none';
    if (menuAlunos) menuAlunos.style.display = isGestor ? 'block' : 'none';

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
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  if (error) return mostrarFeedbackAuth('Não foi possível enviar o e-mail de recuperação: ' + error.message);
  mostrarFeedbackAuth('Link de redefinição enviado para o seu e-mail!', false);
}

async function sairConta() {
  fecharMenuMobile();
  pararAutoGiro360();
  clearTimeout(syncTimeout);
  limparCachesLocais();
  if (supabaseClient) await supabaseClient.auth.signOut();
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
  if (!activeStudentId || !supabaseClient) return;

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
      title: 'V3_STATE_WORKOUTS',
      exercises: workoutPayload
    });
  }

  const { data: existingD } = await supabaseClient
    .from('diets')
    .select('id')
    .eq('student_id', activeStudentId)
    .eq('title', 'V3_STATE_DIETS')
    .maybeSingle();

  if (existingD) {
    await supabaseClient.from('diets').update({
      meals: dietPayload,
      calories_target: Number(db.perfil.metaCal) || 2200,
      updated_at: new Date().toISOString()
    }).eq('id', existingD.id);
  } else {
    await supabaseClient.from('diets').insert({
      student_id: activeStudentId,
      trainer_id: trainerId,
      title: 'V3_STATE_DIETS',
      meals: dietPayload,
      calories_target: Number(db.perfil.metaCal) || 2200
    });
  }
}

async function carregarDadosAlunoSupabase(studentId) {
  activeStudentId = studentId;
  const perfilMeta = listaPerfisAutorizados.find(p => p.id === studentId) || currentProfile;
  const nomePadrao = perfilMeta.full_name || perfilMeta.email.split('@')[0];

  const { data: wRow } = await supabaseClient
    .from('workouts')
    .select('exercises')
    .eq('student_id', studentId)
    .eq('title', 'V3_STATE_WORKOUTS')
    .maybeSingle();

  const { data: dRow } = await supabaseClient
    .from('diets')
    .select('meals')
    .eq('student_id', studentId)
    .eq('title', 'V3_STATE_DIETS')
    .maybeSingle();

  if (wRow && wRow.exercises && wRow.exercises.perfil) {
    const w = wRow.exercises;
    const d = (dRow && dRow.meals) || {};
    let avs = Array.isArray(w.avaliacoes) ? w.avaliacoes : [];

    if (avs.length === 1 && avs[0].bf === 20 && avs[0].cintura === 88 && avs[0].quadril === 102 && avs[0].braco === 36) {
      avs = [];
    }

    db = {
      ...criarAlunoBase(nomePadrao, perfilMeta.email),
      xp: w.xp || 0,
      perfil: { ...criarAlunoBase(nomePadrao, perfilMeta.email).perfil, ...w.perfil },
      avaliacoes: avs,
      treinos: w.treinos || [],
      historicoTreinos: w.historicoTreinos || [],
      corridas: w.corridas || [],
      calendario: w.calendario || [],
      refeicoes: d.refeicoes || [],
      aguaHoje: d.aguaHoje || 0,
      galeria: d.galeria || []
    };
  } else {
    db = criarAlunoBase(nomePadrao, perfilMeta.email);
    await sincronizarEstadoSupabase();
  }

  carregarFormularioPerfil();
  atualizarTudo();
}

// ================= GESTÃO DE ALUNOS (EXCLUSIVO ADMIN / TREINADOR) =================
async function carregarListaAlunosSupabase() {
  const isGestor = currentProfile.role === 'admin' || currentProfile.role === 'trainer';

  if (!isGestor) {
    listaPerfisAutorizados = [currentProfile];
    activeStudentId = currentProfile.id;
    await carregarDadosAlunoSupabase(activeStudentId);
    return;
  }

  const { data: profiles } = await supabaseClient
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true });

  listaPerfisAutorizados = profiles || [currentProfile];

  const sel = document.getElementById('active-student-select');
  if (sel) {
    sel.innerHTML = listaPerfisAutorizados
      .map(p => `<option value="${p.id}">${p.full_name || p.email} (${p.role === 'admin' ? 'Admin' : p.role === 'trainer' ? 'Treinador' : 'Aluno'})</option>`)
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
  fecharMenuMobile();
  pararAutoGiro360();
  const sel = document.getElementById('active-student-select');
  if (sel) sel.value = studentId;
  await carregarDadosAlunoSupabase(studentId);
}

async function cadastrarNovoAluno() {
  const nome = document.getElementById('novo-aluno-nome').value.trim();
  const email = document.getElementById('novo-aluno-email').value.trim().toLowerCase();
  const pesoInput = document.getElementById('novo-aluno-peso').value.trim();
  const metaInput = document.getElementById('novo-aluno-meta').value.trim();

  if (!email) return alert('Informe o e-mail do aluno já criado no Supabase.');

  const { data: perfilExistente, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('email', email)
    .maybeSingle();

  if (error || !perfilExistente) {
    return alert(
      `O e-mail "${email}" ainda não foi criado no Supabase Auth.\n\n` +
      `1. Clique no botão verde "+ Criar Login no Supabase" acima.\n` +
      `2. Clique em "Add user" -> "Create new user", digite ${email} e uma senha, e marque "Auto Confirm User".\n` +
      `3. Volte aqui e clique em "Vincular Aluno".`
    );
  }

  const nomeFinal = nome || perfilExistente.full_name || email.split('@')[0];

  await supabaseClient
    .from('profiles')
    .update({
      full_name: nomeFinal,
      trainer_id: currentProfile.id,
      active: true
    })
    .eq('id', perfilExistente.id);

  await carregarListaAlunosSupabase();
  await trocarAlunoAtivo(perfilExistente.id);

  db.perfil.nome = nomeFinal;
  db.perfil.metaPeso = metaInput ? Number(metaInput) : '';
  db.avaliacoes = pesoInput && Number(pesoInput) > 0
    ? [{ data: new Date().toISOString().split('T')[0], peso: Number(pesoInput), bf: 0, cintura: 0, quadril: 0, braco: 0, fotos: {} }]
    : [];

  await sincronizarEstadoSupabase();
  carregarFormularioPerfil();
  atualizarTudo();

  document.getElementById('novo-aluno-nome').value = '';
  document.getElementById('novo-aluno-email').value = '';
  document.getElementById('novo-aluno-peso').value = '';
  document.getElementById('novo-aluno-meta').value = '';
  alert(`Aluno ${nomeFinal} vinculado com sucesso e com painel individual pronto!`);
}

async function zerarDadosAluno(studentId, nomeAluno) {
  if (!confirm(`Tem certeza que deseja zerar todas as avaliações, fotos, treinos, corridas e refeições de "${nomeAluno}"?`)) return;

  const alvo = listaPerfisAutorizados.find(p => p.id === studentId);
  const baseZerada = criarAlunoBase(alvo?.full_name || nomeAluno, alvo?.email || '');

  localStorage.removeItem('v3_cache_' + studentId);
  await supabaseClient.from('assessments').delete().eq('student_id', studentId);

  const anteriorId = activeStudentId;
  activeStudentId = studentId;
  db = baseZerada;
  await sincronizarEstadoSupabase();

  await trocarAlunoAtivo(anteriorId);
  alert(`Todos os dados de "${nomeAluno}" foram zerados.`);
}

async function alternarStatusAluno(id, statusAtual) {
  if (id === currentProfile.id) return alert('Você não pode desativar sua própria conta de administrador.');
  await supabaseClient.from('profiles').update({ active: !statusAtual }).eq('id', id);
  await carregarListaAlunosSupabase();
}

function renderizarAlunos() {
  const tbody = document.getElementById('tabela-alunos');
  if (!tbody) return;
  tbody.innerHTML = listaPerfisAutorizados.map(p => `
    <tr>
      <td><strong>${p.full_name || '-'}</strong></td>
      <td>${p.email}</td>
      <td>${p.role === 'admin' ? '👑 Dono Principal' : p.role === 'trainer' ? '🏋️ Treinador' : '🏃 Aluno'}</td>
      <td>${p.active ? '✅ Ativo' : '⛔ Bloqueado'}</td>
      <td style="display:flex; gap:6px;">
        <button class="btn-outline" onclick="trocarAlunoAtivo('${p.id}'); document.querySelector('[onclick*=\\'dashboard\\']').click();">Abrir Painel</button>
        <button class="btn-outline" onclick="zerarDadosAluno('${p.id}', '${(p.full_name || p.email).replace(/'/g, '')}')">Zerar Dados</button>
        ${p.id !== currentProfile?.id ? `<button class="btn-danger-sm" onclick="alternarStatusAluno('${p.id}', ${p.active})">${p.active ? 'Bloquear' : 'Ativar'}</button>` : ''}
      </td>
    </tr>
  `).join('');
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
    if (b64) { db.perfil.foto = b64; salvarDB(); atualizarTudo(); }
  });
}

function carregarSlotFoto(e, angulo) {
  comprimirImagem(e.target.files[0], (b64) => {
    if (!b64) return;
    fotosTempAvaliacao[angulo] = b64;
    const img = document.getElementById('prev-' + angulo);
    img.src = b64; img.style.display = 'block';
    document.getElementById('lbl-' + angulo).style.display = 'none';
  });
}

function adicionarFotoGaleria() {
  const file = document.getElementById('gal-file').files[0];
  if (!file) return alert('Selecione uma imagem.');
  comprimirImagem(file, (b64) => {
    db.galeria.unshift({
      data: document.getElementById('gal-data').value || new Date().toISOString().split('T')[0],
      angulo: document.getElementById('gal-angulo').value,
      peso: document.getElementById('gal-peso').value || '--',
      foto: b64
    });
    document.getElementById('gal-file').value = '';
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
      return angulosOrdem.map(a =>
