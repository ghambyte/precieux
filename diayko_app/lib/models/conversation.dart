import 'user.dart';

class Conversation {
  final String id;
  final String? articleId;
  final String buyerId;
  final String sellerId;
  final DateTime lastMessageAt;
  final User? otherUser;
  final ConversationArticle? article;
  final Message? lastMessage;
  final int unreadCount;

  Conversation({
    required this.id,
    this.articleId,
    required this.buyerId,
    required this.sellerId,
    required this.lastMessageAt,
    this.otherUser,
    this.article,
    this.lastMessage,
    this.unreadCount = 0,
  });

  factory Conversation.fromJson(Map<String, dynamic> json) {
    return Conversation(
      id: json['id'],
      articleId: json['article_id'],
      buyerId: json['buyer_id'],
      sellerId: json['seller_id'],
      lastMessageAt: DateTime.parse(json['last_message_at'] ?? DateTime.now().toIso8601String()),
      otherUser: json['other_user'] != null ? User.fromJson(json['other_user']) : null,
      article: json['article'] != null ? ConversationArticle.fromJson(json['article']) : null,
      lastMessage: json['last_message'] != null ? Message.fromJson(json['last_message']) : null,
      unreadCount: json['unread_count'] ?? 0,
    );
  }
}

class ConversationArticle {
  final String id;
  final String title;
  final int price;
  final String? photo;

  ConversationArticle({required this.id, required this.title, required this.price, this.photo});

  factory ConversationArticle.fromJson(Map<String, dynamic> json) {
    return ConversationArticle(
      id: json['id'],
      title: json['title'] ?? '',
      price: json['price'] ?? 0,
      photo: json['photo'],
    );
  }
}

class Message {
  final String id;
  final String conversationId;
  final String senderId;
  final String content;
  final bool isRead;
  final DateTime createdAt;

  Message({
    required this.id,
    required this.conversationId,
    required this.senderId,
    required this.content,
    this.isRead = false,
    required this.createdAt,
  });

  factory Message.fromJson(Map<String, dynamic> json) {
    return Message(
      id: json['id'],
      conversationId: json['conversation_id'] ?? '',
      senderId: json['sender_id'] ?? '',
      content: json['content'] ?? '',
      isRead: json['is_read'] ?? false,
      createdAt: DateTime.parse(json['created_at'] ?? DateTime.now().toIso8601String()),
    );
  }
}
