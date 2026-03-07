import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../models/article.dart';
import '../../services/api_service.dart';
import '../../widgets/article_card.dart';
import '../article/article_detail_screen.dart';

class FavoritesScreen extends StatefulWidget {
  const FavoritesScreen({super.key});

  @override
  State<FavoritesScreen> createState() => _FavoritesScreenState();
}

class _FavoritesScreenState extends State<FavoritesScreen> {
  final _api = ApiService();
  List<Article> _favorites = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadFavorites();
  }

  Future<void> _loadFavorites() async {
    try {
      final data = await _api.get('/favorites');
      setState(() {
        _favorites = (data['favorites'] as List).map((a) => Article.fromJson(a)).toList();
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Mes favoris')),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _favorites.isEmpty
              ? const Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.favorite_outline, size: 64, color: AppTheme.textSecondary),
                      SizedBox(height: 16),
                      Text('Aucun favori', style: TextStyle(color: AppTheme.textSecondary, fontSize: 16)),
                      SizedBox(height: 8),
                      Text('Ajoutez des articles en favoris\npour les retrouver ici',
                          textAlign: TextAlign.center, style: TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _loadFavorites,
                  child: GridView.builder(
                    padding: const EdgeInsets.all(8),
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      childAspectRatio: 0.65,
                      crossAxisSpacing: 8,
                      mainAxisSpacing: 8,
                    ),
                    itemCount: _favorites.length,
                    itemBuilder: (context, index) => Dismissible(
                      key: Key(_favorites[index].id),
                      direction: DismissDirection.endToStart,
                      background: Container(
                        alignment: Alignment.centerRight,
                        padding: const EdgeInsets.only(right: 20),
                        color: AppTheme.errorColor,
                        child: const Icon(Icons.delete, color: Colors.white),
                      ),
                      onDismissed: (_) async {
                        final article = _favorites[index];
                        setState(() => _favorites.removeAt(index));
                        try {
                          await _api.delete('/favorites/${article.id}');
                        } catch (_) {}
                      },
                      child: ArticleCard(
                        article: _favorites[index],
                        onTap: () => Navigator.push(
                          context,
                          MaterialPageRoute(builder: (_) => ArticleDetailScreen(articleId: _favorites[index].id)),
                        ),
                      ),
                    ),
                  ),
                ),
    );
  }
}
