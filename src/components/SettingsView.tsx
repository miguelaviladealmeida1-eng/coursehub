import React from 'react';
import {
  CheckCircle2,
  Database,
  Globe,
  Info,
  LogOut,
  Moon,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import type { UserProfile } from '../types';
import type { AuthUser } from '../utils/api';

interface SettingsViewProps {
  profile: UserProfile;
  authUser: AuthUser | null;
  geminiConfigured: boolean;
  firebaseConfigured: boolean;
  onToggleTheme: (theme: 'dark' | 'light') => void;
  onChangeLanguage: (lang: 'pt-BR' | 'en') => void;
  onOpenAuth: (mode: 'login' | 'register' | 'forgot') => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  authUser,
  geminiConfigured,
  firebaseConfigured,
  onToggleTheme,
  onChangeLanguage,
  onOpenAuth,
  onLogout,
}) => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Configurações
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Preferências visuais, idioma, gerenciamento da conta e status dos serviços conectados.
        </p>
      </div>

      {/* Account & Auth */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-blue-500" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Conta e autenticação
          </h2>
        </div>

        {authUser ? (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Conectado como {authUser.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {authUser.email} · Workspace privado persistido no servidor
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair da conta
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Navegando no modo demonstração
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Crie uma conta gratuita ou faça login para isolar seus cursos, trilhas, anotações e certificações no seu perfil pessoal.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
              >
                Criar conta
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Appearance & Language */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Aparência da interface
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tema escuro como padrão, com alternância instantânea para tema claro.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
            <button
              type="button"
              onClick={() => onToggleTheme('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                profile.theme === 'dark'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Escuro
            </button>
            <button
              type="button"
              onClick={() => onToggleTheme('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                profile.theme === 'light'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Claro
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-blue-500" />
              Idioma da plataforma
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Conteúdo principal em Português (Brasil), preparado para expansão multi-idioma.
            </p>
          </div>

          <select
            value={profile.language}
            onChange={(e) => onChangeLanguage(e.target.value as 'pt-BR' | 'en')}
            aria-label="Idioma da interface"
            className="px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            <option value="pt-BR">Português (Brasil)</option>
            <option value="en">English (em preparação)</option>
          </select>
        </div>
      </section>

      {/* Integrations Status */}
      <section className="p-6 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Serviços e integrações do ambiente
        </h2>

        <div className="space-y-3 text-xs">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
            <Database className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                Persistência e Autenticação:{' '}
                {firebaseConfigured ? 'Firebase Firestore & Auth' : 'Servidor Express local com hash scrypt'}
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                {firebaseConfigured
                  ? 'Firebase provisionado e conectado.'
                  : 'O provisionamento do Firebase Authentication/Firestore não foi habilitado neste projeto. Contas, senhas (hash scrypt), trilhas, cursos, anotações e certificações são persistidos de forma privada no servidor Express.'}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                SkillPath AI (Gemini API no servidor)
                {geminiConfigured && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                {geminiConfigured
                  ? 'GEMINI_API_KEY detectada no servidor. O assistente educacional e a criação de trilhas com IA estão ativos.'
                  : 'Para ativar o SkillPath AI, adicione a variável de ambiente GEMINI_API_KEY no painel Settings > Secrets do ambiente.'}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-3">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="text-slate-600 dark:text-slate-400">
              Catálogo demonstrativo: os links oficiais apontam para os portais públicos das instituições listadas; avaliações numéricas e estimativas de horas de catálogo são exibidas como dados demonstrativos.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
