import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../../config/theme.dart';
import '../../models/article.dart';
import '../../services/api_service.dart';

class PublishScreen extends StatefulWidget {
  const PublishScreen({super.key});

  @override
  State<PublishScreen> createState() => _PublishScreenState();
}

class _PublishScreenState extends State<PublishScreen> {
  final _api = ApiService();
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _priceController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _sizeController = TextEditingController();

  List<File> _photos = [];
  List<Category> _categories = [];
  String? _selectedCategoryId;
  String _condition = 'good';
  String? _selectedCity;
  bool _isLoading = false;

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

  Future<void> _pickPhotos() async {
    if (_photos.length >= 5) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Maximum 5 photos')));
      return;
    }

    final picker = ImagePicker();
    final images = await picker.pickMultiImage(maxWidth: 1200, maxHeight: 1200, imageQuality: 85);

    if (images.isNotEmpty) {
      setState(() {
        final remaining = 5 - _photos.length;
        _photos.addAll(images.take(remaining).map((x) => File(x.path)));
      });
    }
  }

  Future<void> _takePhoto() async {
    if (_photos.length >= 5) return;

    final picker = ImagePicker();
    final image = await picker.pickImage(source: ImageSource.camera, maxWidth: 1200, maxHeight: 1200, imageQuality: 85);

    if (image != null) {
      setState(() => _photos.add(File(image.path)));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Vendre un article')),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Photos
              const Text('Photos', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 16)),
              const SizedBox(height: 8),
              SizedBox(
                height: 120,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    // Add photo button
                    GestureDetector(
                      onTap: () => _showPhotoOptions(),
                      child: Container(
                        width: 120,
                        height: 120,
                        margin: const EdgeInsets.only(right: 8),
                        decoration: BoxDecoration(
                          border: Border.all(color: AppTheme.primaryColor, width: 2, strokeAlign: BorderSide.strokeAlignInside),
                          borderRadius: BorderRadius.circular(14),
                          color: AppTheme.primaryColor.withOpacity(0.05),
                        ),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const Icon(Icons.add_a_photo, color: AppTheme.primaryColor, size: 32),
                            const SizedBox(height: 4),
                            Text('${_photos.length}/5', style: const TextStyle(color: AppTheme.primaryColor, fontSize: 12)),
                          ],
                        ),
                      ),
                    ),
                    // Photo thumbnails
                    ..._photos.asMap().entries.map((entry) => Stack(
                          children: [
                            Container(
                              width: 120,
                              height: 120,
                              margin: const EdgeInsets.only(right: 8),
                              decoration: BoxDecoration(borderRadius: BorderRadius.circular(14)),
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(14),
                                child: Image.file(entry.value, fit: BoxFit.cover),
                              ),
                            ),
                            Positioned(
                              top: 4,
                              right: 12,
                              child: GestureDetector(
                                onTap: () => setState(() => _photos.removeAt(entry.key)),
                                child: Container(
                                  padding: const EdgeInsets.all(4),
                                  decoration: const BoxDecoration(color: Colors.black54, shape: BoxShape.circle),
                                  child: const Icon(Icons.close, color: Colors.white, size: 16),
                                ),
                              ),
                            ),
                          ],
                        )),
                  ],
                ),
              ),

              const SizedBox(height: 20),

              // Title
              TextFormField(
                controller: _titleController,
                decoration: const InputDecoration(labelText: 'Titre de l\'annonce *', hintText: 'Ex: Robe Wax taille M'),
                validator: (v) => v == null || v.isEmpty ? 'Titre requis' : null,
              ),
              const SizedBox(height: 16),

              // Price
              TextFormField(
                controller: _priceController,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Prix (FCFA) *', hintText: 'Ex: 15000', suffixText: 'FCFA'),
                validator: (v) {
                  if (v == null || v.isEmpty) return 'Prix requis';
                  if (int.tryParse(v) == null) return 'Prix invalide';
                  return null;
                },
              ),
              const SizedBox(height: 16),

              // Category
              DropdownButtonFormField<String>(
                decoration: const InputDecoration(labelText: 'Catégorie'),
                value: _selectedCategoryId,
                items: _categories.map((c) => DropdownMenuItem(value: c.id, child: Text(c.nameFr))).toList(),
                onChanged: (v) => setState(() => _selectedCategoryId = v),
              ),
              const SizedBox(height: 16),

              // Condition
              DropdownButtonFormField<String>(
                decoration: const InputDecoration(labelText: 'État'),
                value: _condition,
                items: _conditions.map((c) => DropdownMenuItem(value: c['value'], child: Text(c['label']!))).toList(),
                onChanged: (v) => setState(() => _condition = v ?? 'good'),
              ),
              const SizedBox(height: 16),

              // Size
              TextFormField(
                controller: _sizeController,
                decoration: const InputDecoration(labelText: 'Taille (optionnel)', hintText: 'Ex: M, L, 42, etc.'),
              ),
              const SizedBox(height: 16),

              // City
              DropdownButtonFormField<String>(
                decoration: const InputDecoration(labelText: 'Ville'),
                value: _selectedCity,
                items: _cities.map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
                onChanged: (v) => setState(() => _selectedCity = v),
              ),
              const SizedBox(height: 16),

              // Description
              TextFormField(
                controller: _descriptionController,
                maxLines: 4,
                decoration: const InputDecoration(
                  labelText: 'Description (optionnel)',
                  hintText: 'Décrivez votre article...',
                  alignLabelWithHint: true,
                ),
              ),
              const SizedBox(height: 32),

              // Submit
              ElevatedButton(
                onPressed: _isLoading ? null : _handleSubmit,
                child: _isLoading
                    ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : const Text('Publier l\'annonce'),
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }

  void _showPhotoOptions() {
    showModalBottomSheet(
      context: context,
      builder: (_) => SafeArea(
        child: Wrap(
          children: [
            ListTile(
              leading: const Icon(Icons.photo_library),
              title: const Text('Galerie'),
              onTap: () {
                Navigator.pop(context);
                _pickPhotos();
              },
            ),
            ListTile(
              leading: const Icon(Icons.camera_alt),
              title: const Text('Appareil photo'),
              onTap: () {
                Navigator.pop(context);
                _takePhoto();
              },
            ),
          ],
        ),
      ),
    );
  }

  void _handleSubmit() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isLoading = true);

    try {
      final fields = <String, String>{
        'title': _titleController.text.trim(),
        'price': _priceController.text.trim(),
        'condition': _condition,
        if (_selectedCategoryId != null) 'category_id': _selectedCategoryId!,
        if (_sizeController.text.isNotEmpty) 'size': _sizeController.text.trim(),
        if (_selectedCity != null) 'city': _selectedCity!,
        if (_descriptionController.text.isNotEmpty) 'description': _descriptionController.text.trim(),
      };

      if (_photos.isNotEmpty) {
        await _api.uploadFiles('/articles', files: _photos, fields: fields);
      } else {
        await _api.post('/articles', body: fields);
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Article publié ! (+5 points)'), backgroundColor: AppTheme.successColor),
        );
        Navigator.pop(context);
      }
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Erreur: $e')));
    }

    setState(() => _isLoading = false);
  }

  @override
  void dispose() {
    _titleController.dispose();
    _priceController.dispose();
    _descriptionController.dispose();
    _sizeController.dispose();
    super.dispose();
  }
}
