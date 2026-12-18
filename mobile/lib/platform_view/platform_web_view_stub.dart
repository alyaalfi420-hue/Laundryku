import 'package:flutter/widgets.dart';

abstract class PlatformWebViewController {
  void initialize({
    required Function(String url) onPageFinished,
    required Function(String error) onError,
    required Function(double progress) onProgress,
  });

  void loadPage(String pageName);
  void reload();
  Future<bool> canGoBack();
  Future<void> goBack();
  Widget buildWidget();
  Widget buildOverlayTarget({
    required Widget child,
    required VoidCallback onTap,
    String? tooltip,
  });
  void dispose();
}

PlatformWebViewController createPlatformWebViewController() =>
    throw UnsupportedError('Cannot create a PlatformWebViewController without platform implementation.');
