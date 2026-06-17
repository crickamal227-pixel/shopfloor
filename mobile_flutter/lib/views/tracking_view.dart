import 'dart:async';
import 'package:flutter/material.dart';
import '../models/transaction.dart';
import '../services/api_service.dart';
import '../services/local_db.dart';

class TrackingView extends StatefulWidget {
  const TrackingView({Key? key}) : super(key: key);

  @override
  State<TrackingView> createState() => _TrackingViewState();
}

class _TrackingViewState extends State<TrackingView> {
  final _api = ApiService();
  final _db = LocalDatabaseHelper.instance;

  // Dropdowns lists
  List<Map<String, dynamic>> _salesOrders = [];
  List<Map<String, dynamic>> _categories = [];
  
  // Selected forms values
  String? _selectedSo;
  String? _selectedCat;
  int _personnelCount = 1;
  String _remarks = '';
  String _activityDesc = '';
  
  // Tracking status states
  LabourTransaction? _activeJob;
  Timer? _timer;
  String _elapsedText = '00:00:00';
  
  bool _isLoading = false;
  bool _isOfflineMode = false;
  int _unsyncedCount = 0;

  @override
  void initState() {
    super.initState();
    _loadInitialData();
    _checkActiveJob();
    _checkUnsyncedCount();
  }

  Future<void> _loadInitialData() async {
    setState(() => _isLoading = true);
    final so = await _api.fetchSalesOrders();
    final cats = await _api.fetchCategories();

    setState(() {
      _salesOrders = so.where((x) => x['status'] != 'Completed').toList();
      _categories = cats;
      if (_salesOrders.isNotEmpty) _selectedSo = _salesOrders.first['id'];
      if (_categories.isNotEmpty) _selectedCat = _categories.first['id'];
      _isLoading = false;
    });
  }

  Future<void> _checkActiveJob() async {
    final active = await _db.getActiveTransaction();
    if (active != null) {
      setState(() {
        _activeJob = active;
      });
      _startTimer(DateTime.parse(active.startTime));
    }
  }

  Future<void> _checkUnsyncedCount() async {
    final list = await _db.getUnsyncedTransactions();
    setState(() {
      _unsyncedCount = list.length;
    });
  }

