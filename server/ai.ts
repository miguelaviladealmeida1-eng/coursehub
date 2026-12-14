import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface AiChatInput {
  message: string;
  mode: string;
  knowledgeLevel: string;
  userObjective?: string;
  userSkills?: string[];
  activeTrackTitles?: string[];
  history?: { role: 'user' | 'assistant'; content: string }[];
}

const MODE_INSTRUCTIONS: Record<string, string> = {
  mentor: 'Atue como orientador educacional e mentor técnico objetivo e encorajador.',
  roadmap: 'Estruture um plano de estudos ou trilha passo a passo com metas claras e ordem lógica.',
  quiz: 'Crie exercícios práticos ou questionário de revisão adaptado ao nível do usuário e aguarde a resposta ou forneça gabarito comentado ao final se solicitado.',
  evaluate: 'Avalie a resposta ou explicação fornecida pelo usuário, apontando acertos, lacunas e como melhorar.',
  summary: 'Resuma o conteúdo enviado pelo usuário em tópicos claros, conceitos-chave e próximos passos de estudo.',
  simulado:
    'Crie um simulado preparatório de certificação com questões realistas e gabarito comentado. Deixe explícito que as questões são um simulado de estudo gerado por IA e NÃO constituem exame oficial de nenhuma instituição.',
  portfolio:
    'Sugira projetos práticos de portfólio relevantes para o mercado, incluindo escopo, tecnologias, etapas e critérios de qualidade.',
  career:
    'Analise o perfil atual, identifique possíveis lacunas de competência, recomende certificações compatíveis e sugira próximos passos concretos de carreira.',
};

export async function chatWithSkillPathAI(input: AiChatInput): Promise<string> {
  const ai = getGeminiClient();

  const modeHint = MODE_INSTRUCTIONS[input.mode] || MODE_INSTRUCTIONS.mentor;
  const levelLabel =
    input.knowledgeLevel === 'iniciante'
      ? 'Iniciante'
      : input.knowledgeLevel === 'avancado'
      ? 'Avançado'
      : 'Intermediário';

  const systemInstruction = [
    'Você é o SkillPath AI, orientador educacional e profissional da plataforma SkillPath.',
    'Responda sempre em português brasileiro claro, bem estruturado e prático.',
    `Adapte profundidade, exemplos e vocabulário ao nível declarado do usuário: ${levelLabel}.`,
    input.userObjective ? `Objetivo profissional do usuário: ${input.userObjective}.` : '',
    input.userSkills && input.userSkills.length > 0
      ? `Competências atuais do usuário: ${input.userSkills.join(', ')}.`
      : '',
    input.activeTrackTitles && input.activeTrackTitles.length > 0
      ? `Trilhas em foco: ${input.activeTrackTitles.join(', ')}.`
      : '',
    modeHint,
    'Nunca invente links oficiais que não conheça com certeza ou garanta aprovação em exames. Seja honesto sobre pré-requisitos e deixe claro quando sugerir simulados de estudo.',
  ]
    .filter(Boolean)
    .join('\n');

  const historyLines = (input.history || [])
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'Usuário' : 'SkillPath AI'}: ${m.content}`)
    .join('\n\n');

  const prompt = historyLines
    ? `Contexto recente da conversa:\n${historyLines}\n\nNova solicitação do usuário:\n${input.message}`
    : input.message;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('EMPTY_AI_RESPONSE');
  }
  return text;
}

export interface GeneratedTrackPayload {
  title: string;
  role: string;
  description: string;
  level: 'iniciante' | 'intermediario' | 'avancado';
  estimatedHours: number;
  skills: string[];
  prerequisites: string[];
  recommendedProjects: string[];
  expectedOutcome: string;
  steps: { title: string; description: string; estimatedHours: number }[];
}

export async function generateCustomTrackWithAI(params: {
  goal: string;
  level: 'iniciante' | 'intermediario' | 'avancado';
  hoursPerWeek: number;
}): Promise<GeneratedTrackPayload> {
  const ai = getGeminiClient();

  const prompt = `Crie uma trilha de aprendizagem profissional estruturada em português brasileiro para o objetivo: "${params.goal}". Nível inicial: ${params.level}. Disponibilidade semanal: ${params.hoursPerWeek} horas/semana. Inclua entre 6 e 10 etapas progressivas.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'Você é um arquiteto curricular da plataforma SkillPath. Retorne estritamente JSON válido seguindo o schema.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          role: { type: Type.STRING },
          description: { type: Type.STRING },
          level: { type: Type.STRING },
          estimatedHours: { type: Type.INTEGER },
          skills: { type: Type.ARRAY, items: { type: Type.STRING } },
          prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedProjects: { type: Type.ARRAY, items: { type: Type.STRING } },
          expectedOutcome: { type: Type.STRING },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                estimatedHours: { type: Type.INTEGER },
              },
            },
          },
        },
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw) as Partial<GeneratedTrackPayload>;

  const safeLevel =
    parsed.level === 'iniciante' || parsed.level === 'avancado'
      ? parsed.level
      : 'intermediario';

  return {
    title: parsed.title || params.goal,
    role: parsed.role || params.goal,
    description: parsed.description || 'Trilha personalizada gerada via SkillPath AI.',
    level: safeLevel,
    estimatedHours: Number(parsed.estimatedHours) || 80,
    skills: Array.isArray(parsed.skills) ? parsed.skills.slice(0, 10) : [],
    prerequisites: Array.isArray(parsed.prerequisites) ? parsed.prerequisites.slice(0, 6) : [],
    recommendedProjects: Array.isArray(parsed.recommendedProjects)
      ? parsed.recommendedProjects.slice(0, 5)
      : [],
    expectedOutcome:
      parsed.expectedOutcome || 'Domínio prático dos fundamentos e projetos aplicados da área.',
    steps:
      Array.isArray(parsed.steps) && parsed.steps.length > 0
        ? parsed.steps.slice(0, 12).map((s) => ({
            title: s.title || 'Etapa de estudo',
            description: s.description || '',
            estimatedHours: Math.max(2, Number(s.estimatedHours) || 10),
          }))
        : [
            {
              title: 'Fundamentos da competência',
              description: 'Base conceitual e primeiros exercícios.',
              estimatedHours: 16,
            },
          ],
  };
}
