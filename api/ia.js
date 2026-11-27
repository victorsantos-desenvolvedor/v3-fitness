module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
  }

  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    ''
  ).trim();

  if (!apiKey) {
    return res.status(500).json({
      error: 'Chave GEMINI_API_KEY não configurada na Vercel. Adicione em Settings > Environments > Production e faça Redeploy.'
    });
  }

  try {
    const { mode, role, studentData, question, history } = req.body || {};

    if (!studentData) {
      return res.status(400).json({ error: 'Dados do aluno não enviados.' });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

    if (mode === 'diagnostico') {
      const promptDiagnostico = `
Você é um especialista sênior em Fisiologia do Exercício, Treinamento de Força, Nutrição Esportiva e Prevenção de Lesões da plataforma V3 Fitness.
Analise os dados reais do aluno abaixo e retorne APENAS um objeto JSON válido (sem markdown, sem crases) seguindo exatamente esta estrutura:
{
  "statusGeral": "Excelente" | "Atenção Necessária" | "Risco Elevado",
  "score": 85,
  "resumoExecutivo": "Resumo claro e direto em 2 a 3 frases sobre o momento atual do atleta.",
  "riscos": [
    {
      "nivel": "baixo" | "moderado" | "alto",
      "titulo": "Nome curto do ponto observado",
      "detalhe": "Explicação prática baseada nos dados"
    }
  ],
  "analiseAluno": {
    "pontosFortes": ["Ponto forte 1", "Ponto forte 2"],
    "pontosMelhoria": ["Ponto de melhoria 1", "Ponto de melhoria 2"],
    "planoAcaoSemana": ["Ação prática 1", "Ação prática 2", "Ação prática 3"]
  },
  "analiseTreinador": {
    "composicaoCorporal": "Análise técnica de peso, BF%, massa magra e medidas.",
    "cargaEFadiga": "Análise técnica de volume, RPE, frequência e possíveis lesões.",
    "nutricaoERecuperacao": "Análise técnica de proteínas (g/kg), calorias e hidratação.",
    "ajustesSugeridos": ["Ajuste técnico 1", "Ajuste técnico 2"]
  }
}

Perfil de quem solicitou: ${role || 'student'}
Dados do aluno:
${JSON.stringify(studentData, null, 2)}
`;

      const diagResponse = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: promptDiagnostico }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json'
          }
        })
      });

      const diagData = await diagResponse.json();
      if (!diagResponse.ok) {
        return res.status(diagResponse.status).json({
          error: diagData?.error?.message || 'Erro ao gerar diagnóstico na API do Gemini.'
        });
      }

      const textoBruto = diagData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonLimpo = textoBruto.replace(/```json|```/gi, '').trim();
      const diagnostico = JSON.parse(jsonLimpo);

      return res.status(200).json({ diagnostico });
    }

    const historicoFormatado = Array.isArray(history)
      ? history
          .slice(-6)
          .map((m) => `${m.autor === 'user' ? 'Usuário' : 'Consultor IA'}: ${m.texto}`)
          .join('\n')
      : '';

    const promptChat = `
Você é o Consultor IA oficial da plataforma V3 Fitness (especialista em musculação, corrida, composição corporal e nutrição esportiva).
Responda em português do Brasil, de forma clara, prática, direta e bem organizada com tópicos curtos quando útil.

DADOS DO ALUNO:
${JSON.stringify(studentData, null, 2)}

HISTÓRICO RECENTE DA CONVERSA:
${historicoFormatado || '(Início da conversa)'}

PERGUNTA ATUAL (${role || 'student'}):
${question || ''}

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

    const reply =
      chatData?.candidates?.[0]?.content?.parts?.[0]?.text ||
      'Não foi possível gerar uma resposta agora.';

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({
      error: 'Falha interna no servidor de IA: ' + (err.message || 'Erro desconhecido')
    });
  }
};
