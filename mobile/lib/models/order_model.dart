/// Data Model untuk Pesanan LaundryKu
class LaundryOrder {
  final String id;
  final String customerName;
  final String customerPhone;
  final String customerAddress;
  final String serviceId;
  final String serviceName;
  final double weightKg;
  final int totalPrice;
  final String pickupDate;
  final String pickupTime;
  final String notes;
  final String paymentMethod;
  final bool isPaid;
  final int stageId; // 1 to 7
  final String stageName;
  final String courierName;
  final String courierPhone;
  final String createdAt;

  LaundryOrder({
    required this.id,
    required this.customerName,
    required this.customerPhone,
    required this.customerAddress,
    required this.serviceId,
    required this.serviceName,
    required this.weightKg,
    required this.totalPrice,
    required this.pickupDate,
    required this.pickupTime,
    this.notes = '',
    this.paymentMethod = 'COD (Tunai saat Kurir Jemput)',
    this.isPaid = false,
    this.stageId = 1,
    this.stageName = 'Menunggu Jemput',
    this.courierName = 'Rian Kurniawan',
    this.courierPhone = '0812-9988-7766',
    required this.createdAt,
  });

  factory LaundryOrder.fromJson(Map<String, dynamic> json) {
    return LaundryOrder(
      id: json['id']?.toString() ?? '',
      customerName: json['customerName']?.toString() ?? '',
      customerPhone: json['customerPhone']?.toString() ?? '',
      customerAddress: json['customerAddress']?.toString() ?? '',
      serviceId: json['serviceId']?.toString() ?? '',
      serviceName: json['serviceName']?.toString() ?? '',
      weightKg: (json['weightKg'] as num?)?.toDouble() ?? 0.0,
      totalPrice: (json['totalPrice'] as num?)?.toInt() ?? 0,
      pickupDate: json['pickupDate']?.toString() ?? '',
      pickupTime: json['pickupTime']?.toString() ?? '',
      notes: json['notes']?.toString() ?? '',
      paymentMethod: json['paymentMethod']?.toString() ?? 'COD',
      isPaid: json['isPaid'] == true,
      stageId: (json['stageId'] as num?)?.toInt() ?? 1,
      stageName: json['stageName']?.toString() ?? 'Menunggu Jemput',
      courierName: json['courierName']?.toString() ?? 'Rian Kurniawan',
      courierPhone: json['courierPhone']?.toString() ?? '',
      createdAt: json['createdAt']?.toString() ?? '',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'customerName': customerName,
      'customerPhone': customerPhone,
      'customerAddress': customerAddress,
      'serviceId': serviceId,
      'serviceName': serviceName,
      'weightKg': weightKg,
      'totalPrice': totalPrice,
      'pickupDate': pickupDate,
      'pickupTime': pickupTime,
      'notes': notes,
      'paymentMethod': paymentMethod,
      'isPaid': isPaid,
      'stageId': stageId,
      'stageName': stageName,
      'courierName': courierName,
      'courierPhone': courierPhone,
      'createdAt': createdAt,
    };
  }
}

