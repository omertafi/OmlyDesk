// OmlyDesk — shared brand theme
//
// SCAFFOLDING: this file is intended to be integrated into the RustDesk
// `flutter/lib` tree (e.g. as `lib/omly/omly_theme.dart`). It is written as a
// standalone, self-contained drop-in and does NOT depend on any RustDesk
// internals. Fonts referenced here (Alata, Jost, Tajawal) must be declared in
// the app `pubspec.yaml` and bundled as assets, or wired via google_fonts.
//
// by OMLY Accounting & Bookkeeping · omly.finance

import 'package:flutter/material.dart';

/// Brand colors for OmlyDesk. Values are fixed by the OMLY brand identity.
class OmlyColors {
  OmlyColors._();

  static const Color linen = Color(0xFFFBF7F4);
  static const Color white = Color(0xFFFFFFFF);
  static const Color bronze = Color(0xFF9A7455);
  static const Color walnut = Color(0xFF70553F);
  static const Color espresso = Color(0xFF2B2420);
  static const Color ink = Color(0xFF3A332E);
  static const Color muted = Color(0xFF6B625B);
  static const Color hairline = Color(0xFFEFE4DB);
  static const Color success = Color(0xFF3F7A58);
  static const Color terracotta = Color(0xFFB5503C);
}

/// Font family names. Declare these in pubspec.yaml (asset fonts) or map them
/// through google_fonts before use.
class OmlyFonts {
  OmlyFonts._();

  /// Latin headings.
  static const String heading = 'Alata';

  /// Latin body text and numbers.
  static const String body = 'Jost';

  /// Arabic text (headings + body). The app should switch body/heading to this
  /// when the active locale is Arabic.
  static const String arabic = 'Tajawal';
}

/// Builds the OmlyDesk [ThemeData]. Pass [arabic] = true to use the Tajawal
/// family as the default text font (for RTL / Arabic locales).
ThemeData buildOmlyTheme({bool arabic = false}) {
  final String fontFamily = arabic ? OmlyFonts.arabic : OmlyFonts.body;

  final ColorScheme scheme = const ColorScheme.light(
    primary: OmlyColors.bronze,
    onPrimary: OmlyColors.white,
    secondary: OmlyColors.walnut,
    onSecondary: OmlyColors.white,
    surface: OmlyColors.white,
    onSurface: OmlyColors.ink,
    error: OmlyColors.terracotta,
    onError: OmlyColors.white,
  );

  final TextTheme textTheme = Typography.blackMountainView
      .apply(
        fontFamily: fontFamily,
        bodyColor: OmlyColors.ink,
        displayColor: OmlyColors.espresso,
      );

  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: OmlyColors.linen,
    fontFamily: fontFamily,
    textTheme: textTheme,
    dividerColor: OmlyColors.hairline,
    dividerTheme: const DividerThemeData(
      color: OmlyColors.hairline,
      thickness: 1,
      space: 1,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: OmlyColors.linen,
      foregroundColor: OmlyColors.espresso,
      elevation: 0,
      centerTitle: true,
      titleTextStyle: TextStyle(
        fontFamily: OmlyFonts.heading,
        fontSize: 20,
        color: OmlyColors.espresso,
        fontWeight: FontWeight.w400,
      ),
    ),
    cardTheme: CardThemeData(
      color: OmlyColors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: OmlyColors.hairline),
      ),
      margin: EdgeInsets.zero,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: OmlyColors.white,
      hintStyle: const TextStyle(color: OmlyColors.muted),
      labelStyle: const TextStyle(color: OmlyColors.muted),
      contentPadding:
          const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: OmlyColors.hairline),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: OmlyColors.hairline),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: OmlyColors.bronze, width: 1.6),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: OmlyColors.terracotta),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(10),
        borderSide: const BorderSide(color: OmlyColors.terracotta, width: 1.6),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: OmlyColors.bronze,
        foregroundColor: OmlyColors.white,
        disabledBackgroundColor: OmlyColors.hairline,
        disabledForegroundColor: OmlyColors.muted,
        minimumSize: const Size.fromHeight(48),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(10),
        ),
        textStyle: const TextStyle(
          fontFamily: OmlyFonts.body,
          fontSize: 15,
          fontWeight: FontWeight.w600,
        ),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: OmlyColors.walnut),
    ),
    tabBarTheme: const TabBarThemeData(
      labelColor: OmlyColors.espresso,
      unselectedLabelColor: OmlyColors.muted,
      indicatorColor: OmlyColors.bronze,
      dividerColor: OmlyColors.hairline,
      labelStyle: TextStyle(
        fontFamily: OmlyFonts.body,
        fontWeight: FontWeight.w600,
      ),
      unselectedLabelStyle: TextStyle(fontFamily: OmlyFonts.body),
    ),
    snackBarTheme: const SnackBarThemeData(
      backgroundColor: OmlyColors.espresso,
      contentTextStyle: TextStyle(color: OmlyColors.white),
      behavior: SnackBarBehavior.floating,
    ),
  );
}

/// A small centered footer credit used across OmlyDesk screens.
class OmlyFooter extends StatelessWidget {
  const OmlyFooter({super.key});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 20, bottom: 12),
      child: Text(
        'by OMLY Accounting & Bookkeeping · omly.finance',
        textAlign: TextAlign.center,
        style: const TextStyle(
          fontFamily: OmlyFonts.body,
          fontSize: 11.5,
          color: OmlyColors.muted,
          letterSpacing: 0.2,
        ),
      ),
    );
  }
}

/// A short heading in the brand heading font.
class OmlyHeading extends StatelessWidget {
  const OmlyHeading(this.text, {super.key, this.subtitle});

  final String text;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          text,
          style: const TextStyle(
            fontFamily: OmlyFonts.heading,
            fontSize: 22,
            color: OmlyColors.espresso,
          ),
        ),
        if (subtitle != null) ...[
          const SizedBox(height: 6),
          Text(
            subtitle!,
            style: const TextStyle(
              fontFamily: OmlyFonts.body,
              fontSize: 13.5,
              color: OmlyColors.muted,
              height: 1.4,
            ),
          ),
        ],
      ],
    );
  }
}
