import 'package:flutter/material.dart';
import '../models/user.dart';
import '../services/api_service.dart';
import '../services/socket_service.dart';

class AuthProvider extends ChangeNotifier {
  final ApiService _api = ApiService();
  User? _user;
  bool _isLoading = false;
  String? _error;

  User? get user => _user;
  bool get isLoading => _isLoading;
  bool get isLoggedIn => _user != null;
  bool get isAdmin => _user?.isAdmin ?? false;
  String? get error => _error;

  Future<bool> checkAuth() async {
    final token = await _api.token;
    if (token == null) return false;
    try {
      final data = await _api.get('/users/me');
      _user = User.fromJson(data['user']);
      SocketService().connect(_user!.id);
      notifyListeners();
      return true;
    } catch (e) {
      await _api.clearToken();
      return false;
    }
  }

  Future<String?> requestOtp(String phone) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final data = await _api.post('/auth/request-otp', body: {'phone': phone});
      _isLoading = false;
      notifyListeners();
      // In dev mode, the code is returned
      return data['code']?.toString();
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
      return null;
    }
  }

  Future<bool> verifyOtp(String phone, String code) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      final data = await _api.post('/auth/verify-otp', body: {'phone': phone, 'code': code});
      await _api.setToken(data['token']);
      _user = User.fromJson(data['user']);
      SocketService().connect(_user!.id);
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> updateProfile(Map<String, dynamic> updates) async {
    try {
      final data = await _api.put('/users/me', body: updates);
      _user = User.fromJson(data['user']);
      notifyListeners();
    } catch (e) {
      _error = e.toString();
      notifyListeners();
    }
  }

  Future<void> logout() async {
    await _api.clearToken();
    SocketService().disconnect();
    _user = null;
    notifyListeners();
  }
}
