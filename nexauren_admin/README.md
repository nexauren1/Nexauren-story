# Nexauren Admin (Flutter / Dart)

Aplicação Android privada para gerir o catálogo da Nexauren Store. Na primeira fase gere apenas aplicações Android próprias.

## Funcionalidades

- Login por Firebase Authentication (e-mail e palavra-passe).
- Verificação de autorização pelo custom claim Firebase **admin: true** ou pelo registo pessoal na coleção **admins**.
- Resumo do catálogo: publicadas, rascunhos e arquivadas.
- Importação inicial dos cinco registos de aplicações da Nexauren.
- Criação e edição de aplicações.
- Seleção e envio de APK diretamente do telemóvel para o Firebase Storage.
- Barra de progresso e cancelamento do envio.
- Registo de versões, notas de lançamento, requisitos Android, SHA-256 e links de APK.
- Publicação confirmada de uma versão e manutenção do histórico anterior.
- Arquivo e reativação de aplicações.

## Configuração Firebase

A configuração Android foi atualizada a partir do `google-services.json` fornecido para o projeto Firebase **nexauren-story-e8327**:

- Package name: **com.nexauren.admin**
- Firebase Android App ID: configurado em `lib/firebase_options.dart`.
- Firebase project ID: **nexauren-story-e8327**.
- Storage bucket: **nexauren-story-e8327.firebasestorage.app**.

O Admin inicializa o Firebase com `FirebaseOptions` explícitas em Dart. O workflow não precisa copiar o ficheiro `google-services.json` para a pasta Android gerada.

### Configuração da consola

1. Authentication → Sign-in method: ativa **E-mail/Palavra-passe**.
2. Authentication → Users: cria ou confirma a conta administradora e copia o respetivo UID.
3. Firestore Database: cria a coleção **admins** e um documento cujo ID seja exatamente esse UID.
4. Define **active** (boolean: `true`) e **role** (string: `owner`) nesse documento.
5. Publica no Firestore as regras do ficheiro `firestore.rules` do repositório principal.
6. Publica no Firebase Storage as regras do ficheiro `storage.rules` do repositório principal. As regras do Storage consultam o documento de administrador no Firestore e limitam o envio dos APKs a 200 MB.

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

## Enviar e publicar uma versão

1. Compila e testa o APK da aplicação que vais atualizar.
2. No Admin, abre a aplicação e escolhe **Nova versão**.
3. Preenche o nome da versão, versionCode e Android mínimo.
4. Escolhe **Escolher APK e enviar**. O Admin carrega o ficheiro para `store-apks/{appId}/` no Firebase Storage, mostra o progresso e preenche o link e o tamanho.
5. Adiciona notas, SHA-256 e, opcionalmente, uma página da GitHub Release.
6. Guarda como rascunho. Confirma a versão e o ficheiro, depois escolhe **Rever e publicar versão**.

Também é possível colar manualmente uma ligação HTTPS direta para um APK alojado no domínio Nexauren, numa GitHub Release pública da conta `nexauren1` ou no Firebase Storage.

Os APKs enviados pelo Admin têm leitura pública por endereço direto e escrita reservada a contas administradoras. As regras bloqueiam listagem pública e eliminação de ficheiros.

## Limites atuais

- O upload do APK é suportado, mas a configuração de regras do Firebase continua a precisar de publicação na consola ou Firebase CLI.
- Não existe marketplace nem gestão de aplicações de terceiros.
- Não existe faturação, assinatura ou plano Premium.
- A autorização real está nas regras Firestore/Storage e no custom claim, não na aparência do painel.
- Antes de distribuir, testa login de administrador, upload, criação de rascunho, publicação e download/instalação do APK no site.
