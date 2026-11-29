import 'package:firebase_auth/firebase_auth.dart';
import 'package:material_ui/material_ui.dart';

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _busy = false;
  bool _hidePassword = true;
  String? _message;

  @override
  void dispose() { _email.dispose(); _password.dispose(); super.dispose(); }

  Future<void> _signIn() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() { _busy = true; _message = null; });
    try {
      await FirebaseAuth.instance.signInWithEmailAndPassword(email: _email.text.trim(), password: _password.text);
    } on FirebaseAuthException catch (error) {
      setState(() => _message = switch (error.code) {
        'invalid-email' => 'O endereço de e-mail não é válido.',
        'invalid-credential' || 'user-not-found' || 'wrong-password' => 'E-mail ou palavra-passe incorretos.',
        'too-many-requests' => 'Demasiadas tentativas. Tenta novamente mais tarde.',
        'network-request-failed' => 'Falha de ligação. Verifica a Internet.',
        'user-disabled' => 'Esta conta foi desativada.',
        _ => 'Não foi possível iniciar sessão. Código: ' + error.code,
      });
    } catch (_) {
      setState(() => _message = 'Ocorreu um erro inesperado. Tenta novamente.');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _resetPassword() async {
    final address = _email.text.trim();
    if (address.isEmpty) { setState(() => _message = 'Escreve o teu e-mail para receberes o link de recuperação.'); return; }
    try {
      await FirebaseAuth.instance.sendPasswordResetEmail(email: address);
      if (mounted) setState(() => _message = 'Enviámos um link de recuperação para o teu e-mail.');
    } on FirebaseAuthException catch (error) {
      if (mounted) setState(() => _message = 'Não foi possível enviar o link. Código: ' + error.code);
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF071126), Color(0xFF102A55), Color(0xFF071126)])),
        child: SafeArea(child: Center(child: SingleChildScrollView(
          padding: const EdgeInsets.all(22),
          child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 460), child: Card(
            color: theme.brightness == Brightness.dark ? const Color(0xFF0C1D3A) : Colors.white,
            child: Padding(padding: const EdgeInsets.all(26), child: Form(
              key: _formKey,
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Row(children: [
                  Container(width: 48, height: 48, alignment: Alignment.center, decoration: BoxDecoration(borderRadius: BorderRadius.circular(15), gradient: const LinearGradient(colors: [Color(0xFF00B8A9), Color(0xFF145BFF), Color(0xFFF34F9B)])), child: const Text('N', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 26))),
                  const SizedBox(width: 13),
                  const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('NEXAUREN', style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 2)), Text('ADMIN CONSOLE', style: TextStyle(fontSize: 10, letterSpacing: 1.3, color: Color(0xFF7F94B7)))]),
                ]),
                const SizedBox(height: 30),
                Text('O teu centro de controlo.', style: theme.textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w900, letterSpacing: -0.8)),
                const SizedBox(height: 8),
                Text('Inicia sessão com uma conta autorizada para gerir aplicações e versões.', style: theme.textTheme.bodyMedium?.copyWith(color: theme.colorScheme.onSurfaceVariant, height: 1.6)),
                const SizedBox(height: 24),
                TextFormField(controller: _email, keyboardType: TextInputType.emailAddress, autofillHints: const [AutofillHints.username], decoration: const InputDecoration(labelText: 'E-mail', prefixIcon: Icon(Icons.alternate_email_rounded)), validator: (value) => value == null || !value.contains('@') ? 'Introduz um e-mail válido.' : null),
                const SizedBox(height: 14),
                TextFormField(
                  controller: _password, obscureText: _hidePassword, autofillHints: const [AutofillHints.password],
                  decoration: InputDecoration(labelText: 'Palavra-passe', prefixIcon: const Icon(Icons.lock_outline_rounded), suffixIcon: IconButton(onPressed: () => setState(() => _hidePassword = !_hidePassword), icon: Icon(_hidePassword ? Icons.visibility_rounded : Icons.visibility_off_rounded))),
                  validator: (value) => value == null || value.length < 6 ? 'Introduz a palavra-passe.' : null,
                  onFieldSubmitted: (_) { if (!_busy) _signIn(); },
                ),
                if (_message != null) ...[
                  const SizedBox(height: 14),
                  Container(padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: theme.colorScheme.errorContainer, borderRadius: BorderRadius.circular(12)), child: Text(_message!, style: TextStyle(color: theme.colorScheme.onErrorContainer, fontSize: 12))),
                ],
                const SizedBox(height: 18),
                SizedBox(height: 50, child: FilledButton.icon(onPressed: _busy ? null : _signIn, icon: _busy ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.login_rounded), label: Text(_busy ? 'A validar acesso…' : 'Entrar no painel'))),
                Align(alignment: Alignment.center, child: TextButton(onPressed: _busy ? null : _resetPassword, child: const Text('Recuperar palavra-passe'))),
                const SizedBox(height: 8),
                const Center(child: Text('ACESSO PRIVADO · FIREBASE AUTH', style: TextStyle(fontSize: 9, letterSpacing: 1.2, color: Color(0xFF7F94B7)))),
              ]),
            )),
          )),
        ))),
      ),
    );
  }
}
