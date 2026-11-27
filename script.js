if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

function criarAlunoBase(nome, email, peso, metaPeso) {
  return {
    xp: 220,
    perfil: {
      nome, email, telefone: '', foto: '', sexo: 'masculino', idade: 26, altura: 176,
      metaPeso, metaAgua: 2500, metaProt: 160, metaCal: 2300,
      eventoNome: 'Projeto Evolução 360', eventoData: '2026-12-31',
      objetivos: 'Recomposição corporal e performance', lesoes: '', restricoes: '', rotina: '5x semana'
    },
    avaliacoes: [
      { data: '2026-10-15', peso: peso + 3.4, bf: 23.5, cintura: 94, quadril: 106, braco: 37.5, fotos: {} },
      { data: '2026-11-26', peso, bf: 20.8, cintura: 90, quadril: 104, braco: 38.5, fotos: {} }
    ],
    galeria: [],
    treinos: [
      { divisao: 'Treino A - Peito e Tríceps', exercicio: 'Supino Reto Barra', series: 4, reps: 10, carga: 40, foto: '' },
      { divisao: 'Treino B - Costas e Bíceps', exercicio: 'Puxada Alta Frente', series: 4, reps: 12, carga: 55, foto: '' },
      { divisao: 'Treino C - Pernas e Ombros', exercicio: 'Agachamento Livre', series: 4, reps: 10, carga: 70, foto: '' }
    ],
    historicoTreinos: [
      { data: '2026-11-25', divisao: 'Treino A - Peito e Tríceps', exercicio: 'Supino Reto Barra', detalhe: '4x10 (40kg)', volume: 1600, rpe: 8 }
    ],
    corridas: [
      { data: '2026-11-20', tipo: 'Fácil', distancia: 5.2, tempo: 31, fc: 155, foto: '' },
      { data: '2026-11-25', tipo: 'Regenerativa', distancia: 4.3, tempo: 47, fc: 140, foto: '' }
    ],
    refeicoes: [
      { refeicao: 'Café da Manhã', alimento: '4 Ovos Mexidos + Pão Integral', kcal: 420, prot: 28, carb: 32, foto: '' },
      { refeicao: 'Almoço', alimento: '180g Peito de Frango + 150g Arroz', kcal: 560, prot: 54, carb: 58, foto: '' }
    ],
    aguaHoje: 1250,
    calendario: [
      { data: '2026-11-27', tipo: 'Treino', titulo: 'Treino B - Costas e Bíceps', concluido: false }
    ]
  };
}

let multiDB = JSON.parse(localStorage.getItem('v3_enterprise_db')) || {
  activeIndex: 0,
  alunos: [
    criarAlunoBase('Victor Silva', 'victor@v3fitness.com', 94.2, 82.0),
    criarAlunoBase('Aluno Exemplo 2', 'aluno2@v3fitness.com', 76.5, 72.0)
  ]
};

let db = multiDB.alunos[multiDB.activeIndex];
let fotosTempAvaliacao = {};
let chartPeso = null, chartComp = null, chartCorrida = null, chartAnBF = null, chartAnVol = null;
let timerInterval = null, segundosTreino = 0;

function salvarDB() {
  multiDB.alunos[multiDB.activeIndex] = db;
  try {
    localStorage.setItem('v3_enterprise_db', JSON.stringify(multiDB));
  } catch (e) {
    alert('Armazenamento local próximo do limite. Exporte um backup em Perfil!');
  }
}

// ================= AUTENTICAÇÃO & MULTI-ALUNO =================
function verificarSessao() {
  const logado = localStorage.getItem('v3_session_active');
  if (logado === 'true') {
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app-screen').style.display = 'flex';
    atualizarSeletorAlunos();
    carregarFormularioPerfil();
    atualizarTudo();
  } else {
    document.getElementById('auth-screen').style.display = 'flex';
    document.getElementById('app-screen').style.display = 'none';
  }
}

function alternarAuth(modo) {
  document.getElementById('tab-login').classList.toggle('active', modo === 'login');
  document.getElementById('tab-register').classList.toggle('active', modo === 'register');
  document.getElementById('form-login').style.display = modo === 'login' ? 'block' : 'none';
  document.getElementById('form-register').style.display = modo === 'register' ? 'block' : 'none';
}

