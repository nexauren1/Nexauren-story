# Configuração do início de sessão Google

Esta aplicação é privada e destina-se à administração pessoal do Nexauren Discover.

## Dados da aplicação

- Projeto Firebase: `nexauren-story-e8327`
- Identificador Android: `com.nexauren.discoveradmin`
- Nome da variável de compilação: `GOOGLE_WEB_CLIENT_ID`
- Versão Android: `0.2.0`

## Configuração única no Firebase

1. Abre a consola Firebase e selecciona o projecto `nexauren-story-e8327`.
2. Em **Authentication → Sign-in method**, confirma que o fornecedor **Google** está activo.
3. Em **Project settings → Your apps**, regista a aplicação Android com o identificador `com.nexauren.discoveradmin`, ou abre a aplicação já registada e adiciona-lhe a impressão digital SHA-1.
4. Para obter a impressão digital SHA-1 da chave de teste, abre a execução do workflow **Build Nexauren Discover Admin (Kotlin)** no GitHub e consulta o resumo da execução. O workflow mostra a SHA-1. A chave de teste é guardada em cache para manter a impressão digital entre compilações.
5. Na configuração do fornecedor Google/Firebase ou em **Google Cloud → APIs & Services → Credentials**, identifica o **ID de cliente OAuth Web** correspondente ao mesmo projecto Firebase. Não uses a chave da API Firebase como ID de cliente OAuth.

## Configuração no GitHub

1. Abre o repositório `nexauren1/Nexauren-story`.
2. Vai a **Settings → Secrets and variables → Actions**.
3. Cria um *repository secret* com o nome exacto `GOOGLE_WEB_CLIENT_ID`.
4. No valor, coloca o ID de cliente OAuth Web do projecto `nexauren-story-e8327` (termina normalmente em `.apps.googleusercontent.com`).
5. Guarda o secret e executa novamente o workflow na branch `staging`, ou faz uma nova alteração nos ficheiros Android para iniciar uma compilação.

## Segurança e autorização

O botão Google só fica activo quando o ID de cliente Web está disponível durante a compilação. O token Google é trocado por uma sessão Firebase. A API Nexauren Discover continua a validar o token Firebase e a função de administrador; iniciar sessão com Google, por si só, não concede permissões de administrador.

A entrada por e-mail e palavra-passe mantém-se disponível como alternativa. Nunca introduzas a palavra-passe da tua conta Google no formulário de e-mail da aplicação.
