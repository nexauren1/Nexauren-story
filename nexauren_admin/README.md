# Nexauren Admin (Flutter / Dart)

Aplicação Android privada para gerir o catálogo da Nexauren Store. Na primeira fase gere apenas aplicações Android próprias.

## Funcionalidades

- Login por Firebase Authentication (e-mail e palavra-passe).
- Verificação de autorização pelo custom claim Firebase **admin: true** ou pelo registo pessoal na coleção **admins**.
- Resumo do catálogo: publicadas, rascunhos e arquivadas.
- Importação inicial dos cinco registos de aplicações da Nexauren.
- Criação e edição de aplicações.
- Registo de versões, notas de lançamento, requisitos Android, SHA-256 e links de APK.
- Publicação confirmada de uma versão e manutenção do histórico anterior.
- Arquivo e reativação de aplicações.

## Configuração Firebase

A configuração Android foi atualizada a partir do `google-services.json` enviado para o projeto Firebase **nexauren-story-e8327**:

- Package name: **com.nexauren.admin**
- Firebase Android App ID: configurado em `lib/firebase_options.dart`.
- Firebase project ID: **nexauren-story-e8327**.

O Admin inicializa o Firebase com `FirebaseOptions` explícitas em Dart. O workflow atual não precisa copiar o ficheiro `google-services.json` para a pasta Android gerada.

Na consola Firebase, confirma os seguintes pontos:

1. Authentication → Sign-in method: **E-mail/Palavra-passe** ativo.
2. Authentication → Users: cria ou confirma a conta administradora e copia o respetivo UID.
3. Firestore Database: cria a coleção **admins** e um documento cujo ID seja exatamente esse UID.
4. Define **active** (boolean: `true`) e **role** (string: `owner`) nesse documento.
5. Publica no Firestore as regras do ficheiro `firestore.rules` do repositório principal.

As regras bloqueiam escritas na coleção **admins** a partir de aplicações. Os registos de administradores devem ser criados ou alterados na Firebase Console ou por um ambiente administrativo confiável. O Admin também reconhece o custom claim **admin: true**.

## Gerar e executar

A partir desta pasta, com Flutter e Dart compatíveis com o `pubspec.yaml`:

    flutter create --platforms=android --project-name admin --org com.nexauren .
    flutter pub get
    flutter analyze
    flutter test
    flutter run

O package Android esperado é **com.nexauren.admin**.

Para compilar o APK:

    flutter build apk --release

O workflow `.github/workflows/admin-build.yml` executa análise estática, testes e build debug quando o código do Admin é alterado.

## Fluxo de publicação

1. Compila e testa o APK da aplicação que vais atualizar.
2. Cria uma GitHub Release no repositório dessa aplicação e anexa o APK.
3. Copia a ligação HTTPS direta para o asset APK da release.
4. No Admin, abre a aplicação e escolhe **Nova versão**.
5. Regista o nome da versão, versionCode, Android mínimo, notas e ligação do APK.
6. A versão fica em rascunho. Confirma o ficheiro e escolhe **Rever e publicar versão**.
7. Após a confirmação, o site recebe a nova versão pelo Firestore e mostra o botão **Baixar APK**.

Exemplo de uma ligação direta:

    https://github.com/OWNER/REPOSITORY/releases/download/TAG/APP.apk

Não coloques tokens pessoais, chaves privadas ou service accounts dentro do APK. A GitHub Release deve ser pública para permitir downloads sem autenticação.

## Limites atuais

- O Admin gere metadados e ligações; ainda não envia APKs para o Storage diretamente a partir do telemóvel.
- O APK deve estar alojado num domínio Nexauren, numa GitHub Release da conta `nexauren1` ou no Firebase Storage.
- Não existe marketplace nem gestão de aplicações de terceiros.
- Não existe faturação, assinatura ou plano Premium.
- A autorização real está nas regras Firestore e no custom claim, não na aparência do painel.
- Antes de distribuir, testa login de administrador, criação de rascunho, publicação de versão e instalação do APK a partir do site.
