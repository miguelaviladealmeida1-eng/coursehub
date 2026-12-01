import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ChatConversation, ChatMessage, CourseLevel, WorkspaceData } from '../types';
import { sendAiChat } from '../utils/api';
import { computeTrackProgress } from '../utils/learningLogic';

interface SkillPathAIViewProps {
  workspace: WorkspaceData;
  geminiConfigured: boolean;
  onUpdateConversations: (conversations: ChatConversation[]) => void;
  onUpdateKnowledgeLevel: (level: CourseLevel) => void;
}

const MODES = [
  { id: 'mentor', label: 'Orientação técnica' },
  { id: 'roadmap', label: 'Plano e trilha' },
  { id: 'quiz', label: 'Gerar exercícios' },
  { id: 'evaluate', label: 'Avaliar resposta' },
  { id: 'summary', label: 'Resumir conteúdo' },
  { id: 'simulado', label: 'Simulado de certificação' },
  { id: 'portfolio', label: 'Projetos de portfólio' },
  { id: 'career', label: 'Lacunas e carreira' },
];

const SUGGESTIONS = [
  'Recomende os próximos 3 cursos para meu objetivo atual e nível de conhecimento.',
  'Monte um plano de estudos de 4 semanas para APIs REST, SQL e Docker.',
  'Gere um quiz com 4 questões sobre arquitetura cloud e avalie minhas respostas.',
  'Crie um simulado preparatório de 5 questões no estilo AWS Cloud Practitioner com gabarito comentado.',
  'Quais projetos de portfólio devo construir para me destacar na área escolhida?',
];

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const renderedParts = parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={pIdx} className="font-semibold text-slate-900 dark:text-slate-100">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={pIdx}>{part}</React.Fragment>;
    });

    return (
      <p key={idx} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {renderedParts}
      </p>
    );
  });
}

