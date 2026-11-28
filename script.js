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
let chartPeso = null, chartComp = null, chartCorrida = null, chartAnBF = null, chartAnVol = null;
let timerInterval = null, segundosTreino = 0;
let syncTimeout = null;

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
    return;
  }
  Object.keys(localStorage).forEach((chave) => {
    if (chave.startsWith('v3_cache_') || chave === 'v3_enterprise_db') {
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

// ================= AUTENTICAÇÃO SUPABASE (3 NÍVEIS: ADMIN, TRAINER, STUDENT) =================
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
  listaPerfisAutorizados = [];
  activeStudentId = null;
  chatHistoricoIA = [];
  db = criarAlunoBase('', '');
  document.getElementById('auth-screen').style.display = 'flex';
  document.getElementById('app-screen').style.display = 'none';
}

// ================= PERSISTÊNCIA NUVEM ISOLADA POR ALUNO (SUPABASE) =================
function salvarDB() {
  if (!activeStudentId) return;
  const targetId = activeStudentId;
  try {
    localStorage.setItem('v3_cache_' + targetId, JSON.stringify(db));
  } catch (e) {}
  clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => sincronizarEstadoSupabase(targetId), 500);
}

async function sincronizarEstadoSupabase(targetStudentId = activeStudentId, customDb = null) {
  if (!targetStudentId || !supabaseClient) return;
  const estadoParaSalvar = customDb || JSON.parse(JSON.stringify(db));

  const workoutPayload = {
    treinos: estadoParaSalvar.treinos || [],
    historicoTreinos: estadoParaSalvar.historicoTreinos || [],
    corridas: estadoParaSalvar.corridas || [],
    calendario: estadoParaSalvar.calendario || [],
    xp: estadoParaSalvar.xp || 0,
    perfil: estadoParaSalvar.perfil,
    avaliacoes: estadoParaSalvar.avaliacoes || [],
    diagnosticoIA: estadoParaSalvar.diagnosticoIA || null
  };

  const dietPayload = {
    refeicoes: estadoParaSalvar.refeicoes || [],
    aguaHoje: estadoParaSalvar.aguaHoje || 0,
    galeria: estadoParaSalvar.galeria || []
  };

  const trainerId = isPerfilGestor() ? currentProfile.id : null;

  const { data: existingW } = await supabaseClient
    .from('workouts')
    .select('id')
    .eq('student_id', targetStudentId)
    .eq('title', 'V3_STATE_WORKOUTS')
    .maybeSingle();

  if (existingW) {
    await supabaseClient
      .from('workouts')
      .update({ exercises: workoutPayload, updated_at: new Date().toISOString() })
      .eq('id', existingW.id);
  } else {
    await supabaseClient.from('workouts').insert({
      student_id: targetStudentId,
      trainer_id: trainerId,
      title: 'V3_STATE_WORKOUTS',
      exercises: workoutPayload
    });
  }

  const { data: existingD } = await supabaseClient
    .from('diets')
    .select('id')
    .eq('student_id', targetStudentId)
    .eq('title', 'V3_STATE_DIETS')
    .maybeSingle();

  if (existingD) {
    await supabaseClient
      .from('diets')
      .update({
        meals: dietPayload,
        calories_target: Number(estadoParaSalvar.perfil.metaCal) || 2200,
        updated_at: new Date().toISOString()
      })
      .eq('id', existingD.id);
  } else {
    await supabaseClient.from('diets').insert({
      student_id: targetStudentId,
      trainer_id: trainerId,
      title: 'V3_STATE_DIETS',
      meals: dietPayload,
      calories_target: Number(estadoParaSalvar.perfil.metaCal) || 2200
    });
  }
}

async function carregarDadosAlunoSupabase(studentId) {
  if (!studentId) return;
  if (!isPerfilGestor() && currentProfile && studentId !== currentProfile.id) {
    studentId = currentProfile.id;
  }

  clearTimeout(syncTimeout);
  activeStudentId = studentId;
  chatHistoricoIA = [];
  fotosTempAvaliacao = {};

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
      galeria: d.galeria || [],
      diagnosticoIA: w.diagnosticoIA || null
    };
  } else {
    db = criarAlunoBase(nomePadrao, perfilMeta.email);
    await sincronizarEstadoSupabase(studentId, db);
  }

  carregarFormularioPerfil();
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

  // Treinador visualiza a própria conta e os seus alunos vinculados
  if (isPerfilTreinador()) {
    query = query.or(`id.eq.${currentProfile.id},trainer_id.eq.${currentProfile.id}`);
  }

  const { data: profiles } = await query;
  listaPerfisAutorizados = (profiles && profiles.length > 0) ? profiles : [currentProfile];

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
  if (!isPerfilGestor() && currentProfile && studentId !== currentProfile.id) return;
  fecharMenuMobile();
  pararAutoGiro360();
  clearTimeout(syncTimeout);
  const sel = document.getElementById('active-student-select');
  if (sel) sel.value = studentId;
  await carregarDadosAlunoSupabase(studentId);
}

