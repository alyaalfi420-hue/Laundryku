/// Data Model untuk Voucher Diskon LaundryKu
class LaundryVoucher {
  final String code;
  final int? discountPercent;
  final int? maxDiscount;
  final int? discountFixed;
  final String type; // 'percent' atau 'fixed'
  final String desc;
  final String status;

  LaundryVoucher({
    required this.code,
    this.discountPercent,
    this.maxDiscount,
    this.discountFixed,
    required this.type,
    required this.desc,
    this.status = 'active',
  });

  factory LaundryVoucher.fromJson(Map<String, dynamic> json) {
    return LaundryVoucher(
      code: json['code']?.toString() ?? '',
      discountPercent: (json['discountPercent'] as num?)?.toInt(),
      maxDiscount: (json['maxDiscount'] as num?)?.toInt(),
      discountFixed: (json['discountFixed'] as num?)?.toInt(),
      type: json['type']?.toString() ?? 'percent',
      desc: json['desc']?.toString() ?? '',
      status: json['status']?.toString() ?? 'active',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'code': code,
      'discountPercent': discountPercent,
      'maxDiscount': maxDiscount,
      'discountFixed': discountFixed,
      'type': type,
      'desc': desc,
      'status': status,
    };
  }
}

