import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Lightweight embedded localhost HTTP server for serving
/// the exact LaundryKu web assets completely offline and securely
/// without any CORS or file:// limitations.
class LocalAssetServer {
  HttpServer? _server;
  int _port = 0;

  int get port => _port;
  String get baseUrl {
    if (kIsWeb) {
      return 'assets/assets/web';
    }
    return 'http://127.0.0.1:$_port';
  }

  /// Start the local HTTP server on a loopback IPv4 address
  Future<int> start() async {
    if (kIsWeb) {
      _port = 80;
      return _port;
    }
    if (_server != null) return _port;

    _server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    _port = _server!.port;

    _server!.listen(_handleRequest, onError: (e) {
      // ignore or log
    });

    return _port;
  }

  void _handleRequest(HttpRequest request) async {
    final response = request.response;
    
    // Set CORS headers
    response.headers.add('Access-Control-Allow-Origin', '*');
    response.headers.add('Access-Control-Allow-Methods', 'GET, OPTIONS');
    response.headers.add('Access-Control-Allow-Headers', '*');

    if (request.method == 'OPTIONS') {
      response.statusCode = HttpStatus.ok;
      await response.close();
      return;
    }

    // Determine asset path
    String path = request.uri.path;
    if (path.isEmpty || path == '/') {
      path = '/index.html';
    }

    // Clean leading slash
    if (path.startsWith('/')) {
      path = path.substring(1);
    }

    // Decode URI path (e.g. spaces or encoded characters)
    path = Uri.decodeComponent(path);

    // Strip any query strings if present
    if (path.contains('?')) {
      path = path.split('?').first;
    }

    final assetPath = 'assets/web/$path';

    try {
      final ByteData data = await rootBundle.load(assetPath);
      final Uint8List bytes = data.buffer.asUint8List();

      response.statusCode = HttpStatus.ok;
      response.headers.set(HttpHeaders.contentTypeHeader, _getContentType(path));
      response.headers.set(HttpHeaders.contentLengthHeader, bytes.length);
      response.headers.set(HttpHeaders.cacheControlHeader, 'no-cache');
      
      response.add(bytes);
      await response.close();
    } catch (e) {
      // If file not found, try fallback or 404
      response.statusCode = HttpStatus.notFound;
      response.headers.set(HttpHeaders.contentTypeHeader, 'text/plain; charset=utf-8');
      response.write('File not found: $path');
      await response.close();
    }
  }

  String _getContentType(String path) {
    final lower = path.toLowerCase();
    if (lower.endsWith('.html') || lower.endsWith('.htm')) {
      return 'text/html; charset=utf-8';
    } else if (lower.endsWith('.js') || lower.endsWith('.mjs')) {
      return 'application/javascript; charset=utf-8';
    } else if (lower.endsWith('.css')) {
      return 'text/css; charset=utf-8';
    } else if (lower.endsWith('.svg')) {
      return 'image/svg+xml';
    } else if (lower.endsWith('.png')) {
      return 'image/png';
    } else if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
      return 'image/jpeg';
    } else if (lower.endsWith('.gif')) {
      return 'image/gif';
    } else if (lower.endsWith('.webp')) {
      return 'image/webp';
    } else if (lower.endsWith('.json')) {
      return 'application/json; charset=utf-8';
    } else if (lower.endsWith('.woff')) {
      return 'font/woff';
    } else if (lower.endsWith('.woff2')) {
      return 'font/woff2';
    } else if (lower.endsWith('.ttf')) {
      return 'font/ttf';
    }
    return 'application/octet-stream';
  }

  /// Stop the server
  Future<void> stop() async {
    if (kIsWeb) return;
    await _server?.close(force: true);
    _server = null;
    _port = 0;
  }
}
