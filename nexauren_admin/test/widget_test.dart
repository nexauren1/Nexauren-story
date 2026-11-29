import 'package:flutter_test/flutter_test.dart';
import 'package:nexauren_admin/firebase_options.dart';
import 'package:nexauren_admin/main.dart';

void main() {
  test('uses the registered Nexauren Admin Firebase Android app', () {
    expect(DefaultFirebaseOptions.isConfigured, isTrue);
    expect(DefaultFirebaseOptions.android.projectId, 'nexauren-story-e8327');
    expect(
      DefaultFirebaseOptions.android.appId,
      '1:311732324848:android:bbc143e86a2a676cdf3535',
    );
  });

  testWidgets('shows a readable message when Firebase bootstrap fails', (tester) async {
    await tester.pumpWidget(
      const NexaurenAdminApp(bootstrapError: 'Falha de configuração para teste'),
    );
    expect(find.text('Configuração necessária'), findsOneWidget);
    expect(find.textContaining('Falha de configuração para teste'), findsOneWidget);
  });
}
