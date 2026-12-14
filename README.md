🚀 SkillPath — Your Professional Learning Hub

O SkillPath é uma plataforma inteligente de gestão e acompanhamento de desenvolvimento profissional. O sistema centraliza trilhas de aprendizado, controle de horas estudadas, credenciais e conta com um assistente de Inteligência Artificial integrado (Google Gemini) para personalizar planos de estudo e responder dúvidas de acordo com o nível do usuário.

✨ Funcionalidades Principais

• Painel de Evolução Personalizado: Acompanhamento visual de nível técnico, objetivo de carreira atual e métricas de progresso geral.
• Gestão de Aprendizado: Controle detalhado de cursos em andamento, lista de desejos, cursos concluídos, credenciais registradas e total de horas estudadas.
• Registro Rápido de Atividades: Modal/fluxo dedicado para registrar horas de estudo e atualizar o progresso.
• Busca Inteligente: Barra de pesquisa para localizar cursos, instituições, trilhas ou certificações.
• SkillPath AI (Assistente Integrado):
	• Interface de chat moderna com histórico de conversas e sugestões de perguntas.
	• Respostas adaptadas dinamicamente ao nível de conhecimento do usuário.
	• Integração segura com a API Gemini no ambiente de servidor, protegendo as chaves de API contra exposição no cliente/navegador.

🛠️ Tecnologias Utilizadas

• Frontend: React / TypeScript / Tailwind CSS (ajuste conforme os arquivos gerados no seu projeto)
• Inteligência Artificial: Google Gemini API
• Ambiente de Prototipação: Google AI Studio

⚙️ Configuração e Instalação

Para rodar este projeto localmente, siga os passos abaixo:

1. Pré-requisitos

• Node.js instalado (versão 18 ou superior)
• Uma chave de API válida do Google AI Studio (Gemini)

2. Clonar o repositório

bash
git clone https://github.com/SEU-USUARIO/skillpath.git
cd skillpath
Use o código com cuidado.

3. Instalar as dependências

bash
npm install
Use o código com cuidado.

4. Configurar as variáveis de ambiente

Crie um arquivo .env na raiz do projeto (ou .env.local, dependendo da estrutura) e adicione sua chave da API do Gemini de forma segura:
env
GEMINI_API_KEY=sua_chave_api_aqui
Use o código com cuidado.
⚠️ Importante: Nunca suba o arquivo .env para o GitHub e não exponha sua chave de API no código público ou diretamente no navegador. Certifique-se de que o .env está listado no seu .gitignore.

5. Executar o projeto

bash
npm run dev
Use o código com cuidado.
Acesse o endereço exibido no terminal (geralmente http://localhost:5173 ou http://localhost:3000).

📁 Estrutura Sugerida do Projeto

Mostrar código
Baixar SVG do diagrama

📄 Licença

Este projeto foi desenvolvido para fins de estudo e portfólio. Sinta-se à vontade para explorar e adaptar.
