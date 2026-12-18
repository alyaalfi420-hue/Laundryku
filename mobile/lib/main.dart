import 'dart:async';
import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'platform_view/platform_web_view.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      statusBarIconBrightness: Brightness.dark,
    ),
  );
  runApp(const LaundryKuApp());
}

class LaundryKuApp extends StatelessWidget {
  const LaundryKuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'LaundryKu',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: const ColorScheme(
          brightness: Brightness.light,
          primary: Color(0xFF2563EB),
          onPrimary: Colors.white,
          secondary: Color(0xFF38BDF8),
          onSecondary: Color(0xFF0B1F3A),
          error: Color(0xFFDC2626),
          onError: Colors.white,
          surface: Color(0xFFEFF6FF),
          onSurface: Color(0xFF0B1F3A),
        ),
        scaffoldBackgroundColor: const Color(0xFFEFF6FF),
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFFEFF6FF),
          foregroundColor: Color(0xFF0B1F3A),
          elevation: 0,
        ),
      ),
      home: const MainMobileScreen(),
    );
  }
}

class MainMobileScreen extends StatefulWidget {
  const MainMobileScreen({super.key});

  @override
  State<MainMobileScreen> createState() => _MainMobileScreenState();
}

class _MainMobileScreenState extends State<MainMobileScreen> {
  late final PlatformWebViewController _webController;
  bool _isLoading = true;
  double _loadProgress = 0.0;
  String? _errorMessage;
  int _currentNavIndex = 0;
  bool _isFullscreen = false;

  @override
  void initState() {
    super.initState();
    _initApp();
  }

  void _initApp() {
    _webController = createPlatformWebViewController();
    _webController.initialize(
      onPageFinished: (String url) {
        if (!mounted) return;
        setState(() {
          _isLoading = false;
          _errorMessage = null;
          _updateNavIndexFromUrl(url);
        });
      },
      onError: (String error) {
        if (!mounted) return;
        setState(() {
          _isLoading = false;
          _errorMessage = error;
        });
      },
      onProgress: (double progress) {
        if (!mounted) return;
        setState(() {
          _loadProgress = progress;
          if (progress >= 1.0) {
            _isLoading = false;
          }
        });
      },
    );
  }

  void _updateNavIndexFromUrl(String url) {
    if (url.contains('pesan.html')) {
      _currentNavIndex = 1;
    } else if (url.contains('lacak.html') || url.contains('lacak-gps.html')) {
      _currentNavIndex = 2;
    } else if (url.contains('riwayat.html')) {
      _currentNavIndex = 3;
    } else if (url.contains('login-staf.html') ||
        url.contains('admin.html') ||
        url.contains('kasir.html') ||
        url.contains('kurir.html')) {
      _currentNavIndex = 4;
    } else if (url.contains('index.html') || url.isEmpty || url.endsWith('/')) {
      _currentNavIndex = 0;
    }
  }

  void _navigateToPage(String pageName) {
    _webController.loadPage(pageName);
  }

  void _onBottomNavTapped(int index) {
    setState(() {
      _currentNavIndex = index;
    });

    switch (index) {
      case 0:
        _navigateToPage('index.html');
        break;
      case 1:
        _navigateToPage('pesan.html');
        break;
      case 2:
        _navigateToPage('lacak.html');
        break;
      case 3:
        _navigateToPage('riwayat.html');
        break;
      case 4:
        _navigateToPage('login-staf.html');
        break;
    }
  }

