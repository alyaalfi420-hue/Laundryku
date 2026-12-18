/// Data Model untuk Layanan LaundryKu
class LaundryService {
  final String id;
  final String name;
  final int price;
  final String unit;
  final String desc;
  final String icon;
  final String duration;
  final String status;
  final bool isPopular;

  LaundryService({
    required this.id,
    required this.name,
    required this.price,
    this.unit = '/kg',
    required this.desc,
    required this.icon,
    required this.duration,
    this.status = 'active',
    this.isPopular = false,
  });

  factory LaundryService.fromJson(Map<String, dynamic> json) {
    return LaundryService(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      price: (json['price'] as num?)?.toInt() ?? 0,
      unit: json['unit']?.toString() ?? '/kg',
      desc: json['desc']?.toString() ?? '',
      icon: json['icon']?.toString() ?? 'local_laundry_service',
      duration: json['duration']?.toString() ?? '24 Jam',
      status: json['status']?.toString() ?? 'active',
      isPopular: json['isPopular'] == true,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'price': price,
      'unit': unit,
      'desc': desc,
      'icon': icon,
      'duration': duration,
      'status': status,
      'isPopular': isPopular,
    };
  }
}

