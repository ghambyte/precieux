import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../models/article.dart';
import '../../models/user.dart';
import '../../services/api_service.dart';
import '../../widgets/article_card.dart';
import '../article/article_detail_screen.dart';
import '../messages/chat_screen.dart';

/// Public dressing page — each seller has a public page showing their items.
/// Can be shared on WhatsApp, Instagram, TikTok.
class DressingScreen extends StatefulWidget {
  final String userId;
  final String userName;

  const DressingScreen({super.key, required this.userId, required this.userName});

  @override
  State<DressingScreen> createState() => _DressingScreenState();
}

class _DressingScreenState extends State<DressingScreen> {
  final _api = ApiService();
  User? _seller;
  List<Article> _articles = [];
  bool _isLoading = true;
  bool _isFollowing = false;
  int _followersCount = 0;

  @override
  void initState() {
    super.initState();
    _loadDressing();
  }

  Future<void> _loadDressing() async {
    try {
      final [profileData, articlesData] = await Future.wait([
        _api.get('/users/${widget.userId}'),
        _api.get('/users/${widget.userId}/articles'),
      ]);

      setState(() {
        _seller = User.fromJson(profileData['user']);
        _articles = (articlesData['articles'] as List).map((a) => Article.fromJson(a)).toList();
        _isFollowing = profileData['is_following'] ?? false;
        _followersCount = profileData['followers_count'] ?? 0;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _toggleFollow() async {
    try {
      if (_isFollowing) {
        await _api.delete('/users/${widget.userId}/follow');
        setState(() { _isFollowing = false; _followersCount--; });
      } else {
        await _api.post('/users/${widget.userId}/follow');
        setState(() { _isFollowing = true; _followersCount++; });
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 200,
            pinned: true,
            flexibleSpace: FlexibleSpaceBar(
              title: Text(widget.userName, style: const TextStyle(fontSize: 18)),
              background: Container(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [AppTheme.primaryColor, AppTheme.primaryColor.withOpacity(0.7)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                ),
              ),
            ),
            actions: [
              IconButton(
                icon: const Icon(Icons.share),
                onPressed: _shareDressing,
              ),
            ],
          ),

          // Seller profile header
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  // Profile card
                  Row(
                    children: [
                      CircleAvatar(
                        radius: 36,
                        backgroundColor: AppTheme.primaryColor.withOpacity(0.1),
                        child: _seller?.photoUrl != null
                            ? ClipOval(child: Image.network(_seller!.photoUrl!, fit: BoxFit.cover, width: 72, height: 72))
                            : Text(
                                (widget.userName)[0].toUpperCase(),
                                style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold, fontSize: 28),
                              ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(widget.userName, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                                if (_seller?.isVerified == true) ...[
                                  const SizedBox(width: 4),
                                  const Icon(Icons.verified, size: 18, color: AppTheme.secondaryColor),
                                ],
                              ],
                            ),
                            if (_seller?.city != null)
                              Row(
                                children: [
                                  const Icon(Icons.place, size: 14, color: AppTheme.textSecondary),
                                  const SizedBox(width: 2),
                                  Text(_seller!.city!, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 14)),
                                ],
                              ),
                            if (_seller?.bio != null && _seller!.bio!.isNotEmpty)
                              Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: Text(_seller!.bio!, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  // Stats row
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                    children: [
                      _statWidget('${_articles.length}', 'Articles'),
                      _statWidget('${_seller?.salesCount ?? 0}', 'Ventes'),
                      _statWidget('${_seller?.rating ?? 0}', 'Note'),
                      _statWidget('$_followersCount', 'Abonnés'),
                    ],
                  ),

                  const SizedBox(height: 16),

                  // Follow + Message buttons
                  Row(
                    children: [
                      Expanded(
                        child: _isFollowing
                            ? OutlinedButton.icon(
                                onPressed: _toggleFollow,
                                icon: const Icon(Icons.check, size: 18),
                                label: const Text('Abonné(e)'),
                              )
                            : ElevatedButton.icon(
                                onPressed: _toggleFollow,
                                icon: const Icon(Icons.person_add_alt_1, size: 18),
                                label: const Text('Suivre'),
                              ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: _messageSeller,
                          icon: const Icon(Icons.chat_bubble_outline, size: 18),
                          label: const Text('Message'),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),
                  const Divider(),
                  const SizedBox(height: 8),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      'Dressing (${_articles.length})',
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 16),
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Articles grid
          _articles.isEmpty
              ? const SliverFillRemaining(
                  child: Center(child: Text('Aucun article en vente', style: TextStyle(color: AppTheme.textSecondary))),
                )
              : SliverPadding(
                  padding: const EdgeInsets.all(8),
                  sliver: SliverGrid(
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      childAspectRatio: 0.65,
                      crossAxisSpacing: 8,
                      mainAxisSpacing: 8,
                    ),
                    delegate: SliverChildBuilderDelegate(
                      (context, index) => ArticleCard(
                        article: _articles[index],
                        onTap: () => Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => ArticleDetailScreen(articleId: _articles[index].id)),
                        ),
                      ),
                      childCount: _articles.length,
                    ),
                  ),
                ),
        ],
      ),
    );
  }

  Widget _statWidget(String value, String label) {
    return Column(
      children: [
        Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: AppTheme.primaryColor)),
        const SizedBox(height: 2),
        Text(label, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12)),
      ],
    );
  }

  void _messageSeller() async {
    try {
      final data = await _api.post('/conversations', body: {
        'recipient_id': widget.userId,
        'message': 'Bonjour !',
      });
      if (mounted) {
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => ChatScreen(
            conversationId: data['conversation']['id'],
            otherUserName: widget.userName,
            otherUserId: widget.userId,
          )),
        );
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  void _shareDressing() {
    final shareText = 'Découvre le dressing de ${widget.userName} sur Diayko !';
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (_) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Partager ce dressing', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                _shareBtn('WhatsApp', Icons.chat, const Color(0xFF25D366)),
                _shareBtn('Instagram', Icons.camera_alt, const Color(0xFFE4405F)),
                _shareBtn('TikTok', Icons.music_note, Colors.black),
                _shareBtn('Copier', Icons.copy, AppTheme.textSecondary),
              ],
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  Widget _shareBtn(String label, IconData icon, Color color) {
    return GestureDetector(
      onTap: () {
        Navigator.pop(context);
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$label: lien copié !')));
      },
      child: Column(
        children: [
          CircleAvatar(radius: 28, backgroundColor: color.withOpacity(0.1), child: Icon(icon, color: color, size: 26)),
          const SizedBox(height: 8),
          Text(label, style: const TextStyle(fontSize: 12)),
        ],
      ),
    );
  }
}
