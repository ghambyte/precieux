import 'package:flutter/material.dart';
import '../config/theme.dart';
import '../models/article.dart';

class ArticleCard extends StatefulWidget {
  final Article article;
  final VoidCallback onTap;
  final VoidCallback? onFavorite;
  final VoidCallback? onMessage;
  final bool isFavorite;

  const ArticleCard({
    super.key,
    required this.article,
    required this.onTap,
    this.onFavorite,
    this.onMessage,
    this.isFavorite = false,
  });

  @override
  State<ArticleCard> createState() => _ArticleCardState();
}

class _ArticleCardState extends State<ArticleCard> {
  late bool _isFav;

  @override
  void initState() {
    super.initState();
    _isFav = widget.isFavorite;
  }

  @override
  Widget build(BuildContext context) {
    final article = widget.article;

    return GestureDetector(
      onTap: widget.onTap,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 8, offset: const Offset(0, 2)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Photo - dominant visual element per UX spec
            Expanded(
              flex: 3,
              child: Stack(
                children: [
                  Container(
                    width: double.infinity,
                    decoration: BoxDecoration(
                      borderRadius: const BorderRadius.vertical(top: Radius.circular(16)),
                      color: AppTheme.dividerColor,
                    ),
                    child: ClipRRect(
                      borderRadius: const BorderRadius.vertical(top: Radius.circular(16)),
                      child: article.mainPhoto.isNotEmpty
                          ? Image.network(
                              article.mainPhoto,
                              fit: BoxFit.cover,
                              width: double.infinity,
                              errorBuilder: (_, __, ___) => const _PhotoPlaceholder(),
                            )
                          : const _PhotoPlaceholder(),
                    ),
                  ),
                  // Boost badge
                  if (article.isBoosted)
                    Positioned(
                      top: 8,
                      left: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: AppTheme.accentColor,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.bolt, size: 12, color: Colors.black87),
                            SizedBox(width: 2),
                            Text('Boost', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                    ),
                  // Reserved badge
                  if (article.status == 'reserved')
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.red.withOpacity(0.9),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Text('Réservé', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w600)),
                      ),
                    ),
                  // Favorite button directly on card (UX spec)
                  Positioned(
                    top: 6,
                    right: 6,
                    child: GestureDetector(
                      onTap: () {
                        setState(() => _isFav = !_isFav);
                        widget.onFavorite?.call();
                      },
                      child: Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.9),
                          shape: BoxShape.circle,
                          boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.1), blurRadius: 4)],
                        ),
                        child: Icon(
                          _isFav ? Icons.favorite : Icons.favorite_border,
                          size: 18,
                          color: _isFav ? Colors.red : AppTheme.textSecondary,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            // Info section with seller name, price, message button
            Expanded(
              flex: 2,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(10, 8, 10, 6),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Price prominent
                    Text(
                      article.formattedPrice,
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        fontSize: 15,
                        color: AppTheme.primaryColor,
                      ),
                    ),
                    const SizedBox(height: 2),
                    // Title
                    Text(
                      article.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 13),
                    ),
                    const Spacer(),
                    // Seller name + message button row (UX spec)
                    Row(
                      children: [
                        if (article.seller != null) ...[
                          CircleAvatar(
                            radius: 10,
                            backgroundColor: AppTheme.primaryColor.withOpacity(0.15),
                            child: Text(
                              (article.seller!.displayName)[0].toUpperCase(),
                              style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold, color: AppTheme.primaryColor),
                            ),
                          ),
                          const SizedBox(width: 4),
                          Expanded(
                            child: Text(
                              article.seller!.displayName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary),
                            ),
                          ),
                        ] else if (article.city != null)
                          Expanded(
                            child: Row(
                              children: [
                                const Icon(Icons.place, size: 11, color: AppTheme.textSecondary),
                                const SizedBox(width: 2),
                                Expanded(
                                  child: Text(
                                    article.quartier != null ? '${article.quartier}, ${article.city}' : article.city!,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary),
                                  ),
                                ),
                              ],
                            ),
                          )
                        else
                          const Spacer(),
                        // Quick message button (UX spec)
                        if (widget.onMessage != null)
                          GestureDetector(
                            onTap: widget.onMessage,
                            child: Container(
                              padding: const EdgeInsets.all(4),
                              decoration: BoxDecoration(
                                color: AppTheme.primaryColor.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: const Icon(Icons.chat_bubble_outline, size: 16, color: AppTheme.primaryColor),
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Full-width card variant for vertical feed layout (Instagram-style)
class ArticleFeedCard extends StatelessWidget {
  final Article article;
  final VoidCallback onTap;
  final VoidCallback? onFavorite;
  final VoidCallback? onMessage;
  final bool isFavorite;

  const ArticleFeedCard({
    super.key,
    required this.article,
    required this.onTap,
    this.onFavorite,
    this.onMessage,
    this.isFavorite = false,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.only(bottom: 16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 8, offset: const Offset(0, 2)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Seller header
            if (article.seller != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 8),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 16,
                      backgroundColor: AppTheme.primaryColor.withOpacity(0.15),
                      child: article.seller!.photoUrl != null
                          ? ClipOval(child: Image.network(article.seller!.photoUrl!, fit: BoxFit.cover, width: 32, height: 32))
                          : Text(
                              (article.seller!.displayName)[0].toUpperCase(),
                              style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold, fontSize: 14),
                            ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(article.seller!.displayName, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
                          if (article.city != null)
                            Text(
                              article.city!,
                              style: const TextStyle(color: AppTheme.textSecondary, fontSize: 12),
                            ),
                        ],
                      ),
                    ),
                    if (article.seller!.isVerified)
                      const Icon(Icons.verified, size: 16, color: AppTheme.secondaryColor),
                  ],
                ),
              ),

            // Photo - full width, dominant visual
            AspectRatio(
              aspectRatio: 1,
              child: article.mainPhoto.isNotEmpty
                  ? Image.network(
                      article.mainPhoto,
                      fit: BoxFit.cover,
                      width: double.infinity,
                      errorBuilder: (_, __, ___) => const _PhotoPlaceholder(),
                    )
                  : const _PhotoPlaceholder(),
            ),

            // Action bar: favorite + message (UX spec)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Row(
                children: [
                  _ActionButton(
                    icon: isFavorite ? Icons.favorite : Icons.favorite_border,
                    color: isFavorite ? Colors.red : AppTheme.textPrimary,
                    onTap: onFavorite,
                  ),
                  const SizedBox(width: 16),
                  _ActionButton(
                    icon: Icons.chat_bubble_outline,
                    color: AppTheme.textPrimary,
                    onTap: onMessage,
                  ),
                  const Spacer(),
                  // Price badge
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: AppTheme.primaryColor,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      article.formattedPrice,
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14),
                    ),
                  ),
                ],
              ),
            ),

            // Title and description
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(article.title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15)),
                  if (article.description != null && article.description!.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Text(
                        article.description!,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  final IconData icon;
  final Color color;
  final VoidCallback? onTap;

  const _ActionButton({required this.icon, required this.color, this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Icon(icon, size: 26, color: color),
    );
  }
}

class _PhotoPlaceholder extends StatelessWidget {
  const _PhotoPlaceholder();

  @override
  Widget build(BuildContext context) {
    return Container(
      color: AppTheme.dividerColor,
      child: const Center(child: Icon(Icons.image_outlined, size: 40, color: AppTheme.textSecondary)),
    );
  }
}
