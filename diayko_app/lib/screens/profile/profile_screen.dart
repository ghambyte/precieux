import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/auth_provider.dart';
import '../reservations/reservations_screen.dart';
import '../admin/admin_screen.dart';
import '../auth/login_screen.dart';
import '../favorites/favorites_screen.dart';
import '../notifications/notifications_screen.dart';
import 'edit_profile_screen.dart';
import 'points_screen.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;

    if (user == null) return const Center(child: CircularProgressIndicator());

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mon profil'),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const EditProfileScreen())),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            // Profile header
            CircleAvatar(
              radius: 48,
              backgroundColor: AppTheme.primaryColor.withOpacity(0.1),
              child: user.photoUrl != null
                  ? ClipOval(child: Image.network(user.photoUrl!, fit: BoxFit.cover, width: 96, height: 96))
                  : Text(
                      (user.displayName)[0].toUpperCase(),
                      style: const TextStyle(color: AppTheme.primaryColor, fontWeight: FontWeight.bold, fontSize: 36),
                    ),
            ),
            const SizedBox(height: 12),
            Text(user.displayName, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
            if (user.city != null)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.place, size: 16, color: AppTheme.textSecondary),
                    const SizedBox(width: 4),
                    Text(
                      user.quartier != null ? '${user.quartier}, ${user.city}' : user.city!,
                      style: const TextStyle(color: AppTheme.textSecondary),
                    ),
                  ],
                ),
              ),

            const SizedBox(height: 20),

            // Stats row
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                _buildStat('${user.salesCount}', 'Ventes'),
                _buildStat('${user.rating}', 'Note'),
                _buildStat('${user.points}', 'Points'),
              ],
            ),

            const SizedBox(height: 24),

            // Menu items
            _buildMenuItem(context, Icons.favorite_outline, 'Mes favoris', () {
              Navigator.push(context, MaterialPageRoute(builder: (_) => const FavoritesScreen()));
            }),
            _buildMenuItem(context, Icons.bookmark_outline, 'Mes réservations', () {
              Navigator.push(context, MaterialPageRoute(builder: (_) => const ReservationsScreen()));
            }),
            _buildMenuItem(context, Icons.star_outline, 'Mes points', () {
              Navigator.push(context, MaterialPageRoute(builder: (_) => const PointsScreen()));
            }),
            _buildMenuItem(context, Icons.notifications_outlined, 'Notifications', () {
              Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsScreen()));
            }),
            if (user.isAdmin)
              _buildMenuItem(context, Icons.admin_panel_settings_outlined, 'Administration', () {
                Navigator.push(context, MaterialPageRoute(builder: (_) => const AdminScreen()));
              }),
            const Divider(height: 32),
            _buildMenuItem(context, Icons.logout, 'Déconnexion', () async {
              await auth.logout();
              if (context.mounted) {
                Navigator.pushAndRemoveUntil(
                  context,
                  MaterialPageRoute(builder: (_) => const LoginScreen()),
                  (route) => false,
                );
              }
            }, color: AppTheme.errorColor),
          ],
        ),
      ),
    );
  }

  Widget _buildStat(String value, String label) {
    return Column(
      children: [
        Text(value, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: AppTheme.primaryColor)),
        const SizedBox(height: 4),
        Text(label, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
      ],
    );
  }

  Widget _buildMenuItem(BuildContext context, IconData icon, String title, VoidCallback onTap, {Color? color}) {
    return ListTile(
      leading: Icon(icon, color: color ?? AppTheme.textPrimary),
      title: Text(title, style: TextStyle(color: color ?? AppTheme.textPrimary, fontWeight: FontWeight.w500)),
      trailing: const Icon(Icons.chevron_right, color: AppTheme.textSecondary),
      onTap: onTap,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    );
  }
}
