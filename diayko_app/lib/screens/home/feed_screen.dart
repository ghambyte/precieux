import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../models/article.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_service.dart';
import '../../widgets/article_card.dart';
import '../article/article_detail_screen.dart';
import '../messages/chat_screen.dart';
import '../notifications/notifications_screen.dart';

class FeedScreen extends StatefulWidget {
  const FeedScreen({super.key});

  @override
  State<FeedScreen> createState() => _FeedScreenState();
}

class _FeedScreenState extends State<FeedScreen> {
  final _api = ApiService();
  final _searchController = TextEditingController();
  final _scrollController = ScrollController();

  List<Article> _articles = [];
  List<Category> _categories = [];
  String? _selectedCategoryId;
  String? _selectedCity;
  bool _isLoading = true;
  bool _isLoadingMore = false;
  int _page = 1;
  bool _hasMore = true;
  bool _isSearching = false;
  bool _isGridView = true; // Toggle between grid and feed layout

  final _cities = ['Dakar', 'Thiès', 'Saint-Louis', 'Kaolack', 'Ziguinchor', 'Touba', 'Mbour'];

  @override
  void initState() {
    super.initState();
    _loadCategories();
    _loadArticles();
    _scrollController.addListener(_onScroll);
  }

  void _onScroll() {
    if (_scrollController.position.pixels >= _scrollController.position.maxScrollExtent - 200) {
      if (!_isLoadingMore && _hasMore) _loadMore();
    }
  }

  Future<void> _loadCategories() async {
    try {
      final data = await _api.get('/feed/categories');
      setState(() {
        _categories = (data['categories'] as List).map((c) => Category.fromJson(c)).toList();
      });
    } catch (_) {}
  }

