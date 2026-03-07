import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../models/conversation.dart';
import '../../services/api_service.dart';
import 'chat_screen.dart';

class ConversationsScreen extends StatefulWidget {
  const ConversationsScreen({super.key});

  @override
  State<ConversationsScreen> createState() => _ConversationsScreenState();
}

class _ConversationsScreenState extends State<ConversationsScreen> {
  final _api = ApiService();
  List<Conversation> _conversations = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadConversations();
  }

  Future<void> _loadConversations() async {
    try {
      final data = await _api.get('/conversations');
      setState(() {
        _conversations = (data['conversations'] as List).map((c) => Conversation.fromJson(c)).toList();
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Messages')),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _conversations.isEmpty
              ? const Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.chat_bubble_outline, size: 64, color: AppTheme.textSecondary),
                      SizedBox(height: 16),
                      Text('Aucune conversation', style: TextStyle(color: AppTheme.textSecondary, fontSize: 16)),
                      SizedBox(height: 8),
                      Text('Contactez un vendeur pour commencer', style: TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _loadConversations,
                  child: ListView.separated(
                    itemCount: _conversations.length,
                    separatorBuilder: (_, __) => const Divider(height: 1, indent: 72),
                    itemBuilder: (context, index) {
                      final conv = _conversations[index];
                      return _buildConversationTile(conv);
                    },
                  ),
                ),
    );
  }

  Widget _buildConversationTile(Conversation conv) {
    final otherUser = conv.otherUser;
    final hasUnread = conv.unreadCount > 0;

    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      leading: CircleAvatar(
        radius: 28,
        backgroundColor: AppTheme.primaryColor.withOpacity(0.1),
        child: otherUser?.photoUrl != null
            ? ClipOval(child: Image.network(otherUser!.photoUrl!, fit: BoxFit.cover, width: 56, height: 56))
            : Text(
                (otherUser?.displayName ?? '?')[0].toUpperCase(),
                style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold, fontSize: 20),
              ),
      ),
      title: Row(
        children: [
          Expanded(
            child: Text(
              otherUser?.displayName ?? 'Utilisateur',
              style: TextStyle(fontWeight: hasUnread ? FontWeight.bold : FontWeight.w500),
            ),
          ),
          if (conv.lastMessage != null)
            Text(
              _formatTime(conv.lastMessage!.createdAt),
              style: TextStyle(
                fontSize: 12,
                color: hasUnread ? AppTheme.primaryColor : AppTheme.textSecondary,
              ),
            ),
        ],
      ),
      subtitle: Row(
        children: [
          Expanded(
            child: Text(
              conv.lastMessage?.content ?? '',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: hasUnread ? AppTheme.textPrimary : AppTheme.textSecondary,
                fontWeight: hasUnread ? FontWeight.w500 : FontWeight.normal,
                fontSize: 13,
              ),
            ),
          ),
          if (hasUnread)
            Container(
              margin: const EdgeInsets.only(left: 8),
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
              decoration: BoxDecoration(color: AppTheme.primaryColor, borderRadius: BorderRadius.circular(10)),
              child: Text('${conv.unreadCount}', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)),
            ),
        ],
      ),
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => ChatScreen(
              conversationId: conv.id,
              otherUserName: otherUser?.displayName ?? 'Utilisateur',
              otherUserId: conv.buyerId == otherUser?.id ? conv.buyerId : conv.sellerId,
            ),
          ),
        ).then((_) => _loadConversations());
      },
    );
  }

  String _formatTime(DateTime date) {
    final now = DateTime.now();
    final diff = now.difference(date);
    if (diff.inMinutes < 1) return 'maintenant';
    if (diff.inHours < 1) return '${diff.inMinutes}min';
    if (diff.inDays < 1) return '${diff.inHours}h';
    if (diff.inDays < 7) return '${diff.inDays}j';
    return '${date.day}/${date.month}';
  }
}
