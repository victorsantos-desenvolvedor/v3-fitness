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

    // Remove automaticamente eventual avaliação fictícia antiga (bf: 20, cintura: 88, quadril: 102, braco: 36)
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
    // Aluno comum carrega estritamente apenas o próprio perfil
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
  if (!confirm(`Tem certeza que deseja zerar todas as avaliações, treinos, corridas e refeições de "${nomeAluno}"?`)) return;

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
    ganharXP(30);
    atualizarTudo();
  });
}

function renderizarGaleria() {
  document.getElementById('galeria-grid').innerHTML = db.galeria.length === 0
    ? '<div class="card text-muted">Nenhuma foto na galeria ainda. Anexe acima!</div>'
    : db.galeria.map((g, i) => `
      <div class="card">
        <img src="${g.foto}" class="galeria-img">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div><strong>${g.angulo}</strong> • <small class="text-muted">${g.data} (${g.peso} kg)</small></div>
          <button class="btn-danger-sm" onclick="db.galeria.splice(${i},1); salvarDB(); renderizarGaleria();">✕</button>
        </div>
      </div>
    `).join('');
}

// ================= BUSCA GLOBAL & XP =================
function executarBuscaGlobal(termo) {
  const box = document.getElementById('search-results');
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
  document.querySelectorAll('.aba').forEach(a => a.classList.remove('ativa'));
  document.querySelectorAll('.menu-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('aba-' + nomeAba).classList.add('ativa');
  if (botao) botao.classList.add('active');
  document.getElementById('titulo-pagina').textContent = botao ? botao.textContent.replace(/^[^\w]+/, '') : nomeAba;
  fecharMenuMobile();
  atualizarTudo();
}

// ================= CRONÔMETRO =================
function atualizarDisplayTimer() {
  const h = String(Math.floor(segundosTreino / 3600)).padStart(2, '0');
  const m = String(Math.floor((segundosTreino % 3600) / 60)).padStart(2, '0');
  const s = String(segundosTreino % 60).padStart(2, '0');
  document.getElementById('timer-display').textContent = `${h}:${m}:${s}`;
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
  const filtro = document.getElementById('filtro-divisao').value;
  document.getElementById('lista-treinos').innerHTML = db.treinos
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

  document.getElementById('historico-treinos').innerHTML = db.historicoTreinos.length
    ? db.historicoTreinos.map(h => `
      <tr><td>${h.data}</td><td>${h.divisao}</td><td>${h.exercicio}</td><td>${h.detalhe}</td><td><strong>${h.volume} kg</strong></td><td>RPE ${h.rpe}/10</td></tr>
    `).join('')
    : '<tr><td colspan="6" style="text-align:center; color:#71717a;">Nenhuma sessão registrada ainda.</td></tr>';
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

  db.avaliacoes.push({ data, peso, bf, cintura, quadril, braco, fotos: { ...fotosTempAvaliacao } });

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
  alert('Avaliação salva na nuvem!');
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
      '<h4>Diagnóstico Comparativo</h4><p class="text-muted">Adicione avaliações físicas na aba Avaliação & PDF para comparar a evolução.</p>';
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

  document.getElementById('historico-avaliacoes').innerHTML = [...db.avaliacoes].reverse().map(av => `
    <tr>
      <td>${av.data}</td>
      <td>${av.peso.toFixed(1)} kg</td>
      <td>${av.bf ? av.bf.toFixed(1) + '%' : '--'}</td>
      <td>${av.bf ? (av.peso * (1 - av.bf / 100)).toFixed(1) + ' kg' : '--'}</td>
      <td>${altM > 0 ? (av.peso / (altM * altM)).toFixed(1) : '--'}</td>
      <td>${av.cintura ? av.cintura + ' cm' : '--'}</td>
      <td>${av.cintura && av.quadril ? (av.cintura / av.quadril).toFixed(2) : '--'}</td>
      <td>${av.fotos ? Object.keys(av.fotos).length : 0} foto(s)</td>
    </tr>
  `).join('');

  const sel1 = document.getElementById('comp-av1'), sel2 = document.getElementById('comp-av2');
  if (sel1 && sel2) {
    const opts = db.avaliacoes.map((a, i) => `<option value="${i}">${a.data} (${a.peso}kg${a.bf ? ' / ' + a.bf + '%' : ''})</option>`).join('');
    sel1.innerHTML = opts; sel2.innerHTML = opts;
    sel1.value = 0; sel2.value = db.avaliacoes.length - 1;
    gerarComparativo();
  }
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

  document.getElementById('resultado-comparativo').innerHTML = `
    <div class="card"><span class="card-label">Peso</span><h3 class="card-valor">${diffP > 0 ? '+' : ''}${diffP} kg</h3></div>
    <div class="card"><span class="card-label">% Gordura</span><h3 class="card-valor">${diffBf > 0 ? '+' : ''}${diffBf}%</h3></div>
    <div class="card"><span class="card-label">Massa Magra</span><h3 class="card-valor">${diffMm > 0 ? '+' : ''}${diffMm} kg</h3></div>
    <div class="card"><span class="card-label">Cintura</span><h3 class="card-valor">${diffC > 0 ? '+' : ''}${diffC} cm</h3></div>
  `;

  const f1 = av1.fotos?.frente, f2 = av2.fotos?.frente;
  document.getElementById('comparativo-fotos-box').innerHTML = (f1 || f2) ? `
    <div class="card"><h4>Antes (${av1.data})</h4>${f1 ? `<img src="${f1}" class="galeria-img">` : '<p class="text-muted">Sem foto frontal</p>'}</div>
    <div class="card"><h4>Depois (${av2.data})</h4>${f2 ? `<img src="${f2}" class="galeria-img">` : '<p class="text-muted">Sem foto frontal</p>'}</div>
  ` : '';

  document.getElementById('analise-automatica-comp').innerHTML = `
    <h4>Diagnóstico Comparativo</h4>
    <p class="text-muted">Período de <strong>${av1.data}</strong> a <strong>${av2.data}</strong>: variação de <strong>${diffP} kg</strong> no peso e <strong>${diffMm} kg</strong> em massa magra.</p>
  `;
}

// ================= ANALÍTICO & ASSISTENTE IA =================
function renderizarAnalitico() {
  const isLight = document.body.classList.contains('light-theme');
  const tickColor = isLight ? '#475569' : '#a1a1aa';

  const ctx1 = document.getElementById('chartAnaliticoBF');
  if (ctx1) {
    if (chartAnBF) chartAnBF.destroy();
    chartAnBF = new Chart(ctx1, {
      type: 'line',
      data: { labels: db.avaliacoes.map(a => a.data), datasets: [{ label: '% Gordura', data: db.avaliacoes.map(a => a.bf), borderColor: '#10b981', tension: 0.3 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } } }
    });
  }
  const ctx2 = document.getElementById('chartAnaliticoVol');
  if (ctx2) {
    if (chartAnVol) chartAnVol.destroy();
    const hist = [...db.historicoTreinos].reverse();
    chartAnVol = new Chart(ctx2, {
      type: 'bar',
      data: { labels: hist.map(h => h.data), datasets: [{ label: 'Volume (kg)', data: hist.map(h => h.volume), backgroundColor: '#10b981', borderRadius: 5 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } } }
    });
  }
}

function gerarAnaliseIA() {
  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const u = temAv ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const protHoje = db.refeicoes.reduce((a, r) => a + r.prot, 0);
  const totalKm = db.corridas.reduce((a, c) => a + c.distancia, 0).toFixed(1);
  const compTxt = u
    ? `Peso em <strong>${u.peso} kg</strong>${u.bf ? ` com <strong>${u.bf}%</strong> de gordura corporal` : ''}.`
    : 'Nenhuma avaliação física registrada ainda.';

  document.getElementById('ia-relatorio-automatico').innerHTML = `
• <strong>Composição Atual:</strong> ${compTxt}<br>
• <strong>Aderência Nutricional:</strong> Consumiu <strong>${protHoje}g</strong> de proteína hoje (meta: ${db.perfil.metaProt || 150}g) e <strong>${db.aguaHoje}ml</strong> de água.<br>
• <strong>Volume de Treino:</strong> ${db.historicoTreinos.length} sessões de força concluídas e ${totalKm} km acumulados na corrida.
  `;
}

function perguntarIA(tema) {
  const box = document.getElementById('ia-resposta-chat');
  const temAv = db.avaliacoes && db.avaliacoes.length > 0;
  const u = temAv ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const protHoje = db.refeicoes.reduce((a, r) => a + r.prot, 0);

  if (tema === 'overtraining') {
    const rpeMedio = db.historicoTreinos.length ? (db.historicoTreinos.reduce((a, h) => a + h.rpe, 0) / db.historicoTreinos.length).toFixed(1) : 0;
    box.innerHTML = `<strong>Análise de Fadiga:</strong> Seu RPE médio registrado é <strong>${rpeMedio}/10</strong>. ${rpeMedio > 8.5 ? 'Atenção: intensidade muito alta! Considere um dia regenerativo.' : 'Nível de esforço equilibrado e seguro para progressão de carga.'}`;
  } else if (tema === 'macros') {
    if (!u) {
      box.innerHTML = '<strong>Análise Proteica:</strong> Registre primeiro seu peso na aba <strong>Avaliação & PDF</strong> para calcular a meta diária exata de proteínas.';
      return;
    }
    const ideal = Math.round(u.peso * 1.8);
    box.innerHTML = `<strong>Análise Proteica:</strong> Para o seu peso atual (${u.peso} kg), a ingestão ideal gira em torno de <strong>${ideal}g/dia</strong>. Hoje você já atingiu <strong>${protHoje}g</strong>.`;
  } else {
    if (!u || !db.perfil.metaPeso) {
      box.innerHTML = '<strong>Projeção de Meta:</strong> Preencha sua <strong>Meta de Peso</strong> no Perfil e registre seu peso atual na aba <strong>Avaliação & PDF</strong> para projetar o prazo.';
      return;
    }
    const falta = (u.peso - Number(db.perfil.metaPeso)).toFixed(1);
    box.innerHTML = `<strong>Projeção de Meta:</strong> Faltam <strong>${falta} kg</strong> para sua meta de ${db.perfil.metaPeso} kg. Mantendo um ritmo saudável de 0,5 kg por semana, você atingirá o objetivo em aproximadamente <strong>${Math.max(1, Math.round(Math.abs(falta) / 0.5))} semanas</strong>.`;
  }
}

// ================= CALENDÁRIO, GAMIFICAÇÃO, RELATÓRIO & PERFIL =================
function adicionarEventoCalendario() {
  const data = document.getElementById('cal-data').value;
  const tipo = document.getElementById('cal-tipo').value;
  const titulo = document.getElementById('cal-titulo').value.trim();
  if (!data || !titulo) return alert('Informe data e atividade.');
  db.calendario.push({ data, tipo, titulo, concluido: false });
  salvarDB(); document.getElementById('cal-titulo').value = ''; renderizarCalendario();
}

function renderizarCalendario() {
  document.getElementById('lista-calendario').innerHTML = db.calendario.length
    ? db.calendario.map((ev, i) => `
      <tr>
        <td>${ev.data}</td><td>${ev.tipo}</td>
        <td style="${ev.concluido ? 'text-decoration:line-through; color:#71717a;' : ''}">${ev.titulo}</td>
        <td>${ev.concluido ? '✅ Concluído' : '⏳ Planejado'}</td>
        <td><button class="btn-outline" onclick="db.calendario[${i}].concluido=!db.calendario[${i}].concluido; salvarDB(); renderizarCalendario();">Alternar</button></td>
      </tr>
    `).join('')
    : '<tr><td colspan="5" style="text-align:center; color:#71717a;">Nenhuma atividade agendada.</td></tr>';
}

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
  const u = db.avaliacoes && db.avaliacoes.length ? db.avaliacoes[db.avaliacoes.length - 1] : null;
  const mMagra = u && u.bf ? (u.peso * (1 - u.bf / 100)).toFixed(1) + ' kg' : '--';
  document.getElementById('folha-impressao').innerHTML = `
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
        datasets: [{ label: 'Peso (kg)', data: db.avaliacoes.map(a => a.peso), borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.15)', fill: true, tension: 0.35 }]
      },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: tickColor } }, y: { ticks: { color: tickColor } } } }
    });
  }

  const ctxComp = document.getElementById('graficoComposicao');
  if (ctxComp) {
    if (chartComp) chartComp.destroy();
    chartComp = new Chart(ctxComp, {
      type: 'doughnut',
      data: {
        labels: ['Massa Magra (kg)', 'Massa Gorda (kg)'],
        datasets: [{ data: [Number(mMagra.toFixed(1)), Number(mGorda.toFixed(1))], backgroundColor: ['#10b981', fatSliceColor], borderWidth: 0 }]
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