  Future<void> _loadArticles({bool refresh = false}) async {
    if (refresh) {
      _page = 1;
      _hasMore = true;
    }

    setState(() => _isLoading = refresh || _articles.isEmpty);

    try {
      final query = <String, String>{'page': _page.toString(), 'limit': '20'};
      if (_selectedCategoryId != null) query['category_id'] = _selectedCategoryId!;
      if (_selectedCity != null) query['city'] = _selectedCity!;

      final data = _isSearching && _searchController.text.length >= 2
          ? await _api.get('/feed/search', query: {'q': _searchController.text, ...query})
          : await _api.get('/feed', query: query);

      final articles = (data['articles'] as List).map((a) => Article.fromJson(a)).toList();
      final pagination = data['pagination'];

      setState(() {
        if (refresh || _page == 1) {
          _articles = articles;
        } else {
          _articles.addAll(articles);
        }
        _hasMore = pagination != null && pagination['page'] < pagination['totalPages'];
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _loadMore() async {
    if (_isLoadingMore) return;
    setState(() => _isLoadingMore = true);
    _page++;
    await _loadArticles();
    setState(() => _isLoadingMore = false);
  }

  Future<void> _toggleFavorite(Article article) async {
    try {
      await _api.post('/favorites/${article.id}');
    } catch (_) {}
  }

  Future<void> _quickMessage(Article article) async {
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Diayko', style: TextStyle(fontWeight: FontWeight.bold, color: AppTheme.primaryColor, fontSize: 24)),
        actions: [
          // Notifications bell
          IconButton(
            icon: const Icon(Icons.notifications_outlined),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsScreen())),
          ),
          // Toggle view mode
          IconButton(
            icon: Icon(_isGridView ? Icons.view_agenda_outlined : Icons.grid_view),
            onPressed: () => setState(() => _isGridView = !_isGridView),
            tooltip: _isGridView ? 'Vue liste' : 'Vue grille',
          ),
          IconButton(
            icon: Icon(_isSearching ? Icons.close : Icons.search),
            onPressed: () {
              setState(() {
                _isSearching = !_isSearching;
                if (!_isSearching) {
                  _searchController.clear();
                  _loadArticles(refresh: true);
                }
              });
            },
          ),
        ],
        bottom: _isSearching
            ? PreferredSize(
                preferredSize: const Size.fromHeight(56),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  child: TextField(
                    controller: _searchController,
                    autofocus: true,
                    decoration: InputDecoration(
                      hintText: 'Rechercher un article...',
                      prefixIcon: const Icon(Icons.search),
                      suffixIcon: IconButton(
                        icon: const Icon(Icons.arrow_forward),
                        onPressed: () => _loadArticles(refresh: true),
                      ),
                      contentPadding: const EdgeInsets.symmetric(vertical: 0),
                    ),
                    onSubmitted: (_) => _loadArticles(refresh: true),
                  ),
                ),
              )
            : null,
      ),
      body: Column(
        children: [
          // Category chips
          if (_categories.isNotEmpty)
            SizedBox(
              height: 48,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  _buildFilterChip('Tout', null, _selectedCategoryId == null, (v) {
                    setState(() => _selectedCategoryId = null);
                    _loadArticles(refresh: true);
                  }),
                  ..._categories.map((c) => _buildFilterChip(c.nameFr, c.id, _selectedCategoryId == c.id, (v) {
                    setState(() => _selectedCategoryId = v ? c.id : null);
                    _loadArticles(refresh: true);
                  })),
                ],
              ),
            ),

          // City filter
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 12),
              children: [
                _buildCityChip('Toutes', null),
                ..._cities.map((c) => _buildCityChip(c, c)),
              ],
            ),
          ),

          const SizedBox(height: 4),

          // Articles: grid or feed layout
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _articles.isEmpty
                    ? const Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.shopping_bag_outlined, size: 64, color: AppTheme.textSecondary),
                            SizedBox(height: 16),
                            Text('Aucun article trouvé', style: TextStyle(color: AppTheme.textSecondary, fontSize: 16)),
                          ],
                        ),
                      )
                    : RefreshIndicator(
                        onRefresh: () => _loadArticles(refresh: true),
                        child: _isGridView ? _buildGrid() : _buildFeed(),
                      ),
          ),
        ],
      ),
    );
  }

  /// Grid layout (2 columns, compact)
  Widget _buildGrid() {
    return GridView.builder(
      controller: _scrollController,
      padding: const EdgeInsets.all(8),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        childAspectRatio: 0.65,
        crossAxisSpacing: 8,
        mainAxisSpacing: 8,
      ),
      itemCount: _articles.length + (_isLoadingMore ? 2 : 0),
      itemBuilder: (context, index) {
        if (index >= _articles.length) {
          return const Center(child: Padding(padding: EdgeInsets.all(16), child: CircularProgressIndicator()));
        }
        final article = _articles[index];
        return ArticleCard(
          article: article,
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ArticleDetailScreen(articleId: article.id))),
          onFavorite: () => _toggleFavorite(article),
          onMessage: () => _quickMessage(article),
        );
      },
    );
  }

  /// Vertical feed layout (Instagram-style, full-width cards)
  Widget _buildFeed() {
    return ListView.builder(
      controller: _scrollController,
      padding: const EdgeInsets.all(12),
      itemCount: _articles.length + (_isLoadingMore ? 1 : 0),
      itemBuilder: (context, index) {
        if (index >= _articles.length) {
          return const Center(child: Padding(padding: EdgeInsets.all(16), child: CircularProgressIndicator()));
        }
        final article = _articles[index];
        return ArticleFeedCard(
          article: article,
          onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ArticleDetailScreen(articleId: article.id))),
          onFavorite: () => _toggleFavorite(article),
          onMessage: () => _quickMessage(article),
        );
      },
    );
  }

  Widget _buildFilterChip(String label, String? value, bool selected, Function(bool) onSelected) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        label: Text(label, style: TextStyle(color: selected ? Colors.white : AppTheme.textPrimary, fontSize: 13)),
        selected: selected,
        onSelected: onSelected,
        selectedColor: AppTheme.primaryColor,
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        side: BorderSide(color: selected ? AppTheme.primaryColor : AppTheme.dividerColor),
      ),
    );
  }

  Widget _buildCityChip(String label, String? city) {
    final selected = _selectedCity == city;
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: GestureDetector(
        onTap: () {
          setState(() => _selectedCity = city);
          _loadArticles(refresh: true);
        },
        child: Chip(
          label: Text(label, style: TextStyle(fontSize: 12, color: selected ? AppTheme.primaryColor : AppTheme.textSecondary)),
          backgroundColor: selected ? AppTheme.primaryColor.withOpacity(0.1) : Colors.transparent,
          side: BorderSide.none,
          padding: EdgeInsets.zero,
          visualDensity: VisualDensity.compact,
        ),
      ),
    );
  }

  @override
  void dispose() {
    _searchController.dispose();
    _scrollController.dispose();
    super.dispose();
  }
}