  Future<bool> _handleWillPop() async {
    if (await _webController.canGoBack()) {
      await _webController.goBack();
      return false;
    }

    if (!mounted) return false;

    final shouldExit = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Keluar dari LaundryKu?'),
        content: const Text(
          'Apakah Anda yakin ingin menutup aplikasi LaundryKu?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Batal'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF2563EB),
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Keluar'),
          ),
        ],
      ),
    );

    return shouldExit ?? false;
  }

  @override
  void dispose() {
    _webController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        final shouldPop = await _handleWillPop();
        if (shouldPop && context.mounted) {
          SystemNavigator.pop();
        }
      },
      child: Scaffold(
        appBar: _isFullscreen
            ? null
            : AppBar(
                titleSpacing: 16,
                backgroundColor: Colors.white.withValues(alpha: 0.78),
                surfaceTintColor: Colors.transparent,
                flexibleSpace: ClipRect(
                  child: BackdropFilter(
                    filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
                    child: Container(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            Colors.white.withValues(alpha: 0.82),
                            const Color(0xFFDBEAFE).withValues(alpha: 0.55),
                          ],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        border: Border(
                          bottom: BorderSide(
                            color: Colors.white.withValues(alpha: 0.75),
                            width: 1,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                title: Row(
                  children: [
                    Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF38BDF8), Color(0xFF2563EB), Color(0xFF0B1F3A)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.circular(10),
                        boxShadow: [
                          BoxShadow(
                            color: const Color(0xFF2563EB).withValues(alpha: 0.28),
                            blurRadius: 8,
                            offset: const Offset(0, 3),
                          ),
                        ],
                      ),
                      child: const Center(
                        child: Icon(
                          Icons.local_laundry_service,
                          color: Colors.white,
                          size: 20,
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    const Text(
                      'LaundryKu',
                      style: TextStyle(
                        fontWeight: FontWeight.w800,
                        fontSize: 18,
                        color: Color(0xFF0B1F3A),
                      ),
                    ),
                  ],
                ),
                actions: [
                  // Portal Quick Switcher
                  PopupMenuButton<String>(
                    tooltip: 'Menu Halaman',
                    icon: const Icon(
                      Icons.apps_rounded,
                      color: Color(0xFF2563EB),
                    ),
                    onSelected: (value) => _navigateToPage(value),
                    itemBuilder: (context) => [
                      const PopupMenuItem(
                        value: 'index.html',
                        child: ListTile(
                          dense: true,
                          leading: Icon(Icons.home_outlined),
                          title: Text('Beranda'),
                        ),
                      ),
                      const PopupMenuItem(
                        value: 'pesan.html',
                        child: ListTile(
                          dense: true,
                          leading: Icon(Icons.add_shopping_cart_outlined),
                          title: Text('Pesan Laundry'),
                        ),
                      ),
                      const PopupMenuItem(
                        value: 'lacak.html',
                        child: ListTile(
                          dense: true,
                          leading: Icon(Icons.radar_outlined),
                          title: Text('Lacak Pesanan'),
                        ),
                      ),
                      const PopupMenuItem(
                        value: 'lacak-gps.html',
                        child: ListTile(
                          dense: true,
                          leading: Icon(Icons.location_on_outlined),
                          title: Text('Pantau Kurir GPS Live'),
                        ),
                      ),
                      const PopupMenuItem(
                        value: 'riwayat.html',
                        child: ListTile(
                          dense: true,
                          leading: Icon(Icons.history_outlined),
                          title: Text('Riwayat Pesanan'),
                        ),
                      ),
                      const PopupMenuDivider(),
                      const PopupMenuItem(
                        value: 'login-staf.html',
                        child: ListTile(
                          dense: true,
                          leading: Icon(Icons.badge_outlined),
                          title: Text('Portal Masuk Staf'),
                        ),
                      ),
                      const PopupMenuItem(
                        value: 'admin.html',
                        child: ListTile(
                          dense: true,
                          leading: Icon(Icons.admin_panel_settings_outlined),
                          title: Text('Dashboard Admin'),
                        ),
                      ),
                      const PopupMenuItem(
                        value: 'kasir.html',
                        child: ListTile(
                          dense: true,
                          leading: Icon(Icons.point_of_sale_outlined),
                          title: Text('Portal Kasir'),
                        ),
                      ),
                      const PopupMenuItem(
                        value: 'kurir.html',
                        child: ListTile(
                          dense: true,
                          leading: Icon(Icons.delivery_dining_outlined),
                          title: Text('Portal Kurir'),
                        ),
                      ),
                    ],
                  ),
                  IconButton(
                    icon: Icon(
                      _isFullscreen ? Icons.fullscreen_exit : Icons.fullscreen,
                      color: const Color(0xFF2563EB),
                    ),
                    tooltip: 'Mode Layar Penuh',
                    onPressed: () {
                      setState(() {
                        _isFullscreen = !_isFullscreen;
                      });
                    },
                  ),
                  IconButton(
                    icon: const Icon(Icons.refresh, color: Color(0xFF2563EB)),
                    tooltip: 'Muat Ulang',
                    onPressed: () {
                      _webController.reload();
                    },
                  ),
                ],
                bottom: _isLoading
                    ? PreferredSize(
                        preferredSize: const Size.fromHeight(2),
                        child: LinearProgressIndicator(
                          value: _loadProgress > 0 ? _loadProgress : null,
                          backgroundColor: const Color(0xFFDBEAFE),
                          color: const Color(0xFF2563EB),
                          minHeight: 2.5,
                        ),
                      )
                    : null,
              ),
        body: SafeArea(
          top: !_isFullscreen,
          bottom: false,
          child: Stack(
            children: [
              if (_errorMessage == null)
                RefreshIndicator(
                  color: const Color(0xFF2563EB),
                  onRefresh: () async {
                    _webController.reload();
                  },
                  child: SizedBox.expand(child: _webController.buildWidget()),
                ),
              if (_errorMessage != null)
                Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24.0),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const Icon(
                          Icons.cloud_off_rounded,
                          size: 64,
                          color: Color(0xFF2563EB),
                        ),
                        const SizedBox(height: 16),
                        const Text(
                          'Koneksi / Muat Halaman Bermasalah',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFF0B1F3A),
                          ),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 8),
                        Text(
                          _errorMessage!,
                          style: const TextStyle(
                            fontSize: 13,
                            color: Colors.grey,
                          ),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 20),
                        ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF2563EB),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 24,
                              vertical: 12,
                            ),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                          ),
                          onPressed: () {
                            setState(() {
                              _errorMessage = null;
                              _isLoading = true;
                            });
                            _webController.reload();
                          },
                          icon: const Icon(Icons.refresh),
                          label: const Text('Coba Lagi'),
                        ),
                      ],
                    ),
                  ),
                ),
              if (_isFullscreen)
                Positioned(
                  top: MediaQuery.paddingOf(context).top + 10,
                  right: 10,
                  child: _webController.buildOverlayTarget(
                    tooltip: 'Keluar Layar Penuh',
                    onTap: () {
                      setState(() {
                        _isFullscreen = false;
                      });
                    },
                    child: FloatingActionButton.small(
                      backgroundColor: const Color(0xFF2563EB)
                          .withValues(alpha: 0.88),
                      foregroundColor: Colors.white,
                      tooltip: 'Keluar Layar Penuh',
                      onPressed: () {
                        setState(() {
                          _isFullscreen = false;
                        });
                      },
                      child: const Icon(Icons.fullscreen_exit),
                    ),
                  ),
                ),
            ],
          ),
        ),
        bottomNavigationBar: _isFullscreen
            ? null
            : _buildGlassBottomNav(),
      ),
    );
  }

  Widget _buildGlassBottomNav() {
    const items = [
      (Icons.home_outlined, Icons.home_rounded, 'Beranda'),
      (Icons.add_circle_outline, Icons.add_circle_rounded, 'Pesan'),
      (Icons.radar_outlined, Icons.radar_rounded, 'Lacak'),
      (Icons.receipt_long_outlined, Icons.receipt_long_rounded, 'Riwayat'),
      (Icons.manage_accounts_outlined, Icons.manage_accounts_rounded, 'Staf'),
    ];

    return Container(
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 10),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF0B1F3A).withValues(alpha: 0.12),
            blurRadius: 24,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: BackdropFilter(
          filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
          child: Container(
            height: 68,
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 6),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  Colors.white.withValues(alpha: 0.82),
                  const Color(0xFFDBEAFE).withValues(alpha: 0.65),
                ],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(24),
              border: Border.all(
                color: Colors.white.withValues(alpha: 0.85),
                width: 1.2,
              ),
            ),
            child: Row(
              children: List.generate(items.length, (i) {
                final selected = _currentNavIndex == i;
                final item = items[i];
                return Expanded(
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () => _onBottomNavTapped(i),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 260),
                      curve: Curves.easeOutCubic,
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      decoration: BoxDecoration(
                        color: selected
                            ? const Color(0xFF2563EB).withValues(alpha: 0.14)
                            : Colors.transparent,
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(
                          color: selected
                              ? const Color(0xFF38BDF8).withValues(alpha: 0.55)
                              : Colors.transparent,
                          width: 1,
                        ),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          AnimatedSwitcher(
                            duration: const Duration(milliseconds: 220),
                            transitionBuilder: (child, anim) => ScaleTransition(
                              scale: anim,
                              child: child,
                            ),
                            child: Icon(
                              selected ? item.$2 : item.$1,
                              key: ValueKey('${i}_$selected'),
                              size: 22,
                              color: selected
                                  ? const Color(0xFF2563EB)
                                  : const Color(0xFF475569),
                            ),
                          ),
                          const SizedBox(height: 3),
                          AnimatedDefaultTextStyle(
                            duration: const Duration(milliseconds: 220),
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight:
                                  selected ? FontWeight.w700 : FontWeight.w500,
                              color: selected
                                  ? const Color(0xFF0B1F3A)
                                  : const Color(0xFF475569),
                            ),
                            child: Text(item.$3, maxLines: 1),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }),
            ),
          ),
        ),
      ),
    );
  }
}
