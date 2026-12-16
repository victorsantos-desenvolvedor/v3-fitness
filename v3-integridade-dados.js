/**
 * V3 Fitness — Controle de carga, proteção contra sobrescrita e alertas de falha.
 * 1) Mantém estado de carregamento até terminar a busca e o parse.
 * 2) Exibe alerta claro na tela em vez de mascarar erro de rede/JSON como vazio.
 * 3) Bloqueia gravações se a carga inicial falhou ou se o payload veio vazio sem confirmação.
 */
const V3DataIntegrity = (() => {
  const loadedSnapshots = new Map();
  let isHydrating = false;

  function makeKey(table, studentId) {
    return `${String(table || '').trim()}::${String(studentId || '').trim()}`;
  }

  function safeJsonParse(raw, label = 'JSON') {
    if (raw === null || raw === undefined) {
      return { ok: true, value: null, error: null };
    }
    if (typeof raw === 'object') {
      return { ok: true, value: raw, error: null };
    }
    if (typeof raw !== 'string') {
      return { ok: true, value: raw, error: null };
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      return { ok: true, value: null, error: null };
    }
    try {
      return { ok: true, value: JSON.parse(trimmed), error: null };
    } catch (err) {
      return {
        ok: false,
        value: null,
        error: `Falha ao ler ${label} (${err?.message || 'formato inválido'}). Dados preservados sem sobrescrita.`
      };
    }
  }

  function showAlertBanner(message, type = 'error') {
    const cleanMsg = String(message || 'Ocorreu um erro ao sincronizar os dados.');
    console.error('[V3DataIntegrity]', cleanMsg);

    let banner = document.getElementById('v3-data-alert-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'v3-data-alert-banner';
      banner.setAttribute('role', 'alert');
      banner.style.cssText = [
        'position:fixed',
        'top:14px',
        'right:14px',
        'z-index:99999',
        'max-width:440px',
        'padding:12px 16px',
        'border-radius:10px',
        'font-family:system-ui,-apple-system,sans-serif',
        'font-size:13px',
        'line-height:1.45',
        'box-shadow:0 10px 25px rgba(0,0,0,0.22)',
        'display:flex',
        'align-items:flex-start',
        'gap:10px'
      ].join(';');
      document.body.appendChild(banner);
    }

    const isWarn = type === 'warn';
    banner.style.background = isWarn ? '#fffbeb' : '#fef2f2';
    banner.style.color = isWarn ? '#78350f' : '#7f1d1d';
    banner.style.border = isWarn ? '1px solid #f59e0b' : '1px solid #ef4444';

    banner.innerHTML = `
      <div style="flex:1;">
        <strong>${isWarn ? 'Aviso de sincronização' : 'Falha ao carregar/salvar dados'}:</strong><br>
        <span>${cleanMsg.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>
      </div>
      <button type="button" aria-label="Fechar aviso"
        style="background:transparent;border:none;color:inherit;font-weight:700;cursor:pointer;padding:0 4px;">✕</button>
    `;

    const btn = banner.querySelector('button');
    if (btn) btn.onclick = () => banner.remove();
  }

  function setLoadingState(loading, label = 'Carregando dados...') {
    isHydrating = Boolean(loading);
    document.body.dataset.v3Loading = isHydrating ? '1' : '0';

    const targets = document.querySelectorAll('[data-v3-render-gate], .app-container, #app-screen');
    targets.forEach((el) => {
      if (isHydrating) {
        el.setAttribute('aria-busy', 'true');
        el.dataset.v3Busy = '1';
      } else {
        el.removeAttribute('aria-busy');
        delete el.dataset.v3Busy;
      }
    });

    const loaderTextNodes = document.querySelectorAll('[data-v3-loading-label]');
    loaderTextNodes.forEach((node) => {
      node.textContent = isHydrating ? label : '';
    });
  }

  function isPayloadEmpty(payload) {
    if (payload === null || payload === undefined) return true;
    if (Array.isArray(payload)) return payload.length === 0;
    if (typeof payload === 'string') return payload.trim() === '' || payload.trim() === '{}' || payload.trim() === '[]';
    if (typeof payload === 'object') return Object.keys(payload).length === 0;
    return false;
  }

  async function runGuardedLoad(studentId, loaderFn, renderFn) {
    setLoadingState(true, 'Carregando dados do Supabase...');
    try {
      const result = await loaderFn();
      const tables = ['profiles', 'assessments', 'diets', 'workouts'];

      for (const table of tables) {
        const entry = result?.[table];
        if (!entry) continue;

        if (entry.error) {
          throw new Error(`Tabela "${table}": ${entry.error.message || entry.error}`);
        }

        const rows = Array.isArray(entry.rows) ? entry.rows : [];
        const hasPreviousSnapshot = loadedSnapshots.has(makeKey(table, studentId));

        if (entry.parseError) {
          showAlertBanner(entry.parseError, 'error');
          if (hasPreviousSnapshot) {
            entry.rows = loadedSnapshots.get(makeKey(table, studentId)).rows;
          }
        } else {
          loadedSnapshots.set(makeKey(table, studentId), {
            loadedAt: Date.now(),
            rows
          });
        }
      }

      if (typeof renderFn === 'function') {
        await renderFn(result);
      }
      return { ok: true, data: result };
    } catch (err) {
      const msg = `Não foi possível concluir a leitura dos dados: ${err?.message || 'erro de rede ou permissão'}. Nenhum dado existente foi apagado.`;
      showAlertBanner(msg, 'error');
      return { ok: false, error: msg };
    } finally {
      setLoadingState(false);
    }
  }

  async function guardedSave(table, studentId, payload, saveFn, options = {}) {
    const { allowEmptyOverwrite = false } = options;

    if (isHydrating) {
      const msg = `Aguarde a conclusão do carregamento antes de salvar em "${table}".`;
      showAlertBanner(msg, 'warn');
      return { ok: false, skipped: true, reason: msg };
    }

    const key = makeKey(table, studentId);
    const snap = loadedSnapshots.get(key);

    if (!snap) {
      const msg = `Gravação em "${table}" bloqueada porque os dados atuais ainda não foram carregados com sucesso.`;
      showAlertBanner(msg, 'error');
      return { ok: false, skipped: true, reason: msg };
    }

    if (!allowEmptyOverwrite && snap.rows.length > 0 && isPayloadEmpty(payload)) {
      const msg = `Gravação em "${table}" bloqueada: o estado está vazio e poderia sobrescrever ${snap.rows.length} registro(s) existente(s).`;
      showAlertBanner(msg, 'error');
      return { ok: false, skipped: true, reason: msg };
    }

    try {
      const saved = await saveFn(payload);
      loadedSnapshots.set(key, {
        loadedAt: Date.now(),
        rows: Array.isArray(saved) ? saved : (saved ? [saved] : snap.rows)
      });
      return { ok: true, data: saved };
    } catch (err) {
      const msg = `Falha ao salvar em "${table}": ${err?.message || 'erro ao gravar no banco'}.`;
      showAlertBanner(msg, 'error');
      return { ok: false, error: msg };
    }
  }

  function clearSnapshots() {
    loadedSnapshots.clear();
  }

  return {
    safeJsonParse,
    showAlertBanner,
    setLoadingState,
    isPayloadEmpty,
    runGuardedLoad,
    guardedSave,
    clearSnapshots
  };
})();

window.V3DataIntegrity = V3DataIntegrity;

if (typeof window.gerarAnaliseCorporalTextoV3 !== 'function') {
  window.gerarAnaliseCorporalTextoV3 = function gerarAnaliseCorporalTextoV3(av = {}, avAnterior = null) {
    const pontos = [];
    if (av.peso > 0) pontos.push(`<strong>Peso:</strong> ${Number(av.peso).toFixed(1)} kg.`);
    if (av.bf > 0) pontos.push(`<strong>% Gordura:</strong> ${Number(av.bf).toFixed(1)}%.`);
    if (avAnterior && avAnterior.peso > 0 && av.peso > 0) {
      const diff = (Number(av.peso) - Number(avAnterior.peso)).toFixed(1);
      pontos.push(`<strong>Variação vs. anterior:</strong> ${diff > 0 ? `+${diff}` : diff} kg.`);
    }
    return pontos.length ? pontos.join('<br>') : 'Sem dados corporais suficientes para parecer.';
  };
}