async function cadastrarNovoAluno() {
  if (!isPerfilGestor()) return alert('Apenas administradores ou treinadores podem vincular alunos.');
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

  if (perfilExistente.role === 'admin' && !isPerfilAdmin()) {
    return alert('Você não tem permissão para vincular ou alterar uma conta de Administrador.');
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

  await sincronizarEstadoSupabase(perfilExistente.id, db);
  carregarFormularioPerfil();
  atualizarTudo();

  document.getElementById('novo-aluno-nome').value = '';
  document.getElementById('novo-aluno-email').value = '';
  document.getElementById('novo-aluno-peso').value = '';
  document.getElementById('novo-aluno-meta').value = '';
  alert(`Aluno ${nomeFinal} vinculado com sucesso e com painel individual pronto!`);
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
  limparCachesLocais(studentId);

  const baseZerada = criarAlunoBase(alvo.full_name || nomeAluno, alvo.email || '');
  await supabaseClient.from('assessments').delete().eq('student_id', studentId);
  await sincronizarEstadoSupabase(studentId, baseZerada);

  if (activeStudentId === studentId) {
    db = baseZerada;
    chatHistoricoIA = [];
    fotosTempAvaliacao = {};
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
  const tbody = document.getElementById('tabela-alunos');
  if (!tbody) return;
  const souAdmin = isPerfilAdmin();
  tbody.innerHTML = listaPerfisAutorizados.map(p => {
    const nomeSeguro = (p.full_name || p.email).replace(/'/g, '');
    const podeGerenciar = p.id !== currentProfile?.id && (souAdmin || p.role === 'student');
    const roleCell = souAdmin && p.id !== currentProfile?.id
      ? `<select onchange="alterarNivelAcesso('${p.id}', this.value)" style="padding:4px 8px; border-radius:6px; font-size:12px;">
          <option value="student" ${p.role === 'student' ? 'selected' : ''}>🏃 Aluno</option>
          <option value="trainer" ${p.role === 'trainer' ? 'selected' : ''}>🏋️ Treinador</option>
          <option value="admin" ${p.role === 'admin' ? 'selected' : ''}>👑 Admin</option>
        </select>`
      : (p.role === 'admin' ? '👑 Dono Principal' : p.role === 'trainer' ? '🏋️ Treinador' : '🏃 Aluno');

    return `
      <tr>
        <td><strong>${p.full_name || '-'}</strong></td>
        <td>${p.email}</td>
        <td>${roleCell}</td>
        <td>${p.active ? '✅ Ativo' : '⛔ Bloqueado'}</td>
        <td style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="btn-outline" onclick="trocarAlunoAtivo('${p.id}'); document.querySelector('[onclick*=\\'dashboard\\']').click();">Abrir Painel</button>
          <button class="btn-outline" onclick="zerarDadosAluno('${p.id}', '${nomeSeguro}')">Zerar Dados</button>
          ${podeGerenciar ? `<button class="btn-danger-sm" onclick="alternarStatusAluno('${p.id}', ${p.active})">${p.active ? 'Bloquear' : 'Ativar'}</button>` : ''}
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
      data: document.getElementById('gal-data').value || new Date().toISOString().split('T')[0],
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
          <div><strong>${g.angulo}</strong> • <small class="text-muted">${g.data} (${g.peso} kg)</small></div>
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
    if (t.exercicio.toLowerCase().includes(q)) res.push({ txt: `🏋️ ${t.exercicio}`, aba: 'treinos' });
  });
  db.refeicoes.forEach(r => {
    if (r.alimento.toLowerCase().includes(q)) res.push({ txt: `🥗 ${r.alimento}`, aba: 'alimentacao' });
  });
  (db.calendario || []).forEach(ev => {
    if (ev.titulo.toLowerCase().includes(q)) res.push({ txt: `📅 ${ev.titulo} (${ev.data})`, aba: 'calendario' });
  });
  box.style.display = 'block';
  box.innerHTML = res.length
    ? res.map(r => `<div class="search-item" onclick="document.getElementById('search-results').style.display='none'; document.querySelector('[onclick*=\\'${r.aba}\\']').click();">${r.txt}</div>`).join('')
    : '<div class="search-item text-muted">Nada encontrado</div>';
}

function ganharXP(pts) {
  db.xp = (db.xp || 0) + pts;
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
  if (tituloEl) tituloEl.textContent = botao ? botao.textContent.replace(/^[^\w]+/, '') : nomeAba;
  fecharMenuMobile();
  atualizarTudo();
}

// ================= CRONÔMETRO =================
function atualizarDisplayTimer() {
  const h = String(Math.floor(segundosTreino / 3600)).padStart(2, '0');
  const m = String(Math.floor((segundosTreino % 3600) / 60)).padStart(2, '0');
  const s = String(segundosTreino % 60).padStart(2, '0');
  const disp = document.getElementById('timer-display');
  if (disp) disp.textContent = `${h}:${m}:${s}`;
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
    alert(`Sessão concluída (${document.getElementById('timer-display').textContent})! +40 XP`);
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
  const carga = Number(document.getElementById('t-carga').value) || 0;
  const fileInput = document.getElementById('t-foto');
  const file = fileInput && fileInput.files[0];
  if (!exercicio || !series || !reps) return alert('Preencha exercício, séries e repetições.');
  comprimirImagem(file, (foto) => {
    db.treinos.push({ divisao, exercicio, series, reps, carga, foto });
    salvarDB();
    document.getElementById('t-exercicio').value = '';
    if (fileInput) fileInput.value = '';
    limparStatusFoto('t-foto-status');
    renderizarTreinos();
  });
}

function concluirExercicio(idx) {
  const t = db.treinos[idx];
  const rpe = prompt(`Esforço percebido para ${t.exercicio} (RPE 1 a 10):`, '8');
  if (rpe === null) return;
  db.historicoTreinos.unshift({
    data: new Date().toISOString().split('T')[0],
    divisao: t.divisao,
    exercicio: t.exercicio,
    detalhe: `${t.series}x${t.reps} (${t.carga}kg)`,
    volume: t.series * t.reps * (t.carga || 1),
    rpe: Number(rpe) || 8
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
          <div style="display:flex; justify-content:space-between;"><span class="card-label">${t.divisao}</span><button class="btn-danger-sm" onclick="db.treinos.splice(${t.idx},1); salvarDB(); renderizarTreinos();">✕</button></div>
          <h3 style="margin:6px 0;">${t.exercicio}</h3>
          <p class="text-muted">${t.series}x${t.reps} • Carga: ${t.carga} kg</p>
          <button class="btn-concluir" onclick="concluirExercicio(${t.idx})">✓ Registrar Execução (+50 XP)</button>
        </div>
      `).join('') || '<div class="card text-muted">Nenhum exercício cadastrado ainda. Adicione acima!</div>';
  }
  const hist = document.getElementById('historico-treinos');
  if (hist) {
    hist.innerHTML = db.historicoTreinos.length
      ? db.historicoTreinos.map(h => `
        <tr><td>${h.data}</td><td>${h.divisao}</td><td>${h.exercicio}</td><td>${h.detalhe}</td><td><strong>${h.volume} kg</strong></td><td>RPE ${h.rpe}/10</td></tr>
      `).join('')
      : '<tr><td colspan="6" style="text-align:center; color:#71717a;">Nenhuma sessão registrada ainda.</td></tr>';
  }
}

function formatarPace(m) {
  if (!m || !isFinite(m)) return '0:00 /km';
  const min = Math.floor(m);
  const sec = Math.round((m - min) * 60);
  return `${min}:${sec < 10 ? '0' : ''}${sec} /km`;
}

function registrarCorrida() {
  const tipo = document.getElementById('c-tipo').value;
  const distancia = Number(document.getElementById('c-distancia').value);
  const tempo = Number(document.getElementById('c-tempo').value);
  const fc = Number(document.getElementById('c-fc').value) || '-';
  const fileInput = document.getElementById('c-foto');
  const file = fileInput && fileInput.files[0];
  if (!distancia || !tempo) return alert('Informe distância e tempo.');
  comprimirImagem(file, (foto) => {
    db.corridas.push({ data: new Date().toISOString().split('T')[0], tipo, distancia, tempo, fc, foto });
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
  const km = db.corridas.reduce((a, c) => a + c.distancia, 0);
  const tmp = db.corridas.reduce((a, c) => a + c.tempo, 0);
  document.getElementById('c-total-km').textContent = `${km.toFixed(1)} km`;
  document.getElementById('c-total-tempo').textContent = `${tmp} min`;
  document.getElementById('c-pace-medio').textContent = formatarPace(km > 0 ? tmp / km : 0);
  document.getElementById('c-qtd').textContent = db.corridas.length;
  document.getElementById('historico-corridas').innerHTML = db.corridas.length
    ? [...db.corridas].reverse().map(c => `
      <tr>
        <td>${c.data}</td><td>${c.tipo}</td><td>${c.distancia.toFixed(1)} km</td><td>${c.tempo} min</td>
        <td><strong>${formatarPace(c.tempo / c.distancia)}</strong></td><td>${c.fc} bpm</td>
        <td>${c.foto ? `<img src="${c.foto}" class="thumb-mini">` : '-'}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="7" style="text-align:center; color:#71717a;">Nenhuma corrida registrada ainda.</td></tr>';

  const isLight = document.body.classList.contains('light-theme');
  const tickColor = isLight ? '#475569' : '#a1a1aa';
  const ctx = document.getElementById('graficoCorrida');
  if (ctx) {
    if (chartCorrida) chartCorrida.destroy();
    chartCorrida = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: db.corridas.map(c => c.data),
        datasets: [{ data: db.corridas.map(c => c.distancia), backgroundColor: '#10b981', borderRadius: 6 }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } }
      }
    });
  }
}

function adicionarAgua(ml) {
  db.aguaHoje += ml;
  ganharXP(5);
  atualizarTudo();
}

function registrarRefeicao() {
  const refeicao = document.getElementById('a-refeicao').value;
  const alimento = document.getElementById('a-alimento').value.trim();
  const kcal = Number(document.getElementById('a-kcal').value) || 0;
  const prot = Number(document.getElementById('a-prot').value) || 0;
  const carb = Number(document.getElementById('a-carb').value) || 0;
  const fileInput = document.getElementById('a-foto');
  const file = fileInput && fileInput.files[0];
  if (!alimento) return alert('Descreva a refeição.');
  comprimirImagem(file, (foto) => {
    db.refeicoes.push({ refeicao, alimento, kcal, prot, carb, foto });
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
  const kcal = db.refeicoes.reduce((a, r) => a + r.kcal, 0);
  const prot = db.refeicoes.reduce((a, r) => a + r.prot, 0);
  const carb = db.refeicoes.reduce((a, r) => a + r.carb, 0);
  const metaCal = Number(db.perfil.metaCal) || 2200;
  const metaProt = Number(db.perfil.metaProt) || 150;
  const metaAgua = Number(db.perfil.metaAgua) || 2500;

  document.getElementById('a-calorias').textContent = `${kcal} / ${metaCal} kcal`;
  document.getElementById('a-proteina').textContent = `${prot} / ${metaProt} g`;
  document.getElementById('a-carbo').textContent = `${carb} g`;
  document.getElementById('a-agua').textContent = `${db.aguaHoje} / ${metaAgua} ml`;
  document.getElementById('bar-cal').style.width = Math.min(100, (kcal / metaCal) * 100) + '%';
  document.getElementById('bar-prot').style.width = Math.min(100, (prot / metaProt) * 100) + '%';
  document.getElementById('bar-agua').style.width = Math.min(100, (db.aguaHoje / metaAgua) * 100) + '%';

  document.getElementById('lista-refeicoes').innerHTML = db.refeicoes.length
    ? db.refeicoes.map((r, i) => `
      <tr>
        <td>${r.foto ? `<img src="${r.foto}" class="thumb-mini">` : '🍽️'}</td>
        <td>${r.refeicao}</td><td>${r.alimento}</td><td>${r.kcal} kcal</td><td>${r.prot} g</td><td>${r.carb} g</td>
        <td><button class="btn-danger-sm" onclick="db.refeicoes.splice(${i},1); salvarDB(); atualizarTudo();">✕</button></td>
      </tr>
    `).join('')
    : '<tr><td colspan="7" style="text-align:center; color:#71717a;">Nenhuma refeição registrada hoje.</td></tr>';
}

// ================= LEITOR PDF, AVALIAÇÃO & COMPARATIVOS =================
async function lerPdfAvaliacao(event) {
  const file = event.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById('status-pdf');
  statusEl.textContent = '⏳ Extraindo medidas do PDF...';
  try {
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    let texto = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const content = await (await pdf.getPage(i)).getTextContent();
      texto += content.items.map(it => it.str).join(' ') + '\n';
    }
    const extrair = (rgx) => {
      const m = texto.match(rgx);
      return m ? parseFloat(m[1].replace(',', '.')) : null;
    };
    document.getElementById('e-data').value = new Date().toISOString().split('T')[0];
    const peso = extrair(/(?:peso|massa corporal|massa total)[^\d]{0,20}(\d{2,3}[.,]\d{1,2})/i);
    const bf = extrair(/(?:gordura corporal|%\s*gordura|bf|pgc)[^\d]{0,20}(\d{1,2}[.,]\d{1,2})/i);
    const cintura = extrair(/(?:cintura)[^\d]{0,20}(\d{2,3}[.,]?\d{0,2})/i);
    const quadril = extrair(/(?:quadril)[^\d]{0,20}(\d{2,3}[.,]?\d{0,2})/i);
    const braco = extrair(/(?:bra[çc]o)[^\d]{0,20}(\d{2}[.,]?\d{0,2})/i);
    if (peso) document.getElementById('e-peso').value = peso;
    if (bf) document.getElementById('e-bf').value = bf;
    if (cintura) document.getElementById('e-cintura').value = cintura;
    if (quadril) document.getElementById('e-quadril').value = quadril;
    if (braco) document.getElementById('e-braco').value = braco;
    statusEl.innerHTML = `<span style="color:#10b981;">✓ PDF processado! Campos preenchidos automaticamente.</span>`;
  } catch (err) {
    statusEl.textContent = 'Erro ao ler PDF: ' + err.message;
  }
}

async function registrarAvaliacao() {
  const data = document.getElementById('e-data').value || new Date().toISOString().split('T')[0];
  const peso = Number(document.getElementById('e-peso').value);
  const bf = Number(document.getElementById('e-bf').value) || 0;
  const cintura = Number(document.getElementById('e-cintura').value) || 0;
  const quadril = Number(document.getElementById('e-quadril').value) || 0;
  const braco = Number(document.getElementById('e-braco').value) || 0;
  if (!peso) return alert('Preencha pelo menos o Peso (kg) para registrar a avaliação.');

  const fotosCopia = { ...fotosTempAvaliacao };
  db.avaliacoes.push({ data, peso, bf, cintura, quadril, braco, fotos: fotosCopia });

  const mapaAngulos = { frente: 'Frente', dir: 'Lado Direito', esq: 'Lado Esquerdo', costas: 'Costas' };
  Object.entries(fotosCopia).forEach(([chave, b64]) => {
    if (b64) {
      db.galeria.unshift({
        data,
        angulo: mapaAngulos[chave] || chave,
        peso,
        foto: b64
      });
    }
  });

  if (activeStudentId) {
    await supabaseClient.from('assessments').insert({
      student_id: activeStudentId,
      trainer_id: isPerfilGestor() ? currentProfile?.id : null,
      weight: peso,
      body_fat: bf,
      notes: `Cintura: ${cintura}cm | Quadril: ${quadril}cm | Braço: ${braco}cm`,
      recorded_at: data
    });
  }

  fotosTempAvaliacao = {};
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

  document.getElementById('e-peso').value = '';
  document.getElementById('e-bf').value = '';
  document.getElementById('e-cintura').value = '';
  document.getElementById('e-quadril').value = '';
  document.getElementById('e-braco').value = '';

  ganharXP(100);
  atualizarTudo();
  alert('Avaliação e fotos salvas na nuvem e sincronizadas com a galeria 360°!');
}

function renderizarAvaliacoes() {
  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const altM = db.perfil.altura ? Number(db.perfil.altura) / 100 : 0;

  if (!temAv) {
    document.getElementById('calc-tmb').textContent = '-- kcal';
    document.getElementById('calc-gasto').textContent = '-- kcal';
    document.getElementById('calc-imc-status').textContent = '--';
    document.getElementById('historico-avaliacoes').innerHTML =
      '<tr><td colspan="8" style="text-align:center; color:#71717a;">Nenhuma avaliação física registrada ainda.</td></tr>';
    const sel1 = document.getElementById('comp-av1'), sel2 = document.getElementById('comp-av2');
    if (sel1 && sel2) {
      sel1.innerHTML = '<option value="">Sem avaliações</option>';
      sel2.innerHTML = '<option value="">Sem avaliações</option>';
    }
    document.getElementById('resultado-comparativo').innerHTML =
      '<div class="card text-muted" style="grid-column: 1 / -1;">Nenhuma avaliação registrada para este atleta ainda.</div>';
    document.getElementById('comparativo-fotos-box').innerHTML = '';
    document.getElementById('analise-automatica-comp').innerHTML =
      '<h4>Diagnóstico Comparativo</h4><p class="text-muted">Adicione avaliações físicas na aba Avaliação & PDF para comparar métricas e fotos nos 4 ângulos.</p>';
    atualizarSelectsComparativoGaleria();
    return;
  }

  const u = db.avaliacoes[db.avaliacoes.length - 1];
  if (altM > 0 && db.perfil.idade) {
    const tmb = db.perfil.sexo === 'masculino'
      ? (10 * u.peso) + (6.25 * Number(db.perfil.altura)) - (5 * Number(db.perfil.idade)) + 5
      : (10 * u.peso) + (6.25 * Number(db.perfil.altura)) - (5 * Number(db.perfil.idade)) - 161;
    document.getElementById('calc-tmb').textContent = `${Math.round(tmb)} kcal`;
    document.getElementById('calc-gasto').textContent = `${Math.round(tmb * 1.55)} kcal`;
  } else {
    document.getElementById('calc-tmb').textContent = '-- kcal';
    document.getElementById('calc-gasto').textContent = '-- kcal';
  }

  if (altM > 0) {
    const imc = u.peso / (altM * altM);
    document.getElementById('calc-imc-status').textContent = `${imc.toFixed(1)} (${imc < 25 ? 'Normal' : 'Sobrepeso'})`;
  } else {
    document.getElementById('calc-imc-status').textContent = '--';
  }

  document.getElementById('historico-avaliacoes').innerHTML = [...db.avaliacoes].reverse().map(av => {
    const qtdFotos = av.fotos ? Object.keys(av.fotos).filter(k => av.fotos[k]).length : 0;
    return `
      <tr>
        <td>${av.data}</td>
        <td>${av.peso.toFixed(1)} kg</td>
        <td>${av.bf ? av.bf.toFixed(1) + '%' : '--'}</td>
        <td>${av.bf ? (av.peso * (1 - av.bf / 100)).toFixed(1) + ' kg' : '--'}</td>
        <td>${altM > 0 ? (av.peso / (altM * altM)).toFixed(1) : '--'}</td>
        <td>${av.cintura ? av.cintura + ' cm' : '--'}</td>
        <td>${av.cintura && av.quadril ? (av.cintura / av.quadril).toFixed(2) : '--'}</td>
        <td>${qtdFotos} foto(s)</td>
      </tr>
    `;
  }).join('');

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

function gerarComparativo() {
  if (!db.avaliacoes || db.avaliacoes.length === 0) return;
  const av1 = db.avaliacoes[Number(document.getElementById('comp-av1').value)];
  const av2 = db.avaliacoes[Number(document.getElementById('comp-av2').value)];
  if (!av1 || !av2) return;

  const diffP = (av2.peso - av1.peso).toFixed(1);
  const diffBf = (av2.bf - av1.bf).toFixed(1);
  const diffMm = ((av2.peso * (1 - av2.bf / 100)) - (av1.peso * (1 - av1.bf / 100))).toFixed(1);
  const diffC = (av2.cintura - av1.cintura).toFixed(1);

  const printSub = document.getElementById('print-comp-subtitle');
  if (printSub) {
    printSub.textContent = `Atleta: ${db.perfil.nome} | Período: ${av1.data} (${av1.peso} kg) → ${av2.data} (${av2.peso} kg)`;
  }

  document.getElementById('resultado-comparativo').innerHTML = `
    <div class="card"><span class="card-label">Peso</span><h3 class="card-valor">${diffP > 0 ? '+' : ''}${diffP} kg</h3></div>
    <div class="card"><span class="card-label">% Gordura</span><h3 class="card-valor">${diffBf > 0 ? '+' : ''}${diffBf}%</h3></div>
    <div class="card"><span class="card-label">Massa Magra</span><h3 class="card-valor">${diffMm > 0 ? '+' : ''}${diffMm} kg</h3></div>
    <div class="card"><span class="card-label">Cintura</span><h3 class="card-valor">${diffC > 0 ? '+' : ''}${diffC} cm</h3></div>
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
    <p class="text-muted">Período de <strong>${av1.data}</strong> a <strong>${av2.data}</strong>: variação de <strong>${diffP} kg</strong> no peso e <strong>${diffMm} kg</strong> em massa magra.</p>
  `;
}

// ================= COMPARTILHAMENTO WHATSAPP & PDF DO COMPARATIVO =================
function abrirLinkWhatsApp(textoMensagem) {
  const telLimpo = (db.perfil.telefone || '').replace(/\D/g, '');
  const telComDDI = telLimpo
    ? (telLimpo.startsWith('55') ? telLimpo : '55' + telLimpo)
    : '';
  const url = telComDDI
    ? `https://wa.me/${telComDDI}?text=${encodeURIComponent(textoMensagem)}`
    : `https://api.whatsapp.com/send?text=${encodeURIComponent(textoMensagem)}`;
  window.open(url, '_blank');
}

function compartilharComparativoWhatsApp() {
  if (!db.avaliacoes || db.avaliacoes.length === 0) {
    return alert('Registre pelo menos uma avaliação física antes de enviar o comparativo.');
  }
  const av1 = db.avaliacoes[Number(document.getElementById('comp-av1').value)] || db.avaliacoes[0];
  const av2 = db.avaliacoes[Number(document.getElementById('comp-av2').value)] || db.avaliacoes[db.avaliacoes.length - 1];
  const diffP = (av2.peso - av1.peso).toFixed(1);
  const diffBf = (av2.bf - av1.bf).toFixed(1);
  const mm1 = av1.bf ? (av1.peso * (1 - av1.bf / 100)) : 0;
  const mm2 = av2.bf ? (av2.peso * (1 - av2.bf / 100)) : 0;
  const diffMm = (mm2 - mm1).toFixed(1);
  const diffC = (av2.cintura - av1.cintura).toFixed(1);
  const fmtSinal = (val, un) => `${Number(val) > 0 ? '+' : ''}${val} ${un}`;

  let linhas = [
    `*V3 FITNESS — COMPARATIVO DE EVOLUÇÃO* 📊`,
    `👤 *Atleta:* ${db.perfil.nome}`,
    `📅 *Período:* ${av1.data} ➔ ${av2.data}`,
    ``,
    `⚖️ *Peso:* ${av1.peso.toFixed(1)} kg ➔ ${av2.peso.toFixed(1)} kg (*${fmtSinal(diffP, 'kg')}*)`
  ];
  if (av1.bf || av2.bf) {
    linhas.push(`🔥 *% Gordura:* ${av1.bf.toFixed(1)}% ➔ ${av2.bf.toFixed(1)}% (*${fmtSinal(diffBf, '%')}*)`);
    linhas.push(`💪 *Massa Magra:* ${mm1.toFixed(1)} kg ➔ ${mm2.toFixed(1)} kg (*${fmtSinal(diffMm, 'kg')}*)`);
  }
  if (av1.cintura || av2.cintura) {
    linhas.push(`📏 *Cintura:* ${av1.cintura} cm ➔ ${av2.cintura} cm (*${fmtSinal(diffC, 'cm')}*)`);
  }
  if (db.perfil.metaPeso) {
    const faltaMeta = (av2.peso - Number(db.perfil.metaPeso)).toFixed(1);
    linhas.push(``);
    linhas.push(`🎯 *Meta de Peso:* ${Number(db.perfil.metaPeso).toFixed(1)} kg (Diferença atual: ${Number(faltaMeta) > 0 ? '+' : ''}${faltaMeta} kg)`);
  }
  linhas.push(``);
  linhas.push(`_Acompanhamento gerado pelo sistema V3 Fitness._`);
  abrirLinkWhatsApp(linhas.join('\n'));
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
  const mm = u && u.bf ? (u.peso * (1 - u.bf / 100)).toFixed(1) + ' kg' : '--';
  const msg = [
    `*V3 FITNESS — RELATÓRIO DE ACOMPANHAMENTO* 📋`,
    `👤 *Atleta:* ${db.perfil.nome}`,
    `🎯 *Objetivo:* ${db.perfil.objetivos || 'Evolução Física'}`,
    ``,
    `⚖️ *Peso Atual:* ${u ? u.peso.toFixed(1) + ' kg' : '--'}`,
    `🔥 *% Gordura:* ${u && u.bf ? u.bf.toFixed(1) + '%' : '--'}`,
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
  const opts = db.galeria.map((g, idx) => `<option value="${idx}">${g.data} — ${g.angulo} (${g.peso} kg)</option>`).join('');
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
      <span class="badge-emerald">ANTES • ${g1.angulo}</span>
      <p class="text-muted" style="margin:6px 0;">Data: <strong>${g1.data}</strong> • Peso: <strong>${g1.peso} kg</strong></p>
      <img src="${g1.foto}" class="galeria-img" style="margin-bottom:0;">
    </div>
    <div class="card">
      <span class="badge-emerald">DEPOIS • ${g2.angulo}</span>
      <p class="text-muted" style="margin:6px 0;">Data: <strong>${g2.data}</strong> • Peso: <strong>${g2.peso} kg</strong></p>
      <img src="${g2.foto}" class="galeria-img" style="margin-bottom:0;">
    </div>
  `;
}

// ================= ANALÍTICO & ASSISTENTE IA AVANÇADO =================
function renderizarAnalitico(dias = 365) {
  const isLight = document.body.classList.contains('light-theme');
  const tickColor = isLight ? '#475569' : '#a1a1aa';
  const limiteMs = dias * 86400000;
  const agoraMs = Date.now();
  const avsFiltradas = dias >= 365
    ? db.avaliacoes
    : db.avaliacoes.filter(a => (agoraMs - new Date(a.data).getTime()) <= limiteMs);
  const treinosFiltrados = dias >= 365
    ? db.historicoTreinos
    : db.historicoTreinos.filter(h => (agoraMs - new Date(h.data).getTime()) <= limiteMs);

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
  const avs = (db.avaliacoes || []).map(a => ({
    data: a.data,
    peso: a.peso,
    bf: a.bf,
    cintura: a.cintura,
    quadril: a.quadril,
    braco: a.braco,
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
  const refeicoes = (db.refeicoes || []).map(r => ({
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
      alturaCm: db.perfil.altura,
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
      aguaMl: db.aguaHoje,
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
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

function gerarAnaliseIA() {
  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const u = temAv ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const protHoje = db.refeicoes.reduce((a, r) => a + r.prot, 0);
  const totalKm = db.corridas.reduce((a, c) => a + c.distancia, 0).toFixed(1);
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
                  <strong>${r.titulo}</strong>
                  <span style="font-size:11px; font-weight:700; color:${corRisco};">${labelRisco}</span>
                </div>
                <p class="text-muted" style="font-size:12.5px; margin-top:4px;">${r.detalhe}</p>
              </div>
            `;
          }).join('')
        : '<p class="text-muted">Nenhum risco crítico detectado nos registros atuais.</p>';

      const conteudoVisao = abaVisaoDiagnosticoIA === 'treinador' && diag.analiseTreinador
        ? `
          <div style="display:grid; gap:10px; margin-top:12px;">
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>📐 Composição Corporal & Evolução</strong>
              <p class="text-muted" style="margin-top:4px; font-size:13px;">${diag.analiseTreinador.composicaoCorporal || '-'}</p>
            </div>
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>🏋️ Carga, Volume, Fadiga (RPE) & Lesões</strong>
              <p class="text-muted" style="margin-top:4px; font-size:13px;">${diag.analiseTreinador.cargaEFadiga || '-'}</p>
            </div>
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>🥗 Nutrição (g/kg) & Recuperação</strong>
              <p class="text-muted" style="margin-top:4px; font-size:13px;">${diag.analiseTreinador.nutricaoERecuperacao || '-'}</p>
            </div>
            <div style="padding:12px; border-radius:8px; border:1px solid rgba(16,185,129,0.3); background:rgba(16,185,129,0.06);">
              <strong>🎯 Ajustes Técnicos Recomendados ao Treinador</strong>
              <ul style="margin:6px 0 0 18px; font-size:13px;">
                ${(diag.analiseTreinador.ajustesSugeridos || []).map(item => `<li style="margin-bottom:4px;">${item}</li>`).join('')}
              </ul>
            </div>
          </div>
        `
        : `
          <div style="display:grid; gap:10px; margin-top:12px;">
            <div style="padding:12px; border-radius:8px; background:rgba(16,185,129,0.06); border:1px solid rgba(16,185,129,0.25);">
              <strong>✅ O que está funcionando bem</strong>
              <ul style="margin:6px 0 0 18px; font-size:13px;">
                ${(diag.analiseAluno?.pontosFortes || []).map(item => `<li style="margin-bottom:4px;">${item}</li>`).join('')}
              </ul>
            </div>
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>⚠️ Pontos de Atenção</strong>
              <ul style="margin:6px 0 0 18px; font-size:13px;">
                ${(diag.analiseAluno?.pontosMelhoria || []).map(item => `<li style="margin-bottom:4px;">${item}</li>`).join('')}
              </ul>
            </div>
            <div style="padding:12px; border-radius:8px; background:rgba(255,255,255,0.03);">
              <strong>🚀 Plano de Ação para esta Semana</strong>
              <ol style="margin:6px 0 0 18px; font-size:13px;">
                ${(diag.analiseAluno?.planoAcaoSemana || []).map(item => `<li style="margin-bottom:4px;">${item}</li>`).join('')}
              </ol>
            </div>
          </div>
        `;

      blocoDiagnostico = `
        <div style="margin-top:16px; padding-top:14px; border-top:1px solid rgba(255,255,255,0.08);">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
            <div>
              <span style="display:inline-block; padding:4px 10px; border-radius:999px; font-size:12px; font-weight:700; color:#fff; background:${corStatus};">
                ${diag.statusGeral || 'Diagnóstico Concluído'} • Nota ${diag.score ?? '--'}/100
              </span>
              <small class="text-muted" style="display:block; margin-top:4px;">Gerado em ${diag.geradoEm || 'agora'}</small>
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="${abaVisaoDiagnosticoIA === 'aluno' ? 'btn-concluir' : 'btn-outline'}" style="padding:6px 12px; font-size:12px;" onclick="alternarVisaoDiagnosticoIA('aluno')">🏃 Visão do Aluno</button>
              <button type="button" class="${abaVisaoDiagnosticoIA === 'treinador' ? 'btn-concluir' : 'btn-outline'}" style="padding:6px 12px; font-size:12px;" onclick="alternarVisaoDiagnosticoIA('treinador')">📋 Parecer Técnico (Treinador)</button>
            </div>
          </div>
          <p style="font-size:13.5px; margin-bottom:12px;">${diag.resumoExecutivo || ''}</p>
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
          • <strong>Aderência Nutricional:</strong> Consumiu <strong>${protHoje}g</strong> de proteína hoje (meta: ${db.perfil.metaProt || 150}g) e <strong>${db.aguaHoje}ml</strong> de água.<br>
          • <strong>Volume de Treino:</strong> ${db.historicoTreinos.length} sessões de força concluídas e ${totalKm} km acumulados na corrida.
        </div>
        <button type="button" class="btn-concluir" style="width:auto; padding:10px 16px;" onclick="executarDiagnosticoIA()" ${carregandoDiagnosticoIA ? 'disabled' : ''}>
          ${diag ? '🔄 Atualizar Diagnóstico Real com IA' : '🧠 Gerar Diagnóstico Completo com IA'}
        </button>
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
  const tituloEl = document.getElementById('cal-titulo');
  const obsEl = document.getElementById('cal-obs');

  const data = dataEl ? dataEl.value : '';
  const hora = horaEl ? horaEl.value : '';
  const tipo = tipoEl ? tipoEl.value : 'Treino';
  const titulo = tituloEl ? tituloEl.value.trim() : '';
  const obs = obsEl ? obsEl.value.trim() : '';

  if (!data || !titulo) return alert('Informe a data e a atividade para agendar.');

  if (!Array.isArray(db.calendario)) db.calendario = [];
  db.calendario.push({
    id: 'ev_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    data,
    hora,
    tipo,
    titulo,
    obs,
    concluido: false
  });

  db.calendario.sort((a, b) => {
    const ka = `${a.data} ${a.hora || '00:00'}`;
    const kb = `${b.data} ${b.hora || '00:00'}`;
    return ka.localeCompare(kb);
  });

  salvarDB();
  if (tituloEl) tituloEl.value = '';
  if (horaEl) horaEl.value = '';
  if (obsEl) obsEl.value = '';
  renderizarCalendario();
}

function alternarEventoCalendario(idx) {
  if (!db.calendario || !db.calendario[idx]) return;
  const estavaConcluido = Boolean(db.calendario[idx].concluido);
  db.calendario[idx].concluido = !estavaConcluido;
  if (!estavaConcluido) {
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

function renderizarCalendario() {
  const el = document.getElementById('lista-calendario');
  if (!el) return;
  const hojeStr = new Date().toISOString().split('T')[0];

  el.innerHTML = db.calendario && db.calendario.length
    ? db.calendario.map((ev, i) => {
        const atrasado = !ev.concluido && ev.data < hojeStr;
        const dataFormatada = ev.hora ? `${ev.data} • ${ev.hora}` : ev.data;
        const statusTxt = ev.concluido
          ? '✅ Concluído'
          : atrasado
            ? '⚠️ Pendente'
            : '⏳ Planejado';
        return `
          <tr>
            <td>${dataFormatada}</td>
            <td>${ev.tipo}</td>
            <td style="${ev.concluido ? 'text-decoration:line-through;color:#71717a;' : ''}">
              <strong>${ev.titulo}</strong>
              ${ev.obs ? `<div class="text-muted" style="font-size:12px;">${ev.obs}</div>` : ''}
            </td>
            <td>${statusTxt}</td>
            <td style="display:flex; gap:6px; flex-wrap:wrap;">
              <button class="btn-outline" onclick="alternarEventoCalendario(${i})">${ev.concluido ? 'Reabrir' : 'Concluir'}</button>
              <button class="btn-danger-sm" onclick="excluirEventoCalendario(${i})">✕</button>
            </td>
          </tr>
        `;
      }).join('')
    : '<tr><td colspan="5" style="text-align:center; color:#71717a;">Nenhuma atividade agendada.</td></tr>';
}

// ================= GAMIFICAÇÃO, RELATÓRIO & PERFIL =================
function renderizarGamificacao() {
  const nivel = Math.floor(db.xp / 200) + 1;
  document.getElementById('side-nivel').textContent = `Nível ${nivel}`;
  document.getElementById('side-xp').textContent = `${db.xp} XP`;
  document.getElementById('side-xp-bar').style.width = `${((db.xp % 200) / 200) * 100}%`;

  const conquistas = [
    { nome: 'Primeiro Treino', desc: 'Registrou sua primeira sessão', ok: db.historicoTreinos.length >= 1 },
    { nome: 'Corredor Ativo', desc: 'Completou 1 corrida', ok: db.corridas.length >= 1 },
    { nome: 'Evolução Visual', desc: 'Publicou foto na galeria', ok: db.galeria.length >= 1 },
    { nome: 'Hidratação 100%', desc: 'Bateu a meta de água', ok: db.aguaHoje >= (Number(db.perfil.metaAgua) || 2500) },
    { nome: 'Avaliação em Dia', desc: '2+ avaliações registradas', ok: db.avaliacoes.length >= 2 },
    { nome: 'Atleta Elite V3', desc: 'Alcançou 500 XP', ok: db.xp >= 500 }
  ];

  document.getElementById('g-nivel').textContent = `Nível ${nivel}`;
  document.getElementById('g-xp').textContent = `${db.xp} XP`;
  document.getElementById('g-medalhas-qtd').textContent = `${conquistas.filter(c => c.ok).length} / 6`;
  document.getElementById('grid-conquistas').innerHTML = conquistas.map(c => `
    <div class="card medalha-card ${c.ok ? 'desbloqueada' : ''}">
      <span class="badge-emerald">${c.ok ? '🏆 CONQUISTADA' : '🔒 BLOQUEADA'}</span>
      <h3 style="margin-top:8px;">${c.nome}</h3><p class="text-muted">${c.desc}</p>
    </div>
  `).join('');
}

function renderizarRelatorio() {
  const el = document.getElementById('folha-impressao');
  if (!el) return;
  const u = db.avaliacoes && db.avaliacoes.length ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const mMagra = u && u.bf ? (u.peso * (1 - u.bf / 100)).toFixed(1) + ' kg' : '--';
  el.innerHTML = `
    <h2>V3 FITNESS — RELATÓRIO OFICIAL DE ACOMPANHAMENTO</h2>
    <p><strong>Atleta:</strong> ${db.perfil.nome} | <strong>Altura:</strong> ${db.perfil.altura ? db.perfil.altura + ' cm' : '--'} | <strong>Objetivo:</strong> ${db.perfil.objetivos || '-'}</p>
    <table><tr><th>Peso</th><th>% Gordura</th><th>Massa Magra</th><th>Cintura</th><th>XP Acumulado</th></tr>
    <tr>
      <td>${u ? u.peso.toFixed(1) + ' kg' : '--'}</td>
      <td>${u && u.bf ? u.bf.toFixed(1) + '%' : '--'}</td>
      <td>${mMagra}</td>
      <td>${u && u.cintura ? u.cintura + ' cm' : '--'}</td>
      <td>${db.xp} XP</td>
    </tr></table>
  `;
}

function carregarFormularioPerfil() {
  const p = db.perfil;
  document.getElementById('p-nome').value = p.nome || '';
  document.getElementById('p-sexo').value = p.sexo || 'masculino';
  document.getElementById('p-idade').value = p.idade || '';
  document.getElementById('p-telefone').value = p.telefone || '';
  document.getElementById('p-altura').value = p.altura || '';
  document.getElementById('p-meta-peso').value = p.metaPeso || '';
  document.getElementById('p-meta-agua').value = p.metaAgua || 2500;
  document.getElementById('p-meta-prot').value = p.metaProt || 150;
  document.getElementById('p-meta-cal').value = p.metaCal || 2200;
  document.getElementById('p-evento-nome').value = p.eventoNome || 'Meu Objetivo';
  document.getElementById('p-evento-data').value = p.eventoData || '2026-12-31';
  document.getElementById('p-objetivos').value = p.objetivos || '';
  document.getElementById('p-lesoes').value = p.lesoes || '';
  document.getElementById('p-restricoes').value = p.restricoes || '';
  document.getElementById('p-rotina').value = p.rotina || '';
}

async function salvarPerfil() {
  db.perfil = {
    ...db.perfil,
    nome: document.getElementById('p-nome').value || 'Atleta V3',
    sexo: document.getElementById('p-sexo').value,
    idade: document.getElementById('p-idade').value ? Number(document.getElementById('p-idade').value) : '',
    telefone: document.getElementById('p-telefone').value,
    altura: document.getElementById('p-altura').value ? Number(document.getElementById('p-altura').value) : '',
    metaPeso: document.getElementById('p-meta-peso').value ? Number(document.getElementById('p-meta-peso').value) : '',
    metaAgua: Number(document.getElementById('p-meta-agua').value) || 2500,
    metaProt: Number(document.getElementById('p-meta-prot').value) || 150,
    metaCal: Number(document.getElementById('p-meta-cal').value) || 2200,
    eventoNome: document.getElementById('p-evento-nome').value || 'Meu Objetivo',
    eventoData: document.getElementById('p-evento-data').value || '2026-12-31',
    objetivos: document.getElementById('p-objetivos').value,
    lesoes: document.getElementById('p-lesoes').value,
    restricoes: document.getElementById('p-restricoes').value,
    rotina: document.getElementById('p-rotina').value
  };
  if (activeStudentId) {
    await supabaseClient.from('profiles').update({ full_name: db.perfil.nome }).eq('id', activeStudentId);
  }
  salvarDB();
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
      db = parsed;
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
  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const u = temAv ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const ant = temAv && db.avaliacoes.length > 1 ? db.avaliacoes[db.avaliacoes.length - 2] : u;
  const altM = db.perfil.altura ? Number(db.perfil.altura) / 100 : 0;

  const avatarUrl = db.perfil.foto || `https://ui-avatars.com/api/?name=${encodeURIComponent(db.perfil.nome)}&background=10b981&color=fff`;
  document.getElementById('header-avatar').src = avatarUrl;
  document.getElementById('perfil-preview-foto').src = avatarUrl;
  document.getElementById('header-nome-usuario').textContent = db.perfil.nome;

  document.getElementById('dash-meta-nome').textContent = db.perfil.eventoNome || 'Meu Objetivo';
  document.getElementById('dash-meta-data').textContent = `Data alvo: ${db.perfil.eventoData || '2026-12-31'}`;
  const dias = Math.max(0, Math.ceil((new Date(db.perfil.eventoData || '2026-12-31') - new Date()) / 86400000));
  document.getElementById('dash-dias-restantes').textContent = dias;
  document.getElementById('d-meta-peso').textContent = db.perfil.metaPeso ? `${Number(db.perfil.metaPeso).toFixed(1)} kg` : '-- kg';

  let mGorda = 0;
  let mMagra = 0;

  if (temAv) {
    mGorda = u.bf ? u.peso * (u.bf / 100) : 0;
    mMagra = u.bf ? u.peso - mGorda : 0;
    const imc = altM > 0 ? u.peso / (altM * altM) : 0;
    const rcq = u.cintura && u.quadril ? (u.cintura / u.quadril) : 0;

    document.getElementById('d-peso').textContent = `${u.peso.toFixed(1)} kg`;
    const diffPeso = u.peso - ant.peso;
    document.getElementById('d-diff-peso').textContent = diffPeso !== 0 ? `${diffPeso > 0 ? '+' : ''}${diffPeso.toFixed(1)} kg vs anterior` : 'Base inicial';
    document.getElementById('d-bf').textContent = u.bf ? `${u.bf.toFixed(1)} %` : '-- %';
    document.getElementById('d-magra').textContent = u.bf ? `${mMagra.toFixed(1)} kg` : '-- kg';
    document.getElementById('d-gorda').textContent = u.bf ? `${mGorda.toFixed(1)} kg` : '-- kg';
    document.getElementById('d-imc').textContent = imc > 0 ? imc.toFixed(1) : '--';
    document.getElementById('d-cintura').textContent = u.cintura ? `${u.cintura} cm` : '-- cm';
    document.getElementById('d-rcq').textContent = rcq > 0 ? rcq.toFixed(2) : '--';
  } else {
    document.getElementById('d-peso').textContent = '-- kg';
    document.getElementById('d-diff-peso').textContent = 'Sem avaliação registrada';
    document.getElementById('d-bf').textContent = '-- %';
    document.getElementById('d-magra').textContent = '-- kg';
    document.getElementById('d-gorda').textContent = '-- kg';
    document.getElementById('d-imc').textContent = '--';
    document.getElementById('d-cintura').textContent = '-- cm';
    document.getElementById('d-rcq').textContent = '--';
  }

  document.getElementById('d-treinos').textContent = db.historicoTreinos.length;
  document.getElementById('d-km').textContent = `${db.corridas.reduce((a, c) => a + c.distancia, 0).toFixed(1)} km`;
  document.getElementById('d-agua').textContent = `${db.aguaHoje} ml`;
  document.getElementById('d-proteina').textContent = `${db.refeicoes.reduce((a, r) => a + r.prot, 0)} g`;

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
          borderColor: '#10b981',
          backgroundColor: 'rgba(16,185,129,0.15)',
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
