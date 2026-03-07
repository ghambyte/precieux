import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../models/article.dart';
import '../../services/api_service.dart';
import '../../widgets/article_card.dart';
import '../article/article_detail_screen.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _api = ApiService();
  final _searchController = TextEditingController();
  List<Article> _results = [];
  List<Category> _categories = [];
  bool _isLoading = false;
  bool _hasSearched = false;

  // Filters
  String? _selectedCategoryId;
  String? _selectedCity;
  String? _selectedCondition;
  RangeValues _priceRange = const RangeValues(0, 100000);

  final _cities = ['Dakar', 'Thiès', 'Saint-Louis', 'Kaolack', 'Ziguinchor', 'Touba', 'Mbour', 'Rufisque'];
  final _conditions = [
    {'value': 'new', 'label': 'Neuf'},
    {'value': 'like_new', 'label': 'Comme neuf'},
    {'value': 'good', 'label': 'Bon état'},
    {'value': 'fair', 'label': 'État correct'},
  ];

  @override
  void initState() {
    super.initState();
    _loadCategories();
  }

  Future<void> _loadCategories() async {
    try {
      final data = await _api.get('/feed/categories');
      setState(() {
        _categories = (data['categories'] as List).map((c) => Category.fromJson(c)).toList();
      });
    } catch (_) {}
  }

  Future<void> _search() async {
    final query = _searchController.text.trim();
    if (query.isEmpty && _selectedCategoryId == null && _selectedCity == null) return;

    setState(() { _isLoading = true; _hasSearched = true; });

    try {
      final params = <String, String>{
        if (query.isNotEmpty) 'q': query,
        if (_selectedCategoryId != null) 'category_id': _selectedCategoryId!,
        if (_selectedCity != null) 'city': _selectedCity!,
        if (_selectedCondition != null) 'condition': _selectedCondition!,
        'min_price': _priceRange.start.round().toString(),
        'max_price': _priceRange.end.round().toString(),
        'limit': '40',
      };

      final endpoint = query.isNotEmpty ? '/feed/search' : '/feed';
      final data = await _api.get(endpoint, query: params);
      setState(() {
        _results = (data['articles'] as List).map((a) => Article.fromJson(a)).toList();
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Recherche'),
      ),
      body: Column(
        children: [
          // Search bar
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: 'Rechercher un vêtement...',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(icon: const Icon(Icons.clear), onPressed: () { _searchController.clear(); setState(() {}); })
                    : null,
              ),
              onSubmitted: (_) => _search(),
              textInputAction: TextInputAction.search,
            ),
          ),

          // Category chips
          if (_categories.isNotEmpty)
            SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  _buildChip('Tout', null == _selectedCategoryId, () {
                    setState(() => _selectedCategoryId = null);
                    _search();
                  }),
                  ..._categories.map((c) => _buildChip(c.nameFr, _selectedCategoryId == c.id, () {
                    setState(() => _selectedCategoryId = _selectedCategoryId == c.id ? null : c.id);
                    _search();
                  })),
                ],
              ),
            ),

          // Advanced filters row
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            child: Row(
              children: [
                // City filter
                Expanded(
                  child: DropdownButtonFormField<String>(
                    decoration: const InputDecoration(
                      labelText: 'Ville',
                      contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      isDense: true,
                    ),
                    value: _selectedCity,
                    isExpanded: true,
                    items: [
                      const DropdownMenuItem(value: null, child: Text('Toutes')),
                      ..._cities.map((c) => DropdownMenuItem(value: c, child: Text(c, overflow: TextOverflow.ellipsis))),
                    ],
                    onChanged: (v) { setState(() => _selectedCity = v); _search(); },
                  ),
                ),
                const SizedBox(width: 8),
                // Condition filter
                Expanded(
                  child: DropdownButtonFormField<String>(
                    decoration: const InputDecoration(
                      labelText: 'État',
                      contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      isDense: true,
                    ),
                    value: _selectedCondition,
                    isExpanded: true,
                    items: [
                      const DropdownMenuItem(value: null, child: Text('Tous')),
                      ..._conditions.map((c) => DropdownMenuItem(value: c['value'], child: Text(c['label']!, overflow: TextOverflow.ellipsis))),
                    ],
                    onChanged: (v) { setState(() => _selectedCondition = v); _search(); },
                  ),
                ),
              ],
            ),
          ),

          // Price range slider
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(
              children: [
                Text('${_priceRange.start.round()} F', style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary)),
                Expanded(
                  child: RangeSlider(
                    values: _priceRange,
                    min: 0,
                    max: 100000,
                    divisions: 20,
                    activeColor: AppTheme.primaryColor,
                    labels: RangeLabels('${_priceRange.start.round()} F', '${_priceRange.end.round()} F'),
                    onChanged: (v) => setState(() => _priceRange = v),
                    onChangeEnd: (_) => _search(),
                  ),
                ),
                Text('${_priceRange.end.round()} F', style: const TextStyle(fontSize: 11, color: AppTheme.textSecondary)),
              ],
            ),
          ),

          // Search button
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                onPressed: _isLoading ? null : _search,
                icon: const Icon(Icons.search, size: 18),
                label: const Text('Rechercher'),
                style: ElevatedButton.styleFrom(minimumSize: const Size(double.infinity, 44)),
              ),
            ),
          ),

          const SizedBox(height: 8),

          // Results
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : !_hasSearched
                    ? Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.search, size: 64, color: AppTheme.textSecondary.withOpacity(0.5)),
                            const SizedBox(height: 12),
                            const Text('Recherchez des vêtements', style: TextStyle(color: AppTheme.textSecondary, fontSize: 16)),
                            const SizedBox(height: 4),
                            const Text('par nom, catégorie, ville...', style: TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                          ],
                        ),
                      )
                    : _results.isEmpty
                        ? const Center(
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.search_off, size: 64, color: AppTheme.textSecondary),
                                SizedBox(height: 12),
                                Text('Aucun résultat', style: TextStyle(color: AppTheme.textSecondary, fontSize: 16)),
                              ],
                            ),
                          )
                        : GridView.builder(
                            padding: const EdgeInsets.all(8),
                            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                              crossAxisCount: 2,
                              childAspectRatio: 0.65,
                              crossAxisSpacing: 8,
                              mainAxisSpacing: 8,
                            ),
                            itemCount: _results.length,
                            itemBuilder: (context, index) => ArticleCard(
                              article: _results[index],
                              onTap: () => Navigator.push(context, MaterialPageRoute(
                                builder: (_) => ArticleDetailScreen(articleId: _results[index].id),
                              )),
                            ),
                          ),
          ),
        ],
      ),
    );
  }

  Widget _buildChip(String label, bool selected, VoidCallback onTap) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(
        label: Text(label, style: TextStyle(color: selected ? Colors.white : AppTheme.textPrimary, fontSize: 12)),
        selected: selected,
        onSelected: (_) => onTap(),
        selectedColor: AppTheme.primaryColor,
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        side: BorderSide(color: selected ? AppTheme.primaryColor : AppTheme.dividerColor),
        visualDensity: VisualDensity.compact,
      ),
    );
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }
}
