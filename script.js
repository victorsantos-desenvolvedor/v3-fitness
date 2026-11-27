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
    abaVisaoDiagnosticoIA = isGestor ? 'treinador' : 'aluno';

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
  chatHistoricoIA = [];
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
    avaliacoes: db.avaliacoes,
    diagnosticoIA: db.diagnosticoIA || null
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
  chatHistoricoIA = [];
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
  if (!termo.trim()) { box.style.display = 'none'; return; }
  const q = termo.toLowerCase();
  const res = [];
  db.treinos.forEach(t => { if (t.exercicio.toLowerCase().includes(q)) res.push({ txt: `🏋️ ${t.exercicio}`, aba: 'treinos' }); });
  db.refeicoes.forEach(r => { if (r.alimento.toLowerCase().includes(q)) res.push({ txt: `🥗 ${r.alimento}`, aba: 'alimentacao' }); });
  box.style.display = 'block';
  box.innerHTML = res.length
    ? res.map(r => `<div class="search-item" onclick="document.getElementById('search-results').style.display='none'; document.querySelector('[onclick*=\\'${r.aba}\\']').click();">${r.txt}</div>`).join('')
    : '<div class="search-item text-muted">Nada encontrado</div>';
}

function ganharXP(pts) { db.xp = (db.xp || 0) + pts; salvarDB(); }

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
function iniciarCronometro() { if (!timerInterval) timerInterval = setInterval(() => { segundosTreino++; atualizarDisplayTimer(); }, 1000); }
function pausarCronometro() { clearInterval(timerInterval); timerInterval = null; }
function zerarCronometro() {
  pausarCronometro();
  if (segundosTreino > 5) { ganharXP(40); alert(`Sessão concluída (${document.getElementById('timer-display').textContent})! +40 XP`); }
  segundosTreino = 0; atualizarDisplayTimer(); atualizarTudo();
}

// ================= TREINOS, CORRIDA, ALIMENTAÇÃO =================
function adicionarExercicio() {
  const divisao = document.getElementById('t-divisao').value;
  const exercicio = document.getElementById('t-exercicio').value.trim();
  const series = Number(document.getElementById('t-series').value);
  const reps = Number(document.getElementById('t-reps').value);
  const carga = Number(document.getElementById('t-carga').value) || 0;
  const file = document.getElementById('t-foto').files[0];
  if (!exercicio || !series || !reps) return alert('Preencha exercício, séries e repetições.');

  comprimirImagem(file, (foto) => {
    db.treinos.push({ divisao, exercicio, series, reps, carga, foto });
    salvarDB();
    document.getElementById('t-exercicio').value = '';
    document.getElementById('t-foto').value = '';
    renderizarTreinos();
  });
}

function concluirExercicio(idx) {
  const t = db.treinos[idx];
  const rpe = prompt(`Esforço percebido para ${t.exercicio} (RPE 1 a 10):`, '8');
  if (rpe === null) return;
  db.historicoTreinos.unshift({
    data: new Date().toISOString().split('T')[0], divisao: t.divisao, exercicio: t.exercicio,
    detalhe: `${t.series}x${t.reps} (${t.carga}kg)`, volume: t.series * t.reps * (t.carga || 1), rpe: Number(rpe) || 8
  });
  ganharXP(50); atualizarTudo();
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
  const min = Math.floor(m), sec = Math.round((m - min) * 60);
  return `${min}:${sec < 10 ? '0' : ''}${sec} /km`;
}

function registrarCorrida() {
  const tipo = document.getElementById('c-tipo').value;
  const distancia = Number(document.getElementById('c-distancia').value);
  const tempo = Number(document.getElementById('c-tempo').value);
  const fc = Number(document.getElementById('c-fc').value) || '-';
  const file = document.getElementById('c-foto').files[0];
  if (!distancia || !tempo) return alert('Informe distância e tempo.');

  comprimirImagem(file, (foto) => {
    db.corridas.push({ data: new Date().toISOString().split('T')[0], tipo, distancia, tempo, fc, foto });
    ganharXP(60);
    document.getElementById('c-foto').value = '';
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
      data: { labels: db.corridas.map(c => c.data), datasets: [{ data: db.corridas.map(c => c.distancia), backgroundColor: '#10b981', borderRadius: 6 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } } }
    });
  }
}

function adicionarAgua(ml) { db.aguaHoje += ml; ganharXP(5); atualizarTudo(); }
function registrarRefeicao() {
  const refeicao = document.getElementById('a-refeicao').value;
  const alimento = document.getElementById('a-alimento').value.trim();
  const kcal = Number(document.getElementById('a-kcal').value) || 0;
  const prot = Number(document.getElementById('a-prot').value) || 0;
  const carb = Number(document.getElementById('a-carb').value) || 0;
  const file = document.getElementById('a-foto').files[0];
  if (!alimento) return alert('Descreva a refeição.');

  comprimirImagem(file, (foto) => {
    db.refeicoes.push({ refeicao, alimento, kcal, prot, carb, foto });
    ganharXP(15);
    document.getElementById('a-alimento').value = '';
    document.getElementById('a-foto').value = '';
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
    const extrair = (rgx) => { const m = texto.match(rgx); return m ? parseFloat(m[1].replace(',', '.')) : null; };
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
      trainer_id: currentProfile?.role !== 'student' ? currentProfile?.id : null,
      weight: peso,
      body_fat: bf,
      notes: `Cintura: ${cintura}cm | Quadril: ${quadril}cm | Braço: ${braco}cm`,
      recorded_at: data
    });
  }

  fotosTempAvaliacao = {};
  ['frente', 'dir', 'esq', 'costas'].forEach(a => {
    document.getElementById('prev-' + a).style.display = 'none';
    document.getElementById('lbl-' + a).style.display = 'block';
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
