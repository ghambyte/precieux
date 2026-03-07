import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../services/api_service.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  final _api = ApiService();
  List<dynamic> _notifications = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadNotifications();
  }

  Future<void> _loadNotifications() async {
    try {
      final data = await _api.get('/notifications');
      setState(() {
        _notifications = data['notifications'] ?? [];
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _markAllRead() async {
    try {
      await _api.put('/notifications/read-all');
      setState(() {
        for (var n in _notifications) {
          n['is_read'] = true;
        }
      });
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if (_notifications.isNotEmpty)
            TextButton(
              onPressed: _markAllRead,
              child: const Text('Tout lire', style: TextStyle(fontSize: 13)),
            ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _notifications.isEmpty
              ? const Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.notifications_none, size: 64, color: AppTheme.textSecondary),
                      SizedBox(height: 16),
                      Text('Aucune notification', style: TextStyle(color: AppTheme.textSecondary, fontSize: 16)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _loadNotifications,
                  child: ListView.separated(
                    itemCount: _notifications.length,
                    separatorBuilder: (_, __) => const Divider(height: 1),
                    itemBuilder: (context, index) {
                      final notif = _notifications[index];
                      return _buildNotificationTile(notif);
                    },
                  ),
                ),
    );
  }

  Widget _buildNotificationTile(Map<String, dynamic> notif) {
    final isRead = notif['is_read'] ?? false;
    final type = notif['type'] as String? ?? '';
    final createdAt = DateTime.tryParse(notif['created_at'] ?? '') ?? DateTime.now();

    IconData icon;
    Color iconColor;
    switch (type) {
      case 'new_message':
        icon = Icons.chat_bubble;
        iconColor = AppTheme.primaryColor;
        break;
      case 'new_follower_article':
        icon = Icons.new_releases;
        iconColor = AppTheme.secondaryColor;
        break;
      case 'offer_received':
        icon = Icons.local_offer;
        iconColor = AppTheme.accentColor;
        break;
      case 'price_drop':
        icon = Icons.trending_down;
        iconColor = AppTheme.successColor;
        break;
      case 'article_sold':
        icon = Icons.sell;
        iconColor = AppTheme.successColor;
        break;
      case 'reservation':
        icon = Icons.bookmark;
        iconColor = AppTheme.secondaryColor;
        break;
      default:
        icon = Icons.notifications;
        iconColor = AppTheme.textSecondary;
    }

    return ListTile(
      tileColor: isRead ? null : AppTheme.primaryColor.withOpacity(0.04),
      leading: CircleAvatar(
        backgroundColor: iconColor.withOpacity(0.15),
        child: Icon(icon, color: iconColor, size: 22),
      ),
      title: Text(
        notif['title'] ?? _notifTitle(type),
        style: TextStyle(fontWeight: isRead ? FontWeight.normal : FontWeight.w600, fontSize: 14),
      ),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (notif['message'] != null)
            Text(notif['message'], maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13)),
          const SizedBox(height: 4),
          Text(_timeAgo(createdAt), style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary)),
        ],
      ),
      onTap: () async {
        // Mark as read
        if (!isRead) {
          try {
            await _api.put('/notifications/${notif['id']}/read');
            setState(() => notif['is_read'] = true);
          } catch (_) {}
        }
        // Navigation based on type would go here
      },
    );
  }

  String _notifTitle(String type) {
    switch (type) {
      case 'new_message': return 'Nouveau message';
      case 'new_follower_article': return 'Nouvel article';
      case 'offer_received': return 'Offre reçue';
      case 'price_drop': return 'Baisse de prix';
      case 'article_sold': return 'Article vendu';
      case 'reservation': return 'Nouvelle réservation';
      default: return 'Notification';
    }
  }

  String _timeAgo(DateTime date) {
    final diff = DateTime.now().difference(date);
    if (diff.inMinutes < 1) return 'maintenant';
    if (diff.inHours < 1) return 'il y a ${diff.inMinutes}min';
    if (diff.inDays < 1) return 'il y a ${diff.inHours}h';
    if (diff.inDays < 7) return 'il y a ${diff.inDays}j';
    return '${date.day}/${date.month}/${date.year}';
  }
}
