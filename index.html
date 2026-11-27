<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>V3 Fitness | ERP Fitness Enterprise</title>
  <link rel="stylesheet" href="style.css">
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

  <style>
    /* ================= BOTÃO DE MENU MOBILE & AJUSTES GERAIS ================= */
    .mobile-menu-btn {
      display: none;
      background: #10b981;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 18px;
      font-weight: 700;
      cursor: pointer;
      line-height: 1;
    }

    .topbar-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .mobile-overlay {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.6);
      z-index: 998;
      backdrop-filter: blur(2px);
    }

    .mobile-overlay.active {
      display: block;
    }

    .theme-toggle-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      white-space: nowrap;
    }

    /* ================= VISUALIZADOR 360° & COMPARATIVO DE FOTOS ================= */
    .v360-stage {
      position: relative;
      width: 100%;
      max-width: 420px;
      height: 380px;
      margin: 14px auto;
      border-radius: 14px;
      border: 1px solid #27272a;
      background: radial-gradient(circle at center, rgba(16, 185, 129, 0.08) 0%, rgba(9, 9, 11, 0.9) 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      cursor: grab;
      user-select: none;
      touch-action: pan-y;
    }

    .v360-stage:active {
      cursor: grabbing;
    }

    .v360-stage img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      pointer-events: none;
    }

    .v360-hud-top {
      position: absolute;
      top: 10px;
      left: 10px;
      right: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      z-index: 2;
      pointer-events: none;
    }

    .v360-pill {
      background: rgba(9, 9, 11, 0.78);
      color: #fff;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      border: 1px solid rgba(16, 185, 129, 0.4);
    }

    .v360-ring {
      position: absolute;
      bottom: 10px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(9, 9, 11, 0.78);
      color: #10b981;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      pointer-events: none;
    }

    .comp-pair-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-top: 10px;
    }

    .comp-photo-slot {
      border: 1px dashed #3f3f46;
      border-radius: 10px;
      padding: 8px;
      text-align: center;
      min-height: 210px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      background: rgba(24, 24, 27, 0.4);
    }

    .comp-photo-slot img {
      width: 100%;
      height: 220px;
      object-fit: cover;
      border-radius: 8px;
      margin-top: 6px;
    }

    /* ================= TEMA CLARO (LIGHT MODE) ================= */
    body.light-theme {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }

    body.light-theme .auth-wrapper {
      background: linear-gradient(135deg, #e2e8f0 0%, #f8fafc 100%) !important;
    }

    body.light-theme .auth-card,
    body.light-theme .card,
    body.light-theme .mini-box,
    body.light-theme .folha-relatorio {
      background-color: #ffffff !important;
      border-color: #e2e8f0 !important;
      color: #0f172a !important;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05) !important;
    }

    body.light-theme .v360-stage {
      background: radial-gradient(circle at center, rgba(16, 185, 129, 0.1) 0%, #e2e8f0 100%) !important;
      border-color: #cbd5e1 !important;
    }

    body.light-theme .comp-photo-slot {
      background: #f8fafc !important;
      border-color: #cbd5e1 !important;
    }

    body.light-theme .sidebar {
      background-color: #ffffff !important;
      border-right: 1px solid #e2e8f0 !important;
      color: #0f172a !important;
    }

    body.light-theme .main-content {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }

    body.light-theme .topbar {
      border-bottom-color: #e2e8f0 !important;
    }

    body.light-theme h1,
    body.light-theme h2,
    body.light-theme h3,
    body.light-theme h4,
    body.light-theme .card-valor,
    body.light-theme .countdown-num {
      color: #0f172a !important;
    }

    body.light-theme .text-muted,
    body.light-theme .card-label,
    body.light-theme small {
      color: #64748b !important;
    }

    body.light-theme .student-switcher,
    body.light-theme .xp-sidebar-box,
    body.light-theme .user-pill,
    body.light-theme .search-dropdown,
    body.light-theme .photo-slot,
    body.light-theme .pdf-import-box {
      background-color: #f8fafc !important;
      border-color: #cbd5e1 !important;
      color: #0f172a !important;
    }

    body.light-theme input,
    body.light-theme select,
    body.light-theme textarea {
      background-color: #f8fafc !important;
      border: 1px solid #cbd5e1 !important;
      color: #0f172a !important;
    }

    body.light-theme input::placeholder {
      color: #94a3b8 !important;
    }

    body.light-theme .menu-btn {
      color: #334155 !important;
    }

    body.light-theme .menu-btn:hover {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }

    body.light-theme .menu-btn.active {
      background-color: #10b981 !important;
      color: #ffffff !important;
    }

    body.light-theme .btn-outline {
      background-color: #ffffff !important;
      border: 1px solid #cbd5e1 !important;
      color: #1e293b !important;
    }

    body.light-theme .btn-outline:hover {
      background-color: #f1f5f9 !important;
    }

    body.light-theme .progress-bar {
      background-color: #e2e8f0 !important;
    }

    body.light-theme .tabela th {
      background-color: #f8fafc !important;
      color: #475569 !important;
      border-bottom: 1px solid #cbd5e1 !important;
    }

    body.light-theme .tabela td {
      color: #1e293b !important;
      border-bottom: 1px solid #e2e8f0 !important;
    }

    body.light-theme .search-item:hover {
      background-color: #e2e8f0 !important;
    }

    /* ================= RESPONSIVIDADE MOBILE (CELULARES E TABLETS) ================= */
    @media (max-width: 900px) {
      html, body {
        max-width: 100vw;
        overflow-x: hidden;
      }

      .mobile-menu-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }

      .app-container {
        flex-direction: column !important;
        width: 100% !important;
      }

      .sidebar {
        position: fixed !important;
        top: 0;
        left: 0;
        bottom: 0;
        width: 275px !important;
        max-width: 82vw !important;
        z-index: 999 !important;
        transform: translateX(-105%);
        transition: transform 0.25s ease;
        overflow-y: auto !important;
        height: 100vh !important;
      }

      .sidebar.open {
        transform: translateX(0);
        box-shadow: 10px 0 30px rgba(0, 0, 0, 0.5);
      }

      .main-content {
        width: 100% !important;
        margin-left: 0 !important;
        padding: 14px !important;
      }

      .topbar {
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 12px !important;
        padding-bottom: 14px !important;
      }

      .topbar-actions {
        display: flex !important;
        flex-wrap: wrap !important;
        gap: 8px !important;
        align-items: center !important;
      }

      .topbar-actions .btn-outline,
      .topbar-actions .theme-toggle-btn {
        flex: 1 1 auto;
        font-size: 12.5px !important;
        padding: 7px 10px !important;
      }

      .user-pill {
        width: 100%;
        justify-content: center;
      }

      .cards-grid-4,
      .cards-grid-3 {
        grid-template-columns: repeat(2, 1fr) !important;
        gap: 10px !important;
      }

      .cards-grid-2,
      .form-grid,
      .photos-4-grid {
        grid-template-columns: 1fr !important;
        gap: 12px !important;
      }

      .form-row,
      .card-header-flex,
      .countdown-card,
      .workout-timer-bar,
      .avatar-upload-row,
      .pdf-import-box {
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 10px !important;
      }

      .form-row input,
      .form-row select,
      .form-row button,
      .form-row label,
      .card-header-flex select,
      .card-header-flex a,
      .card-header-flex button {
        width: 100% !important;
        max-width: 100% !important;
      }

      .countdown-box {
        text-align: center;
        width: 100%;
      }

      .tabela {
        display: block !important;
        width: 100% !important;
        overflow-x: auto !important;
        -webkit-overflow-scrolling: touch;
        white-space: nowrap;
      }

      .auth-card {
        width: 92% !important;
        max-width: 420px !important;
        padding: 22px 18px !important;
        margin: 16px auto !important;
      }
    }

    @media (max-width: 480px) {
      .cards-grid-4,
      .cards-grid-3 {
        grid-template-columns: 1fr !important;
      }

      #titulo-pagina {
        font-size: 20px !important;
      }
    }
  </style>
