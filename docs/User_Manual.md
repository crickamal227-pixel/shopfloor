# User Manual & Operations Guide

Welcome to the **Real-Time Shop Floor Labour Tracking & Costing System** user manual. This guide will walk you through the system roles, operational workflows, and software features.

---

## 1. System Overview & Roles

The system operates under three distinct, role-based workflows to streamline shop-floor resource management and eliminate manual recording overruns.

### 👥 User Roles & Access

| Access Feature | 🛠️ Admin | 👷 Supervisor | 📈 Management |
|---|:---:|:---:|:---:|
| **Manage Master Data** (SOs, Rates, Employees) | ✅ Yes | ❌ No | ❌ No |
| **Real-Time Tracking** (Start/Stop Jobs) | ✅ Yes | ✅ Yes | ❌ No |
| **Executive Dashboards** (KPIs & Trends) | ✅ Yes | ❌ No | ✅ Yes |
| **Reporting & Exporting** (Excel & PDF) | ✅ Yes | ❌ No | ✅ Yes |
| **System Audit Logs** | ✅ Yes | ❌ No | ❌ No |

---

## 2. Getting Started (Sandbox Environment)

To test the system without restrictions, log in to the web interface and use the **Simulate Role** dropdown in the header to switch perspectives on the fly.

### 🔑 Credentials for testing:
- **Admin**: Username `admin` | Password `admin123`
- **Supervisor**: Username `supervisor` | Password `super123`
- **Management**: Username `management` | Password `mgmt123`

---

## 3. Operational Workflows

### 👷 Supervisor: Real-Time Labour Tracking (Start / Stop)

Supervisors deploy personnel onto work centers and track times:

1. Navigate to the **Supervisor App** tab (designed as a mobile smartphone emulator).
2. **Scan / Enter Ticket**: Tap **Scan** next to the barcode icon to simulate scanning a ticket, or manually pick the active **Sales Order** and **Labour Category** from the dropdowns.
3. **Set Personnel Count**: Select the counter to log the number of operators (e.g. 3 fitters).
4. **Fill optional parameters**: Set Department, Work Center, and Activity Description.
5. Tap the glowing blue **START LABOR JOB** button.
   - The status bar will transition to **RUNNING JOB TRACKER**.
   - A live **HH:MM:SS Duration Ticker** will start.
6. **Stopping the Job**: When the shift ends or task is complete, enter closing remarks and click the red **STOP LABOR JOB** button.
   - The system automatically captures the stop timestamp, performs wage calculations, and logs the cost.

#### 📶 Offline & Sync Capabilities
- If deployed in low-connectivity zones, click the **ONLINE** toggle to flip to **OFFLINE**.
- Jobs started/stopped while offline are stored locally in the queue.
- Once connection is re-established, tap **ONLINE**, then click **Sync Transactions Now** to upload cached records.

---

### 🛠️ Admin: Master Configurations
Administrators configure structural parameters in **Master Configs**:
- **Sales Orders**: Configure customer codes, descriptions, planned manhours, and budget costs.
- **Labour Categories**: Define categories (e.g., Welder, Helper) and set their hourly billing rates.
- **Employee Master**: Add employees, skill levels (Beginner, Intermediate, Expert), and status.
- **Depts & Work Centers**: Build floor grids linking centers (e.g., CNC Lathe) to parent departments (e.g., Machining).

---

### 📈 Management: Audits & Analytics
Executive managers log in to analyze shop floor statistics:
- **Executive KPI Cards**: Track active counts, budget variance (Favorable vs. Overrun), total hours consumed, and overall labor efficiency.
- **Trend Charts**: Check visual analytics for cost comparisons, department allocations, daily deployment schedules, and category loading.
- **Excel & PDF Exports**: Navigate to **Reports Explorer**, select your template, filter by SO/date range, and download Excel CSV files or print layout PDF documents.

---

## 4. System Calculation Logic

All manhour and cost variables utilize standardized formulas, computed at the moment a job stops:

$$\text{Duration (Hours)} = \frac{\text{Stop Timestamp} - \text{Start Timestamp}}{\text{3,600,000 milliseconds}}$$

$$\text{Manhours Consumed} = \text{Personnel Deployed} \times \text{Duration (Hours)}$$

$$\text{Labour Cost (INR)} = \text{Manhours Consumed} \times \text{Hourly Category Wage Rate}$$

### 📝 Practical Example
- **Category**: Welder (configured at ₹350/hr)
- **Personnel**: 3 welders
- **Time worked**: 2.5 hours
- **Manhours** = $3 \times 2.5 = 7.50\text{ hours}$
- **Labour Cost** = $7.5 \times \text{₹}350 = \text{₹}2,625.00$
