import express from 'express';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import * as authController from '../controllers/authController.js';
import * as soController from '../controllers/soController.js';
import * as categoryController from '../controllers/categoryController.js';
import * as employeeController from '../controllers/employeeController.js';
import * as deptWcController from '../controllers/deptWcController.js';
import * as transactionController from '../controllers/transactionController.js';
import * as reportController from '../controllers/reportController.js';
import * as auditController from '../controllers/auditController.js';

const router = express.Router();

// --- Auth Routes ---
router.post('/auth/login', authController.login);
router.get('/auth/me', authenticateToken, authController.getMe);

// --- Sales Order Routes ---
router.get('/sales-orders', authenticateToken, soController.getSalesOrders);
router.get('/sales-orders/:id', authenticateToken, soController.getSalesOrderById);
router.post('/sales-orders', authenticateToken, requireRole(['Admin']), soController.createSalesOrder);
router.put('/sales-orders/:id', authenticateToken, requireRole(['Admin']), soController.updateSalesOrder);
router.delete('/sales-orders/:id', authenticateToken, requireRole(['Admin']), soController.deleteSalesOrder);

// --- Labour Category Routes ---
router.get('/labour-categories', authenticateToken, categoryController.getCategories);
router.post('/labour-categories', authenticateToken, requireRole(['Admin']), categoryController.createCategory);
router.put('/labour-categories/:id', authenticateToken, requireRole(['Admin']), categoryController.updateCategory);
router.delete('/labour-categories/:id', authenticateToken, requireRole(['Admin']), categoryController.deleteCategory);

// --- Department Routes ---
router.get('/departments', authenticateToken, deptWcController.getDepartments);
router.post('/departments', authenticateToken, requireRole(['Admin']), deptWcController.createDepartment);

// --- Work Center Routes ---
router.get('/work-centers', authenticateToken, deptWcController.getWorkCenters);
router.post('/work-centers', authenticateToken, requireRole(['Admin']), deptWcController.createWorkCenter);

// --- Employee Master Routes ---
router.get('/employees', authenticateToken, employeeController.getEmployees);
router.post('/employees', authenticateToken, requireRole(['Admin']), employeeController.createEmployee);
router.put('/employees/:id', authenticateToken, requireRole(['Admin']), employeeController.updateEmployee);
router.delete('/employees/:id', authenticateToken, requireRole(['Admin']), employeeController.deleteEmployee);

// --- Real-time Labour Tracking Transactions ---
router.get('/transactions', authenticateToken, transactionController.getTransactions);
router.post('/transactions/start', authenticateToken, requireRole(['Supervisor']), transactionController.startJob);
router.post('/transactions/stop', authenticateToken, requireRole(['Supervisor']), transactionController.stopJob);
router.post('/transactions/sync', authenticateToken, requireRole(['Supervisor']), transactionController.syncTransactions);

// --- Reports & Dashboard KPI Routes ---
router.get('/reports/summary', authenticateToken, requireRole(['Admin', 'Management']), reportController.getDashboardSummary);
router.get('/reports/export/excel', authenticateToken, requireRole(['Admin', 'Management']), reportController.exportExcel);

// --- Audit Log Routes ---
router.get('/audit-logs', authenticateToken, requireRole(['Admin']), auditController.getAuditLogs);

export default router;