</head>
<body>

  <!-- ================= TELA DE LOGIN PRIVADA ================= -->
  <div id="auth-screen" class="auth-wrapper">
    <div class="auth-card">
      <div style="display:flex; justify-content:flex-end; margin-bottom:8px;">
        <button type="button" id="btn-tema-login" class="btn-outline theme-toggle-btn" style="padding:6px 12px; font-size:12px;" onclick="alternarTema()">☀️ Tema Claro</button>
      </div>

      <div class="auth-logo">
        <div class="logo-icon">V3</div>
        <h2>V3 Fitness</h2>
        <p class="text-muted">Acesso Restrito • Treinadores e Alunos Autorizados</p>
      </div>

      <form id="form-login" onsubmit="fazerLogin(event)">
        <div class="input-group">
          <label>E-mail cadastrado</label>
          <input type="email" id="login-email" placeholder="seu@email.com" required>
        </div>
        <div class="input-group">
          <label>Senha</label>
          <input type="password" id="login-senha" placeholder="••••••••" required>
        </div>
        <button type="submit" id="btn-login-submit" class="btn-emerald w-full">Entrar na Plataforma</button>
        <button type="button" class="btn-outline w-full" style="margin-top:8px;" onclick="recuperarSenha()">Esqueci minha senha</button>
        <div id="auth-feedback" style="margin-top:12px; font-size:13px; text-align:center;"></div>
      </form>
    </div>
  </div>

  <!-- ================= PLATAFORMA PRINCIPAL ================= -->
  <div id="app-screen" class="app-container" style="display:none;">
    <div id="mobile-overlay" class="mobile-overlay" onclick="fecharMenuMobile()"></div>

    <aside id="sidebar" class="sidebar">
      <div>
        <div class="logo">
          <div class="logo-row" style="justify-content:space-between; width:100%;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="logo-icon-sm">V3</div>
              <div>
                <h2>V3 <span>FITNESS</span></h2>
                <small id="sidebar-role-badge">ERP FITNESS • PRO</small>
              </div>
            </div>
            <button type="button" class="mobile-menu-btn" style="padding:6px 10px; font-size:14px;" onclick="fecharMenuMobile()">✕</button>
          </div>
        </div>

        <!-- Seletor de Aluno Ativo (Visível apenas para Admin e Treinadores) -->
        <div id="student-switcher-box" class="student-switcher">
          <label class="card-label" style="font-size:10px; margin-bottom:4px;">ATLETA ATIVO</label>
          <select id="active-student-select" onchange="trocarAlunoAtivo(this.value)"></select>
        </div>

        <!-- Busca Global -->
        <div class="search-box">
          <input type="text" id="global-search" placeholder="🔍 Buscar no sistema..." oninput="executarBuscaGlobal(this.value)">
          <div id="search-results" class="search-dropdown"></div>
        </div>

        <!-- Barra de Nível / XP -->
        <div class="xp-sidebar-box">
          <div class="xp-header">
            <span id="side-nivel">Nível 1</span>
            <span id="side-xp" style="color:#10b981;">0 XP</span>
          </div>
          <div class="progress-bar"><div id="side-xp-bar" class="progress-fill-emerald"></div></div>
        </div>

        <nav class="menu">
          <button class="menu-btn active" onclick="mudarAba('dashboard', this)">📊 Dashboard</button>
          <button class="menu-btn" onclick="mudarAba('perfil', this)">👤 Perfil & Anamnese</button>
          <button class="menu-btn" onclick="mudarAba('avaliacao', this)">📄 Avaliação & PDF</button>
          <button class="menu-btn" onclick="mudarAba('comparativos', this)">⚖️ Comparativos</button>
          <button class="menu-btn" onclick="mudarAba('treinos', this)">🏋️ Treinos</button>
          <button class="menu-btn" onclick="mudarAba('corrida', this)">🏃 Corrida</button>
          <button class="menu-btn" onclick="mudarAba('alimentacao', this)">🥗 Alimentação</button>
          <button class="menu-btn" onclick="mudarAba('evolucao', this)">📸 Evolução Corporal</button>
          <button class="menu-btn" onclick="mudarAba('analitico', this)">📈 Analítico Avançado</button>
          <button class="menu-btn" onclick="mudarAba('calendario', this)">📅 Calendário</button>
          <button class="menu-btn" onclick="mudarAba('gamificacao', this)">🏆 Gamificação</button>
          <button class="menu-btn" onclick="mudarAba('assistente', this)">🤖 Assistente IA</button>
          <button id="menu-btn-alunos" class="menu-btn" onclick="mudarAba('alunos', this)">👥 Alunos & Convites</button>
          <button class="menu-btn" onclick="mudarAba('relatorios', this)">🖨️ Relatórios</button>
        </nav>
      </div>

      <div class="sidebar-footer">
        <button class="btn-reset" onclick="sairConta()">🚪 Sair da Conta</button>
      </div>
    </aside>

    <main class="main-content">
      <header class="topbar">
        <div class="topbar-left">
          <button type="button" class="mobile-menu-btn" onclick="toggleMenuMobile()" aria-label="Abrir menu">☰</button>
          <div>
            <h1 id="titulo-pagina">Dashboard</h1>
            <small id="subtitulo-pagina" class="text-muted">Visão consolidada de performance, saúde e metas</small>
          </div>
        </div>
        <div class="topbar-actions">
          <button type="button" id="btn-tema-topbar" class="btn-outline theme-toggle-btn" onclick="alternarTema()">☀️ Claro</button>
          <button class="btn-outline" onclick="adicionarAgua(250)">💧 +250ml</button>
          <button class="btn-outline" onclick="adicionarAgua(500)">💧 +500ml</button>
          <div class="user-pill">
            <img id="header-avatar" src="https://ui-avatars.com/api/?name=V3&background=10b981&color=fff" alt="Avatar">
            <span id="header-nome-usuario">Atleta V3</span>
          </div>
        </div>
      </header>

      <!-- ================= 1. DASHBOARD ================= -->
      <section id="aba-dashboard" class="aba ativa">
        <div class="card countdown-card">
          <div>
            <span class="badge-emerald">CONTAGEM REGRESSIVA</span>
            <h3 id="dash-meta-nome">Projeto Evolução 360</h3>
            <p class="text-muted" id="dash-meta-data">Data alvo: 31/12/2026</p>
          </div>
          <div class="countdown-box">
            <span id="dash-dias-restantes" class="countdown-num">--</span>
            <small>DIAS RESTANTES</small>
          </div>
        </div>

        <h4 class="section-title">Composição Corporal & Métricas</h4>
        <div class="cards-grid-4">
          <div class="card"><span class="card-label">Peso Atual</span><h3 id="d-peso" class="card-valor">-- kg</h3><small id="d-diff-peso" class="text-muted"></small></div>
          <div class="card"><span class="card-label">Meta de Peso</span><h3 id="d-meta-peso" class="card-valor">-- kg</h3></div>
          <div class="card"><span class="card-label">% Gordura</span><h3 id="d-bf" class="card-valor">-- %</h3></div>
          <div class="card"><span class="card-label">Massa Magra</span><h3 id="d-magra" class="card-valor">-- kg</h3></div>
          <div class="card"><span class="card-label">Massa Gorda</span><h3 id="d-gorda" class="card-valor">-- kg</h3></div>
          <div class="card"><span class="card-label">IMC</span><h3 id="d-imc" class="card-valor">--</h3></div>
          <div class="card"><span class="card-label">Cintura</span><h3 id="d-cintura" class="card-valor">-- cm</h3></div>
          <div class="card"><span class="card-label">RCQ</span><h3 id="d-rcq" class="card-valor">--</h3></div>
        </div>

        <h4 class="section-title">Rotina & Consistência</h4>
        <div class="cards-grid-4">
          <div class="card"><span class="card-label">Treinos Concluídos</span><h3 id="d-treinos" class="card-valor">0</h3></div>
          <div class="card"><span class="card-label">KM Percorridos</span><h3 id="d-km" class="card-valor">0.0 km</h3></div>
          <div class="card"><span class="card-label">Água Hoje</span><h3 id="d-agua" class="card-valor">0 ml</h3></div>
          <div class="card"><span class="card-label">Proteína Hoje</span><h3 id="d-proteina" class="card-valor">0 g</h3></div>
        </div>

        <div class="cards-grid-2" style="margin-top: 20px;">
          <div class="card"><h4>Evolução do Peso (kg)</h4><canvas id="graficoPeso" height="115"></canvas></div>
          <div class="card"><h4>Composição Corporal (Magra vs Gorda)</h4><canvas id="graficoComposicao" height="115"></canvas></div>
        </div>
      </section>

      <!-- ================= 2. PERFIL & ANAMNESE ================= -->
      <section id="aba-perfil" class="aba">
        <div class="card form-card">
          <div class="avatar-upload-row">
            <img id="perfil-preview-foto" src="https://ui-avatars.com/api/?name=V3&background=10b981&color=fff" class="avatar-lg">
            <div>
              <h3>Foto de Perfil do Atleta</h3>
              <p class="text-muted" style="margin-bottom:8px;">Personalize seu perfil com uma foto real</p>
              <label class="btn-outline" style="cursor:pointer; display:inline-block;">
                📷 Escolher Foto
                <input type="file" accept="image/*" style="display:none;" onchange="uploadFotoPerfil(event)">
              </label>
            </div>
          </div>

          <h4 class="section-title">Dados Pessoais & Metas</h4>
          <div class="form-grid">
            <div><label>Nome Completo</label><input type="text" id="p-nome"></div>
            <div><label>Sexo</label><select id="p-sexo"><option value="masculino">Masculino</option><option value="feminino">Feminino</option></select></div>
            <div><label>Idade</label><input type="number" id="p-idade"></div>
            <div><label>Telefone / WhatsApp</label><input type="text" id="p-telefone" placeholder="(82) 99999-9999"></div>
            <div><label>Altura (cm)</label><input type="number" id="p-altura"></div>
            <div><label>Meta de Peso (kg)</label><input type="number" step="0.1" id="p-meta-peso"></div>
            <div><label>Meta Água (ml/dia)</label><input type="number" id="p-meta-agua"></div>
            <div><label>Meta Proteína (g/dia)</label><input type="number" id="p-meta-prot"></div>
            <div><label>Meta Calorias (kcal)</label><input type="number" id="p-meta-cal"></div>
            <div><label>Nome do Objetivo</label><input type="text" id="p-evento-nome"></div>
            <div><label>Data Alvo</label><input type="date" id="p-evento-data"></div>
          </div>

          <h4 class="section-title">Anamnese Clínica & Rotina</h4>
          <div class="form-grid">
            <div><label>Objetivos</label><input type="text" id="p-objetivos" placeholder="Hipertrofia, emagrecimento, TAF..."></div>
            <div><label>Lesões / Dores Articulares</label><input type="text" id="p-lesoes" placeholder="Ombro, lombar, joelho..."></div>
            <div><label>Restrições Médicas / Medicamentos</label><input type="text" id="p-restricoes"></div>
            <div><label>Rotina e Disponibilidade</label><input type="text" id="p-rotina" placeholder="5x na semana, 1h por dia"></div>
          </div>

          <button class="btn-emerald" style="margin-top: 18px;" onclick="salvarPerfil()">💾 Salvar Alterações</button>
        </div>

        <div class="card">
          <h4>Backup Completo do Banco de Dados</h4>
          <div class="form-row" style="margin-top:10px;">
            <button class="btn-outline" onclick="exportarBackup()">⬇️ Exportar Backup (.json)</button>
            <label class="btn-outline" style="cursor:pointer; text-align:center;">⬆️ Restaurar Backup<input type="file" accept=".json" style="display:none;" onchange="importarBackup(event)"></label>
          </div>
        </div>
      </section>

      <!-- ================= 3. AVALIAÇÃO FÍSICA & PDF ================= -->
      <section id="aba-avaliacao" class="aba">
        <div class="card pdf-import-box">
          <div>
            <span class="badge-emerald">INTELIGÊNCIA DE DOCUMENTOS (PDF)</span>
            <h3 style="margin-top:8px;">Importar Avaliação Física Pronta (.PDF)</h3>
            <p class="text-muted">O sistema lê automaticamente o PDF e preenche peso, gordura e circunferências.</p>
          </div>
          <div class="pdf-upload-area">
            <input type="file" accept="application/pdf" onchange="lerPdfAvaliacao(event)">
            <span id="status-pdf" class="text-muted">Selecione um arquivo PDF...</span>
          </div>
        </div>

        <div class="card form-card" style="margin-top: 20px;">
          <h3>Dados Antropométricos & Fotos (+100 XP)</h3>
          <div class="form-row">
            <input type="date" id="e-data">
            <input type="number" step="0.1" id="e-peso" placeholder="Peso (kg)">
            <input type="number" step="0.1" id="e-bf" placeholder="% Gordura">
            <input type="number" step="0.1" id="e-cintura" placeholder="Cintura (cm)">
            <input type="number" step="0.1" id="e-quadril" placeholder="Quadril (cm)">
            <input type="number" step="0.1" id="e-braco" placeholder="Braço (cm)">
          </div>

          <h4 class="section-title">Registro Fotográfico (4 Ângulos)</h4>
          <div class="photos-4-grid">
            <div class="photo-slot" onclick="document.getElementById('foto-frente').click()">
              <img id="prev-frente" style="display:none;"><span id="lbl-frente">📷 Frente<br><small>Clique para anexar</small></span>
              <input type="file" id="foto-frente" accept="image/*" style="display:none;" onchange="carregarSlotFoto(event, 'frente')">
            </div>
            <div class="photo-slot" onclick="document.getElementById('foto-dir').click()">
              <img id="prev-dir" style="display:none;"><span id="lbl-dir">📷 Lado Direito<br><small>Clique para anexar</small></span>
              <input type="file" id="foto-dir" accept="image/*" style="display:none;" onchange="carregarSlotFoto(event, 'dir')">
            </div>
            <div class="photo-slot" onclick="document.getElementById('foto-esq').click()">
              <img id="prev-esq" style="display:none;"><span id="lbl-esq">📷 Lado Esquerdo<br><small>Clique para anexar</small></span>
              <input type="file" id="foto-esq" accept="image/*" style="display:none;" onchange="carregarSlotFoto(event, 'esq')">
            </div>
            <div class="photo-slot" onclick="document.getElementById('foto-costas').click()">
              <img id="prev-costas" style="display:none;"><span id="lbl-costas">📷 Costas<br><small>Clique para anexar</small></span>
              <input type="file" id="foto-costas" accept="image/*" style="display:none;" onchange="carregarSlotFoto(event, 'costas')">
            </div>
          </div>

          <button class="btn-emerald" style="margin-top:16px;" onclick="registrarAvaliacao()">💾 Salvar Avaliação Completa</button>
        </div>

        <div class="card" style="margin-bottom: 20px;">
          <h4>Calculadora Metabólica & Sugestão de Macros</h4>
          <div class="cards-grid-3">
            <div class="mini-box"><span class="card-label">Taxa Metabólica Basal (TMB)</span><h3 id="calc-tmb">-- kcal</h3></div>
            <div class="mini-box"><span class="card-label">Gasto Calórico Diário</span><h3 id="calc-gasto">-- kcal</h3></div>
            <div class="mini-box"><span class="card-label">IMC & Classificação</span><h3 id="calc-imc-status">--</h3></div>
          </div>
        </div>

        <div class="card">
          <h4>Histórico de Avaliações</h4>
          <table class="tabela">
            <thead><tr><th>Data</th><th>Peso</th><th>% Gordura</th><th>Massa Magra</th><th>IMC</th><th>Cintura</th><th>RCQ</th><th>Fotos</th></tr></thead>
            <tbody id="historico-avaliacoes"></tbody>
          </table>
        </div>
      </section>

      <!-- ================= 4. COMPARATIVOS ================= -->
      <section id="aba-comparativos" class="aba">
        <div class="card form-card">
          <h3>Comparativo de Avaliações Físicas (Métricas & 4 Ângulos)</h3>
          <div class="form-row">
            <div style="flex:1;"><label class="card-label">Avaliação Inicial (Antes)</label><select id="comp-av1" onchange="gerarComparativo()"></select></div>
            <div style="flex:1;"><label class="card-label">Avaliação Comparada (Depois)</label><select id="comp-av2" onchange="gerarComparativo()"></select></div>
          </div>
        </div>

        <div id="resultado-comparativo" class="cards-grid-4"></div>

        <h4 class="section-title">Comparativo Fotográfico por Ângulo (Antes vs. Depois)</h4>
        <div id="comparativo-fotos-box" class="cards-grid-2"></div>

        <div class="card" style="margin-top:20px;" id="analise-automatica-comp"></div>

        <div class="card form-card" style="margin-top:20px;">
          <h3>Comparativo Livre — Fotos da Galeria de Evolução</h3>
          <p class="text-muted" style="margin-bottom:10px; font-size:13px;">Compare quaisquer duas fotos registradas na aba Evolução Corporal, mesmo sem avaliação física completa.</p>
          <div class="form-row">
            <div style="flex:1;"><label class="card-label">Foto 1 (Antes)</label><select id="comp-gal-1" onchange="gerarComparativoGaleria()"></select></div>
            <div style="flex:1;"><label class="card-label">Foto 2 (Depois)</label><select id="comp-gal-2" onchange="gerarComparativoGaleria()"></select></div>
          </div>
          <div id="comparativo-galeria-box" class="cards-grid-2" style="margin-top:14px;"></div>
        </div>
      </section>

      <!-- ================= 5. TREINOS ================= -->
      <section id="aba-treinos" class="aba">
        <div class="card workout-timer-bar">
          <div>
            <span class="badge-emerald">CRONÔMETRO DE TREINO</span>
            <h3 id="timer-display" style="font-size:28px; margin-top:4px;">00:00:00</h3>
          </div>
          <div class="form-row">
            <button class="btn-emerald" onclick="iniciarCronometro()">▶ Iniciar</button>
            <button class="btn-outline" onclick="pausarCronometro()">⏸ Pausar</button>
            <button class="btn-outline" onclick="zerarCronometro()">⏹ Concluir Sessão</button>
          </div>
        </div>

        <div class="card form-card" style="margin-top:20px;">
          <div class="card-header-flex">
            <h3>Adicionar Exercício à Ficha (com foto opcional)</h3>
            <select id="filtro-divisao" style="max-width: 240px;" onchange="renderizarTreinos()">
              <option value="TODOS">Todas as Divisões</option>
              <option value="Treino A - Peito e Tríceps">Treino A - Peito e Tríceps</option>
              <option value="Treino B - Costas e Bíceps">Treino B - Costas e Bíceps</option>
              <option value="Treino C - Pernas e Ombros">Treino C - Pernas e Ombros</option>
            </select>
          </div>
          <div class="form-row">
            <select id="t-divisao">
              <option value="Treino A - Peito e Tríceps">Treino A - Peito e Tríceps</option>
              <option value="Treino B - Costas e Bíceps">Treino B - Costas e Bíceps</option>
              <option value="Treino C - Pernas e Ombros">Treino C - Pernas e Ombros</option>
            </select>
            <input type="text" id="t-exercicio" placeholder="Nome do Exercício">
            <input type="number" id="t-series" placeholder="Séries">
            <input type="number" id="t-reps" placeholder="Reps">
            <input type="number" id="t-carga" placeholder="Carga (kg)">
            <label class="btn-outline" style="cursor:pointer; display:flex; align-items:center; justify-content:center;">
              📷 Foto
              <input type="file" id="t-foto" accept="image/*" style="display:none;">
            </label>
            <button class="btn-emerald" onclick="adicionarExercicio()">+ Adicionar</button>
          </div>
        </div>

        <div id="lista-treinos" class="cards-grid-3"></div>

        <h4 class="section-title">Histórico de Sessões Concluídas</h4>
        <div class="card">
          <table class="tabela">
            <thead><tr><th>Data</th><th>Divisão</th><th>Exercício</th><th>Séries/Carga</th><th>Volume Total</th><th>RPE</th></tr></thead>
            <tbody id="historico-treinos"></tbody>
          </table>
        </div>
      </section>

      <!-- ================= 6. CORRIDA ================= -->
      <section id="aba-corrida" class="aba">
        <div class="cards-grid-4">
          <div class="card"><span class="card-label">Distância Total</span><h3 id="c-total-km" class="card-valor">0.0 km</h3></div>
          <div class="card"><span class="card-label">Tempo Total</span><h3 id="c-total-tempo" class="card-valor">0 min</h3></div>
          <div class="card"><span class="card-label">Pace Médio</span><h3 id="c-pace-medio" class="card-valor">0:00 /km</h3></div>
          <div class="card"><span class="card-label">Sessões</span><h3 id="c-qtd" class="card-valor">0</h3></div>
        </div>
        <div class="card form-card" style="margin-top:20px;">
          <h3>Registrar Corrida + Print do Relógio/Strava (+60 XP)</h3>
          <div class="form-row">
            <select id="c-tipo"><option value="Regenerativa">Regenerativa</option><option value="Fácil">Fácil</option><option value="Intervalado">Intervalado</option><option value="Longão">Longão</option></select>
            <input type="number" step="0.1" id="c-distancia" placeholder="Distância km">
            <input type="number" id="c-tempo" placeholder="Tempo min">
            <input type="number" id="c-fc" placeholder="FC Média bpm">
            <label class="btn-outline" style="cursor:pointer; display:flex; align-items:center; justify-content:center;">
              📷 Print Percurso
              <input type="file" id="c-foto" accept="image/*" style="display:none;">
            </label>
            <button class="btn-emerald" onclick="registrarCorrida()">Salvar Corrida</button>
          </div>
        </div>
        <div class="card"><canvas id="graficoCorrida" height="80"></canvas></div>
        <div class="card" style="margin-top:20px;">
          <table class="tabela">
            <thead><tr><th>Data</th><th>Tipo</th><th>Distância</th><th>Tempo</th><th>Pace</th><th>FC</th><th>Registro</th></tr></thead>
            <tbody id="historico-corridas"></tbody>
          </table>
        </div>
      </section>

      <!-- ================= 7. ALIMENTAÇÃO ================= -->
      <section id="aba-alimentacao" class="aba">
        <div class="cards-grid-4">
          <div class="card"><span class="card-label">Calorias Hoje</span><h3 id="a-calorias" class="card-valor">0 kcal</h3><div class="progress-bar"><div id="bar-cal" class="progress-fill-emerald"></div></div></div>
          <div class="card"><span class="card-label">Proteína Hoje</span><h3 id="a-proteina" class="card-valor">0 g</h3><div class="progress-bar"><div id="bar-prot" class="progress-fill-emerald"></div></div></div>
          <div class="card"><span class="card-label">Carboidratos</span><h3 id="a-carbo" class="card-valor">0 g</h3></div>
          <div class="card"><span class="card-label">Hidratação</span><h3 id="a-agua" class="card-valor">0 ml</h3><div class="progress-bar"><div id="bar-agua" class="progress-fill-emerald"></div></div></div>
        </div>
        <div class="card form-card" style="margin-top:20px;">
          <h3>Registrar Refeição + Foto do Prato (+15 XP)</h3>
          <div class="form-row">
            <select id="a-refeicao"><option value="Café da Manhã">Café da Manhã</option><option value="Almoço">Almoço</option><option value="Pré-Treino">Pré-Treino</option><option value="Pós-Treino">Pós-Treino</option><option value="Jantar">Jantar</option></select>
            <input type="text" id="a-alimento" placeholder="Descrição da refeição">
            <input type="number" id="a-kcal" placeholder="Kcal">
            <input type="number" id="a-prot" placeholder="Proteína (g)">
            <input type="number" id="a-carb" placeholder="Carbo (g)">
            <label class="btn-outline" style="cursor:pointer; display:flex; align-items:center; justify-content:center;">
              📷 Foto Prato
              <input type="file" id="a-foto" accept="image/*" style="display:none;">
            </label>
            <button class="btn-emerald" onclick="registrarRefeicao()">+ Registrar</button>
          </div>
        </div>
        <div class="card">
          <table class="tabela">
            <thead><tr><th>Foto</th><th>Refeição</th><th>Descrição</th><th>Calorias</th><th>Proteína</th><th>Carbo</th><th>Ação</th></tr></thead>
            <tbody id="lista-refeicoes"></tbody>
          </table>
        </div>
      </section>

      <!-- ================= 8. EVOLUÇÃO CORPORAL & VISUALIZADOR 360° ================= -->
      <section id="aba-evolucao" class="aba">
        <div class="card form-card">
          <div class="card-header-flex">
            <div>
              <span class="badge-emerald">VISUALIZAÇÃO INTERATIVA 360°</span>
              <h3 style="margin-top:6px;">Visão Giratória 360° do Atleta</h3>
              <p class="text-muted" style="font-size:13px;">Arraste a imagem para os lados com o dedo ou mouse para girar entre Frente, Lado Direito, Costas e Lado Esquerdo.</p>
            </div>
            <select id="v360-fonte" style="max-width:260px;" onchange="renderizarVisualizador360()">
              <option value="galeria">Últimas Fotos de Cada Ângulo</option>
            </select>
          </div>

          <div id="v360-stage" class="v360-stage">
            <div class="v360-hud-top">
              <span id="v360-angulo-badge" class="v360-pill">0° • Frente</span>
              <span id="v360-data-badge" class="v360-pill">--</span>
            </div>
            <div id="v360-conteudo" style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; padding:16px; text-align:center;"></div>
            <div class="v360-ring">⟲ Arraste para girar 360° ⟳</div>
          </div>

          <div style="max-width:420px; margin:0 auto;">
            <input type="range" id="v360-slider" min="0" max="3" step="1" value="0" style="width:100%; margin-bottom:10px;" oninput="definirIndice360(Number(this.value))">
            <div class="form-row">
              <button type="button" class="btn-outline" onclick="girarPasso360(-1)">⟲ Girar Esq</button>
              <button type="button" id="btn-auto-360" class="btn-emerald" onclick="alternarAutoGiro360()">▶ Girar 360° Automático</button>
              <button type="button" class="btn-outline" onclick="girarPasso360(1)">⟳ Girar Dir</button>
            </div>
          </div>
        </div>

        <div class="card form-card">
          <h3>Publicar Foto na Galeria de Evolução</h3>
          <div class="form-row">
            <input type="date" id="gal-data">
            <select id="gal-angulo"><option value="Frente">Frente</option><option value="Lado Direito">Lado Direito</option><option value="Lado Esquerdo">Lado Esquerdo</option><option value="Costas">Costas</option></select>
            <input type="number" step="0.1" id="gal-peso" placeholder="Peso (kg)">
            <input type="file" id="gal-file" accept="image/*">
            <button class="btn-emerald" onclick="adicionarFotoGaleria()">📸 Publicar</button>
          </div>
        </div>
        <div id="galeria-grid" class="cards-grid-3"></div>
      </section>

      <!-- ================= 9. ANALÍTICO AVANÇADO ================= -->
      <section id="aba-analitico" class="aba">
        <div class="card form-card">
          <div class="card-header-flex">
            <h3>Painel Analítico de Tendências</h3>
            <div class="form-row">
              <button class="btn-outline" onclick="renderizarAnalitico(7)">7 dias</button>
              <button class="btn-outline" onclick="renderizarAnalitico(30)">30 dias</button>
              <button class="btn-outline" onclick="renderizarAnalitico(90)">90 dias</button>
              <button class="btn-emerald" onclick="renderizarAnalitico(365)">Tudo</button>
            </div>
          </div>
          <div class="cards-grid-2">
            <div class="card"><h4>Tendência de % de Gordura</h4><canvas id="chartAnaliticoBF" height="120"></canvas></div>
            <div class="card"><h4>Volume Total Levantado por Sessão (kg)</h4><canvas id="chartAnaliticoVol" height="120"></canvas></div>
          </div>
        </div>
      </section>

      <!-- ================= 10. CALENDÁRIO ================= -->
      <section id="aba-calendario" class="aba">
        <div class="card form-card">
          <h3>Agendar Treino, Corrida ou Avaliação</h3>
          <div class="form-row">
            <input type="date" id="cal-data">
            <select id="cal-tipo"><option value="Treino">🏋️ Treino</option><option value="Corrida">🏃 Corrida</option><option value="Avaliação">📏 Avaliação</option><option value="Descanso">😴 Descanso</option></select>
            <input type="text" id="cal-titulo" placeholder="Descrição do evento">
            <button class="btn-emerald" onclick="adicionarEventoCalendario()">Agendar</button>
          </div>
        </div>
        <div class="card">
          <table class="tabela">
            <thead><tr><th>Data</th><th>Tipo</th><th>Atividade</th><th>Status</th><th>Ação</th></tr></thead>
            <tbody id="lista-calendario"></tbody>
          </table>
        </div>
      </section>

      <!-- ================= 11. GAMIFICAÇÃO ================= -->
      <section id="aba-gamificacao" class="aba">
        <div class="cards-grid-3">
          <div class="card"><span class="card-label">Nível Atual</span><h3 id="g-nivel" class="card-valor">Nível 1</h3></div>
          <div class="card"><span class="card-label">XP Acumulado</span><h3 id="g-xp" class="card-valor">0 XP</h3></div>
          <div class="card"><span class="card-label">Conquistas</span><h3 id="g-medalhas-qtd" class="card-valor">0 / 6</h3></div>
        </div>
        <h4 class="section-title">Conquistas & Medalhas</h4>
        <div id="grid-conquistas" class="cards-grid-3"></div>
      </section>

      <!-- ================= 12. ASSISTENTE IA ================= -->
      <section id="aba-assistente" class="aba">
        <div class="cards-grid-2">
          <div class="card">
            <span class="badge-emerald">DIAGNÓSTICO AUTOMÁTICO</span>
            <h3 style="margin:10px 0;">Análise Inteligente de Performance</h3>
            <div id="ia-relatorio-automatico" class="text-muted" style="line-height:1.7;"></div>
            <button class="btn-emerald" style="margin-top:14px;" onclick="gerarAnaliseIA()">🔄 Atualizar Diagnóstico</button>
          </div>
          <div class="card">
            <h3>Consultor Rápido V3</h3>
            <p class="text-muted" style="margin-bottom:12px;">Clique em uma análise rápida baseada nos seus dados reais:</p>
            <div style="display:flex; flex-direction:column; gap:8px;">
              <button class="btn-outline" style="text-align:left;" onclick="perguntarIA('overtraining')">⚡ Verificar risco de Overtraining / Fadiga</button>
              <button class="btn-outline" style="text-align:left;" onclick="perguntarIA('macros')">🥗 Avaliar minhas metas de Proteína e Calorias</button>
              <button class="btn-outline" style="text-align:left;" onclick="perguntarIA('evolucao')">📉 Projetar tempo para atingir minha Meta de Peso</button>
            </div>
            <div id="ia-resposta-chat" class="mini-box" style="margin-top:14px; min-height:90px; font-size:13.5px; line-height:1.6;">
              Selecione uma pergunta acima para analisar seus dados...
            </div>
          </div>
        </div>
      </section>

      <!-- ================= 13. ALUNOS & CONVITES (ADMIN / COACH) ================= -->
      <section id="aba-alunos" class="aba">
        <div class="card form-card">
          <div class="card-header-flex">
            <div>
              <span class="badge-emerald">GESTÃO DE ACESSOS AUTORIZADOS</span>
              <h3 style="margin-top:6px;">Vincular ou Convidar Aluno</h3>
            </div>
            <a href="https://supabase.com/dashboard/project/ttnlrezqwaebooltxlnl/auth/users" target="_blank" class="btn-emerald" style="text-decoration:none; text-align:center;">+ Criar Login no Supabase</a>
          </div>
          <p class="text-muted" style="margin-bottom:12px; font-size:13px;">
            Como o cadastro público está bloqueado por segurança, crie o e-mail e senha do aluno no botão verde acima (marque <strong>Auto Confirm User</strong>) e depois vincule-o abaixo ou clique em <strong>Sincronizar Carteira</strong>.
          </p>
          <div class="form-row">
            <input type="text" id="novo-aluno-nome" placeholder="Nome do Aluno">
            <input type="email" id="novo-aluno-email" placeholder="E-mail cadastrado no Supabase">
            <input type="number" step="0.1" id="novo-aluno-peso" placeholder="Peso Inicial (kg)">
            <input type="number" step="0.1" id="novo-aluno-meta" placeholder="Meta de Peso (kg)">
            <button class="btn-emerald" onclick="cadastrarNovoAluno()">Vincular Aluno</button>
            <button class="btn-outline" onclick="carregarListaAlunosSupabase()">🔄 Sincronizar Carteira</button>
          </div>
        </div>
        <div class="card">
          <h4>Carteira de Usuários Autorizados</h4>
          <table class="tabela">
            <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Status</th><th>Ação</th></tr></thead>
            <tbody id="tabela-alunos"></tbody>
          </table>
        </div>
      </section>

      <!-- ================= 14. RELATÓRIOS ================= -->
      <section id="aba-relatorios" class="aba">
        <div class="card-header-flex" style="margin-bottom:16px;">
          <h3>Relatório Oficial para Impressão / PDF</h3>
          <button class="btn-emerald" onclick="window.print()">🖨️ Imprimir / Salvar PDF</button>
        </div>
        <div class="folha-relatorio" id="folha-impressao"></div>
      </section>
    </main>
  </div>

  <script src="script.js"></script>
</body>
</html>
