import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../services/api_service.dart';

class AdminScreen extends StatefulWidget {
  const AdminScreen({super.key});

  @override
  State<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends State<AdminScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _api = ApiService();

  Map<String, dynamic> _stats = {};
  List<dynamic> _users = [];
  List<dynamic> _articles = [];
  List<dynamic> _reports = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 4, vsync: this);
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final [statsData, usersData, articlesData, reportsData] = await Future.wait([
        _api.get('/admin/stats'),
        _api.get('/admin/users'),
        _api.get('/admin/articles'),
        _api.get('/admin/reports', query: {'status': 'pending'}),
      ]);
      setState(() {
        _stats = statsData['stats'] ?? {};
        _users = usersData['users'] ?? [];
        _articles = articlesData['articles'] ?? [];
        _reports = reportsData['reports'] ?? [];
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Erreur: $e')));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Administration'),
        bottom: TabBar(
          controller: _tabController,
          isScrollable: true,
          tabs: [
            const Tab(text: 'Stats'),
            Tab(text: 'Utilisateurs (${_users.length})'),
            Tab(text: 'Articles (${_articles.length})'),
            Tab(text: 'Signalements (${_reports.length})'),
          ],
          indicatorColor: AppTheme.primaryColor,
          labelColor: AppTheme.primaryColor,
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : TabBarView(
              controller: _tabController,
              children: [_buildStatsTab(), _buildUsersTab(), _buildArticlesTab(), _buildReportsTab()],
            ),
    );
  }

  // Stats tab
  Widget _buildStatsTab() {
    final weekly = _stats['weekly'] ?? {};
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Vue d\'ensemble', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          Row(children: [
            _statCard('Utilisateurs', '${_stats['total_users'] ?? 0}', Icons.people, AppTheme.primaryColor),
            const SizedBox(width: 12),
            _statCard('Articles', '${_stats['active_articles'] ?? 0}', Icons.shopping_bag, AppTheme.secondaryColor),
          ]),
          const SizedBox(height: 12),
          Row(children: [
            _statCard('Ventes', '${_stats['total_sales'] ?? 0}', Icons.sell, AppTheme.successColor),
            const SizedBox(width: 12),
            _statCard('Signalements', '${_stats['pending_reports'] ?? 0}', Icons.flag, AppTheme.errorColor),
          ]),
          const SizedBox(height: 24),
          const Text('Cette semaine', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          Row(children: [
            _statCard('Nouveaux users', '${weekly['new_users'] ?? 0}', Icons.person_add, Colors.teal),
            const SizedBox(width: 12),
            _statCard('Nouveaux articles', '${weekly['new_articles'] ?? 0}', Icons.add_box, Colors.indigo),
          ]),
        ],
      ),
    );
  }

  Widget _statCard(String label, String value, IconData icon, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppTheme.dividerColor),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: color, size: 28),
            const SizedBox(height: 12),
            Text(value, style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: color)),
            const SizedBox(height: 4),
            Text(label, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
          ],
        ),
      ),
    );
  }

  // Users tab
  Widget _buildUsersTab() {
    return ListView.builder(
      padding: const EdgeInsets.all(8),
      itemCount: _users.length,
      itemBuilder: (context, index) {
        final user = _users[index];
        final isBanned = user['is_banned'] ?? false;
        return Card(
          child: ListTile(
            leading: CircleAvatar(
              backgroundColor: isBanned ? AppTheme.errorColor.withOpacity(0.1) : AppTheme.primaryColor.withOpacity(0.1),
              child: Text(
                (user['name'] ?? user['phone'] ?? '?')[0].toUpperCase(),
                style: TextStyle(color: isBanned ? AppTheme.errorColor : AppTheme.primaryColor),
              ),
            ),
            title: Text(user['name'] ?? user['phone'] ?? 'Inconnu'),
            subtitle: Text('${user['phone'] ?? ''} ${isBanned ? '(Banni)' : ''}'),
            trailing: PopupMenuButton(
              itemBuilder: (_) => [
                PopupMenuItem(
                  value: isBanned ? 'unban' : 'ban',
                  child: Text(isBanned ? 'Débannir' : 'Bannir'),
                ),
              ],
              onSelected: (action) async {
                try {
                  if (action == 'ban') {
                    await _api.put('/admin/users/${user['id']}/ban');
                  } else {
                    await _api.put('/admin/users/${user['id']}/unban');
                  }
                  _loadData();
                } catch (e) {
                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
                }
              },
            ),
          ),
        );
      },
    );
  }

  // Articles tab
  Widget _buildArticlesTab() {
    return ListView.builder(
      padding: const EdgeInsets.all(8),
      itemCount: _articles.length,
      itemBuilder: (context, index) {
        final article = _articles[index];
        return Card(
          child: ListTile(
            title: Text(article['title'] ?? ''),
            subtitle: Text('${article['price'] ?? 0} FCFA - ${article['seller_name'] ?? 'Inconnu'} - ${article['status']}'),
            trailing: article['status'] != 'deleted'
                ? IconButton(
                    icon: const Icon(Icons.delete_outline, color: AppTheme.errorColor),
                    onPressed: () async {
                      try {
                        await _api.delete('/admin/articles/${article['id']}');
                        _loadData();
                      } catch (e) {
                        if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
                      }
                    },
                  )
                : const Icon(Icons.block, color: AppTheme.textSecondary),
          ),
        );
      },
    );
  }

  // Reports tab
  Widget _buildReportsTab() {
    if (_reports.isEmpty) {
      return const Center(child: Text('Aucun signalement en attente', style: TextStyle(color: AppTheme.textSecondary)));
    }

    return ListView.builder(
      padding: const EdgeInsets.all(8),
      itemCount: _reports.length,
      itemBuilder: (context, index) {
        final report = _reports[index];
        return Card(
          child: ListTile(
            leading: const CircleAvatar(
              backgroundColor: Color(0xFFFFF3E0),
              child: Icon(Icons.flag, color: Colors.orange),
            ),
            title: Text(report['reason'] ?? ''),
            subtitle: Text('Par ${report['reporter_name'] ?? 'Inconnu'}\n${report['description'] ?? ''}'),
            isThreeLine: true,
            trailing: PopupMenuButton(
              itemBuilder: (_) => [
                const PopupMenuItem(value: 'resolved', child: Text('Résolu')),
                const PopupMenuItem(value: 'dismissed', child: Text('Rejeter')),
              ],
              onSelected: (action) async {
                try {
                  await _api.put('/admin/reports/${report['id']}', body: {'status': action});
                  _loadData();
                } catch (e) {
                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
                }
              },
            ),
          ),
        );
      },
    );
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }
}
