import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:material_ui/material_ui.dart';

import 'firebase_options.dart';
import 'screens/auth_screen.dart';
import 'screens/dashboard_screen.dart';

const brandBlue = Color(0xFF145BFF);
const brandTeal = Color(0xFF00B8A9);
const brandGreen = Color(0xFF12A86B);
const brandPink = Color(0xFFF34F9B);
const brandRed = Color(0xFFE53950);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  String? bootstrapError;
  if (!DefaultFirebaseOptions.isConfigured) {
    bootstrapError = 'Falta configurar a aplicação Android no Firebase. Segue o guia em nexauren_admin/README.md.';
  } else {
    try {
      await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
    } catch (error) {
      bootstrapError = 'Não foi possível iniciar o Firebase: ' + error.toString();
    }
  }
  runApp(NexaurenAdminApp(bootstrapError: bootstrapError));
}

class NexaurenAdminApp extends StatelessWidget {
  const NexaurenAdminApp({super.key, this.bootstrapError});
  final String? bootstrapError;

  @override
  Widget build(BuildContext context) {
    final lightScheme = ColorScheme.fromSeed(seedColor: brandBlue, brightness: Brightness.light);
    final darkScheme = ColorScheme.fromSeed(seedColor: brandBlue, brightness: Brightness.dark);
    return MaterialApp(
      title: 'Nexauren Admin',
      debugShowCheckedModeBanner: false,
      themeMode: ThemeMode.light,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: lightScheme.copyWith(secondary: brandTeal, primary: brandBlue, tertiary: brandPink, error: brandRed),
        scaffoldBackgroundColor: Colors.white,
        appBarTheme: const AppBarTheme(
          centerTitle: false,
          elevation: 0,
          backgroundColor: Colors.white,
          foregroundColor: Color(0xFF172541),
          surfaceTintColor: Colors.transparent,
        ),
        cardTheme: CardThemeData(
          color: Colors.white,
          surfaceTintColor: Colors.transparent,
          elevation: .5,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: Color(0xFFE5EBF4)),
          ),
        ),
        filledButtonTheme: FilledButtonThemeData(
          style: FilledButton.styleFrom(
            backgroundColor: brandGreen,
            foregroundColor: Colors.white,
            disabledBackgroundColor: const Color(0xFFE5EBF4),
            disabledForegroundColor: const Color(0xFF8A96A9),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
            padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 13),
          ),
        ),
        floatingActionButtonTheme: const FloatingActionButtonThemeData(
          backgroundColor: brandGreen,
          foregroundColor: Colors.white,
        ),
        navigationBarTheme: const NavigationBarThemeData(
          backgroundColor: Colors.white,
          indicatorColor: Color(0xFFEEF4FF),
          surfaceTintColor: Colors.transparent,
          elevation: 0,
        ),
        dividerTheme: const DividerThemeData(color: Color(0xFFE5EBF4)),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: const Color(0xFFF8FAFF),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFDCE5F5))),
          enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFFDCE5F5))),
          focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: brandBlue, width: 1.5)),
          contentPadding: const EdgeInsets.symmetric(horizontal: 15, vertical: 14),
        ),
      ),
      darkTheme: ThemeData(
        useMaterial3: true,
        colorScheme: darkScheme.copyWith(secondary: brandTeal, primary: const Color(0xFF6D96FF), tertiary: brandGreen),
        scaffoldBackgroundColor: const Color(0xFF071126),
        appBarTheme: const AppBarTheme(centerTitle: false, elevation: 0, backgroundColor: Color(0xFF071126)),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: const Color(0xFF102448),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFF27436D))),
          enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFF27436D))),
          focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Color(0xFF6D96FF), width: 1.5)),
          contentPadding: const EdgeInsets.symmetric(horizontal: 15, vertical: 14),
        ),
      ),
      home: bootstrapError == null ? const AuthGate() : SetupRequiredScreen(message: bootstrapError!),
    );
  }
}

class AuthGate extends StatelessWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context) => StreamBuilder<User?>(
    stream: FirebaseAuth.instance.authStateChanges(),
    builder: (context, snapshot) {
      if (snapshot.connectionState == ConnectionState.waiting) return const _LoadingScreen();
      final user = snapshot.data;
      if (user == null) return const AuthScreen();
      return _AdminClaimGate(user: user);
    },
  );
}

class _AdminClaimGate extends StatefulWidget {
  const _AdminClaimGate({required this.user});
  final User user;
  @override
  State<_AdminClaimGate> createState() => _AdminClaimGateState();
}

class _AdminClaimGateState extends State<_AdminClaimGate> {
  late Future<bool> _access;
  @override
  void initState() {
    super.initState();
    _access = _checkAccess();
  }

  Future<bool> _checkAccess() async {
    final token = await widget.user.getIdTokenResult(true);
    if (token.claims?['admin'] == true) return true;
    final adminRecord = await FirebaseFirestore.instance.collection('admins').doc(widget.user.uid).get();
    return adminRecord.exists && adminRecord.data()?['active'] == true;
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<bool>(
    future: _access,
    builder: (context, snapshot) {
      if (snapshot.connectionState != ConnectionState.done) return const _LoadingScreen();
      if (snapshot.hasError) return const AccessDeniedScreen(message: 'Não foi possível validar a autorização. Verifica a ligação e tenta novamente.');
      if (snapshot.data != true) return const AccessDeniedScreen(message: 'Esta conta iniciou sessão, mas não está autorizada na coleção admins do Firebase.');
      return const DashboardScreen();
    },
  );
}

class _LoadingScreen extends StatelessWidget {
  const _LoadingScreen();
  @override
  Widget build(BuildContext context) => const Scaffold(body: Center(child: CircularProgressIndicator()));
}

class SetupRequiredScreen extends StatelessWidget {
  const SetupRequiredScreen({super.key, required this.message});
  final String message;
  @override
  Widget build(BuildContext context) => Scaffold(
    body: Center(child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 470),
      child: Padding(padding: const EdgeInsets.all(24), child: Card(child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Icon(Icons.settings_suggest_rounded, size: 42, color: brandBlue),
          const SizedBox(height: 18),
          Text('Configuração necessária', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 10), Text(message),
          const SizedBox(height: 14),
          const Text('Regista a aplicação Android no Firebase e atualiza o App ID em lib/firebase_options.dart.'),
        ]),
      ))),
    )),
  );
}

class AccessDeniedScreen extends StatelessWidget {
  const AccessDeniedScreen({super.key, required this.message});
  final String message;
  @override
  Widget build(BuildContext context) => Scaffold(
    body: Center(child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 480),
      child: Padding(padding: const EdgeInsets.all(24), child: Card(child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Icon(Icons.lock_outline_rounded, size: 42, color: Color(0xFFE53950)),
          const SizedBox(height: 16),
          Text('Acesso reservado', style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 10), Text(message),
          const SizedBox(height: 20),
          FilledButton.tonalIcon(onPressed: () => FirebaseAuth.instance.signOut(), icon: const Icon(Icons.logout), label: const Text('Terminar sessão')),
        ]),
      ))),
    )),
  );
}
