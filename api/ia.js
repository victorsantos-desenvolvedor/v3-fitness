module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(500).json({
      error: 'Chave GEMINI_API_KEY não configurada na Vercel. Adicione em Settings > Environment Variables e faça um Redeploy.'
    });
  }

  try {
    const { mode, role, studentData, question, history } = req.body || {};

    if (!studentData) {
      return res.status(400).json({ error: 'Dados do aluno não enviados.' });
    }

    const isVertexKey = apiKey.startsWith('AQ.');
    const endpoint = isVertexKey
      ? `https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`
      : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

    if (mode === 'diagnostico') {
      const promptDiagnostico = `
Você é um especialista sênior em Fisiologia do Exercício, Treinamento de Força, Nutrição Esportiva e Prevenção de Lesões da plataforma V3 Fitness.
Analise profundamente os dados reais do atleta abaixo e gere um diagnóstico honesto, detalhado, técnico e acionável.

DADOS DO ATLETA:
${JSON.stringify(studentData, null, 2)}

REGRAS DE ANÁLISE:
1. Calcule indicadores reais quando houver dados: taxa de variação de peso entre avaliações, variação de massa magra vs massa gorda, proteína por kg de peso corporal (g/kg), aderência às metas de água/calorias/proteína, média de RPE (esforço percebido) e volume de treino/corrida.
2. Verifique riscos concretos:
   - Overtraining / Fadiga excessiva (ex: RPE médio >= 8.5 ou volume alto sem recuperação).
   - Catabolismo / Déficit nutricional (ex: proteína < 1.6 g/kg em emagrecimento ou perda rápida de massa magra).
   - Risco ortopédico / Lesões (cruze o campo "lesoes" e "restricoes" com os exercícios cadastrados em "fichaTreinoAtual").
   - Estagnação / Platô ou falta de registros essenciais para acompanhamento preciso.
3. Se faltarem dados (ex: apenas 1 avaliação ou nenhuma refeição registrada hoje), aponte isso claramente sem inventar métricas inexistentes.
4. Responda EXCLUSIVAMENTE em JSON válido seguindo exatamente esta estrutura:
{
  "statusGeral": "No Caminho Certo" | "Atenção Necessária" | "Risco Elevado",
  "score": 82,
  "resumoExecutivo": "Resumo direto de 2 a 3 frases sobre o momento atual do atleta.",
  "riscos": [
    {
      "titulo": "Nome curto do risco ou indicador",
      "nivel": "baixo" | "moderado" | "alto",
      "detalhe": "Explicação objetiva baseada nos números do aluno."
    }
  ],
  "analiseAluno": {
    "pontosFortes": ["Ponto forte 1", "Ponto forte 2"],
    "pontosMelhoria": ["Ajuste 1", "Ajuste 2"],
    "planoAcaoSemana": ["Ação prática 1", "Ação prática 2", "Ação prática 3"]
  },
  "analiseTreinador": {
    "composicaoCorporal": "Análise técnica da evolução de peso, % gordura, massa magra e medidas.",
    "cargaEFadiga": "Análise técnica do volume de treino, corrida, RPE e risco de lesão.",
    "nutricaoERecuperacao": "Análise técnica de macros (g/kg), calorias e hidratação.",
    "ajustesSugeridos": ["Sugestão técnica 1 para o treinador", "Sugestão técnica 2"]
  }
}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptDiagnostico }] }],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: 'application/json'
          }
        })
      });

      const data = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({
          error: data?.error?.message || 'Erro na API do Google Gemini.'
        });
      }

      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      const cleanedText = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(cleanedText);
      return res.status(200).json({ diagnostico: parsed });
    }

    const perfilUsuario = role === 'admin' || role === 'trainer' ? 'Treinador / Administrador' : 'Aluno';
    const historicoFormatado = Array.isArray(history)
      ? history.slice(-6).map(m => `${m.autor === 'user' ? perfilUsuario : 'Assistente V3'}: ${m.texto}`).join('\n')
      : '';

    const promptChat = `
Você é o Assistente Inteligente oficial da plataforma V3 Fitness.
Você está conversando com: ${perfilUsuario}.
Use os dados reais do aluno abaixo para personalizar sua resposta com precisão (citando peso, metas, treinos, restrições ou lesões quando fizer sentido).

DADOS ATUAIS DO ALUNO:
${JSON.stringify(studentData, null, 2)}

HISTÓRICO RECENTE DA CONVERSA:
${historicoFormatado || '(Início da conversa)'}

PERGUNTA ATUAL:
${question}

INSTRUÇÕES:
- Responda em português do Brasil, de forma clara, prática, direta e bem organizada com tópicos curtos quando útil.
- Se a pergunta envolver dor aguda, lesão grave ou condição médica, oriente buscar avaliação médica presencial além dos cuidados gerais de treino.
- Não invente dados que não estejam no perfil do aluno.`;

    const chatResponse = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: promptChat }] }],
        generationConfig: { temperature: 0.6 }
      })
    });

    const chatData = await chatResponse.json();
    if (!chatResponse.ok) {
      return res.status(chatResponse.status).json({
        error: chatData?.error?.message || 'Erro ao consultar a IA.'
      });
    }

    const reply = chatData?.candidates?.[0]?.content?.parts?.[0]?.text || 'Não foi possível gerar uma resposta agora.';
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: 'Falha interna no servidor de IA: ' + err.message });
  }
};