export const SkillPathAIView: React.FC<SkillPathAIViewProps> = ({
  workspace,
  geminiConfigured,
  onUpdateConversations,
  onUpdateKnowledgeLevel,
}) => {
  const conversations = workspace.chatConversations;
  const [activeConvId, setActiveConvId] = useState<string>(conversations[0]?.id || '');
  const [mode, setMode] = useState<string>('mentor');
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || conversations[0],
    [conversations, activeConvId]
  );

  const activeTrackTitles = useMemo(
    () =>
      workspace.tracks
        .filter((t) => computeTrackProgress(t).completedSteps > 0)
        .map((t) => t.title),
    [workspace.tracks]
  );

  const handleNewConversation = () => {
    const id = `conv-${Date.now()}`;
    const newConv: ChatConversation = {
      id,
      title: 'Nova conversa de orientação',
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          content:
            'Olá! Estou pronto para ajudar com planos de estudo, explicações técnicas, exercícios, simulados preparatórios ou próximos passos na sua carreira.',
          timestamp: new Date().toISOString(),
          mode: 'mentor',
        },
      ],
    };
    onUpdateConversations([newConv, ...conversations]);
    setActiveConvId(id);
    setError(null);
  };

  const handleDeleteConversation = (id: string) => {
    const remaining = conversations.filter((c) => c.id !== id);
    if (remaining.length === 0) {
      handleNewConversation();
      return;
    }
    onUpdateConversations(remaining);
    if (activeConv?.id === id) {
      setActiveConvId(remaining[0].id);
    }
  };

  const handleSend = async (customText?: string) => {
    const messageText = (customText ?? prompt).trim();
    if (!messageText || sending) return;
    setError(null);

    const targetConv: ChatConversation = activeConv || {
      id: `conv-${Date.now()}`,
      title: messageText.slice(0, 42),
      updatedAt: new Date().toISOString(),
      messages: [],
    };

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: messageText,
      timestamp: new Date().toISOString(),
      mode,
    };

    const updatedWithUser: ChatConversation = {
      ...targetConv,
      title:
        targetConv.messages.length <= 1
          ? messageText.slice(0, 46)
          : targetConv.title,
      updatedAt: new Date().toISOString(),
      messages: [...targetConv.messages, userMsg],
    };

    const nextListWithUser = conversations.some((c) => c.id === targetConv.id)
      ? conversations.map((c) => (c.id === targetConv.id ? updatedWithUser : c))
      : [updatedWithUser, ...conversations];

    onUpdateConversations(nextListWithUser);
    setActiveConvId(updatedWithUser.id);
    if (!customText) setPrompt('');
    setSending(true);

    try {
      const { reply } = await sendAiChat({
        message: messageText,
        mode,
        knowledgeLevel: workspace.profile.knowledgeLevel,
        userObjective: workspace.profile.objective,
        userSkills: [...workspace.profile.skills, ...workspace.profile.technologies],
        activeTrackTitles,
        history: targetConv.messages.map((m) => ({ role: m.role, content: m.content })),
      });

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: new Date().toISOString(),
        mode,
      };

      const finalConv: ChatConversation = {
        ...updatedWithUser,
        updatedAt: new Date().toISOString(),
        messages: [...updatedWithUser.messages, assistantMsg],
      };

      onUpdateConversations(
        nextListWithUser.map((c) => (c.id === finalConv.id ? finalConv : c))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao consultar o SkillPath AI.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-500" />
            SkillPath AI
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Orientador educacional e de carreira adaptado ao seu nível de conhecimento.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="ai-level" className="text-xs text-slate-500 dark:text-slate-400">
            Seu nível:
          </label>
          <select
            id="ai-level"
            value={workspace.profile.knowledgeLevel}
            onChange={(e) => onUpdateKnowledgeLevel(e.target.value as CourseLevel)}
            className="px-3 py-1.5 text-xs rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800"
          >
            <option value="iniciante">Iniciante</option>
            <option value="intermediario">Intermediário</option>
            <option value="avancado">Avançado</option>
          </select>
        </div>
      </div>

      {!geminiConfigured && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            A variável <strong>GEMINI_API_KEY</strong> ainda não foi detectada no servidor. Configure a chave no painel <strong>Settings &gt; Secrets</strong> para ativar respostas do modelo Gemini em produção.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 min-h-[560px]">
        {/* Conversations Sidebar */}
        <aside className="p-4 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleNewConversation}
            className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Nova conversa
          </button>

          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-1">
            Histórico ({conversations.length})
          </p>

          <ul className="space-y-1 flex-1 overflow-y-auto">
            {conversations.map((conv) => (
              <li key={conv.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveConvId(conv.id)}
                  className={`flex-1 text-left px-3 py-2 rounded-lg text-xs truncate transition-colors ${
                    activeConv?.id === conv.id
                      ? 'bg-blue-600/10 text-blue-600 dark:text-blue-400 font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {conv.title}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteConversation(conv.id)}
                  aria-label={`Excluir conversa ${conv.title}`}
                  className="p-1.5 text-slate-400 hover:text-red-500 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Chat Area */}
        <section className="lg:col-span-3 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
          {/* Mode Selector */}
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === m.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4 max-h-[420px]">
            {activeConv?.messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-xs sm:text-sm space-y-1 ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-line">{msg.content}</p>
                  ) : (
                    <div className="space-y-1">{renderFormattedText(msg.content)}</div>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  Elaborando resposta...
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Suggestions */}
          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
              Sugestões rápidas:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSend(s)}
                  disabled={sending}
                  className="text-left px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-blue-500 text-[11px] text-slate-700 dark:text-slate-300 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Pergunte sobre cursos, explique um conceito, peça um simulado ou plano de carreira..."
              aria-label="Mensagem para SkillPath AI"
              className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={sending || !prompt.trim()}
              aria-label="Enviar mensagem"
              className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Enviar
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
