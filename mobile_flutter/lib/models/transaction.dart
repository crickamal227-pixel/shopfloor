class LabourTransaction {
  final String id;
  final String salesOrderId;
  final String labourCategoryId;
  final int personnelCount;
  final String startTime;
  String? stopTime;
  double? durationHours;
  double? manhours;
  double? labourCost;
  String? departmentId;
  String? workCenterId;
  String? activityDescription;
  String? remarks;
  final int supervisorId;
  int isSynced; // 1 = true, 0 = false

  LabourTransaction({
    required this.id,
    required this.salesOrderId,
    required this.labourCategoryId,
    required this.personnelCount,
    required this.startTime,
    this.stopTime,
    this.durationHours,
    this.manhours,
    this.labourCost,
    this.departmentId,
    this.workCenterId,
    this.activityDescription,
    this.remarks,
    required this.supervisorId,
    this.isSynced = 1,
  });

  // Convert to Map for Local SQL Database insertions
  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'sales_order_id': salesOrderId,
      'labour_category_id': labourCategoryId,
      'personnel_count': personnelCount,
      'start_time': startTime,
      'stop_time': stopTime,
      'duration_hours': durationHours,
      'manhours': manhours,
      'labour_cost': labourCost,
      'department_id': departmentId,
      'work_center_id': workCenterId,
      'activity_description': activityDescription,
      'remarks': remarks,
      'supervisor_id': supervisorId,
      'is_synced': isSynced,
    };
  }

  // Parse from database Map structure
  factory LabourTransaction.fromMap(Map<String, dynamic> map) {
    return LabourTransaction(
      id: map['id'],
      salesOrderId: map['sales_order_id'],
      labourCategoryId: map['labour_category_id'],
      personnelCount: map['personnel_count'],
      startTime: map['start_time'],
      stopTime: map['stop_time'],
      durationHours: map['duration_hours']?.toDouble(),
      manhours: map['manhours']?.toDouble(),
      labourCost: map['labour_cost']?.toDouble(),
      departmentId: map['department_id'],
      workCenterId: map['work_center_id'],
      activityDescription: map['activity_description'],
      remarks: map['remarks'],
      supervisorId: map['supervisor_id'],
      isSynced: map['is_synced'] ?? 1,
    );
  }

  // Parse from JSON REST APIs response
  factory LabourTransaction.fromJson(Map<String, dynamic> json) {
    return LabourTransaction(
      id: json['id'],
      salesOrderId: json['sales_order_id'],
      labourCategoryId: json['labour_category_id'],
      personnelCount: json['personnel_count'],
      startTime: json['start_time'],
      stopTime: json['stop_time'],
      durationHours: json['duration_hours']?.toDouble(),
      manhours: json['manhours']?.toDouble(),
      labourCost: json['labour_cost']?.toDouble(),
      departmentId: json['department_id'],
      workCenterId: json['work_center_id'],
      activityDescription: json['activity_description'],
      remarks: json['remarks'],
      supervisorId: json['supervisor_id'],
      isSynced: 1, // API objects are synced by definition
    );
  }
}
