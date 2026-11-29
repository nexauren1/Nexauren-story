# Nexauren Admin (Flutter / Dart)

Aplicação Android privada para gerir o catálogo da Nexauren Store. Na primeira fase gere apenas aplicações Android próprias.

## Funcionalidades preparadas

- Login por Firebase Authentication (e-mail e palavra-passe).
- Verificação de autorização pelo custom claim Firebase **admin: true**.
- Resumo do catálogo: publicadas, rascunhos e arquivadas.
- Importação inicial dos cinco registos de aplicações já existentes.
- Criação e edição de aplicações.
- Registo de versões, notas de lançamento, requisitos Android, SHA-256 e links de APK.
- Publicação confirmada de uma versão e manutenção do histórico anterior.
- Arquivo e reativação de aplicações.
- Tema claro/escuro e interface preparada para telemóveis e tablets.

## Configuração Firebase obrigatória

O site usa o projeto Firebase **nexauren-story-e8327**. O Admin precisa de uma aplicação Android registada separadamente no mesmo projeto.

1. Abre Firebase Console → projeto **nexauren-story-e8327** → Adicionar aplicação → Android.
2. Usa exatamente o package name **com.nexauren.admin**.
3. Conclui o registo e copia o **Firebase App ID Android**.
4. Substitui **REPLACE_WITH_ANDROID_APP_ID** em **lib/firebase_options.dart** pelo App ID Android recebido.
5. Em Authentication → Sign-in method, confirma que E-mail/Palavra-passe está ativo.
6. Abre Authentication → Users e copia o UID da conta que vai gerir a Store. Essa conta tem de estar criada previamente no Firebase Authentication.
7. Em Firestore Database, cria a coleção **admins** e um documento cujo ID é exatamente esse UID. Define os campos **active** (boolean: true) e **role** (string: owner). A aplicação verifica o registo antes de abrir o painel.
8. Publica as novas **firestore.rules** do repositório principal no Firestore.

Por segurança, as regras bloqueiam todas as escritas na coleção admins a partir de aplicações. Só o proprietário do projeto, através da Firebase Console, deve criar ou alterar esses registos. O Admin também reconhece o custom claim **admin: true**, caso já exista.

## Gerar a estrutura Android e executar

Instala Flutter 3.50 ou superior e Dart 3.14 ou superior. A interface usa o pacote oficial material_ui, separado do SDK a partir das versões recentes do Flutter. A partir desta pasta:

    flutter create --platforms=android --project-name admin --org com.nexauren .
    flutter pub get
    flutter analyze
    flutter run

Confirma **applicationId com.nexauren.admin** em android/app/build.gradle.kts.

Para compilar o APK:

    flutter build apk --release

## Fluxo de publicação

1. Compila e testa o APK da aplicação que vais atualizar.
2. Cria uma GitHub Release no repositório dessa aplicação e anexa o ficheiro APK.
3. Copia a ligação HTTPS direta para o asset APK da release.
4. No Admin, abre a aplicação e escolhe **Nova versão**.
5. Regista o nome da versão, versionCode, Android mínimo, notas e ligação do APK.
6. A versão fica em rascunho. Confirma o ficheiro e escolhe **Rever e publicar versão**.
7. Após a confirmação, o site recebe a nova versão pelo Firestore e mostra o botão **Baixar APK**.

Exemplo do formato de uma ligação direta:

    https://github.com/OWNER/REPOSITORY/releases/download/TAG/APP.apk

Não coloques tokens pessoais, chaves de acesso ou service accounts dentro do APK. A GitHub Release deve ser pública para que visitantes descarreguem sem autenticação.

## Limites conscientes

- O Admin gere metadados e ligações. O carregamento do APK para GitHub Releases é feito no GitHub.
- Não existe marketplace nem gestão de aplicações de terceiros.
- Não existe faturação, assinatura ou plano Premium.
- A autorização real está nas regras Firestore e no custom claim, não na aparência do painel.
- Antes de distribuir, testa login de administrador, criação de rascunho, publicação de versão e instalação de APK a partir do site.
