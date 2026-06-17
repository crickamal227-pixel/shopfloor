import bcrypt from 'bcryptjs';
import { initDB, run, queryOne } from './db.js';

const seed = async () => {
  try {
    // 1. Initialize schema
    await initDB();

    console.log('Seeding data...');

    // 2. Hash passwords
    const adminHash = await bcrypt.hash('admin123', 10);
    const superHash = await bcrypt.hash('super123', 10);
    const mgmtHash = await bcrypt.hash('mgmt123', 10);

    // 3. Create Users
    await run(`INSERT OR IGNORE INTO users (id, username, password_hash, name, role) VALUES 
      (1, 'admin', ?, 'Aman Sharma', 'Admin'),
      (2, 'supervisor', '?', 'Rajesh Kumar', 'Supervisor'),
      (3, 'management', '?', 'Vikram Mehta', 'Management')`,
      [adminHash]
    );
    // SQLite parameter replacement for multiple values. To keep it simple, we do individual runs.
    await run(`INSERT OR IGNORE INTO users (id, username, password_hash, name, role) VALUES (1, 'admin', ?, 'Aman Sharma', 'Admin')`, [adminHash]);
    await run(`INSERT OR IGNORE INTO users (id, username, password_hash, name, role) VALUES (2, 'supervisor', ?, 'Rajesh Kumar', 'Supervisor')`, [superHash]);
    await run(`INSERT OR IGNORE INTO users (id, username, password_hash, name, role) VALUES (3, 'management', ?, 'Vikram Mehta', 'Management')`, [mgmtHash]);

    // 4. Create Departments
    const depts = [
      { id: 'DEPT-FAB', name: 'Fabrication' },
      { id: 'DEPT-MAC', name: 'Machining' },
      { id: 'DEPT-ASM', name: 'Assembly' },
      { id: 'DEPT-QA', name: 'Quality' },
      { id: 'DEPT-MNT', name: 'Maintenance' }
    ];
    for (const d of depts) {
      await run(`INSERT OR IGNORE INTO departments (id, name) VALUES (?, ?)`, [d.id, d.name]);
    }

    // 5. Create Work Centers
    const wcs = [
      { id: 'WC-FAB-01', name: 'Welding Bay A', dept_id: 'DEPT-FAB' },
      { id: 'WC-FAB-02', name: 'Shearing Machine Area', dept_id: 'DEPT-FAB' },
      { id: 'WC-MAC-01', name: 'CNC Lathe Center', dept_id: 'DEPT-MAC' },
      { id: 'WC-MAC-02', name: 'VMC Milling Station', dept_id: 'DEPT-MAC' },
      { id: 'WC-ASM-01', name: 'Main Assembly Line 1', dept_id: 'DEPT-ASM' },
      { id: 'WC-QA-01', name: 'Dimension Testing Room', dept_id: 'DEPT-QA' }
    ];
    for (const w of wcs) {
      await run(`INSERT OR IGNORE INTO work_centers (id, name, department_id) VALUES (?, ?, ?)`, [w.id, w.name, w.dept_id]);
    }

    // 6. Create Labour Categories
    const categories = [
      { id: 'CAT-FITTER', name: 'Fitter', rate: 300.00 },
      { id: 'CAT-WELDER', name: 'Welder', rate: 350.00 },
      { id: 'CAT-MACHINIST', name: 'Machinist', rate: 400.00 },
      { id: 'CAT-SEMISKILLED', name: 'Semi-Skilled Worker', rate: 200.00 },
      { id: 'CAT-HELPER', name: 'Helper', rate: 150.00 }
    ];
    for (const c of categories) {
      await run(`INSERT OR IGNORE INTO labour_categories (id, name, hourly_rate) VALUES (?, ?, ?)`, [c.id, c.name, c.rate]);
    }

    // 7. Create Employees
    const employees = [
      { id: 'EMP-101', name: 'Amit Patil', dept: 'DEPT-FAB', cat: 'CAT-WELDER', level: 'Expert' },
      { id: 'EMP-102', name: 'Sanjay Dutt', dept: 'DEPT-FAB', cat: 'CAT-FITTER', level: 'Intermediate' },
      { id: 'EMP-103', name: 'Vijay Verma', dept: 'DEPT-MAC', cat: 'CAT-MACHINIST', level: 'Expert' },
      { id: 'EMP-104', name: 'Rahul Joshi', dept: 'DEPT-ASM', cat: 'CAT-SEMISKILLED', level: 'Intermediate' },
      { id: 'EMP-105', name: 'Karan Singh', dept: 'DEPT-ASM', cat: 'CAT-HELPER', level: 'Beginner' }
    ];
    for (const e of employees) {
      await run(`INSERT OR IGNORE INTO employees (id, name, department_id, labour_category_id, skill_level, status) VALUES (?, ?, ?, ?, ?, 'Active')`, [e.id, e.name, e.dept, e.cat, e.level]);
    }

    // 8. Create Sales Orders
    const salesOrders = [
      {
        id: 'SO-2026-001',
        customer: 'Tata Motors',
        desc: 'Fabrication of Chassis Frame Assemblies',
        manhours: 150.00,
        cost: 45000.00,
        start: '2026-06-01',
        end: '2026-06-25',
        status: 'In Progress'
      },
      {
        id: 'SO-2026-002',
        customer: 'L&T Heavy Engineering',
        desc: 'Machining of CNC Gear Boxes',
        manhours: 80.00,
        cost: 32000.00,
        start: '2026-06-05',
        end: '2026-06-18',
        status: 'Completed'
      },
      {
        id: 'SO-2026-003',
        customer: 'Reliance Industries',
        desc: 'Maintenance Piping Installation Block C',
        manhours: 200.00,
        cost: 55000.00,
        start: '2026-06-20',
        end: '2026-07-15',
        status: 'Not Started'
      },
      {
        id: 'SO-2026-004',
        customer: 'Godrej Aerospace',
        desc: 'Precision Assembly Component X-71',
        manhours: 100.00,
        cost: 35000.00,
        start: '2026-06-10',
        end: '2026-07-01',
        status: 'On Hold'
      }
    ];
    for (const s of salesOrders) {
      await run(`INSERT OR IGNORE INTO sales_orders (id, customer_name, project_description, planned_manhours, planned_labour_cost, start_date, target_completion_date, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [s.id, s.customer, s.desc, s.manhours, s.cost, s.start, s.end, s.status]
      );
    }

    // 9. Create Historical Transactions
    // Let's create transactions for Tata Motors and L&T
    // Format start/stop times relative to current local time or specific dates
    const txs = [
      {
        id: 'TX-1001',
        so: 'SO-2026-002',
        cat: 'CAT-MACHINIST',
        personnel: 2,
        start: '2026-06-06T09:00:00.000Z',
        stop: '2026-06-06T17:00:00.000Z', // 8 hours
        dept: 'DEPT-MAC',
        wc: 'WC-MAC-01',
        desc: 'CNC Gear cutting operation',
        remarks: 'First batch processed without defects',
        super_id: 2
      },
      {
        id: 'TX-1002',
        so: 'SO-2026-002',
        cat: 'CAT-FITTER',
        personnel: 3,
        start: '2026-06-07T08:30:00.000Z',
        stop: '2026-06-07T12:00:00.000Z', // 3.5 hours
        dept: 'DEPT-ASM',
        wc: 'WC-ASM-01',
        desc: 'Gear box alignment assembly',
        remarks: 'Completed on schedule',
        super_id: 2
      },
      {
        id: 'TX-1003',
        so: 'SO-2026-001',
        cat: 'CAT-WELDER',
        personnel: 4,
        start: '2026-06-14T08:00:00.000Z',
        stop: '2026-06-14T12:30:00.000Z', // 4.5 hours
        dept: 'DEPT-FAB',
        wc: 'WC-FAB-01',
        desc: 'Welding chassis main frame structures',
        remarks: 'Halfway completed for order 1',
        super_id: 2
      },
      {
        id: 'TX-1004',
        so: 'SO-2026-001',
        cat: 'CAT-FITTER',
        personnel: 2,
        start: '2026-06-15T09:00:00.000Z',
        stop: '2026-06-15T16:00:00.000Z', // 7 hours
        dept: 'DEPT-FAB',
        wc: 'WC-FAB-02',
        desc: 'Shearing and fitting structural ribs',
        remarks: 'Good progress',
        super_id: 2
      }
    ];

    for (const t of txs) {
      const start = new Date(t.start);
      const stop = new Date(t.stop);
      const duration = (stop - start) / (1000 * 60 * 60); // hours
      const manhours = t.personnel * duration;
      
      // Get hourly rate
      const catRow = await queryOne(`SELECT hourly_rate FROM labour_categories WHERE id = ?`, [t.cat]);
      const cost = manhours * catRow.hourly_rate;

      await run(`INSERT OR IGNORE INTO transactions (
        id, sales_order_id, labour_category_id, personnel_count, 
        start_time, stop_time, duration_hours, manhours, labour_cost, 
        department_id, work_center_id, activity_description, remarks, supervisor_id, is_synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [t.id, t.so, t.cat, t.personnel, t.start, t.stop, duration, manhours, cost, t.dept, t.wc, t.desc, t.remarks, t.super_id]
      );
    }

    // 10. Add an active running transaction (no stop time)
    await run(`INSERT OR IGNORE INTO transactions (
      id, sales_order_id, labour_category_id, personnel_count, 
      start_time, department_id, work_center_id, activity_description, remarks, supervisor_id, is_synced
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        'TX-ACTIVE-01',
        'SO-2026-001',
        'CAT-WELDER',
        2,
        new Date().toISOString(),
        'DEPT-FAB',
        'WC-FAB-01',
        'Welding chassis sub-assembly',
        'Ongoing task',
        2
      ]
    );

    // 11. Seed some Audit Logs
    await run(`INSERT INTO audit_logs (user_id, action, details) VALUES 
      (1, 'DATABASE_SEED', 'Database seeded with default values'),
      (2, 'START_JOB', 'Supervisor started Welshing job on SO-2026-001 with 2 welders')
    `);

    console.log('Seeding finished successfully.');
  } catch (error) {
    console.error('Seeding failed:', error);
  }
};

seed();
