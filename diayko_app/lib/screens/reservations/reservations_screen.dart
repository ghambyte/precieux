import 'package:flutter/material.dart';
import '../../config/theme.dart';
import '../../models/reservation.dart';
import '../../services/api_service.dart';

class ReservationsScreen extends StatefulWidget {
  const ReservationsScreen({super.key});

  @override
  State<ReservationsScreen> createState() => _ReservationsScreenState();
}

class _ReservationsScreenState extends State<ReservationsScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _api = ApiService();

  List<Reservation> _buyerReservations = [];
  List<Reservation> _sellerReservations = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _loadReservations();
  }

  Future<void> _loadReservations() async {
    try {
      final [buyerData, sellerData] = await Future.wait([
        _api.get('/reservations', query: {'role': 'buyer'}),
        _api.get('/reservations', query: {'role': 'seller'}),
      ]);
      setState(() {
        _buyerReservations = (buyerData['reservations'] as List).map((r) => Reservation.fromJson(r)).toList();
        _sellerReservations = (sellerData['reservations'] as List).map((r) => Reservation.fromJson(r)).toList();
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
        title: const Text('Réservations'),
        bottom: TabBar(
          controller: _tabController,
          tabs: const [Tab(text: 'Mes achats'), Tab(text: 'Mes ventes')],
          indicatorColor: AppTheme.primaryColor,
          labelColor: AppTheme.primaryColor,
        ),
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : TabBarView(
              controller: _tabController,
              children: [
                _buildList(_buyerReservations, isSeller: false),
                _buildList(_sellerReservations, isSeller: true),
              ],
            ),
    );
  }

  Widget _buildList(List<Reservation> reservations, {required bool isSeller}) {
    if (reservations.isEmpty) {
      return const Center(child: Text('Aucune réservation', style: TextStyle(color: AppTheme.textSecondary)));
    }

    return RefreshIndicator(
      onRefresh: _loadReservations,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: reservations.length,
        itemBuilder: (context, index) {
          final r = reservations[index];
          return Card(
            margin: const EdgeInsets.only(bottom: 12),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 60,
                        height: 60,
                        decoration: BoxDecoration(
                          color: AppTheme.dividerColor,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: r.photo != null
                            ? ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: Image.network(r.photo!, fit: BoxFit.cover),
                              )
                            : const Icon(Icons.image, color: AppTheme.textSecondary),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(r.title ?? 'Article', style: const TextStyle(fontWeight: FontWeight.w600)),
                            if (r.price != null)
                              Text('${r.price} FCFA', style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold)),
                          ],
                        ),
                      ),
                      _buildStatusChip(r.status),
                    ],
                  ),

                  // Actions for seller
                  if (isSeller && (r.status == 'pending' || r.status == 'confirmed'))
                    Padding(
                      padding: const EdgeInsets.only(top: 12),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          if (r.status == 'pending')
                            TextButton(
                              onPressed: () => _confirmReservation(r.id),
                              child: const Text('Confirmer'),
                            ),
                          TextButton(
                            onPressed: () => _completeReservation(r.id),
                            style: TextButton.styleFrom(foregroundColor: AppTheme.successColor),
                            child: const Text('Vente finalisée'),
                          ),
                          TextButton(
                            onPressed: () => _cancelReservation(r.id),
                            style: TextButton.styleFrom(foregroundColor: AppTheme.errorColor),
                            child: const Text('Annuler'),
                          ),
                        ],
                      ),
                    ),

                  // Actions for buyer
                  if (!isSeller && (r.status == 'pending' || r.status == 'confirmed'))
                    Padding(
                      padding: const EdgeInsets.only(top: 12),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          TextButton(
                            onPressed: () => _cancelReservation(r.id),
                            style: TextButton.styleFrom(foregroundColor: AppTheme.errorColor),
                            child: const Text('Annuler'),
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildStatusChip(String status) {
    Color color;
    switch (status) {
      case 'pending':
        color = Colors.orange;
        break;
      case 'confirmed':
        color = AppTheme.secondaryColor;
        break;
      case 'completed':
        color = AppTheme.successColor;
        break;
      case 'cancelled':
        color = AppTheme.errorColor;
        break;
      default:
        color = AppTheme.textSecondary;
    }

    final r = Reservation(id: '', articleId: '', buyerId: '', status: status, createdAt: DateTime.now());

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(r.statusLabel, style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w600)),
    );
  }

  Future<void> _confirmReservation(String id) async {
    try {
      await _api.put('/reservations/$id/confirm');
      _loadReservations();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  Future<void> _completeReservation(String id) async {
    try {
      await _api.put('/reservations/$id/complete');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Vente finalisée ! (+10 points)'), backgroundColor: AppTheme.successColor),
        );
      }
      _loadReservations();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  Future<void> _cancelReservation(String id) async {
    try {
      await _api.put('/reservations/$id/cancel');
      _loadReservations();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$e')));
    }
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }
}
