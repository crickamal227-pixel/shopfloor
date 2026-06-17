import 'package:sqflite/sqflite.dart';
import 'package:path/path.dart';
import '../models/transaction.dart';

class LocalDatabaseHelper {
  static final LocalDatabaseHelper instance = LocalDatabaseHelper._init();
  static Database? _database;

  LocalDatabaseHelper._init();

  Future<Database> get database async {
    if (_database != null) return _database!;
    _database = await _initDB('offline_store.db');
    return _database!;
  }

  Future<Database> _initDB(String filePath) async {
    final dbPath = await getDatabasesPath();
    final path = join(dbPath, filePath);

    return await openDatabase(
      path,
      version: 1,
      onCreate: _createDB,
    );
  }

  Future _createDB(Database db, int version) async {
    await db.execute('''
      CREATE TABLE transactions (
        id TEXT PRIMARY KEY,
        sales_order_id TEXT NOT NULL,
        labour_category_id TEXT NOT NULL,
        personnel_count INTEGER NOT NULL,
        start_time TEXT NOT NULL,
        stop_time TEXT,
        duration_hours REAL,
        manhours REAL,
        labour_cost REAL,
        department_id TEXT,
        work_center_id TEXT,
        activity_description TEXT,
        remarks TEXT,
        supervisor_id INTEGER NOT NULL,
        is_synced INTEGER DEFAULT 0
      )
    ''');
  }

  // Insert or Update transaction cached offline
  Future<int> saveTransaction(LabourTransaction tx) async {
    final db = await instance.database;
    return await db.insert(
      'transactions',
      tx.toMap(),
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  // Get active transaction (ongoing job without stop time)
  Future<LabourTransaction?> getActiveTransaction() async {
    final db = await instance.database;
    final maps = await db.query(
      'transactions',
      where: 'stop_time IS NULL',
      limit: 1,
    );

    if (maps.isNotEmpty) {
      return LabourTransaction.fromMap(maps.first);
    }
    return null;
  }

  // Get list of all unsynced transactions (marked is_synced = 0)
  Future<List<LabourTransaction>> getUnsyncedTransactions() async {
    final db = await instance.database;
    final result = await db.query(
      'transactions',
      where: 'is_synced = 0 AND stop_time IS NOT NULL',
    );

    return result.map((json) => LabourTransaction.fromMap(json)).toList();
  }

  // Mark a transaction as synced
  Future<int> markAsSynced(String id) async {
    final db = await instance.database;
    return await db.update(
      'transactions',
      {'is_synced': 1},
      where: 'id = ?',
      whereArgs: [id],
    );
  }

  // Get local tracking history
  Future<List<LabourTransaction>> getHistory() async {
    final db = await instance.database;
    final result = await db.query('transactions', orderBy: 'start_time DESC');
    return result.map((json) => LabourTransaction.fromMap(json)).toList();
  }
}
