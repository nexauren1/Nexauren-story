import 'package:flutter_test/flutter_test.dart';
import 'package:nexauren_admin/main.dart';

void main() {
  testWidgets('shows a setup message before Firebase Android registration', (tester) async {
    await tester.pumpWidget(const NexaurenAdminApp(bootstrapError: 'Configuração pendente'));
    expect(find.text('Configuração necessária'), findsOneWidget);
    expect(find.textContaining('Configuração pendente'), findsOneWidget);
  });
}
