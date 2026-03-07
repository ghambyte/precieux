import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../models/conversation.dart';
import '../../providers/auth_provider.dart';
import '../../services/api_service.dart';
import '../../services/socket_service.dart';

class ChatScreen extends StatefulWidget {
  final String conversationId;
  final String otherUserName;
  final String otherUserId;

  const ChatScreen({
    super.key,
    required this.conversationId,
    required this.otherUserName,
    required this.otherUserId,
  });

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _api = ApiService();
  final _socket = SocketService();
  final _messageController = TextEditingController();
  final _scrollController = ScrollController();
  List<Message> _messages = [];
  bool _isLoading = true;
  bool _isTyping = false;
  bool _isSending = false;

  final _quickMessages = [
    'Bonjour, est-ce disponible ?',
    'Quel est le dernier prix ?',
    'Où peut-on se retrouver ?',
    'Je suis intéressé(e)',
  ];

  @override
  void initState() {
    super.initState();
    _loadMessages();
    _setupSocket();
    _markAsRead();
  }

  void _setupSocket() {
    _socket.onNewMessage((data) {
      if (data['conversation_id'] == widget.conversationId) {
        setState(() {
          _messages.add(Message.fromJson(data));
        });
        _scrollToBottom();
        _markAsRead();
      }
    });

    _socket.onUserTyping((data) {
      if (data['conversationId'] == widget.conversationId) {
        setState(() => _isTyping = true);
        Future.delayed(const Duration(seconds: 3), () {
          if (mounted) setState(() => _isTyping = false);
        });
      }
    });
  }

  Future<void> _markAsRead() async {
    try {
      await _api.put('/conversations/${widget.conversationId}/read');
    } catch (_) {}
  }

  Future<void> _loadMessages() async {
    try {
      final data = await _api.get('/conversations/${widget.conversationId}/messages');
      setState(() {
        _messages = (data['messages'] as List).map((m) => Message.fromJson(m)).toList();
        _isLoading = false;
      });
      _scrollToBottom();
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final currentUserId = context.read<AuthProvider>().user?.id;

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(widget.otherUserName, style: const TextStyle(fontSize: 16)),
            if (_isTyping)
              const Text('est en train d\'écrire...', style: TextStyle(fontSize: 12, color: AppTheme.primaryColor, fontWeight: FontWeight.w400)),
          ],
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _messages.isEmpty
                    ? const Center(child: Text('Commencez la conversation', style: TextStyle(color: AppTheme.textSecondary)))
                    : ListView.builder(
                        controller: _scrollController,
                        padding: const EdgeInsets.all(16),
                        itemCount: _messages.length,
                        itemBuilder: (context, index) {
                          final msg = _messages[index];
                          final isMe = msg.senderId == currentUserId;
                          // Check if this is the last message from 'me' and if it's been read
                          final isLastOwnMsg = isMe && !_messages.skip(index + 1).any((m) => m.senderId == currentUserId);
                          return _buildMessageBubble(msg, isMe, showSeen: isLastOwnMsg);
                        },
                      ),
          ),

