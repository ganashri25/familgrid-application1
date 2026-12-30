import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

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

    final baseTextTheme = GoogleFonts.interTextTheme().copyWith(
      headlineSmall: GoogleFonts.inter(
        color: navy,
        fontWeight: FontWeight.w600,
      ),
      titleMedium: GoogleFonts.inter(
        color: navy,
        fontWeight: FontWeight.w500,
      ),
      bodyMedium: GoogleFonts.inter(
        color: textSecondary,
        height: 1.4,
      ),
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: cream,
      fontFamily: GoogleFonts.inter().fontFamily,
      textTheme: baseTextTheme,
      appBarTheme: AppBarTheme(
        backgroundColor: navy,
        foregroundColor: cream,
        iconTheme: const IconThemeData(color: mint),
        titleTextStyle: GoogleFonts.inter(
          color: cream,
          fontSize: 20,
          fontWeight: FontWeight.w500,
        ),
        centerTitle: false,
        elevation: 0,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: navy,
        indicatorColor: mint,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final isSelected = states.contains(WidgetState.selected);
          return GoogleFonts.inter(
            color: isSelected ? mint : cream,
            fontWeight: FontWeight.w500,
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
          textStyle: GoogleFonts.inter(
            fontWeight: FontWeight.w500,
            fontSize: 14,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(8),
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: cream,
        labelStyle: GoogleFonts.inter(color: navy, fontWeight: FontWeight.w600),
        hintStyle: GoogleFonts.inter(color: const Color(0xFF64748B)),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: teal, width: 1.5),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(8),
          borderSide: const BorderSide(color: navy, width: 2),
        ),
      ),
    );
  }
}
