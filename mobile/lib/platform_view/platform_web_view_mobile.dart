import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:webview_flutter_android/webview_flutter_android.dart';

import '../services/local_asset_server.dart';
import 'platform_web_view_stub.dart';

class PlatformWebViewControllerImpl implements PlatformWebViewController {
  final LocalAssetServer _server = LocalAssetServer();
  WebViewController? _controller;

  @override
  void initialize({
    required Function(String url) onPageFinished,
    required Function(String error) onError,
    required Function(double progress) onProgress,
  }) async {
    try {
      await _server.start();

      final controller = WebViewController()
        ..setJavaScriptMode(JavaScriptMode.unrestricted)
        ..enableZoom(true)
        ..setBackgroundColor(const Color(0xFFFBF8F3))
        ..setNavigationDelegate(
          NavigationDelegate(
            onProgress: (int progress) {
              onProgress(progress / 100.0);
            },
            onPageStarted: (String url) {
              onProgress(0.2);
            },
            onPageFinished: (String url) {
              onPageFinished(url);
            },
            onWebResourceError: (WebResourceError error) {
              if (error.isForMainFrame == true) {
                onError(error.description);
              }
            },
            onNavigationRequest: (NavigationRequest request) async {
              final url = request.url;
              final uri = Uri.tryParse(url);
              if (uri == null) return NavigationDecision.navigate;

              // ---- External app URL schemes ----
              final scheme = uri.scheme.toLowerCase();

              // WhatsApp: whatsapp://, https://wa.me/, https://api.whatsapp.com/
              final isWhatsApp = scheme == 'whatsapp' ||
                  url.contains('wa.me') ||
                  url.contains('api.whatsapp.com') ||
                  url.contains('whatsapp.com/send');

              // Google Maps / geo: / intent://
              final isMaps = scheme == 'geo' ||
                  scheme == 'intent' ||
                  url.contains('maps.google.com') ||
                  url.contains('maps.app.goo.gl') ||
                  url.contains('goo.gl/maps') ||
                  url.contains('google.com/maps');

              // Phone / email
              final isPhoneOrMail =
                  scheme == 'tel' || scheme == 'mailto' || scheme == 'sms';

              // Market / play store
              final isMarket = scheme == 'market' ||
                  url.contains('play.google.com/store');

              if (isWhatsApp || isMaps || isPhoneOrMail || isMarket) {
                try {
                  // For intent:// links (deep links), extract fallback URL
                  if (scheme == 'intent') {
                    // Try to extract S.browser_fallback_url
                    final fallbackMatch = RegExp(
                      r'S\.browser_fallback_url=([^;]+)',
                    ).firstMatch(url);
                    if (fallbackMatch != null) {
                      final fallback = Uri.decodeComponent(fallbackMatch.group(1)!);
                      final fallbackUri = Uri.parse(fallback);
                      if (await canLaunchUrl(fallbackUri)) {
                        await launchUrl(fallbackUri, mode: LaunchMode.externalApplication);
                        return NavigationDecision.prevent;
                      }
                    }
                    // Try the intent URL directly
                    if (await canLaunchUrl(uri)) {
                      await launchUrl(uri, mode: LaunchMode.externalApplication);
                    }
                    return NavigationDecision.prevent;
                  }

                  if (await canLaunchUrl(uri)) {
                    await launchUrl(uri, mode: LaunchMode.externalApplication);
                  }
                } catch (_) {}
                return NavigationDecision.prevent;
              }

              return NavigationDecision.navigate;
            },
          ),
        );

      if (controller.platform is AndroidWebViewController) {
        final androidController = controller.platform as AndroidWebViewController;
        androidController.setGeolocationPermissionsPromptCallbacks(
          onShowPrompt: (GeolocationPermissionsRequestParams params) async {
            return const GeolocationPermissionsResponse(
              allow: true,
              retain: true,
            );
          },
        );
      }

      controller.loadRequest(Uri.parse('${_server.baseUrl}/index.html'));
      _controller = controller;
    } catch (e) {
      onError('Gagal menginisialisasi webview: $e');
    }
  }

  @override
  void loadPage(String pageName) {
    if (_controller != null) {
      _controller!.loadRequest(Uri.parse('${_server.baseUrl}/$pageName'));
    }
  }

  @override
  void reload() {
    _controller?.reload();
  }

  @override
  Future<bool> canGoBack() async {
    if (_controller != null) {
      return await _controller!.canGoBack();
    }
    return false;
  }

  @override
  Future<void> goBack() async {
    await _controller?.goBack();
  }

  @override
  Widget buildWidget() {
    if (_controller != null) {
      return WebViewWidget(controller: _controller!);
    }
    return const Center(child: CircularProgressIndicator(color: Color(0xFF7A1326)));
  }

  @override
  Widget buildOverlayTarget({
    required Widget child,
    required VoidCallback onTap,
    String? tooltip,
  }) => child;

  @override
  void dispose() {
    _server.stop();
  }
}

PlatformWebViewController createPlatformWebViewController() =>
    PlatformWebViewControllerImpl();
