import 'user.dart';

class Article {
  final String id;
  final String sellerId;
  final String? categoryId;
  final String title;
  final String? description;
  final int price;
  final String? size;
  final String? condition;
  final String? city;
  final String? quartier;
  final String status;
  final bool isBoosted;
  final int viewsCount;
  final int favoritesCount;
  final DateTime createdAt;
  final List<String> photos;
  final String? photo; // Single photo for feed
  final User? seller;

  Article({
    required this.id,
    required this.sellerId,
    this.categoryId,
    required this.title,
    this.description,
    required this.price,
    this.size,
    this.condition,
    this.city,
    this.quartier,
    this.status = 'active',
    this.isBoosted = false,
    this.viewsCount = 0,
    this.favoritesCount = 0,
    required this.createdAt,
    this.photos = const [],
    this.photo,
    this.seller,
  });

  factory Article.fromJson(Map<String, dynamic> json) {
    List<String> photos = [];
    if (json['photos'] != null) {
      photos = (json['photos'] as List).map((p) => p is String ? p : p['url'] as String).toList();
    }

    return Article(
      id: json['id'],
      sellerId: json['seller_id'] ?? '',
      categoryId: json['category_id'],
      title: json['title'] ?? '',
      description: json['description'],
      price: json['price'] ?? 0,
      size: json['size'],
      condition: json['condition'],
      city: json['city'],
      quartier: json['quartier'],
      status: json['status'] ?? 'active',
      isBoosted: json['is_boosted'] ?? false,
      viewsCount: json['views_count'] ?? 0,
      favoritesCount: json['favorites_count'] ?? 0,
      createdAt: DateTime.parse(json['created_at'] ?? DateTime.now().toIso8601String()),
      photos: photos,
      photo: json['photo'],
      seller: json['seller'] != null ? User.fromJson(json['seller']) : null,
    );
  }

  String get mainPhoto => photos.isNotEmpty ? photos.first : (photo ?? '');

  String get conditionLabel {
    switch (condition) {
      case 'new':
        return 'Neuf';
      case 'like_new':
        return 'Comme neuf';
      case 'good':
        return 'Bon état';
      case 'fair':
        return 'État correct';
      default:
        return condition ?? 'Non précisé';
    }
  }

  String get formattedPrice => '${_formatNumber(price)} FCFA';

  static String _formatNumber(int number) {
    String str = number.toString();
    String result = '';
    int count = 0;
    for (int i = str.length - 1; i >= 0; i--) {
      result = str[i] + result;
      count++;
      if (count % 3 == 0 && i > 0) {
        result = ' $result';
      }
    }
    return result;
  }
}

class Category {
  final String id;
  final String name;
  final String nameFr;
  final String? icon;

  Category({required this.id, required this.name, required this.nameFr, this.icon});

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: json['id'],
      name: json['name'] ?? '',
      nameFr: json['name_fr'] ?? '',
      icon: json['icon'],
    );
  }
}
