/// Data Model untuk Staf Outlet LaundryKu
class LaundryStaff {
  final String id;
  final String name;
  final String email;
  final String phone;
  final String role; // 'admin', 'kasir', 'kurir'
  final String roleLabel;
  final String status;
  final String joined;

  LaundryStaff({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.role,
    required this.roleLabel,
    this.status = 'active',
    required this.joined,
  });

  factory LaundryStaff.fromJson(Map<String, dynamic> json) {
    return LaundryStaff(
      id: json['id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      role: json['role']?.toString() ?? '',
      roleLabel: json['roleLabel']?.toString() ?? '',
      status: json['status']?.toString() ?? 'active',
      joined: json['joined']?.toString() ?? '',
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'email': email,
      'phone': phone,
      'role': role,
      'roleLabel': roleLabel,
      'status': status,
      'joined': joined,
    };
  }
}

