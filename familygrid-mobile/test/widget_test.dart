import 'package:flutter_test/flutter_test.dart';
import 'package:familygrid_mobile/app.dart';

void main() {
  testWidgets('FamilyGrid app shell renders navigation tabs', (tester) async {
    await tester.pumpWidget(const FamilyGridApp());
    expect(find.text('Home'), findsOneWidget);
    expect(find.text('Members'), findsOneWidget);
    expect(find.text('Events'), findsOneWidget);
    expect(find.text('Settings'), findsOneWidget);
  });
}
