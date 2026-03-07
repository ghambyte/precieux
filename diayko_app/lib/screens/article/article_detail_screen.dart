import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../models/article.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_service.dart';
import '../messages/chat_screen.dart';
import '../profile/dressing_screen.dart';

class ArticleDetailScreen extends StatefulWidget {
  final String articleId;
  const ArticleDetailScreen({super.key, required this.articleId});

  @override
  State<ArticleDetailScreen> createState() => _ArticleDetailScreenState();
}

class _ArticleDetailScreenState extends State<ArticleDetailScreen> {
  final _api = ApiService();
  Article? _article;
  bool _isLoading = true;
  bool _isFavorite = false;
  int _currentPhoto = 0;

  @override
  void initState() {
    super.initState();
    _loadArticle();
  }

  Future<void> _loadArticle() async {
    try {
      final data = await _api.get('/articles/${widget.articleId}');
      setState(() {
        _article = Article.fromJson(data['article']);
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Erreur: $e')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    if (_article == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: Text('Article non trouvé')),
      );
    }

    final article = _article!;
    final currentUser = context.read<AuthProvider>().user;
    final isOwner = currentUser?.id == article.sellerId;

    return Scaffold(
      body: CustomScrollView(
        slivers: [
          // Photo gallery
          SliverAppBar(
            expandedHeight: 400,
            pinned: true,
            flexibleSpace: FlexibleSpaceBar(
              background: article.photos.isNotEmpty
                  ? PageView.builder(
                      itemCount: article.photos.length,
                      onPageChanged: (i) => setState(() => _currentPhoto = i),
                      itemBuilder: (_, i) => Image.network(
                        article.photos[i],
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => Container(
                          color: AppTheme.dividerColor,
                          child: const Icon(Icons.image, size: 64, color: AppTheme.textSecondary),
                        ),
                      ),
                    )
                  : Container(
                      color: AppTheme.dividerColor,
                      child: const Icon(Icons.image_outlined, size: 80, color: AppTheme.textSecondary),
                    ),
            ),
            actions: [
              IconButton(
                icon: Icon(_isFavorite ? Icons.favorite : Icons.favorite_border, color: _isFavorite ? Colors.red : null),
                onPressed: _toggleFavorite,
              ),
              IconButton(
                icon: const Icon(Icons.share),
                onPressed: () => _showShareSheet(article),
              ),
            ],
          ),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Photo indicators
                  if (article.photos.length > 1)
                    Center(
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: List.generate(
                          article.photos.length,
                          (i) => Container(
                            width: 8,
                            height: 8,
                            margin: const EdgeInsets.symmetric(horizontal: 3),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: i == _currentPhoto ? AppTheme.primaryColor : AppTheme.dividerColor,
                            ),
                          ),
                        ),
                      ),
                    ),

                  const SizedBox(height: 16),

                  // Price and title
                  Text(article.formattedPrice,
                      style: const TextStyle(fontSize: 26, fontWeight: FontWeight.bold, color: AppTheme.primaryColor)),
                  const SizedBox(height: 8),
                  Text(article.title, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600)),

                  const SizedBox(height: 16),

                  // Tags
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _buildTag(Icons.check_circle_outline, article.conditionLabel),
                      if (article.size != null) _buildTag(Icons.straighten, 'Taille ${article.size}'),
                      if (article.city != null) _buildTag(Icons.place, article.quartier != null ? '${article.quartier}, ${article.city}' : article.city!),
                    ],
                  ),

