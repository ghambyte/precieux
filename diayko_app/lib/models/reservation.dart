class Reservation {
  final String id;
  final String articleId;
  final String buyerId;
  final String status;
  final String? title;
  final int? price;
  final String? photo;
  final DateTime createdAt;

  Reservation({
    required this.id,
    required this.articleId,
    required this.buyerId,
    required this.status,
    this.title,
    this.price,
    this.photo,
    required this.createdAt,
  });

  factory Reservation.fromJson(Map<String, dynamic> json) {
    return Reservation(
      id: json['id'],
      articleId: json['article_id'],
      buyerId: json['buyer_id'],
      status: json['status'] ?? 'pending',
      title: json['title'],
      price: json['price'],
      photo: json['photo'],
      createdAt: DateTime.parse(json['created_at'] ?? DateTime.now().toIso8601String()),
    );
  }

  String get statusLabel {
    switch (status) {
      case 'pending':
        return 'En attente';
      case 'confirmed':
        return 'Confirmée';
      case 'cancelled':
        return 'Annulée';
      case 'completed':
        return 'Terminée';
      default:
        return status;
    }
  }
}