function fazerLogin(e) {
  e.preventDefault();
  localStorage.setItem('v3_session_active', 'true');
  verificarSessao();
}

function fazerCadastro(e) {
  e.preventDefault();
  const nome = document.getElementById('reg-nome').value;
  const email = document.getElementById('reg-email').value;
  multiDB.alunos.push(criarAlunoBase(nome, email, 80.0, 75.0));
  multiDB.activeIndex = multiDB.alunos.length - 1;
  db = multiDB.alunos[multiDB.activeIndex];
  salvarDB();
  localStorage.setItem('v3_session_active', 'true');
  verificarSessao();
}

function entrarDemo() { localStorage.setItem('v3_session_active', 'true'); verificarSessao(); }
function sairConta() { localStorage.removeItem('v3_session_active'); verificarSessao(); }

function atualizarSeletorAlunos() {
  const sel = document.getElementById('active-student-select');
  sel.innerHTML = multiDB.alunos.map((a, idx) => `<option value="${idx}">${a.perfil.nome}</option>`).join('');
  sel.value = multiDB.activeIndex;
}

function trocarAlunoAtivo(idx) {
  multiDB.activeIndex = Number(idx);
  db = multiDB.alunos[multiDB.activeIndex];
  salvarDB();
  carregarFormularioPerfil();
  atualizarTudo();
}

function cadastrarNovoAluno() {
  const nome = document.getElementById('novo-aluno-nome').value.trim();
  const email = document.getElementById('novo-aluno-email').value.trim();
  const peso = Number(document.getElementById('novo-aluno-peso').value) || 80;
  const meta = Number(document.getElementById('novo-aluno-meta').value) || 75;
  if (!nome) return alert('Informe o nome do aluno.');

  multiDB.alunos.push(criarAlunoBase(nome, email || 'aluno@v3fitness.com', peso, meta));
  salvarDB();
  atualizarSeletorAlunos();
  renderizarAlunos();
  document.getElementById('novo-aluno-nome').value = '';
  alert(`Aluno ${nome} cadastrado! Você pode alternar para o painel dele no seletor superior esquerdo.`);
}

function renderizarAlunos() {
  document.getElementById('tabela-alunos').innerHTML = multiDB.alunos.map((a, idx) => {
    const ult = a.avaliacoes[a.avaliacoes.length - 1];
    return `
      <tr>
        <td><strong>${a.perfil.nome}</strong></td>
        <td>${a.perfil.email}</td>
        <td>${ult.peso} kg</td>
        <td>${a.perfil.metaPeso} kg</td>
        <td>${a.historicoTreinos.length}</td>
        <td>${a.xp} XP</td>
        <td><button class="btn-outline" onclick="trocarAlunoAtivo(${idx}); document.querySelector('[onclick*=\\'dashboard\\']').click();">Abrir Painel</button></td>
      </tr>
    `;
  }).join('');
}

