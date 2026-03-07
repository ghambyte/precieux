import 'package:socket_io_client/socket_io_client.dart' as io;
import '../config/api_config.dart';

class SocketService {
  static final SocketService _instance = SocketService._internal();
  factory SocketService() => _instance;
  SocketService._internal();

  io.Socket? _socket;
  String? _userId;

  void connect(String userId) {
    _userId = userId;
    _socket = io.io(ApiConfig.socketUrl, <String, dynamic>{
      'transports': ['websocket'],
      'autoConnect': true,
    });

    _socket!.onConnect((_) {
      _socket!.emit('join', userId);
    });
  }

  void onNewMessage(Function(dynamic) callback) {
    _socket?.on('new_message', callback);
  }

  void onUserTyping(Function(dynamic) callback) {
    _socket?.on('user_typing', callback);
  }

  void sendMessage(String recipientId, Map<String, dynamic> message) {
    _socket?.emit('send_message', {
      'recipientId': recipientId,
      'message': message,
    });
  }

  void sendTyping(String conversationId, String recipientId) {
    _socket?.emit('typing', {
      'conversationId': conversationId,
      'recipientId': recipientId,
    });
  }

  void disconnect() {
    _socket?.disconnect();
    _socket = null;
    _userId = null;
  }
}