          // Quick reply suggestions
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              children: _quickMessages.map((m) => Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ActionChip(
                  label: Text(m, style: const TextStyle(fontSize: 12)),
                  onPressed: () => _sendMessage(m),
                  backgroundColor: AppTheme.backgroundColor,
                ),
              )).toList(),
            ),
          ),

          // Input bar with photo button
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: Colors.white,
              boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 5, offset: const Offset(0, -2))],
            ),
            child: SafeArea(
              child: Row(
                children: [
                  // Photo attachment button
                  IconButton(
                    icon: const Icon(Icons.photo_outlined, color: AppTheme.primaryColor),
                    onPressed: _pickAndSendPhoto,
                  ),
                  Expanded(
                    child: TextField(
                      controller: _messageController,
                      decoration: InputDecoration(
                        hintText: 'Votre message...',
                        filled: true,
                        fillColor: AppTheme.backgroundColor,
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: BorderSide.none),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      ),
                      onChanged: (_) {
                        _socket.sendTyping(widget.conversationId, widget.otherUserId);
                      },
                      onSubmitted: (_) => _sendMessage(null),
                      textInputAction: TextInputAction.send,
                    ),
                  ),
                  const SizedBox(width: 8),
                  CircleAvatar(
                    backgroundColor: AppTheme.primaryColor,
                    child: _isSending
                        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                        : IconButton(
                            icon: const Icon(Icons.send, color: Colors.white, size: 20),
                            onPressed: () => _sendMessage(null),
                          ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMessageBubble(Message msg, bool isMe, {bool showSeen = false}) {
    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: Column(
        crossAxisAlignment: isMe ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: [
          Container(
            margin: const EdgeInsets.only(bottom: 4),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
            decoration: BoxDecoration(
              color: isMe ? AppTheme.primaryColor : Colors.white,
              borderRadius: BorderRadius.only(
                topLeft: const Radius.circular(18),
                topRight: const Radius.circular(18),
                bottomLeft: isMe ? const Radius.circular(18) : const Radius.circular(4),
                bottomRight: isMe ? const Radius.circular(4) : const Radius.circular(18),
              ),
              boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 4, offset: const Offset(0, 2))],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                // If message content looks like a URL ending with image extension, show image
                if (_isImageUrl(msg.content))
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Image.network(
                      msg.content,
                      width: 200,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Text(
                        msg.content,
                        style: TextStyle(color: isMe ? Colors.white : AppTheme.textPrimary, fontSize: 15),
                      ),
                    ),
                  )
                else
                  Text(
                    msg.content,
                    style: TextStyle(color: isMe ? Colors.white : AppTheme.textPrimary, fontSize: 15),
                  ),
                const SizedBox(height: 4),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      '${msg.createdAt.hour.toString().padLeft(2, '0')}:${msg.createdAt.minute.toString().padLeft(2, '0')}',
                      style: TextStyle(color: isMe ? Colors.white70 : AppTheme.textSecondary, fontSize: 11),
                    ),
                    // Seen indicator (double check)
                    if (isMe) ...[
                      const SizedBox(width: 4),
                      Icon(
                        msg.isRead ? Icons.done_all : Icons.done,
                        size: 14,
                        color: msg.isRead ? Colors.lightBlueAccent : (isMe ? Colors.white60 : AppTheme.textSecondary),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),
          // "Vu" label on the last own message
          if (showSeen && msg.isRead)
            Padding(
              padding: const EdgeInsets.only(bottom: 8, right: 4),
              child: Text('Vu', style: TextStyle(fontSize: 11, color: AppTheme.textSecondary)),
            )
          else
            const SizedBox(height: 4),
        ],
      ),
    );
  }

  bool _isImageUrl(String text) {
    final lower = text.toLowerCase();
    return (lower.startsWith('http://') || lower.startsWith('https://')) &&
        (lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png') || lower.endsWith('.webp'));
  }

  Future<void> _sendMessage(String? text) async {
    final content = text ?? _messageController.text.trim();
    if (content.isEmpty) return;

    _messageController.clear();
    setState(() => _isSending = true);

    try {
      final data = await _api.post('/conversations/${widget.conversationId}/messages', body: {'content': content});
      final msg = Message.fromJson(data['message']);
      setState(() => _messages.add(msg));
      _scrollToBottom();

      // Also send via socket for real-time
      _socket.sendMessage(widget.otherUserId, data['message']);
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }

    setState(() => _isSending = false);
  }

  Future<void> _pickAndSendPhoto() async {
    final picker = ImagePicker();
    final image = await picker.pickImage(source: ImageSource.gallery, maxWidth: 800, imageQuality: 80);
    if (image == null) return;

    setState(() => _isSending = true);

    try {
      // Upload the photo and send as a message
      final data = await _api.uploadFiles(
        '/conversations/${widget.conversationId}/messages/photo',
        files: [File(image.path)],
        fileField: 'photo',
      );
      final msg = Message.fromJson(data['message']);
      setState(() => _messages.add(msg));
      _scrollToBottom();
    } catch (e) {
      // Fallback: send the file path as a message note
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Envoi photo: $e')));
    }

    setState(() => _isSending = false);
  }

  @override
  void dispose() {
    _messageController.dispose();
    _scrollController.dispose();
    super.dispose();
  }
}
