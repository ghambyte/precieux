class User {
  final String id;
  final String phone;
  final String? name;
  final String? photoUrl;
  final String? city;
  final String? quartier;
  final String? bio;
  final int points;
  final double rating;
  final int ratingCount;
  final int salesCount;
  final bool isVerified;
  final bool isAdmin;
  final bool isBanned;
  final DateTime createdAt;

  User({
    required this.id,
    required this.phone,
    this.name,
    this.photoUrl,
    this.city,
    this.quartier,
    this.bio,
    this.points = 0,
    this.rating = 0,
    this.ratingCount = 0,
    this.salesCount = 0,
    this.isVerified = false,
    this.isAdmin = false,
    this.isBanned = false,
    required this.createdAt,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'],
      phone: json['phone'] ?? '',
      name: json['name'],
      photoUrl: json['photo_url'],
      city: json['city'],
      quartier: json['quartier'],
      bio: json['bio'],
      points: json['points'] ?? 0,
      rating: (json['rating'] ?? 0).toDouble(),
      ratingCount: json['rating_count'] ?? 0,
      salesCount: json['sales_count'] ?? 0,
      isVerified: json['is_verified'] ?? false,
      isAdmin: json['is_admin'] ?? false,
      isBanned: json['is_banned'] ?? false,
      createdAt: DateTime.parse(json['created_at'] ?? DateTime.now().toIso8601String()),
    );
  }

  String get displayName => name ?? phone;
}