  void _startTimer(DateTime start) {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      final diff = DateTime.now().difference(start);
      final hrs = diff.inHours.toString().padLeft(2, '0');
      final mins = (diff.inMinutes % 60).toString().padLeft(2, '0');
      final secs = (diff.inSeconds % 60).toString().padLeft(2, '0');
      setState(() {
        _elapsedText = '$hrs:$mins:$secs';
      });
    });
  }

  Future<void> _handleStartJob() async {
    if (_selectedSo == null || _selectedCat == null) return;
    
    final txId = 'TX-MOBILE-${DateTime.now().millisecondsSinceEpoch}';
    final startTime = DateTime.now().toIso8601String();
    
    final tx = LabourTransaction(
      id: txId,
      salesOrderId: _selectedSo!,
      labourCategoryId: _selectedCat!,
      personnelCount: _personnelCount,
      startTime: startTime,
      activityDescription: _activityDesc,
      remarks: _remarks,
      supervisorId: 2, // Logged supervisor mock id
      isSynced: _isOfflineMode ? 0 : 1,
    );

    // Cache locally first in local Sqflite
    await _db.saveTransaction(tx);

    if (!_isOfflineMode) {
      // Send to API
      final res = await _api.startJob({
        'sales_order_id': _selectedSo,
        'labour_category_id': _selectedCat,
        'personnel_count': _personnelCount,
        'activity_description': _activityDesc,
        'remarks': _remarks,
      });

      if (!res['success']) {
        // Fallback to offline status
        await _db.saveTransaction(LabourTransaction(
          id: txId,
          salesOrderId: _selectedSo!,
          labourCategoryId: _selectedCat!,
          personnelCount: _personnelCount,
          startTime: startTime,
          activityDescription: _activityDesc,
          remarks: _remarks,
          supervisorId: 2,
          isSynced: 0,
        ));
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('API Offline: Started Job offline locally.')),
        );
      }
    }

    setState(() {
      _activeJob = tx;
      _activityDesc = '';
      _remarks = '';
    });
    _startTimer(DateTime.now());
    _checkUnsyncedCount();
  }

  Future<void> _handleStopJob() async {
    if (_activeJob == null) return;

    final stopTime = DateTime.now().toIso8601String();
    final updatedTx = _activeJob!;
    updatedTx.stopTime = stopTime;
    updatedTx.isSynced = _isOfflineMode ? 0 : 1;

    // Update locally
    await _db.saveTransaction(updatedTx);

    if (!_isOfflineMode) {
      final res = await _api.stopJob(updatedTx.id, updatedTx.remarks ?? '');
      if (res['success']) {
        await _db.markAsSynced(updatedTx.id);
      } else {
        // Mark as unsynced
        updatedTx.isSynced = 0;
        await _db.saveTransaction(updatedTx);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Stop Job saved locally. Sync required.')),
        );
      }
    }

    _timer?.cancel();
    setState(() {
      _activeJob = null;
      _elapsedText = '00:00:00';
    });

    _checkUnsyncedCount();
  }

  Future<void> _syncOfflineQueue() async {
    setState(() => _isLoading = true);
    final unsynced = await _db.getUnsyncedTransactions();
    if (unsynced.isEmpty) {
      setState(() => _isLoading = false);
      return;
    }

    final success = await _api.syncOfflineQueue(unsynced);
    if (success) {
      for (final tx in unsynced) {
        await _db.markAsSynced(tx.id);
      }
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Successfully synced ${unsynced.length} jobs to database!')),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Sync failed. Check network connection.')),
      );
    }
    setState(() => _isLoading = false);
    _checkUnsyncedCount();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0F172A),
      appBar: AppBar(
        backgroundColor: const Color(0xFF1E293B),
        title: const Text('Labour Tracker', style: TextStyle(fontFamily: 'Outfit')),
        actions: [
          IconButton(
            icon: Icon(
              _isOfflineMode ? Icons.wifi_off : Icons.wifi,
              color: _isOfflineMode ? Colors.redAccent : Colors.emerald,
            ),
            onPressed: () {
              setState(() {
                _isOfflineMode = !_isOfflineMode;
              });
            },
          ),
          if (_unsyncedCount > 0)
            Stack(
              alignment: Alignment.center,
              children: [
                IconButton(
                  icon: const Icon(Icons.sync, color: Colors.orangeAccent),
                  onPressed: _isLoading ? null : _syncOfflineQueue,
                ),
                Positioned(
                  right: 8,
                  top: 8,
                  child: Container(
                    padding: const EdgeInsets.all(2),
                    decoration: const BoxDecoration(
                      color: Colors.red,
                      shape: BoxShape.circle,
                    ),
                    constraints: const BoxConstraints(minWidth: 14, minHeight: 14),
                    child: Text(
                      '$_unsyncedCount',
                      style: const TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.bold),
                      textAlign: TextAlign.center,
                    ),
                  ),
                )
              ],
            )
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: Colors.cyan))
          : _activeJob != null
              ? _buildActiveTrackingLayout()
              : _buildStartJobForm(),
    );
  }

  Widget _buildActiveTrackingLayout() {
    return Padding(
      padding: const EdgeInsets.all(24.0),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(
              color: Colors.emerald.withOpacity(0.12),
              borderRadius: BorderRadius.circular(50),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: const [
                Icon(Icons.play_circle_fill, color: Colors.emerald, size: 16),
                SizedBox(width: 6),
                Text('RUNNING JOB TRACKER', style: TextStyle(color: Colors.emerald, fontWeight: FontWeight.bold, fontSize: 11)),
              ],
            ),
          ),
          const SizedBox(height: 32),
          Text(
            _activeJob!.salesOrderId,
            style: const TextStyle(fontSize: 32, fontWeight: FontWeight.bold, color: Colors.white, fontFamily: 'Outfit'),
          ),
          const SizedBox(height: 8),
          Text(
            'Personnel deployed: ${_activeJob!.personnelCount} workers',
            style: const TextStyle(color: Colors.slateGrey, fontSize: 16),
          ),
          const SizedBox(height: 48),
          
          // Clock Face
          Container(
            width: 200,
            height: 200,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: const Color(0xFF1E293B),
              border: Border.all(color: Colors.cyan, width: 3),
              boxShadow: [
                BoxShadow(color: Colors.cyan.withOpacity(0.15), blurRadius: 20, spreadRadius: 5),
              ],
            ),
            child: Center(
              child: Text(
                _elapsedText,
                style: const TextStyle(fontSize: 32, fontWeight: FontWeight.bold, color: Colors.white, fontFamily: 'monospace'),
              ),
            ),
          ),
          
          const Spacer(),
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.redAccent,
              minimumSize: const Size(double.infinity, 50),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            icon: const Icon(Icons.stop, color: Colors.white),
            label: const Text('STOP TRACKING JOB', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
            onPressed: _handleStopJob,
          ),
        ],
      ),
    );
  }

  Widget _buildStartJobForm() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Select Sales Order', style: TextStyle(color: Colors.slateGrey, fontSize: 13, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          _salesOrders.isEmpty
              ? const Text('No Active Sales Orders', style: TextStyle(color: Colors.redAccent))
              : DropdownButtonFormField<String>(
                  dropdownColor: const Color(0xFF1E293B),
                  value: _selectedSo,
                  style: const TextStyle(color: Colors.white),
                  decoration: InputDecoration(
                    fillColor: const Color(0xFF1E293B),
                    filled: true,
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
                  ),
                  items: _salesOrders.map((x) {
                    return DropdownMenuItem(value: x['id'] as String, child: Text(x['id'] as String));
                  }).toList(),
                  onChanged: (val) => setState(() => _selectedSo = val),
                ),
          const SizedBox(height: 16),
          
          const Text('Labour Category', style: TextStyle(color: Colors.slateGrey, fontSize: 13, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          _categories.isEmpty
              ? const Text('No Labour Categories configured', style: TextStyle(color: Colors.redAccent))
              : DropdownButtonFormField<String>(
                  dropdownColor: const Color(0xFF1E293B),
                  value: _selectedCat,
                  style: const TextStyle(color: Colors.white),
                  decoration: InputDecoration(
                    fillColor: const Color(0xFF1E293B),
                    filled: true,
                    enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
                  ),
                  items: _categories.map((x) {
                    return DropdownMenuItem(value: x['id'] as String, child: Text(x['name'] as String));
                  }).toList(),
                  onChanged: (val) => setState(() => _selectedCat = val),
                ),
          const SizedBox(height: 16),
          
          const Text('Personnel Count', style: TextStyle(color: Colors.slateGrey, fontSize: 13, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          Row(
            children: [
              IconButton(
                icon: const Icon(Icons.remove_circle_outline, color: Colors.cyan),
                onPressed: () => setState(() => _personnelCount = _personnelCount > 1 ? _personnelCount - 1 : 1),
              ),
              Text('$_personnelCount', style: const TextStyle(fontSize: 18, color: Colors.white, fontWeight: FontWeight.bold)),
              IconButton(
                icon: const Icon(Icons.add_circle_outline, color: Colors.cyan),
                onPressed: () => setState(() => _personnelCount++),
              ),
            ],
          ),
          const SizedBox(height: 16),
          
          const Text('Activity Description', style: TextStyle(color: Colors.slateGrey, fontSize: 13, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          TextField(
            style: const TextStyle(color: Colors.white),
            decoration: InputDecoration(
              fillColor: const Color(0xFF1E293B),
              filled: true,
              enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(10), borderSide: BorderSide.none),
            ),
            onChanged: (val) => _activityDesc = val,
          ),
          const SizedBox(height: 24),
          
          ElevatedButton.icon(
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.cyan,
              minimumSize: const Size(double.infinity, 50),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            icon: const Icon(Icons.play_arrow, color: Colors.white),
            label: const Text('START TRACKING JOB', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.white)),
            onPressed: _handleStartJob,
          ),
        ],
      ),
    );
  }
}
