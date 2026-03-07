import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/auth_provider.dart';
import '../home/main_screen.dart';
import 'profile_setup_screen.dart';

class OtpScreen extends StatefulWidget {
  final String phone;
  final String? devCode;

  const OtpScreen({super.key, required this.phone, this.devCode});

  @override
  State<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends State<OtpScreen> {
  final _codeController = TextEditingController();

  @override
  void initState() {
    super.initState();
    // Auto-fill in dev mode
    if (widget.devCode != null) {
      _codeController.text = widget.devCode!;
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Vérification')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Entrez le code reçu', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Text(
              'Code envoyé au ${widget.phone}',
              style: const TextStyle(color: AppTheme.textSecondary),
            ),
            if (widget.devCode != null)
              Container(
                margin: const EdgeInsets.only(top: 12),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.accentColor.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.developer_mode, size: 18),
                    const SizedBox(width: 8),
                    Text('Code dev: ${widget.devCode}', style: const TextStyle(fontWeight: FontWeight.w600)),
                  ],
                ),
              ),
            const SizedBox(height: 32),
            TextFormField(
              controller: _codeController,
              keyboardType: TextInputType.number,
              maxLength: 6,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 28, letterSpacing: 12, fontWeight: FontWeight.bold),
              decoration: const InputDecoration(counterText: '', hintText: '------'),
            ),
            if (auth.error != null)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(auth.error!, style: const TextStyle(color: AppTheme.errorColor, fontSize: 13)),
              ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: auth.isLoading ? null : _handleVerify,
              child: auth.isLoading
                  ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                  : const Text('Vérifier'),
            ),
            const SizedBox(height: 16),
            Center(
              child: TextButton(
                onPressed: () async {
                  await context.read<AuthProvider>().requestOtp(widget.phone);
                  if (mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('Code renvoyé')),
                    );
                  }
                },
                child: const Text('Renvoyer le code'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _handleVerify() async {
    if (_codeController.text.length != 6) return;

    final auth = context.read<AuthProvider>();
    final success = await auth.verifyOtp(widget.phone, _codeController.text);

    if (success && mounted) {
      final isNew = auth.user?.name == null;
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(builder: (_) => isNew ? const ProfileSetupScreen() : const MainScreen()),
        (route) => false,
      );
    }
  }

  @override
  void dispose() {
    _codeController.dispose();
    super.dispose();
  }
}
