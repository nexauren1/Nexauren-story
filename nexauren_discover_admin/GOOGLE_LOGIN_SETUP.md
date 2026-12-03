# Início de sessão Google — Nexauren Discover Admin

A aplicação Android de Administração utiliza a página privada de autenticação do próprio site:

- Página de autenticação: `https://nexaurenstory.com/discover/native-login/`
- Projecto Firebase: `nexauren-story-e8327`
- Identificador Android: `com.nexauren.discoveradmin`
- Esquema de retorno Android: `nexauren-discover-admin://auth`

## Configuração no Firebase

1. Abre o projecto `nexauren-story-e8327` na consola Firebase.
2. Em **Authentication → Sign-in method**, confirma que o fornecedor **Google** está activo.
3. Em **Authentication → Settings → Authorized domains**, confirma que `nexaurenstory.com` está autorizado.
4. Confirma que a conta proprietária está verificada e tem a função `owner` activa em Nexauren Discover.

## Como funciona

1. A aplicação abre a página privada do Nexauren no navegador.
2. A Google autentica a conta na sua própria página.
3. A página devolve um token Google através do esquema Android registado no manifesto.
4. A aplicação troca o token por uma sessão Firebase e valida a função administrativa no servidor.

A palavra-passe Google nunca é introduzida nem armazenada na aplicação. O servidor continua a validar a função `owner`; iniciar sessão não concede acesso administrativo por si só.

## Compilação

O workflow do GitHub cria um APK de depuração e guarda uma chave de assinatura estável para que futuras versões possam actualizar a mesma instalação. O SHA-1 da chave é apresentado nos registos do workflow.
