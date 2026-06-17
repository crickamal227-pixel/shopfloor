import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../models/transaction.dart';

class ApiService {
  // Configured to point to local workstation dev server or cloud endpoint
  static const String baseUrl = 'http://10.0.2.2:5000/api'; // Android Emulator default host address

  Future<String?> _getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString('auth_token');
  }

  // Authentication Login POST
  Future<Map<String, dynamic>> login(String username, String password) async {
    final url = Uri.parse('$baseUrl/auth/login');
    try {
      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({'username': username, 'password': password}),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('auth_token', data['token']);
        await prefs.setString('user_info', jsonEncode(data['user']));
        return {'success': true, 'user': data['user']};
      } else {
        final error = jsonDecode(response.body)['error'] ?? 'Login failed';
        return {'success': false, 'error': error};
      }
    } catch (e) {
      return {'success': false, 'error': 'Network connection error: $e'};
    }
  }

  // Retrieve Sales Orders master list
  Future<List<Map<String, dynamic>>> fetchSalesOrders() async {
    final token = await _getToken();
    final url = Uri.parse('$baseUrl/sales-orders');
    
    try {
      final response = await http.get(url, headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json'
      });

      if (response.statusCode == 200) {
        final List data = jsonDecode(response.body);
        return data.map((x) => x as Map<String, dynamic>).toList();
      }
    } catch (e) {
      print('Fetch SO Error: $e');
    }
    return [];
  }

  // Retrieve Labour Categories master list
  Future<List<Map<String, dynamic>>> fetchCategories() async {
    final token = await _getToken();
    final url = Uri.parse('$baseUrl/labour-categories');
    
    try {
      final response = await http.get(url, headers: {
        'Authorization': 'Bearer $token',
        'Content-Type': 'application/json'
      });

      if (response.statusCode == 200) {
        final List data = jsonDecode(response.body);
        return data.map((x) => x as Map<String, dynamic>).toList();
      }
    } catch (e) {
      print('Fetch Categories Error: $e');
    }
    return [];
  }

  // Push Start Job Transaction online
  Future<Map<String, dynamic>> startJob(Map<String, dynamic> payload) async {
    final token = await _getToken();
    final url = Uri.parse('$baseUrl/transactions/start');

    try {
      final response = await http.post(
        url,
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json'
        },
        body: jsonEncode(payload),
      );

      final body = jsonDecode(response.body);
      if (response.statusCode == 201) {
        return {'success': true, 'transaction': body['transaction']};
      } else {
        return {'success': false, 'error': body['error'] ?? 'API Error'};
      }
    } catch (e) {
      return {'success': false, 'error': 'Offline status: record queued'};
    }
  }

  // Push Stop Job Transaction online
  Future<Map<String, dynamic>> stopJob(String txId, String remarks) async {
    final token = await _getToken();
    final url = Uri.parse('$baseUrl/transactions/stop');

    try {
      final response = await http.post(
        url,
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json'
        },
        body: jsonEncode({'id': txId, 'remarks': remarks}),
      );

      final body = jsonDecode(response.body);
      if (response.statusCode == 200) {
        return {'success': true, 'details': body['details']};
      } else {
        return {'success': false, 'error': body['error'] ?? 'API Error'};
      }
    } catch (e) {
      return {'success': false, 'error': 'Offline status: save locally'};
    }
  }

  // Bulk synchronization of offline log queue
  Future<bool> syncOfflineQueue(List<LabourTransaction> list) async {
    final token = await _getToken();
    final url = Uri.parse('$baseUrl/transactions/sync');
    
    try {
      final body = jsonEncode({
        'transactions': list.map((tx) => tx.toMap()).toList()
      });

      final response = await http.post(
        url,
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json'
        },
        body: body,
      );

      if (response.statusCode == 200) {
        return true;
      }
    } catch (e) {
      print('Sync API Error: $e');
    }
    return false;
  }
}
