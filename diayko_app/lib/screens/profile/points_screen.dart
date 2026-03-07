import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_service.dart';

class PointsScreen extends StatefulWidget {
  const PointsScreen({super.key});

  @override
  State<PointsScreen> createState() => _PointsScreenState();
}

class _PointsScreenState extends State<PointsScreen> {
  final _api = ApiService();
  int _points = 0;
  List<dynamic> _history = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final [pointsData, historyData] = await Future.wait([
        _api.get('/points'),
        _api.get('/points/history'),
      ]);
      setState(() {
        _points = pointsData['points'] ?? 0;
        _history = historyData['history'] ?? [];
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Mes points')),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                // Points balance card
                Container(
                  margin: const EdgeInsets.all(16),
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [AppTheme.primaryColor, Color(0xFFFF8C61)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Column(
                    children: [
                      const Text('Solde de points', style: TextStyle(color: Colors.white70, fontSize: 14)),
                      const SizedBox(height: 8),
                      Text('$_points', style: const TextStyle(color: Colors.white, fontSize: 48, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 16),
                      const Text(
                        'Gagnez des points en publiant et vendant.\nUtilisez-les pour booster vos annonces.',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: Colors.white70, fontSize: 13),
                      ),
                    ],
                  ),
                ),

                // How to earn
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Row(
                    children: [
                      _buildEarnCard('+10', 'Inscription'),
                      const SizedBox(width: 8),
                      _buildEarnCard('+5', 'Publication'),
                      const SizedBox(width: 8),
                      _buildEarnCard('+10', 'Vente'),
                      const SizedBox(width: 8),
                      _buildEarnCard('-20', 'Boost'),
                    ],
                  ),
                ),

                const SizedBox(height: 16),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 16),
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text('Historique', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 16)),
                  ),
                ),

                // History
                Expanded(
                  child: _history.isEmpty
                      ? const Center(child: Text('Aucun historique', style: TextStyle(color: AppTheme.textSecondary)))
                      : ListView.builder(
                          padding: const EdgeInsets.all(16),
                          itemCount: _history.length,
                          itemBuilder: (context, index) {
                            final item = _history[index];
                            final points = item['points'] as int;
                            final isPositive = points > 0;
                            return ListTile(
                              leading: CircleAvatar(
                                backgroundColor: isPositive ? AppTheme.successColor.withOpacity(0.1) : AppTheme.errorColor.withOpacity(0.1),
                                child: Icon(
                                  isPositive ? Icons.add : Icons.remove,
                                  color: isPositive ? AppTheme.successColor : AppTheme.errorColor,
                                ),
                              ),
                              title: Text(_actionLabel(item['action'])),
                              subtitle: Text(
                                DateTime.parse(item['created_at']).toLocal().toString().substring(0, 16),
                                style: const TextStyle(fontSize: 12),
                              ),
                              trailing: Text(
                                '${isPositive ? '+' : ''}$points',
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  color: isPositive ? AppTheme.successColor : AppTheme.errorColor,
                                  fontSize: 16,
                                ),
                              ),
                            );
                          },
                        ),
                ),
              ],
            ),
    );
  }

  Widget _buildEarnCard(String points, String label) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppTheme.dividerColor),
        ),
        child: Column(
          children: [
            Text(points, style: TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 16,
              color: points.startsWith('-') ? AppTheme.errorColor : AppTheme.successColor,
            )),
            const SizedBox(height: 4),
            Text(label, style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary)),
          ],
        ),
      ),
    );
  }

  String _actionLabel(String action) {
    switch (action) {
      case 'register': return 'Inscription';
      case 'publish': return 'Article publié';
      case 'sell': return 'Article vendu';
      case 'invite': return 'Ami invité';
      case 'boost_spend': return 'Article boosté';
      default: return action;
    }
  }
}
