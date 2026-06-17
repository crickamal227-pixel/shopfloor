import 'package:flutter/material.dart';
import 'views/login_view.dart';

void main() {
  runApp(const LabourTrackingApp());
}

class LabourTrackingApp extends StatelessWidget {
  const LabourTrackingApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'ShopFloor Labour Tracking',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: Colors.cyan,
          brightness: Brightness.dark,
          background: const Color(0xFF0F172A),
          surface: const Color(0xFF1E293B),
        ),
        useMaterial3: true,
        fontFamily: 'Inter',
      ),
      home: const LoginView(),
    );
  }
}