                  if (article.description != null && article.description!.isNotEmpty) ...[
                    const SizedBox(height: 20),
                    const Text('Description', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 16)),
                    const SizedBox(height: 8),
                    Text(article.description!, style: const TextStyle(color: AppTheme.textSecondary, height: 1.5)),
                  ],

                  // Seller info - clickable to open dressing
                  if (article.seller != null) ...[
                    const SizedBox(height: 24),
                    const Divider(),
                    const SizedBox(height: 16),
                    GestureDetector(
                      onTap: () => Navigator.push(
                        context,
                        MaterialPageRoute(builder: (_) => DressingScreen(
                          userId: article.sellerId,
                          userName: article.seller!.displayName,
                        )),
                      ),
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 24,
                            backgroundColor: AppTheme.primaryColor.withOpacity(0.1),
                            child: article.seller!.photoUrl != null
                                ? ClipOval(child: Image.network(article.seller!.photoUrl!, fit: BoxFit.cover, width: 48, height: 48))
                                : Text(
                                    (article.seller!.displayName)[0].toUpperCase(),
                                    style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold, fontSize: 20),
                                  ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    Text(article.seller!.displayName, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 16)),
                                    if (article.seller!.isVerified) ...[
                                      const SizedBox(width: 4),
                                      const Icon(Icons.verified, size: 16, color: AppTheme.secondaryColor),
                                    ],
                                  ],
                                ),
                                Row(
                                  children: [
                                    const Icon(Icons.star, size: 16, color: AppTheme.accentColor),
                                    const SizedBox(width: 4),
                                    Text('${article.seller!.rating}', style: const TextStyle(fontWeight: FontWeight.w500)),
                                    Text(' (${article.seller!.ratingCount})', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                                    const SizedBox(width: 12),
                                    Text('${article.seller!.salesCount} ventes', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                                  ],
                                ),
                              ],
                            ),
                          ),
                          const Icon(Icons.chevron_right, color: AppTheme.textSecondary),
                        ],
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text('Voir le dressing', style: TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.w500, fontSize: 13)),
                  ],

                  // Stats
                  const SizedBox(height: 24),
                  Row(
                    children: [
                      const Icon(Icons.visibility, size: 16, color: AppTheme.textSecondary),
                      const SizedBox(width: 4),
                      Text('${article.viewsCount} vues', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                      const SizedBox(width: 16),
                      const Icon(Icons.favorite, size: 16, color: AppTheme.textSecondary),
                      const SizedBox(width: 4),
                      Text('${article.favoritesCount} favoris', style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                    ],
                  ),
                  const SizedBox(height: 100), // Space for bottom buttons
                ],
              ),
            ),
          ),
        ],
      ),
      // Bottom action bar: message, offer, reserve
      bottomSheet: isOwner
          ? null
          : Container(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
              decoration: BoxDecoration(
                color: Colors.white,
                boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 10, offset: const Offset(0, -5))],
              ),
              child: SafeArea(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: () => _startConversation(article),
                            icon: const Icon(Icons.chat_bubble_outline, size: 18),
                            label: const Text('Message'),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: article.status == 'active' ? () => _showOfferDialog(article) : null,
                            icon: const Icon(Icons.local_offer_outlined, size: 18),
                            label: const Text('Faire une offre'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: AppTheme.secondaryColor,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    SizedBox(
                      width: double.infinity,
                      child: OutlinedButton.icon(
                        onPressed: article.status == 'active' ? () => _reserveArticle(article) : null,
                        icon: const Icon(Icons.bookmark_outline, size: 18),
                        label: Text(article.status == 'reserved' ? 'Déjà réservé' : 'Réserver cet article'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }

  Widget _buildTag(IconData icon, String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: AppTheme.backgroundColor,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: AppTheme.textSecondary),
          const SizedBox(width: 4),
          Text(text, style: const TextStyle(fontSize: 13, color: AppTheme.textSecondary)),
        ],
      ),
    );
  }

  // ---- Actions ----

  Future<void> _toggleFavorite() async {
    try {
      if (_isFavorite) {
        await _api.delete('/favorites/${widget.articleId}');
      } else {
        await _api.post('/favorites/${widget.articleId}');
      }
      setState(() => _isFavorite = !_isFavorite);
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  Future<void> _startConversation(Article article) async {
    try {
      final data = await _api.post('/conversations', body: {
        'article_id': article.id,
        'message': 'Bonjour, est-ce que cet article est toujours disponible ?',
      });
      if (mounted) {
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => ChatScreen(
            conversationId: data['conversation']['id'],
            otherUserName: article.seller?.displayName ?? 'Vendeur',
            otherUserId: article.sellerId,
          )),
        );
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  /// "Faire une offre" dialog — sends an offer via message
  void _showOfferDialog(Article article) {
    final offerController = TextEditingController();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => Padding(
        padding: EdgeInsets.fromLTRB(24, 24, 24, MediaQuery.of(ctx).viewInsets.bottom + 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('Faire une offre', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Text('Prix demandé : ${article.formattedPrice}', style: const TextStyle(color: AppTheme.textSecondary)),
            const SizedBox(height: 20),
            TextField(
              controller: offerController,
              keyboardType: TextInputType.number,
              autofocus: true,
              decoration: const InputDecoration(
                labelText: 'Votre prix (FCFA)',
                hintText: 'Ex: 12000',
                prefixIcon: Icon(Icons.payments_outlined),
                suffixText: 'FCFA',
              ),
            ),
            const SizedBox(height: 20),
            ElevatedButton(
              onPressed: () async {
                if (offerController.text.isEmpty) return;
                Navigator.pop(ctx);
                final offerPrice = offerController.text.trim();
                try {
                  final data = await _api.post('/conversations', body: {
                    'article_id': article.id,
                    'message': 'Bonjour, je vous propose $offerPrice FCFA pour "${article.title}". Est-ce que ça vous convient ?',
                  });
                  if (mounted) {
                    Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => ChatScreen(
                        conversationId: data['conversation']['id'],
                        otherUserName: article.seller?.displayName ?? 'Vendeur',
                        otherUserId: article.sellerId,
                      )),
                    );
                  }
                } catch (e) {
                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
                }
              },
              child: const Text('Envoyer l\'offre'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _reserveArticle(Article article) async {
    try {
      await _api.post('/reservations', body: {'article_id': article.id});
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Article réservé !')));
        _loadArticle();
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  /// Share to WhatsApp / Instagram / TikTok
  void _showShareSheet(Article article) {
    final shareText = '${article.title} - ${article.formattedPrice} sur Diayko !';
    showModalBottomSheet(
      context: context,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (_) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text('Partager', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                _shareButton('WhatsApp', Icons.chat, const Color(0xFF25D366), () {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Partage WhatsApp: $shareText')));
                }),
                _shareButton('Instagram', Icons.camera_alt, const Color(0xFFE4405F), () {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Partage Instagram: $shareText')));
                }),
                _shareButton('TikTok', Icons.music_note, Colors.black, () {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Partage TikTok: $shareText')));
                }),
                _shareButton('Copier', Icons.copy, AppTheme.textSecondary, () {
                  Navigator.pop(context);
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Lien copié !')));
                }),
              ],
            ),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  Widget _shareButton(String label, IconData icon, Color color, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Column(
        children: [
          CircleAvatar(
            radius: 28,
            backgroundColor: color.withOpacity(0.1),
            child: Icon(icon, color: color, size: 26),
          ),
          const SizedBox(height: 8),
          Text(label, style: const TextStyle(fontSize: 12)),
        ],
      ),
    );
  }
}