// ================= COMPRESSÃO DE IMAGENS (FOTOS EM TODAS AS ABAS) =================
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
  comprimirImagem(e.target.files[0], (b64) => { if (b64) { db.perfil.foto = b64; salvarDB(); atualizarTudo(); } });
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
    ganharXP(30); atualizarTudo();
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
    `).join('');

  document.getElementById('historico-treinos').innerHTML = db.historicoTreinos.map(h => `
    <tr><td>${h.data}</td><td>${h.divisao}</td><td>${h.exercicio}</td><td>${h.detalhe}</td><td><strong>${h.volume} kg</strong></td><td>RPE ${h.rpe}/10</td></tr>
  `).join('');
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
  document.getElementById('historico-corridas').innerHTML = [...db.corridas].reverse().map(c => `
    <tr>
      <td>${c.data}</td><td>${c.tipo}</td><td>${c.distancia.toFixed(1)} km</td><td>${c.tempo} min</td>
      <td><strong>${formatarPace(c.tempo / c.distancia)}</strong></td><td>${c.fc} bpm</td>
      <td>${c.foto ? `<img src="${c.foto}" class="thumb-mini">` : '-'}</td>
    </tr>
  `).join('');

  const ctx = document.getElementById('graficoCorrida');
  if (ctx) {
    if (chartCorrida) chartCorrida.destroy();
    chartCorrida = new Chart(ctx, {
      type: 'bar',
      data: { labels: db.corridas.map(c => c.data), datasets: [{ data: db.corridas.map(c => c.distancia), backgroundColor: '#10b981', borderRadius: 6 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#a1a1aa' } }, y: { ticks: { color: '#a1a1aa' } } } }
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
  document.getElementById('a-calorias').textContent = `${kcal} / ${db.perfil.metaCal} kcal`;
  document.getElementById('a-proteina').textContent = `${prot} / ${db.perfil.metaProt} g`;
  document.getElementById('a-carbo').textContent = `${carb} g`;
  document.getElementById('a-agua').textContent = `${db.aguaHoje} / ${db.perfil.metaAgua} ml`;
  document.getElementById('bar-cal').style.width = Math.min(100, (kcal / db.perfil.metaCal) * 100) + '%';
  document.getElementById('bar-prot').style.width = Math.min(100, (prot / db.perfil.metaProt) * 100) + '%';
  document.getElementById('bar-agua').style.width = Math.min(100, (db.aguaHoje / db.perfil.metaAgua) * 100) + '%';
  document.getElementById('lista-refeicoes').innerHTML = db.refeicoes.map((r, i) => `
    <tr>
      <td>${r.foto ? `<img src="${r.foto}" class="thumb-mini">` : '🍽️'}</td>
      <td>${r.refeicao}</td><td>${r.alimento}</td><td>${r.kcal} kcal</td><td>${r.prot} g</td><td>${r.carb} g</td>
      <td><button class="btn-danger-sm" onclick="db.refeicoes.splice(${i},1); salvarDB(); atualizarTudo();">✕</button></td>
    </tr>
  `).join('');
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

function registrarAvaliacao() {
  const data = document.getElementById('e-data').value || new Date().toISOString().split('T')[0];
  const peso = Number(document.getElementById('e-peso').value);
  const bf = Number(document.getElementById('e-bf').value);
  const cintura = Number(document.getElementById('e-cintura').value);
  const quadril = Number(document.getElementById('e-quadril').value);
  const braco = Number(document.getElementById('e-braco').value) || 0;
  if (!peso || !bf || !cintura || !quadril) return alert('Preencha Peso, % Gordura, Cintura e Quadril.');

  db.avaliacoes.push({ data, peso, bf, cintura, quadril, braco, fotos: { ...fotosTempAvaliacao } });
  fotosTempAvaliacao = {};
  ['frente', 'dir', 'esq', 'costas'].forEach(a => {
    document.getElementById('prev-' + a).style.display = 'none';
    document.getElementById('lbl-' + a).style.display = 'block';
  });
  ganharXP(100); atualizarTudo(); alert('Avaliação e fotos salvas!');
}

function renderizarAvaliacoes() {
  const altM = db.perfil.altura / 100;
  const u = db.avaliacoes[db.avaliacoes.length - 1];
  const tmb = db.perfil.sexo === 'masculino'
    ? (10 * u.peso) + (6.25 * db.perfil.altura) - (5 * db.perfil.idade) + 5
    : (10 * u.peso) + (6.25 * db.perfil.altura) - (5 * db.perfil.idade) - 161;
  const imc = u.peso / (altM * altM);

  document.getElementById('calc-tmb').textContent = `${Math.round(tmb)} kcal`;
  document.getElementById('calc-gasto').textContent = `${Math.round(tmb * 1.55)} kcal`;
  document.getElementById('calc-imc-status').textContent = `${imc.toFixed(1)} (${imc < 25 ? 'Normal' : 'Sobrepeso'})`;

  document.getElementById('historico-avaliacoes').innerHTML = [...db.avaliacoes].reverse().map(av => `
    <tr>
      <td>${av.data}</td><td>${av.peso.toFixed(1)} kg</td><td>${av.bf.toFixed(1)}%</td>
      <td>${(av.peso * (1 - av.bf / 100)).toFixed(1)} kg</td><td>${(av.peso / (altM * altM)).toFixed(1)}</td>
      <td>${av.cintura} cm</td><td>${(av.cintura / av.quadril).toFixed(2)}</td>
      <td>${av.fotos ? Object.keys(av.fotos).length : 0} foto(s)</td>
    </tr>
  `).join('');

  const sel1 = document.getElementById('comp-av1'), sel2 = document.getElementById('comp-av2');
  if (sel1 && sel2) {
    const opts = db.avaliacoes.map((a, i) => `<option value="${i}">${a.data} (${a.peso}kg / ${a.bf}%)</option>`).join('');
    sel1.innerHTML = opts; sel2.innerHTML = opts;
    sel1.value = 0; sel2.value = db.avaliacoes.length - 1;
    gerarComparativo();
  }
}

function gerarComparativo() {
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
  const ctx1 = document.getElementById('chartAnaliticoBF');
  if (ctx1) {
    if (chartAnBF) chartAnBF.destroy();
    chartAnBF = new Chart(ctx1, {
      type: 'line',
      data: { labels: db.avaliacoes.map(a => a.data), datasets: [{ label: '% Gordura', data: db.avaliacoes.map(a => a.bf), borderColor: '#10b981', tension: 0.3 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#a1a1aa' } }, y: { ticks: { color: '#a1a1aa' } } } }
    });
  }
  const ctx2 = document.getElementById('chartAnaliticoVol');
  if (ctx2) {
    if (chartAnVol) chartAnVol.destroy();
    const hist = [...db.historicoTreinos].reverse();
    chartAnVol = new Chart(ctx2, {
      type: 'bar',
      data: { labels: hist.map(h => h.data), datasets: [{ label: 'Volume (kg)', data: hist.map(h => h.volume), backgroundColor: '#10b981', borderRadius: 5 }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#a1a1aa' } }, y: { ticks: { color: '#a1a1aa' } } } }
    });
  }
}

function gerarAnaliseIA() {
  const u = db.avaliacoes[db.avaliacoes.length - 1];
  const protHoje = db.refeicoes.reduce((a, r) => a + r.prot, 0);
  const totalKm = db.corridas.reduce((a, c) => a + c.distancia, 0).toFixed(1);
  document.getElementById('ia-relatorio-automatico').innerHTML = `
    • <strong>Composição Atual:</strong> Peso em <strong>${u.peso} kg</strong> com <strong>${u.bf}%</strong> de gordura corporal.<br>
    • <strong>Aderência Nutricional:</strong> Você consumiu <strong>${protHoje}g</strong> de proteína hoje (meta: ${db.perfil.metaProt}g) e <strong>${db.aguaHoje}ml</strong> de água.<br>
    • <strong>Volume de Treino:</strong> ${db.historicoTreinos.length} sessões de força concluídas e ${totalKm} km acumulados na corrida.
  `;
}

function perguntarIA(tema) {
  const box = document.getElementById('ia-resposta-chat');
  const u = db.avaliacoes[db.avaliacoes.length - 1];
  const protHoje = db.refeicoes.reduce((a, r) => a + r.prot, 0);
  if (tema === 'overtraining') {
    const rpeMedio = db.historicoTreinos.length ? (db.historicoTreinos.reduce((a, h) => a + h.rpe, 0) / db.historicoTreinos.length).toFixed(1) : 0;
    box.innerHTML = `<strong>Análise de Fadiga:</strong> Seu RPE médio registrado é <strong>${rpeMedio}/10</strong>. ${rpeMedio > 8.5 ? 'Atenção: intensidade muito alta! Considere um dia regenerativo.' : 'Nível de esforço equilibrado e seguro para progressão de carga.'}`;
  } else if (tema === 'macros') {
    const ideal = Math.round(u.peso * 1.8);
    box.innerHTML = `<strong>Análise Proteica:</strong> Para o seu peso atual (${u.peso} kg), a ingestão ideal gira em torno de <strong>${ideal}g/dia</strong>. Hoje você já atingiu <strong>${protHoje}g</strong>.`;
  } else {
    const falta = (u.peso - db.perfil.metaPeso).toFixed(1);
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
  document.getElementById('lista-calendario').innerHTML = db.calendario.map((ev, i) => `
    <tr>
      <td>${ev.data}</td><td>${ev.tipo}</td>
      <td style="${ev.concluido ? 'text-decoration:line-through; color:#71717a;' : ''}">${ev.titulo}</td>
      <td>${ev.concluido ? '✅ Concluído' : '⏳ Planejado'}</td>
      <td><button class="btn-outline" onclick="db.calendario[${i}].concluido=!db.calendario[${i}].concluido; salvarDB(); renderizarCalendario();">Alternar</button></td>
    </tr>
  `).join('');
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
    { nome: 'Hidratação 100%', desc: 'Bateu a meta de água', ok: db.aguaHoje >= db.perfil.metaAgua },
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
  const u = db.avaliacoes[db.avaliacoes.length - 1];
  const mMagra = (u.peso * (1 - u.bf / 100)).toFixed(1);
  document.getElementById('folha-impressao').innerHTML = `
    <h2>V3 FITNESS — RELATÓRIO OFICIAL DE ACOMPANHAMENTO</h2>
    <p><strong>Atleta:</strong> ${db.perfil.nome} | <strong>Altura:</strong> ${db.perfil.altura} cm | <strong>Objetivo:</strong> ${db.perfil.objetivos || '-'}</p>
    <table><tr><th>Peso</th><th>% Gordura</th><th>Massa Magra</th><th>Cintura</th><th>XP Acumulado</th></tr>
    <tr><td>${u.peso} kg</td><td>${u.bf}%</td><td>${mMagra} kg</td><td>${u.cintura} cm</td><td>${db.xp} XP</td></tr></table>
  `;
}

function carregarFormularioPerfil() {
  const p = db.perfil;
  document.getElementById('p-nome').value = p.nome;
  document.getElementById('p-sexo').value = p.sexo;
  document.getElementById('p-idade').value = p.idade;
  document.getElementById('p-telefone').value = p.telefone || '';
  document.getElementById('p-altura').value = p.altura;
  document.getElementById('p-meta-peso').value = p.metaPeso;
  document.getElementById('p-meta-agua').value = p.metaAgua;
  document.getElementById('p-meta-prot').value = p.metaProt;
  document.getElementById('p-meta-cal').value = p.metaCal;
  document.getElementById('p-evento-nome').value = p.eventoNome;
  document.getElementById('p-evento-data').value = p.eventoData;
  document.getElementById('p-objetivos').value = p.objetivos || '';
  document.getElementById('p-lesoes').value = p.lesoes || '';
  document.getElementById('p-restricoes').value = p.restricoes || '';
  document.getElementById('p-rotina').value = p.rotina || '';
}

function salvarPerfil() {
  db.perfil = {
    ...db.perfil,
    nome: document.getElementById('p-nome').value || 'Atleta V3',
    sexo: document.getElementById('p-sexo').value,
    idade: Number(document.getElementById('p-idade').value) || 25,
    telefone: document.getElementById('p-telefone').value,
    altura: Number(document.getElementById('p-altura').value) || 175,
    metaPeso: Number(document.getElementById('p-meta-peso').value) || 75,
    metaAgua: Number(document.getElementById('p-meta-agua').value) || 2500,
    metaProt: Number(document.getElementById('p-meta-prot').value) || 150,
    metaCal: Number(document.getElementById('p-meta-cal').value) || 2200,
    eventoNome: document.getElementById('p-evento-nome').value || 'Meta Principal',
    eventoData: document.getElementById('p-evento-data').value || '2026-12-31',
    objetivos: document.getElementById('p-objetivos').value,
    lesoes: document.getElementById('p-lesoes').value,
    restricoes: document.getElementById('p-restricoes').value,
    rotina: document.getElementById('p-rotina').value
  };
  salvarDB(); atualizarSeletorAlunos(); atualizarTudo(); alert('Perfil atualizado!');
}

function exportarBackup() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(multiDB, null, 2)], { type: 'application/json' }));
  a.download = `v3-fitness-enterprise-backup.json`; a.click();
}
function importarBackup(e) {
  const r = new FileReader();
  r.onload = (ev) => { multiDB = JSON.parse(ev.target.result); localStorage.setItem('v3_enterprise_db', JSON.stringify(multiDB)); location.reload(); };
  r.readAsText(e.target.files[0]);
}

function atualizarDashboard() {
  const u = db.avaliacoes[db.avaliacoes.length - 1];
  const ant = db.avaliacoes.length > 1 ? db.avaliacoes[db.avaliacoes.length - 2] : u;
  const altM = db.perfil.altura / 100;
  const avatarUrl = db.perfil.foto || `https://ui-avatars.com/api/?name=${encodeURIComponent(db.perfil.nome)}&background=10b981&color=fff`;

  document.getElementById('header-avatar').src = avatarUrl;
  document.getElementById('perfil-preview-foto').src = avatarUrl;
  document.getElementById('header-nome-usuario').textContent = db.perfil.nome;

  const alvo = new Date(db.perfil.eventoData + 'T00:00:00');
  document.getElementById('dash-meta-nome').textContent = db.perfil.eventoNome;
  document.getElementById('dash-meta-data').textContent = `Data alvo: ${alvo.toLocaleDateString('pt-BR')}`;
  document.getElementById('dash-dias-restantes').textContent = Math.max(0, Math.ceil((alvo - new Date()) / 86400000));

  const diffP = (u.peso - ant.peso).toFixed(1);
  document.getElementById('d-peso').textContent = `${u.peso.toFixed(1)} kg`;
  document.getElementById('d-diff-peso').textContent = `${diffP > 0 ? '+' : ''}${diffP} kg vs anterior`;
  document.getElementById('d-meta-peso').textContent = `${db.perfil.metaPeso.toFixed(1)} kg`;
  document.getElementById('d-bf').textContent = `${u.bf.toFixed(1)} %`;
  document.getElementById('d-magra').textContent = `${(u.peso * (1 - u.bf / 100)).toFixed(1)} kg`;
  document.getElementById('d-gorda').textContent = `${(u.peso * (u.bf / 100)).toFixed(1)} kg`;
  document.getElementById('d-imc').textContent = (u.peso / (altM * altM)).toFixed(1);
  document.getElementById('d-cintura').textContent = `${u.cintura} cm`;
  document.getElementById('d-rcq').textContent = (u.cintura / u.quadril).toFixed(2);

  document.getElementById('d-treinos').textContent = db.historicoTreinos.length;
  document.getElementById('d-km').textContent = `${db.corridas.reduce((a, c) => a + c.distancia, 0).toFixed(1)} km`;
  document.getElementById('d-agua').textContent = `${db.aguaHoje} / ${db.perfil.metaAgua} ml`;
  document.getElementById('d-proteina').textContent = `${db.refeicoes.reduce((a, r) => a + r.prot, 0)} / ${db.perfil.metaProt} g`;

  const ctx1 = document.getElementById('graficoPeso');
  if (ctx1) {
    if (chartPeso) chartPeso.destroy();
    chartPeso = new Chart(ctx1, {
      type: 'line',
      data: { labels: db.avaliacoes.map(a => a.data), datasets: [{ data: db.avaliacoes.map(a => a.peso), borderColor: '#10b981', backgroundColor: 'rgba(16,185,129,0.1)', tension: 0.3, fill: true }] },
      options: { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#a1a1aa' } }, y: { ticks: { color: '#a1a1aa' } } } }
    });
  }

  const ctx2 = document.getElementById('graficoComposicao');
  if (ctx2) {
    if (chartComp) chartComp.destroy();
    chartComp = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: db.avaliacoes.map(a => a.data),
        datasets: [
          { label: 'Massa Magra', data: db.avaliacoes.map(a => +(a.peso * (1 - a.bf / 100)).toFixed(1)), backgroundColor: '#10b981', borderRadius: 4 },
          { label: 'Massa Gorda', data: db.avaliacoes.map(a => +(a.peso * (a.bf / 100)).toFixed(1)), backgroundColor: '#3f3f46', borderRadius: 4 }
        ]
      },
      options: { plugins: { legend: { labels: { color: '#a1a1aa' } } }, scales: { x: { ticks: { color: '#a1a1aa' } }, y: { ticks: { color: '#a1a1aa' } } } }
    });
  }
}

function atualizarTudo() {
  atualizarDashboard();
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