import 'dart:ui_web' as ui_web;
import 'package:flutter/widgets.dart';
import 'package:web/web.dart' as web;

import 'platform_web_view_stub.dart';

class PlatformWebViewControllerWeb implements PlatformWebViewController {
  static int _idCounter = 0;
  late final String _viewType;
  web.HTMLIFrameElement? _iframe;
  web.HTMLDivElement? _overlayDiv;
  VoidCallback? _overlayOnTap;
  Function(String url)? _onPageFinished;

  PlatformWebViewControllerWeb() {
    _idCounter++;
    _viewType = 'laundryku-web-frame-$_idCounter';
  }

  @override
  void initialize({
    required Function(String url) onPageFinished,
    required Function(String error) onError,
    required Function(double progress) onProgress,
  }) {
    _onPageFinished = onPageFinished;

    final iframe = web.HTMLIFrameElement()
      ..src = 'assets/assets/web/index.html'
      ..style.border = 'none'
      ..style.width = '100%'
      ..style.height = '100%'
      ..allow = 'geolocation *; camera *; microphone *';

    iframe.onLoad.listen((event) {
      _onPageFinished?.call(iframe.src);
    });

    _iframe = iframe;

    ui_web.platformViewRegistry.registerViewFactory(
      _viewType,
      (int viewId) => _iframe!,
    );

    final overlayDiv = web.HTMLDivElement()
      ..style.width = '100%'
      ..style.height = '100%'
      ..style.backgroundColor = 'transparent'
      ..style.cursor = 'pointer';
    overlayDiv.onClick.listen((event) {
      event.preventDefault();
      event.stopPropagation();
      _overlayOnTap?.call();
    });
    _overlayDiv = overlayDiv;

    ui_web.platformViewRegistry.registerViewFactory(
      '$_viewType-overlay',
      (int viewId) => _overlayDiv!,
    );

    onProgress(1.0);
    onPageFinished('index.html');
  }

  @override
  void loadPage(String pageName) {
    if (_iframe != null) {
      _iframe!.src = 'assets/assets/web/$pageName';
      _onPageFinished?.call(pageName);
    }
  }

  @override
  void reload() {
    if (_iframe != null) {
      final current = _iframe!.src;
      _iframe!.src = current;
    }
  }

  @override
  Future<bool> canGoBack() async => false;

  @override
  Future<void> goBack() async {}

  @override
  Widget buildWidget() {
    return HtmlElementView(viewType: _viewType);
  }

  @override
  Widget buildOverlayTarget({
    required Widget child,
    required VoidCallback onTap,
    String? tooltip,
  }) {
    _overlayOnTap = onTap;
    if (tooltip != null && _overlayDiv != null) {
      _overlayDiv!.title = tooltip;
    }
    return Stack(
      alignment: Alignment.center,
      children: [
        child,
        Positioned.fill(
          child: HtmlElementView(viewType: '$_viewType-overlay'),
        ),
      ],
    );
  }

  @override
  void dispose() {}
}

PlatformWebViewController createPlatformWebViewController() =>
    PlatformWebViewControllerWeb();

