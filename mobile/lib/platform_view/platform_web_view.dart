export 'platform_web_view_stub.dart' show PlatformWebViewController;
export 'platform_web_view_stub.dart'
    if (dart.library.io) 'platform_web_view_mobile.dart'
    if (dart.library.js_interop) 'platform_web_view_web.dart'
    show createPlatformWebViewController;
