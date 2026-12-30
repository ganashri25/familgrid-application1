import 'package:flutter/material.dart';

class AppTheme {
  static const Color navy = Color(0xFF16213E);
  static const Color teal = Color(0xFF0F766E);
  static const Color mint = Color(0xFF5EEAD4);
  static const Color cream = Color(0xFFFFF8ED);
  static const Color coral = Color(0xFFF97360);
  static const Color textSecondary = Color(0xFF334155);
  static const Color border = Color(0xFFCBD5E1);
  static const Color softMintBg = Color(0xFFCCFBF1);
  static const Color softCoralBg = Color(0xFFFFE4E0);

  static ThemeData light() {
    const colorScheme = ColorScheme(
      brightness: Brightness.light,
      primary: teal,
      onPrimary: Colors.white,
      secondary: coral,
      onSecondary: navy,
      tertiary: mint,
      onTertiary: navy,
      error: Color(0xFFB91C1C),
      onError: Colors.white,
      surface: Colors.white,
      onSurface: navy,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: cream,
      appBarTheme: const AppBarTheme(
        backgroundColor: navy,
        foregroundColor: cream,
        iconTheme: IconThemeData(color: mint),
        centerTitle: false,
        elevation: 0,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: navy,
        indicatorColor: mint,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final isSelected = states.contains(WidgetState.selected);
          return TextStyle(
            color: isSelected ? mint : cream,
            fontWeight: FontWeight.w700,
            fontSize: 12,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final isSelected = states.contains(WidgetState.selected);
          return IconThemeData(color: isSelected ? navy : cream);
        }),
      ),
      cardTheme: CardThemeData(
        color: Colors.white,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: const BorderSide(color: border, width: 1.5),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: teal,
          foregroundColor: Colors.white,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(8),
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: cream,
        labelStyle: const TextStyle(color: navy, fontWeight: FontWeight.w600),
        hintStyle: const TextStyle(color: Color(0xFF64748B)),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: teal, width: 1.5),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: navy, width: 2),
        ),
      ),
      textTheme: const TextTheme(
        headlineSmall: TextStyle(color: navy, fontWeight: FontWeight.w800),
        titleMedium: TextStyle(color: navy, fontWeight: FontWeight.w700),
        bodyMedium: TextStyle(color: textSecondary, height: 1.4),
      ),
    );
  }
}
