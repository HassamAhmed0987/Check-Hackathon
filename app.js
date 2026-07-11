/* ==========================================================================
   MaintainIQ — app.js
   Vanilla JS, config-driven CRUD engine.
   Data layer is isolated in the DB object so it can later be swapped for
   Supabase/Firebase calls without touching the render/UI layer.
   ========================================================================== */

'use strict';

/* --------------------------------------------------------------------------
   Small utilities
   -------------------------------------------------------------------------- */
const qs  = (sel, ctx = document) => ctx.querySelector(sel);
const qsa = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

function pad(n, len) { return String(n).padStart(len, '0'); }

function todayISO() { return new Date().toISOString().slice(0, 10); }

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function fmtMoney(n) {
  n = Number(n) || 0;
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function daysBetween(fromISO, toISO) {
  const a = new Date(fromISO + 'T00:00:00');
  const b = new Date(toISO + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[s]));
}

function debounce(fn, wait) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
}

/* --------------------------------------------------------------------------
   Data layer — LocalStorage backed "DB"
   Swap DB.load/DB.save internals for async Supabase/Firebase calls later;
   the rest of the app only talks to DB.getAll/DB.upsert/DB.remove.
   -------------------------------------------------------------------------- */
const DB = {
  prefix: 'maintainiq_',

  load(key) {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { console.error('DB.load error', key, e); return null; }
  },
  save(key, data) {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(data));
      return true;
    } catch (e) { console.error('DB.save error', key, e); return false; }
  },
  getAll(key) { return STORE[key] || []; },
  getById(key, id) { return (STORE[key] || []).find(r => r.id === id); },
  upsert(key, record) {
    const arr = STORE[key];
    const idx = arr.findIndex(r => r.id === record.id);
    if (idx > -1) arr[idx] = record; else arr.unshift(record);
    this.save(key, arr);
    return record;
  },
  remove(key, id) {
    STORE[key] = STORE[key].filter(r => r.id !== id);
    this.save(key, STORE[key]);
  },
  nextId(key, prefixCode) {
    const arr = STORE[key];
    let max = 0;
    arr.forEach(r => {
      const m = String(r.id || '').match(/(\d+)$/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
    return `${prefixCode}-${pad(max + 1, 4)}`;
  }
};

/* --------------------------------------------------------------------------
   Dummy seed data
   -------------------------------------------------------------------------- */
function seedData() {
  const categories = [
    { id: 'CAT-0001', name: 'Computer', description: 'Desktops & laptops' },
    { id: 'CAT-0002', name: 'Printer', description: 'Printers & scanners' },
    { id: 'CAT-0003', name: 'CCTV', description: 'Security cameras' },
    { id: 'CAT-0004', name: 'Generator', description: 'Power backup units' },
    { id: 'CAT-0005', name: 'AC', description: 'Air conditioning units' },
    { id: 'CAT-0006', name: 'Furniture', description: 'Office furniture' },
    { id: 'CAT-0007', name: 'Networking', description: 'Routers & switches' },
    { id: 'CAT-0008', name: 'Electrical', description: 'Wiring & panels' },
    { id: 'CAT-0009', name: 'Projector', description: 'Presentation equipment' }
  ];

  const departments = [
    { id: 'DEP-0001', name: 'IT', description: 'Information Technology' },
    { id: 'DEP-0002', name: 'HR', description: 'Human Resources' },
    { id: 'DEP-0003', name: 'Accounts', description: 'Finance & Accounts' },
    { id: 'DEP-0004', name: 'Computer Lab', description: 'Student computer lab' },
    { id: 'DEP-0005', name: 'Library', description: 'Library services' },
    { id: 'DEP-0006', name: 'Administration', description: 'Admin office' }
  ];

  const locations = [
    { id: 'LOC-0001', name: 'Block A', description: 'Main building block A' },
    { id: 'LOC-0002', name: 'Block B', description: 'Main building block B' },
    { id: 'LOC-0003', name: 'Reception', description: 'Front reception area' },
    { id: 'LOC-0004', name: 'Office', description: 'General office' },
    { id: 'LOC-0005', name: 'Laboratory', description: 'Science laboratory' },
    { id: 'LOC-0006', name: 'Store Room', description: 'Storage room' }
  ];

  const vendors = [
    { id: 'VEN-0001', name: 'TechCare Solutions', phone: '+1 202-555-0143', email: 'support@techcare.com', address: '12 Industrial Ave', website: 'techcare.com' },
    { id: 'VEN-0002', name: 'Prime Electricals', phone: '+1 202-555-0159', email: 'info@primeelectricals.com', address: '88 Grid Street', website: 'primeelectricals.com' },
    { id: 'VEN-0003', name: 'CoolAir Systems', phone: '+1 202-555-0187', email: 'sales@coolair.com', address: '4 Frost Lane', website: 'coolairsystems.com' },
    { id: 'VEN-0004', name: 'NetLink Networks', phone: '+1 202-555-0122', email: 'contact@netlink.com', address: '21 Fiber Road', website: 'netlinknetworks.com' }
  ];

  const technicians = [
    { id: 'TEC-0001', name: 'Marcus Reed', phone: '+1 202-555-0111', email: 'marcus.reed@maintainiq.com', skills: 'Electrical, Networking', assignedJobs: 4, completedJobs: 28, availability: 'Available' },
    { id: 'TEC-0002', name: 'Priya Nair', phone: '+1 202-555-0132', email: 'priya.nair@maintainiq.com', skills: 'HVAC, Generators', assignedJobs: 2, completedJobs: 41, availability: 'Busy' },
    { id: 'TEC-0003', name: 'Diego Alvarez', phone: '+1 202-555-0176', email: 'diego.alvarez@maintainiq.com', skills: 'Computers, Printers', assignedJobs: 3, completedJobs: 19, availability: 'Available' },
    { id: 'TEC-0004', name: 'Hana Kim', phone: '+1 202-555-0198', email: 'hana.kim@maintainiq.com', skills: 'CCTV, Networking', assignedJobs: 1, completedJobs: 33, availability: 'On Leave' }
  ];

  const assets = [
    { id: 'AST-0001', name: 'Dell OptiPlex 7010', category: 'CAT-0001', department: 'DEP-0004', location: 'LOC-0005', vendor: 'VEN-0001', purchaseDate: '2023-02-14', warrantyStart: '2023-02-14', warrantyEnd: '2026-02-14', serialNumber: 'DL7010-88213', qrCode: 'QR-AST0001', status: 'Active', image: '', description: 'Lab desktop workstation #1' },
    { id: 'AST-0002', name: 'HP LaserJet Pro M404', category: 'CAT-0002', department: 'DEP-0006', location: 'LOC-0004', vendor: 'VEN-0001', purchaseDate: '2022-08-01', warrantyStart: '2022-08-01', warrantyEnd: '2024-08-01', serialNumber: 'HP404-55211', qrCode: 'QR-AST0002', status: 'Under Repair', image: '', description: 'Admin office printer' },
    { id: 'AST-0003', name: 'Hikvision Dome Camera', category: 'CAT-0003', department: 'DEP-0001', location: 'LOC-0003', vendor: 'VEN-0004', purchaseDate: '2024-01-20', warrantyStart: '2024-01-20', warrantyEnd: '2027-01-20', serialNumber: 'HK-DOME-9021', qrCode: 'QR-AST0003', status: 'Active', image: '', description: 'Reception CCTV camera' },
    { id: 'AST-0004', name: 'Cummins 15kVA Generator', category: 'CAT-0004', department: 'DEP-0006', location: 'LOC-0006', vendor: 'VEN-0002', purchaseDate: '2021-05-10', warrantyStart: '2021-05-10', warrantyEnd: '2025-05-10', serialNumber: 'CUM15-77012', qrCode: 'QR-AST0004', status: 'Maintenance', image: '', description: 'Backup power generator' },
    { id: 'AST-0005', name: 'Daikin Split AC 1.5T', category: 'CAT-0005', department: 'DEP-0002', location: 'LOC-0002', vendor: 'VEN-0003', purchaseDate: '2023-06-18', warrantyStart: '2023-06-18', warrantyEnd: '2025-06-18', serialNumber: 'DK15T-33021', qrCode: 'QR-AST0005', status: 'Active', image: '', description: 'HR office air conditioner' },
    { id: 'AST-0006', name: 'Executive Office Chair', category: 'CAT-0006', department: 'DEP-0003', location: 'LOC-0004', vendor: 'VEN-0001', purchaseDate: '2020-11-02', warrantyStart: '2020-11-02', warrantyEnd: '2022-11-02', serialNumber: 'CHR-90142', qrCode: 'QR-AST0006', status: 'Scrap', image: '', description: 'Accounts office chair' },
    { id: 'AST-0007', name: 'Cisco Catalyst Switch', category: 'CAT-0007', department: 'DEP-0001', location: 'LOC-0001', vendor: 'VEN-0004', purchaseDate: '2024-03-11', warrantyStart: '2024-03-11', warrantyEnd: '2026-03-11', serialNumber: 'CSW-22011', qrCode: 'QR-AST0007', status: 'Active', image: '', description: 'Core network switch, Block A' },
    { id: 'AST-0008', name: 'Distribution Panel B2', category: 'CAT-0008', department: 'DEP-0006', location: 'LOC-0002', vendor: 'VEN-0002', purchaseDate: '2019-09-23', warrantyStart: '2019-09-23', warrantyEnd: '2021-09-23', serialNumber: 'DPB2-11209', qrCode: 'QR-AST0008', status: 'Active', image: '', description: 'Electrical distribution panel' },
    { id: 'AST-0009', name: 'Epson Projector EB-X06', category: 'CAT-0009', department: 'DEP-0004', location: 'LOC-0005', vendor: 'VEN-0001', purchaseDate: '2023-10-05', warrantyStart: '2023-10-05', warrantyEnd: '2025-10-05', serialNumber: 'EPX06-66301', qrCode: 'QR-AST0009', status: 'Active', image: '', description: 'Lab projector' },
    { id: 'AST-0010', name: 'Dell Latitude 5420', category: 'CAT-0001', department: 'DEP-0001', location: 'LOC-0001', vendor: 'VEN-0001', purchaseDate: '2024-06-01', warrantyStart: '2024-06-01', warrantyEnd: '2027-06-01', serialNumber: 'DL5420-10982', qrCode: 'QR-AST0010', status: 'Active', image: '', description: 'IT manager laptop' }
  ];

  const issues = [
    { id: 'ISS-0001', asset: 'AST-0002', title: 'Printer jams repeatedly', description: 'Paper jam every 3rd print, likely roller issue.', category: 'CAT-0002', priority: 'High', reportedBy: 'Lena Ford', assignedTechnician: 'TEC-0003', reportDate: '2026-06-28', dueDate: '2026-07-05', resolutionDate: '', status: 'In Progress' },
    { id: 'ISS-0002', asset: 'AST-0004', title: 'Generator fails to auto-start', description: 'Auto-start relay seems faulty during outage tests.', category: 'CAT-0004', priority: 'Critical', reportedBy: 'Omar Siddiqui', assignedTechnician: 'TEC-0002', reportDate: '2026-07-01', dueDate: '2026-07-04', resolutionDate: '', status: 'Assigned' },
    { id: 'ISS-0003', asset: 'AST-0003', title: 'Camera feed intermittent', description: 'Feed drops for a few seconds every hour.', category: 'CAT-0003', priority: 'Medium', reportedBy: 'Grace Liu', assignedTechnician: 'TEC-0004', reportDate: '2026-06-20', dueDate: '2026-06-27', resolutionDate: '2026-06-26', status: 'Resolved' },
    { id: 'ISS-0004', asset: 'AST-0005', title: 'AC not cooling properly', description: 'Room temperature stays high despite unit running.', category: 'CAT-0005', priority: 'Medium', reportedBy: 'HR Desk', assignedTechnician: 'TEC-0002', reportDate: '2026-07-08', dueDate: '2026-07-12', resolutionDate: '', status: 'Open' },
    { id: 'ISS-0005', asset: 'AST-0007', title: 'Intermittent network drops', description: 'Switch reboots randomly, dropping connections.', category: 'CAT-0007', priority: 'High', reportedBy: 'IT Helpdesk', assignedTechnician: 'TEC-0001', reportDate: '2026-07-05', dueDate: '2026-07-09', resolutionDate: '', status: 'Pending' },
    { id: 'ISS-0006', asset: 'AST-0001', title: 'Slow boot time', description: 'Workstation takes 5+ minutes to boot.', category: 'CAT-0001', priority: 'Low', reportedBy: 'Lab Assistant', assignedTechnician: 'TEC-0003', reportDate: '2026-06-15', dueDate: '2026-06-20', resolutionDate: '2026-06-19', status: 'Closed' }
  ];

  const workorders = [
    { id: 'WO-0001', issue: 'ISS-0001', technician: 'TEC-0003', dueDate: '2026-07-05', notes: 'Replace pickup roller kit.', status: 'In Progress' },
    { id: 'WO-0002', issue: 'ISS-0002', technician: 'TEC-0002', dueDate: '2026-07-04', notes: 'Inspect ATS relay, test under load.', status: 'Open' },
    { id: 'WO-0003', issue: 'ISS-0004', technician: 'TEC-0002', dueDate: '2026-07-12', notes: 'Check refrigerant level and filters.', status: 'Open' },
    { id: 'WO-0004', issue: 'ISS-0005', technician: 'TEC-0001', dueDate: '2026-07-09', notes: 'Firmware update and cable check.', status: 'Open' },
    { id: 'WO-0005', issue: 'ISS-0003', technician: 'TEC-0004', dueDate: '2026-06-27', notes: 'Re-terminated cable connector.', status: 'Completed' }
  ];

  const schedule = [
    { id: 'SCH-0001', asset: 'AST-0004', technician: 'TEC-0002', serviceDate: '2026-07-15', status: 'Scheduled' },
    { id: 'SCH-0002', asset: 'AST-0005', technician: 'TEC-0002', serviceDate: '2026-07-20', status: 'Scheduled' },
    { id: 'SCH-0003', asset: 'AST-0007', technician: 'TEC-0001', serviceDate: '2026-07-18', status: 'Scheduled' },
    { id: 'SCH-0004', asset: 'AST-0001', technician: 'TEC-0003', serviceDate: '2026-06-10', status: 'Completed' },
    { id: 'SCH-0005', asset: 'AST-0009', technician: 'TEC-0003', serviceDate: '2026-07-25', status: 'Scheduled' }
  ];

  const history = [
    { id: 'HIS-0001', asset: 'AST-0001', technician: 'TEC-0003', serviceDate: '2026-06-10', workDone: 'Cleaned internals, replaced thermal paste', partsChanged: 'Thermal paste', cost: 25.00, remarks: 'Running smoothly after service' },
    { id: 'HIS-0002', asset: 'AST-0003', technician: 'TEC-0004', serviceDate: '2026-06-26', workDone: 'Re-terminated network cable', partsChanged: 'RJ45 connector', cost: 8.50, remarks: 'Feed stable since fix' },
    { id: 'HIS-0003', asset: 'AST-0006', technician: 'TEC-0003', serviceDate: '2026-05-02', workDone: 'Inspected frame, deemed beyond repair', partsChanged: 'None', cost: 0.00, remarks: 'Recommended for scrap' },
    { id: 'HIS-0004', asset: 'AST-0008', technician: 'TEC-0001', serviceDate: '2026-04-14', workDone: 'Tightened bus bar connections', partsChanged: 'Terminal lugs', cost: 42.00, remarks: 'Passed thermal scan' }
  ];

  const notifications = [
    { id: 'NOT-0001', type: 'New Issue', message: 'New issue reported: AC not cooling properly', date: '2026-07-08', read: false },
    { id: 'NOT-0002', type: 'Technician Assigned', message: 'Priya Nair assigned to Generator fails to auto-start', date: '2026-07-01', read: false },
    { id: 'NOT-0003', type: 'Warranty Expiring', message: 'Warranty expiring soon: HP LaserJet Pro M404', date: '2026-07-10', read: true },
    { id: 'NOT-0004', type: 'Maintenance Due', message: 'Maintenance due for Cummins 15kVA Generator on 2026-07-15', date: '2026-07-09', read: false },
    { id: 'NOT-0005', type: 'Work Order Completed', message: 'Work order WO-0005 marked completed', date: '2026-06-27', read: true }
  ];

  const activitylog = [
    { id: 'ACT-0001', action: 'Issue Closed', module: 'issues', description: 'Closed issue "Slow boot time" for Dell OptiPlex 7010', date: '2026-06-19' },
    { id: 'ACT-0002', action: 'Maintenance Completed', module: 'history', description: 'Completed service on Hikvision Dome Camera', date: '2026-06-26' },
    { id: 'ACT-0003', action: 'Technician Assigned', module: 'issues', description: 'Priya Nair assigned to Generator fails to auto-start', date: '2026-07-01' },
    { id: 'ACT-0004', action: 'Asset Added', module: 'assets', description: 'Added new asset Dell Latitude 5420', date: '2026-06-01' },
    { id: 'ACT-0005', action: 'Issue Reported', module: 'issues', description: 'AC not cooling properly reported by HR Desk', date: '2026-07-08' }
  ];

  const users = [
    { id: 'USR-0001', name: 'Admin User', email: 'admin@maintainiq.com', role: 'Admin', status: 'Active' },
    { id: 'USR-0002', name: 'Sarah Chen', email: 'sarah.chen@maintainiq.com', role: 'Manager', status: 'Active' },
    { id: 'USR-0003', name: 'Marcus Reed', email: 'marcus.reed@maintainiq.com', role: 'Technician', status: 'Active' },
    { id: 'USR-0004', name: 'Tom Becker', email: 'tom.becker@maintainiq.com', role: 'Employee', status: 'Inactive' }
  ];

  const settings = {
    companyName: 'MaintainIQ Facilities',
    companyLogo: '',
    theme: 'light',
    primaryColor: '#3b5bdb',
    notificationsEnabled: true,
    assetPrefix: 'AST',
    backupFrequency: 'Weekly'
  };

  const defaults = {
    categories, departments, locations, vendors, technicians, assets, issues,
    workorders, schedule, history, notifications, activitylog, users, settings
  };

  Object.entries(defaults).forEach(([key, value]) => {
    const existing = DB.load(key);
    if (existing === null) {
      DB.save(key, value);
    }
  });
}

/* Load everything from localStorage into an in-memory STORE for fast access */
const STORE = {};
function hydrateStore() {
  ['categories','departments','locations','vendors','technicians','assets','issues',
   'workorders','schedule','history','notifications','activitylog','users'].forEach(key => {
    STORE[key] = DB.load(key) || [];
  });
  STORE.settings = DB.load('settings') || {};
}

/* --------------------------------------------------------------------------
   Module configuration
   Each entry drives: sidebar nav, generic page markup, table columns,
   form fields, id generation and cross-module lookups.
   -------------------------------------------------------------------------- */
const MODULES = {
  assets: {
    label: 'Assets', icon: 'fa-solid fa-boxes-stacked', idPrefix: 'AST',
    columns: ['name','category','department','location','status'],
    fields: [
      { key:'name', label:'Asset Name', type:'text', required:true },
      { key:'category', label:'Category', type:'select', ref:'categories', required:true },
      { key:'department', label:'Department', type:'select', ref:'departments', required:true },
      { key:'location', label:'Location', type:'select', ref:'locations', required:true },
      { key:'vendor', label:'Vendor', type:'select', ref:'vendors' },
      { key:'purchaseDate', label:'Purchase Date', type:'date', required:true },
      { key:'warrantyStart', label:'Warranty Start', type:'date' },
      { key:'warrantyEnd', label:'Warranty End', type:'date' },
      { key:'serialNumber', label:'Serial Number', type:'text' },
      { key:'status', label:'Status', type:'select', options:['Active','Under Repair','Maintenance','Scrap'], required:true },
      { key:'image', label:'Image URL', type:'text' },
      { key:'description', label:'Description', type:'textarea' }
    ],
    statusField:'status',
    statusColors:{ 'Active':'green', 'Under Repair':'amber', 'Maintenance':'blue', 'Scrap':'red' },
    hasView:true
  },
  categories: {
    label:'Categories', icon:'fa-solid fa-tags', idPrefix:'CAT',
    columns:['name','description'],
    fields:[
      { key:'name', label:'Category Name', type:'text', required:true },
      { key:'description', label:'Description', type:'textarea' }
    ]
  },
  departments: {
    label:'Departments', icon:'fa-solid fa-building', idPrefix:'DEP',
    columns:['name','description'],
    fields:[
      { key:'name', label:'Department Name', type:'text', required:true },
      { key:'description', label:'Description', type:'textarea' }
    ]
  },
  locations: {
    label:'Locations', icon:'fa-solid fa-location-dot', idPrefix:'LOC',
    columns:['name','description'],
    fields:[
      { key:'name', label:'Location Name', type:'text', required:true },
      { key:'description', label:'Description', type:'textarea' }
    ]
  },
  vendors: {
    label:'Vendors', icon:'fa-solid fa-truck-field', idPrefix:'VEN',
    columns:['name','phone','email','website'],
    fields:[
      { key:'name', label:'Vendor Name', type:'text', required:true },
      { key:'phone', label:'Phone', type:'text', required:true },
      { key:'email', label:'Email', type:'email', required:true },
      { key:'address', label:'Address', type:'textarea' },
      { key:'website', label:'Website', type:'text' }
    ]
  },
  issues: {
    label:'Issue Management', icon:'fa-solid fa-triangle-exclamation', idPrefix:'ISS',
    columns:['title','asset','priority','assignedTechnician','status'],
    fields:[
      { key:'asset', label:'Asset', type:'select', ref:'assets', required:true },
      { key:'title', label:'Issue Title', type:'text', required:true },
      { key:'description', label:'Description', type:'textarea' },
      { key:'category', label:'Category', type:'select', ref:'categories' },
      { key:'priority', label:'Priority', type:'select', options:['Low','Medium','High','Critical'], required:true },
      { key:'reportedBy', label:'Reported By', type:'text', required:true },
      { key:'assignedTechnician', label:'Assigned Technician', type:'select', ref:'technicians' },
      { key:'reportDate', label:'Report Date', type:'date', required:true },
      { key:'dueDate', label:'Due Date', type:'date' },
      { key:'resolutionDate', label:'Resolution Date', type:'date' },
      { key:'status', label:'Status', type:'select', options:['Open','Assigned','In Progress','Pending','Resolved','Closed'], required:true }
    ],
    statusField:'status',
    statusColors:{ 'Open':'red','Assigned':'blue','In Progress':'amber','Pending':'purple','Resolved':'green','Closed':'gray' },
    priorityColors:{ 'Low':'gray','Medium':'blue','High':'amber','Critical':'red' }
  },
  workorders: {
    label:'Work Orders', icon:'fa-solid fa-clipboard-list', idPrefix:'WO',
    columns:['issue','technician','dueDate','status'],
    fields:[
      { key:'issue', label:'Issue', type:'select', ref:'issues', refLabel:'title', required:true },
      { key:'technician', label:'Technician', type:'select', ref:'technicians', required:true },
      { key:'dueDate', label:'Due Date', type:'date', required:true },
      { key:'notes', label:'Notes', type:'textarea' },
      { key:'status', label:'Status', type:'select', options:['Open','In Progress','Completed','Cancelled'], required:true }
    ],
    statusField:'status',
    statusColors:{ 'Open':'blue','In Progress':'amber','Completed':'green','Cancelled':'red' }
  },
  technicians: {
    label:'Technicians', icon:'fa-solid fa-user-gear', idPrefix:'TEC',
    columns:['name','phone','skills','availability'],
    fields:[
      { key:'name', label:'Name', type:'text', required:true },
      { key:'phone', label:'Phone', type:'text', required:true },
      { key:'email', label:'Email', type:'email', required:true },
      { key:'skills', label:'Skills', type:'text' },
      { key:'assignedJobs', label:'Assigned Jobs', type:'number' },
      { key:'completedJobs', label:'Completed Jobs', type:'number' },
      { key:'availability', label:'Availability', type:'select', options:['Available','Busy','On Leave'], required:true }
    ],
    statusField:'availability',
    statusColors:{ 'Available':'green','Busy':'amber','On Leave':'red' }
  },
  schedule: {
    label:'Maintenance Schedule', icon:'fa-solid fa-calendar-days', idPrefix:'SCH',
    columns:['asset','technician','serviceDate','status'],
    fields:[
      { key:'asset', label:'Asset', type:'select', ref:'assets', required:true },
      { key:'technician', label:'Technician', type:'select', ref:'technicians', required:true },
      { key:'serviceDate', label:'Service Date', type:'date', required:true },
      { key:'status', label:'Status', type:'select', options:['Scheduled','Completed','Overdue','Cancelled'], required:true }
    ],
    statusField:'status',
    statusColors:{ 'Scheduled':'blue','Completed':'green','Overdue':'red','Cancelled':'gray' }
  },
  history: {
    label:'Maintenance History', icon:'fa-solid fa-clock-rotate-left', idPrefix:'HIS',
    columns:['asset','technician','serviceDate','cost'],
    fields:[
      { key:'asset', label:'Asset', type:'select', ref:'assets', required:true },
      { key:'technician', label:'Technician', type:'select', ref:'technicians', required:true },
      { key:'serviceDate', label:'Service Date', type:'date', required:true },
      { key:'workDone', label:'Work Done', type:'textarea', required:true },
      { key:'partsChanged', label:'Parts Changed', type:'text' },
      { key:'cost', label:'Cost', type:'number' },
      { key:'remarks', label:'Remarks', type:'textarea' }
    ]
  },
  notifications: {
    label:'Notifications', icon:'fa-regular fa-bell', idPrefix:'NOT',
    columns:['type','message','date','read'],
    fields:[
      { key:'type', label:'Type', type:'select', options:['New Issue','Technician Assigned','Warranty Expiring','Maintenance Due','Work Order Completed'], required:true },
      { key:'message', label:'Message', type:'textarea', required:true },
      { key:'date', label:'Date', type:'date', required:true },
      { key:'read', label:'Read', type:'checkbox' }
    ]
  },
  activitylog: {
    label:'Activity Log', icon:'fa-solid fa-list-check', idPrefix:'ACT',
    columns:['action','module','description','date'],
    fields:[
      { key:'action', label:'Action', type:'select', options:['Asset Added','Asset Updated','Issue Reported','Technician Assigned','Issue Closed','Maintenance Completed'], required:true },
      { key:'module', label:'Module', type:'text' },
      { key:'description', label:'Description', type:'textarea', required:true },
      { key:'date', label:'Date', type:'date', required:true }
    ]
  },
  users: {
    label:'Users', icon:'fa-solid fa-users', idPrefix:'USR',
    columns:['name','email','role','status'],
    fields:[
      { key:'name', label:'Name', type:'text', required:true },
      { key:'email', label:'Email', type:'email', required:true },
      { key:'role', label:'Role', type:'select', options:['Admin','Manager','Technician','Employee'], required:true },
      { key:'status', label:'Status', type:'select', options:['Active','Inactive'], required:true }
    ],
    statusField:'role',
    statusColors:{ 'Admin':'purple','Manager':'blue','Technician':'amber','Employee':'gray' }
  }
};

/* Order shown in sidebar (also drives navigation groups) */
const NAV_GROUPS = [
  { label:'Overview', items:['dashboard'] },
  { label:'Assets', items:['assets','categories','departments','locations','vendors'] },
  { label:'Maintenance', items:['issues','workorders','technicians','schedule','history','warranty'] },
  { label:'Insights', items:['reports','notifications','activitylog'] },
  { label:'Administration', items:['users','settings'] }
];

const SPECIAL_PAGES = {
  dashboard: { label:'Dashboard', icon:'fa-solid fa-gauge-high' },
  assetdetails: { label:'Asset Details', icon:'fa-solid fa-circle-info', hiddenFromNav:true },
  warranty: { label:'Warranty', icon:'fa-solid fa-shield-halved' },
  reports: { label:'Reports', icon:'fa-solid fa-chart-column' },
  settings: { label:'Settings', icon:'fa-solid fa-gear' }
};

let currentPage = 'dashboard';
let lastViewedAssetId = null;

/* --------------------------------------------------------------------------
   Reference resolution helpers
   -------------------------------------------------------------------------- */
function refLabel(moduleKey, id, labelField) {
  if (!id) return '—';
  const rec = DB.getById(moduleKey, id);
  if (!rec) return id;
  return rec[labelField || 'name'] ?? rec.title ?? id;
}

function getFieldDisplay(modKey, field, record) {
  const val = record[field.key];
  if (field.type === 'select' && field.ref) {
    return refLabel(field.ref, val, field.refLabel);
  }
  if (field.type === 'date') return fmtDate(val);
  if (field.type === 'checkbox') return val ? 'Yes' : 'No';
  return (val === undefined || val === null || val === '') ? '—' : val;
}

/* --------------------------------------------------------------------------
   Table state (search / filter / sort / pagination) per module
   -------------------------------------------------------------------------- */
const tableState = {};
function getTableState(key) {
  if (!tableState[key]) {
    tableState[key] = { search:'', filter:'', sortKey:null, sortDir:1, page:1, pageSize:6 };
  }
  return tableState[key];
}

/* --------------------------------------------------------------------------
   Sidebar construction
   -------------------------------------------------------------------------- */
function buildSidebar() {
  const nav = qs('#sidebarNav');
  nav.innerHTML = '';
  NAV_GROUPS.forEach(group => {
    const label = document.createElement('div');
    label.className = 'nav-section-label';
    label.textContent = group.label;
    nav.appendChild(label);
    group.items.forEach(key => {
      const meta = MODULES[key] || SPECIAL_PAGES[key];
      if (!meta || meta.hiddenFromNav) return;
      const a = document.createElement('a');
      a.href = '#';
      a.className = 'nav-item';
      a.dataset.nav = key;
      a.innerHTML = `<i class="${meta.icon}"></i><span>${meta.label}</span>`;
      nav.appendChild(a);
    });
  });
}

/* --------------------------------------------------------------------------
   Build generic CRUD page markup for every module (once, at startup)
   -------------------------------------------------------------------------- */
function injectModulePages() {
  const content = qs('#content');
  Object.entries(MODULES).forEach(([key, cfg]) => {
    const section = document.createElement('section');
    section.className = 'page';
    section.id = `page-${key}`;
    section.innerHTML = `
      <div class="module-head">
        <div>
          <h2>${cfg.label}</h2>
          <p>Manage ${cfg.label.toLowerCase()} records — add, edit, search and export.</p>
        </div>
        <div class="module-actions">
          <button class="btn btn-ghost" data-export="${key}"><i class="fa-solid fa-file-export"></i> Export CSV</button>
          <button class="btn btn-primary" data-add="${key}"><i class="fa-solid fa-plus"></i> Add ${cfg.label.replace(/s$/,'')}</button>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="table-toolbar">
            <div class="tt-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" placeholder="Search ${cfg.label.toLowerCase()}..." data-search="${key}"></div>
            ${buildFilterSelect(key, cfg)}
            <div class="spacer"></div>
            <span class="chip" id="count-${key}">0 records</span>
          </div>
          <div class="table-wrap" id="table-${key}"></div>
          <div class="pagination" id="pagination-${key}"></div>
        </div>
      </div>
    `;
    content.appendChild(section);
  });
}

function buildFilterSelect(key, cfg) {
  if (!cfg.statusField) return '';
  const field = cfg.fields.find(f => f.key === cfg.statusField);
  const opts = field?.options || [];
  if (!opts.length) return '';
  return `<select class="tt-select" data-filter="${key}">
    <option value="">All ${field.label}</option>
    ${opts.map(o => `<option value="${o}">${o}</option>`).join('')}
  </select>`;
}

/* --------------------------------------------------------------------------
   Badge rendering helper
   -------------------------------------------------------------------------- */
function badgeHtml(text, colorMap) {
  const color = (colorMap && colorMap[text]) || 'gray';
  return `<span class="badge badge-${color}">${escapeHtml(text)}</span>`;
}

/* --------------------------------------------------------------------------
   Render a module's table respecting current search/filter/sort/pagination
   -------------------------------------------------------------------------- */
function renderModuleTable(key) {
  const cfg = MODULES[key];
  const state = getTableState(key);
  let rows = [...STORE[key]];

  // search (live, across all visible columns + id)
  if (state.search) {
    const q = state.search.toLowerCase();
    rows = rows.filter(r => {
      const hay = [r.id, ...cfg.columns.map(c => {
        const f = cfg.fields.find(ff => ff.key === c);
        return f ? getFieldDisplay(key, f, r) : r[c];
      })].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }
  // filter
  if (state.filter && cfg.statusField) {
    rows = rows.filter(r => r[cfg.statusField] === state.filter);
  }
  // sort
  if (state.sortKey) {
    rows.sort((a, b) => {
      let av = a[state.sortKey] ?? '', bv = b[state.sortKey] ?? '';
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * state.sortDir;
      return String(av).localeCompare(String(bv)) * state.sortDir;
    });
  }

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
  state.page = Math.min(state.page, totalPages);
  const start = (state.page - 1) * state.pageSize;
  const pageRows = rows.slice(start, start + state.pageSize);

  const countEl = qs(`#count-${key}`);
  if (countEl) countEl.textContent = `${total} record${total !== 1 ? 's' : ''}`;

  const wrap = qs(`#table-${key}`);
  if (!wrap) return;

  if (!total) {
    wrap.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-inbox"></i>
        <h4>No ${cfg.label.toLowerCase()} found</h4>
        <p>Try adjusting your search or filters, or add a new record to get started.</p>
        <button class="btn btn-primary btn-sm" data-add="${key}"><i class="fa-solid fa-plus"></i> Add ${cfg.label.replace(/s$/,'')}</button>
      </div>`;
    renderPagination(key, 0, 1);
    return;
  }

  const thead = `<thead><tr>
    <th data-sort="id">ID <i class="fa-solid fa-sort"></i></th>
    ${cfg.columns.map(c => {
      const f = cfg.fields.find(ff => ff.key === c);
      return `<th data-sort="${c}">${f ? f.label : c} <i class="fa-solid fa-sort"></i></th>`;
    }).join('')}
    <th>Actions</th>
  </tr></thead>`;

  const tbody = `<tbody>${pageRows.map(r => `
    <tr>
      <td><span class="chip">${r.id}</span></td>
      ${cfg.columns.map(c => {
        const f = cfg.fields.find(ff => ff.key === c);
        if (!f) return `<td>${escapeHtml(r[c] ?? '—')}</td>`;
        if (f.key === cfg.statusField && cfg.statusColors) {
          return `<td>${badgeHtml(r[c], cfg.statusColors)}</td>`;
        }
        if (cfg.priorityColors && f.key === 'priority') {
          return `<td>${badgeHtml(r[c], cfg.priorityColors)}</td>`;
        }
        if (f.type === 'checkbox') {
          return `<td>${r[c] ? badgeHtml('Read', {Read:'green'}) : badgeHtml('Unread', {Unread:'amber'})}</td>`;
        }
        return `<td>${escapeHtml(getFieldDisplay(key, f, r))}</td>`;
      }).join('')}
      <td>
        <div class="row-actions">
          ${cfg.hasView ? `<button data-view="${key}:${r.id}" title="View"><i class="fa-solid fa-eye"></i></button>` : ''}
          <button data-edit="${key}:${r.id}" title="Edit"><i class="fa-solid fa-pen"></i></button>
          <button class="del" data-delete="${key}:${r.id}" title="Delete"><i class="fa-solid fa-trash"></i></button>
        </div>
      </td>
    </tr>`).join('')}</tbody>`;

  wrap.innerHTML = `<table>${thead}${tbody}</table>`;
  renderPagination(key, total, totalPages);
}

function renderPagination(key, total, totalPages) {
  const state = getTableState(key);
  const el = qs(`#pagination-${key}`);
  if (!el) return;
  if (totalPages <= 1) { el.innerHTML = ''; return; }
  let html = `<button data-page="${key}:${state.page - 1}" ${state.page === 1 ? 'disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button>`;
  for (let p = 1; p <= totalPages; p++) {
    html += `<button data-page="${key}:${p}" class="${p === state.page ? 'active' : ''}">${p}</button>`;
  }
  html += `<button data-page="${key}:${state.page + 1}" ${state.page === totalPages ? 'disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>`;
  el.innerHTML = html;
}

/* --------------------------------------------------------------------------
   Toasts
   -------------------------------------------------------------------------- */
function showToast(message, type = 'success') {
  const icons = { success:'fa-solid fa-circle-check', error:'fa-solid fa-circle-xmark', info:'fa-solid fa-circle-info' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<i class="${icons[type] || icons.info}"></i><span>${escapeHtml(message)}</span><button class="close-toast"><i class="fa-solid fa-xmark"></i></button>`;
  qs('#toastContainer').appendChild(el);
  const remove = () => { el.style.opacity = '0'; el.style.transform = 'translateX(30px)'; setTimeout(() => el.remove(), 200); };
  el.querySelector('.close-toast').addEventListener('click', remove);
  setTimeout(remove, 3800);
}

/* --------------------------------------------------------------------------
   Confirm dialog (promise-based)
   -------------------------------------------------------------------------- */
function confirmDialog(title, message) {
  return new Promise(resolve => {
    qs('#confirmTitle').textContent = title;
    qs('#confirmMessage').textContent = message;
    const overlay = qs('#confirmOverlay');
    overlay.classList.add('open');
    const okBtn = qs('#confirmOkBtn');
    const cancelBtn = qs('#confirmCancelBtn');
    const cleanup = (result) => {
      overlay.classList.remove('open');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      resolve(result);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
  });
}

/* --------------------------------------------------------------------------
   Generic form modal — builds fields dynamically from module config
   -------------------------------------------------------------------------- */
let formState = { moduleKey: null, editingId: null };

function optionsForField(field) {
  if (field.options) return field.options.map(o => ({ value:o, label:o }));
  if (field.ref) {
    return STORE[field.ref].map(r => ({ value:r.id, label: r[field.refLabel || 'name'] ?? r.title ?? r.id }));
  }
  return [];
}

function openFormModal(moduleKey, editingId = null) {
  const cfg = MODULES[moduleKey];
  formState = { moduleKey, editingId };
  const record = editingId ? DB.getById(moduleKey, editingId) : null;

  qs('#formModalTitle').textContent = `${editingId ? 'Edit' : 'Add'} ${cfg.label.replace(/s$/,'')}`;
  const form = qs('#genericForm');
  form.innerHTML = cfg.fields.map(f => renderFieldHtml(f, record)).join('');
  qs('#formOverlay').classList.add('open');
  const firstInput = form.querySelector('input,select,textarea');
  if (firstInput) setTimeout(() => firstInput.focus(), 50);
}

function renderFieldHtml(field, record) {
  const val = record ? record[field.key] : (field.type === 'checkbox' ? false : '');
  const reqStar = field.required ? '<span class="req"> *</span>' : '';
  let control = '';
  if (field.type === 'select') {
    const opts = optionsForField(field);
    control = `<select name="${field.key}" ${field.required ? 'required' : ''}>
      <option value="">Select ${field.label}</option>
      ${opts.map(o => `<option value="${escapeHtml(o.value)}" ${o.value === val ? 'selected' : ''}>${escapeHtml(o.label)}</option>`).join('')}
    </select>`;
  } else if (field.type === 'textarea') {
    control = `<textarea name="${field.key}" ${field.required ? 'required' : ''}>${escapeHtml(val)}</textarea>`;
  } else if (field.type === 'checkbox') {
    control = `<select name="${field.key}"><option value="true" ${val ? 'selected' : ''}>Yes</option><option value="false" ${!val ? 'selected' : ''}>No</option></select>`;
  } else {
    control = `<input type="${field.type}" name="${field.key}" value="${escapeHtml(val)}" ${field.required ? 'required' : ''} ${field.type === 'number' ? 'step="0.01"' : ''}>`;
  }
  return `<div class="field" data-field="${field.key}">
    <label>${field.label}${reqStar}</label>
    ${control}
    <span class="error">This field is required.</span>
  </div>`;
}

function closeFormModal() {
  qs('#formOverlay').classList.remove('open');
  formState = { moduleKey: null, editingId: null };
}

function validateForm(form, cfg) {
  let valid = true;
  cfg.fields.filter(f => f.required).forEach(f => {
    const el = form.querySelector(`[name="${f.key}"]`);
    const fieldWrap = form.querySelector(`[data-field="${f.key}"]`);
    if (!el || !el.value.trim()) {
      valid = false;
      fieldWrap.classList.add('invalid');
    } else {
      fieldWrap.classList.remove('invalid');
    }
  });
  return valid;
}

function handleFormSubmit(e) {
  e.preventDefault();
  const { moduleKey, editingId } = formState;
  const cfg = MODULES[moduleKey];
  const form = e.target;
  if (!validateForm(form, cfg)) {
    showToast('Please fill in all required fields.', 'error');
    return;
  }
  const formData = new FormData(form);
  const record = editingId ? { ...DB.getById(moduleKey, editingId) } : { id: DB.nextId(moduleKey, cfg.idPrefix) };

  cfg.fields.forEach(f => {
    let v = formData.get(f.key);
    if (f.type === 'checkbox') v = v === 'true';
    else if (f.type === 'number') v = v === '' ? 0 : parseFloat(v);
    record[f.key] = v ?? '';
  });
  // extra generated fields for assets
  if (moduleKey === 'assets' && !record.qrCode) record.qrCode = `QR-${record.id.replace('-', '')}`;

  DB.upsert(moduleKey, record);
  logActivity(editingId ? `${cfg.label.replace(/s$/,'')} Updated` : `${cfg.label.replace(/s$/,'')} Added`, moduleKey,
    `${editingId ? 'Updated' : 'Added'} ${cfg.label.toLowerCase()} record ${record.name || record.title || record.id}`);

  closeFormModal();
  renderModuleTable(moduleKey);
  refreshDashboard();
  showToast(`${cfg.label.replace(/s$/,'')} ${editingId ? 'updated' : 'added'} successfully.`, 'success');
}

async function handleDelete(moduleKey, id) {
  const cfg = MODULES[moduleKey];
  const rec = DB.getById(moduleKey, id);
  const label = rec ? (rec.name || rec.title || id) : id;
  const ok = await confirmDialog(`Delete ${cfg.label.replace(/s$/,'')}?`, `This will permanently delete "${label}". This action cannot be undone.`);
  if (!ok) return;
  DB.remove(moduleKey, id);
  logActivity(`${cfg.label.replace(/s$/,'')} Deleted`, moduleKey, `Deleted ${cfg.label.toLowerCase()} record ${label}`);
  renderModuleTable(moduleKey);
  refreshDashboard();
  showToast(`${cfg.label.replace(/s$/,'')} deleted.`, 'error');
}

/* --------------------------------------------------------------------------
   Activity logging (auto-generated entries, still stored via DB like any module)
   -------------------------------------------------------------------------- */
function logActivity(action, moduleKey, description) {
  const rec = { id: DB.nextId('activitylog', 'ACT'), action, module: moduleKey, description, date: todayISO() };
  STORE.activitylog.unshift(rec);
  DB.save('activitylog', STORE.activitylog);
}

/* --------------------------------------------------------------------------
   CSV Export
   -------------------------------------------------------------------------- */
function exportCSV(moduleKey) {
  const cfg = MODULES[moduleKey];
  const cols = ['id', ...cfg.fields.map(f => f.key)];
  const header = ['ID', ...cfg.fields.map(f => f.label)];
  const rows = STORE[moduleKey].map(r => cols.map(c => {
    const f = cfg.fields.find(ff => ff.key === c);
    const v = f ? getFieldDisplay(moduleKey, f, r) : r[c];
    return `"${String(v).replace(/"/g, '""')}"`;
  }).join(','));
  const csv = [header.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${moduleKey}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  showToast(`${cfg.label} exported to CSV.`, 'info');
}

/* --------------------------------------------------------------------------
   Dashboard
   -------------------------------------------------------------------------- */
function computeStats() {
  const assets = STORE.assets, issues = STORE.issues;
  const byStatus = (arr, field, val) => arr.filter(r => r[field] === val).length;
  const warrantyExpiring = assets.filter(a => {
    const d = daysBetween(todayISO(), a.warrantyEnd || todayISO());
    return d >= 0 && d <= 30;
  }).length;
  const monthCost = STORE.history.filter(h => (h.serviceDate || '').slice(0,7) === todayISO().slice(0,7))
    .reduce((sum, h) => sum + (Number(h.cost) || 0), 0);
  return {
    totalAssets: assets.length,
    activeAssets: byStatus(assets, 'status', 'Active'),
    repairAssets: byStatus(assets, 'status', 'Under Repair'),
    scrapAssets: byStatus(assets, 'status', 'Scrap'),
    totalIssues: issues.length,
    openIssues: byStatus(issues, 'status', 'Open'),
    assignedIssues: byStatus(issues, 'status', 'Assigned'),
    inProgressIssues: byStatus(issues, 'status', 'In Progress'),
    resolvedIssues: byStatus(issues, 'status', 'Resolved') + byStatus(issues, 'status', 'Closed'),
    totalTechnicians: STORE.technicians.length,
    monthlyMaintenance: monthCost,
    upcomingServices: STORE.schedule.filter(s => s.status === 'Scheduled').length,
    warrantyExpiring
  };
}

const STAT_CARDS = [
  { key:'totalAssets', label:'Total Assets', icon:'fa-solid fa-boxes-stacked', color:'linear-gradient(135deg,#3b5bdb,#17a2c9)' },
  { key:'activeAssets', label:'Active Assets', icon:'fa-solid fa-circle-check', color:'linear-gradient(135deg,#1a9c6d,#3bc48a)' },
  { key:'repairAssets', label:'Under Repair', icon:'fa-solid fa-screwdriver-wrench', color:'linear-gradient(135deg,#e2a53a,#f0c268)' },
  { key:'scrapAssets', label:'Scrap Assets', icon:'fa-solid fa-trash', color:'linear-gradient(135deg,#e14b4b,#f07e7e)' },
  { key:'totalIssues', label:'Total Issues', icon:'fa-solid fa-triangle-exclamation', color:'linear-gradient(135deg,#8c5adc,#b48ae8)' },
  { key:'openIssues', label:'Open Issues', icon:'fa-solid fa-folder-open', color:'linear-gradient(135deg,#e14b4b,#f07e7e)' },
  { key:'assignedIssues', label:'Assigned Issues', icon:'fa-solid fa-user-check', color:'linear-gradient(135deg,#3b5bdb,#7b93e8)' },
  { key:'inProgressIssues', label:'In Progress Issues', icon:'fa-solid fa-spinner', color:'linear-gradient(135deg,#e2a53a,#f0c268)' },
  { key:'resolvedIssues', label:'Resolved Issues', icon:'fa-solid fa-circle-check', color:'linear-gradient(135deg,#1a9c6d,#3bc48a)' },
  { key:'totalTechnicians', label:'Total Technicians', icon:'fa-solid fa-user-gear', color:'linear-gradient(135deg,#17a2c9,#5cd2ef)' },
  { key:'monthlyMaintenance', label:'Monthly Maintenance', icon:'fa-solid fa-sack-dollar', color:'linear-gradient(135deg,#1a9c6d,#3bc48a)', money:true },
  { key:'upcomingServices', label:'Upcoming Services', icon:'fa-solid fa-calendar-check', color:'linear-gradient(135deg,#3b5bdb,#17a2c9)' },
  { key:'warrantyExpiring', label:'Warranty Expiring', icon:'fa-solid fa-shield-halved', color:'linear-gradient(135deg,#e2a53a,#f0c268)' }
];

function renderStatCards() {
  const stats = computeStats();
  const grid = qs('#statGrid');
  grid.innerHTML = STAT_CARDS.map(c => `
    <div class="stat-card">
      <div class="stat-icon" style="background:${c.color}"><i class="${c.icon}"></i></div>
      <div class="stat-value">${c.money ? fmtMoney(stats[c.key]) : stats[c.key]}</div>
      <div class="stat-label">${c.label}</div>
    </div>`).join('');
}

function renderDonut(elId, segments) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let acc = 0;
  const stops = segments.map(s => {
    const start = (acc / total) * 360;
    acc += s.value;
    const end = (acc / total) * 360;
    return `${s.color} ${start}deg ${end}deg`;
  }).join(', ');
  const el = qs(elId);
  el.innerHTML = `
    <div class="donut-wrap">
      <div class="donut" style="background:conic-gradient(${stops || '#e4e8f2 0deg 360deg'});position:relative;">
        <div class="donut-center"><b>${total}</b><span>Total</span></div>
      </div>
      <div class="legend">
        ${segments.map(s => `<div class="legend-item"><span class="legend-dot" style="background:${s.color}"></span>${s.label}<b>${s.value}</b></div>`).join('')}
      </div>
    </div>`;
}

function renderAssetStatusChart() {
  const a = STORE.assets;
  renderDonut('#assetStatusChart', [
    { label:'Active', value: a.filter(x=>x.status==='Active').length, color:'#1a9c6d' },
    { label:'Under Repair', value: a.filter(x=>x.status==='Under Repair').length, color:'#e2a53a' },
    { label:'Maintenance', value: a.filter(x=>x.status==='Maintenance').length, color:'#3b5bdb' },
    { label:'Scrap', value: a.filter(x=>x.status==='Scrap').length, color:'#e14b4b' }
  ]);
}

function renderIssueStatusChart() {
  const i = STORE.issues;
  renderDonut('#issueStatusChart', [
    { label:'Open', value: i.filter(x=>x.status==='Open').length, color:'#e14b4b' },
    { label:'Assigned', value: i.filter(x=>x.status==='Assigned').length, color:'#3b5bdb' },
    { label:'In Progress', value: i.filter(x=>x.status==='In Progress').length, color:'#e2a53a' },
    { label:'Resolved/Closed', value: i.filter(x=>x.status==='Resolved'||x.status==='Closed').length, color:'#1a9c6d' }
  ]);
}

function renderMonthlyChart() {
  const now = new Date();
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: d.toISOString().slice(0,7), label: d.toLocaleDateString('en-US', { month:'short' }) });
  }
  const totals = months.map(m => STORE.history.filter(h => (h.serviceDate||'').slice(0,7) === m.key)
    .reduce((s,h) => s + (Number(h.cost)||0), 0));
  const max = Math.max(...totals, 1);
  const el = qs('#monthlyChart');
  el.innerHTML = `<div class="bar-chart">
    ${months.map((m,idx) => `
      <div class="bar-col">
        <div class="bar" style="height:${Math.max(4,(totals[idx]/max)*140)}px"><span class="bar-val">${fmtMoney(totals[idx])}</span></div>
        <span class="bar-label">${m.label}</span>
      </div>`).join('')}
  </div>`;
}

function miniTable(rows, cols) {
  if (!rows.length) return `<div class="empty-state"><i class="fa-regular fa-folder-open"></i><p>No records yet.</p></div>`;
  return `<table><thead><tr>${cols.map(c=>`<th>${c.label}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr>${cols.map(c=>`<td>${c.render ? c.render(r) : escapeHtml(r[c.key])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function renderRecentTables() {
  qs('#recentAssetsTable').innerHTML = miniTable(
    [...STORE.assets].sort((a,b)=>b.purchaseDate.localeCompare(a.purchaseDate)).slice(0,5),
    [
      { label:'Asset', render:r=>`<span class="cell-title">${escapeHtml(r.name)}</span>` },
      { label:'Category', render:r=>escapeHtml(refLabel('categories', r.category)) },
      { label:'Status', render:r=>badgeHtml(r.status, MODULES.assets.statusColors) }
    ]);
  qs('#recentIssuesTable').innerHTML = miniTable(
    [...STORE.issues].sort((a,b)=>b.reportDate.localeCompare(a.reportDate)).slice(0,5),
    [
      { label:'Issue', render:r=>`<span class="cell-title">${escapeHtml(r.title)}</span>` },
      { label:'Priority', render:r=>badgeHtml(r.priority, MODULES.issues.priorityColors) },
      { label:'Status', render:r=>badgeHtml(r.status, MODULES.issues.statusColors) }
    ]);
  qs('#upcomingMaintTable').innerHTML = miniTable(
    STORE.schedule.filter(s=>s.status==='Scheduled').sort((a,b)=>a.serviceDate.localeCompare(b.serviceDate)).slice(0,5),
    [
      { label:'Asset', render:r=>escapeHtml(refLabel('assets', r.asset)) },
      { label:'Technician', render:r=>escapeHtml(refLabel('technicians', r.technician)) },
      { label:'Date', render:r=>fmtDate(r.serviceDate) }
    ]);
}

function renderActivityTimeline(targetId, limit) {
  const items = [...STORE.activitylog].sort((a,b)=>b.date.localeCompare(a.date)).slice(0, limit || 8);
  const iconFor = { 'Asset Added':'fa-solid fa-plus','Asset Updated':'fa-solid fa-pen','Issue Reported':'fa-solid fa-triangle-exclamation',
    'Technician Assigned':'fa-solid fa-user-gear','Issue Closed':'fa-solid fa-circle-check','Maintenance Completed':'fa-solid fa-wrench' };
  qs(targetId).innerHTML = items.length ? items.map(it => `
    <div class="timeline-item">
      <div class="timeline-dot"><i class="${iconFor[it.action] || 'fa-solid fa-circle-info'}"></i></div>
      <div class="timeline-body"><b>${escapeHtml(it.action)}</b><p>${escapeHtml(it.description)} · ${fmtDate(it.date)}</p></div>
    </div>`).join('') : `<div class="empty-state"><i class="fa-regular fa-clock"></i><p>No activity yet.</p></div>`;
}

function refreshDashboard() {
  renderStatCards();
  renderAssetStatusChart();
  renderIssueStatusChart();
  renderMonthlyChart();
  renderRecentTables();
  renderActivityTimeline('#dashActivityTimeline', 6);
  updateStorageMeter();
  updateNavBadges();
}

function updateStorageMeter() {
  let bytes = 0;
  for (const k in localStorage) { if (localStorage.hasOwnProperty(k) && k.startsWith(DB.prefix)) bytes += localStorage.getItem(k).length; }
  const pct = Math.min(100, Math.round((bytes / (5 * 1024 * 1024)) * 100));
  qs('#storageFill').style.width = pct + '%';
  qs('#storagePct').textContent = pct + '%';
}

function updateNavBadges() {
  const unread = STORE.notifications.filter(n => !n.read).length;
  let badge = qs('.nav-item[data-nav="notifications"] .nav-badge');
  const navItem = qs('.nav-item[data-nav="notifications"]');
  if (navItem) {
    if (!badge && unread > 0) {
      badge = document.createElement('span');
      badge.className = 'nav-badge';
      navItem.appendChild(badge);
    }
    if (badge) { if (unread > 0) { badge.textContent = unread; badge.style.display = ''; } else { badge.remove(); } }
  }
  const bell = qs('#bellBtn');
  if (bell) bell.classList.toggle('has-dot', unread > 0);
}

/* --------------------------------------------------------------------------
   Asset Details page
   -------------------------------------------------------------------------- */
function renderAssetDetails(assetId) {
  const asset = DB.getById('assets', assetId);
  const body = qs('#assetDetailsBody');
  if (!asset) {
    body.innerHTML = `<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><h4>Asset not found</h4><p>This asset may have been deleted.</p></div>`;
    return;
  }
  const issuesForAsset = STORE.issues.filter(i => i.asset === assetId);
  const historyForAsset = STORE.history.filter(h => h.asset === assetId);
  const daysLeft = daysBetween(todayISO(), asset.warrantyEnd || todayISO());
  const warrantyStatus = !asset.warrantyEnd ? 'Unknown' : daysLeft < 0 ? 'Expired' : daysLeft <= 30 ? 'Expiring Soon' : 'Valid';
  const warrantyColor = { 'Valid':'green','Expiring Soon':'amber','Expired':'red','Unknown':'gray' }[warrantyStatus];

  body.innerHTML = `
    <div class="module-head">
      <div><h2>${escapeHtml(asset.name)}</h2><p>Asset ID: ${asset.id} · Serial: ${escapeHtml(asset.serialNumber || '—')}</p></div>
      <div class="module-actions">
        <button class="btn btn-ghost" data-nav="assets"><i class="fa-solid fa-arrow-left"></i> Back to Assets</button>
        <button class="btn btn-primary" data-edit="assets:${asset.id}"><i class="fa-solid fa-pen"></i> Edit Asset</button>
      </div>
    </div>
    <div class="details-hero">
      <div class="card">
        <div class="card-head"><h3>Asset Information</h3>${badgeHtml(asset.status, MODULES.assets.statusColors)}</div>
        <div class="card-body">
          <div class="detail-row"><span>Category</span><span>${escapeHtml(refLabel('categories', asset.category))}</span></div>
          <div class="detail-row"><span>Department</span><span>${escapeHtml(refLabel('departments', asset.department))}</span></div>
          <div class="detail-row"><span>Location</span><span>${escapeHtml(refLabel('locations', asset.location))}</span></div>
          <div class="detail-row"><span>Vendor</span><span>${escapeHtml(refLabel('vendors', asset.vendor))}</span></div>
          <div class="detail-row"><span>Purchase Date</span><span>${fmtDate(asset.purchaseDate)}</span></div>
          <div class="detail-row"><span>Description</span><span>${escapeHtml(asset.description || '—')}</span></div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>QR Code</h3></div>
        <div class="card-body">
          <div class="qr-box"><i class="fa-solid fa-qrcode"></i></div>
          <p style="text-align:center;margin-top:10px;font-size:12px;color:var(--text-3)">${escapeHtml(asset.qrCode || '—')}</p>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Warranty Details</h3>${badgeHtml(warrantyStatus, { 'Valid':'green','Expiring Soon':'amber','Expired':'red','Unknown':'gray' })}</div>
        <div class="card-body">
          <div class="detail-row"><span>Warranty Start</span><span>${fmtDate(asset.warrantyStart)}</span></div>
          <div class="detail-row"><span>Warranty End</span><span>${fmtDate(asset.warrantyEnd)}</span></div>
          <div class="detail-row"><span>Days Remaining</span><span>${asset.warrantyEnd ? daysLeft : '—'}</span></div>
        </div>
      </div>
    </div>
    <div class="dash-grid">
      <div class="card">
        <div class="card-head"><h3>Issue History</h3></div>
        <div class="card-body table-wrap">${miniTable(issuesForAsset, [
          { label:'Issue', render:r=>escapeHtml(r.title) },
          { label:'Priority', render:r=>badgeHtml(r.priority, MODULES.issues.priorityColors) },
          { label:'Status', render:r=>badgeHtml(r.status, MODULES.issues.statusColors) }
        ])}</div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Maintenance History</h3></div>
        <div class="card-body table-wrap">${miniTable(historyForAsset, [
          { label:'Date', render:r=>fmtDate(r.serviceDate) },
          { label:'Work Done', render:r=>escapeHtml(r.workDone) },
          { label:'Cost', render:r=>fmtMoney(r.cost) }
        ])}</div>
      </div>
      <div class="card">
        <div class="card-head"><h3>Assigned Technician</h3></div>
        <div class="card-body">
          ${(() => {
            const lastIssue = issuesForAsset[issuesForAsset.length - 1];
            const tech = lastIssue ? DB.getById('technicians', lastIssue.assignedTechnician) : null;
            return tech ? `
              <div class="detail-row"><span>Name</span><span>${escapeHtml(tech.name)}</span></div>
              <div class="detail-row"><span>Phone</span><span>${escapeHtml(tech.phone)}</span></div>
              <div class="detail-row"><span>Availability</span><span>${badgeHtml(tech.availability, MODULES.technicians.statusColors)}</span></div>
            ` : `<div class="empty-state"><i class="fa-solid fa-user-slash"></i><p>No technician currently assigned.</p></div>`;
          })()}
        </div>
      </div>
    </div>
  `;
}

/* --------------------------------------------------------------------------
   Warranty page (derived view over assets, with its own table controls)
   -------------------------------------------------------------------------- */
function warrantyRows() {
  return STORE.assets.map(a => {
    const daysLeft = a.warrantyEnd ? daysBetween(todayISO(), a.warrantyEnd) : null;
    const status = daysLeft === null ? 'Unknown' : daysLeft < 0 ? 'Expired' : daysLeft <= 30 ? 'Expiring Soon' : 'Valid';
    return { asset: a.id, assetName: a.name, warrantyStart: a.warrantyStart, warrantyEnd: a.warrantyEnd, daysLeft, status };
  });
}

const warrantyTableState = { search:'', filter:'', page:1, pageSize:8 };

function renderWarrantyPage() {
  let rows = warrantyRows();
  if (warrantyTableState.search) {
    const q = warrantyTableState.search.toLowerCase();
    rows = rows.filter(r => r.assetName.toLowerCase().includes(q));
  }
  if (warrantyTableState.filter) rows = rows.filter(r => r.status === warrantyTableState.filter);

  const totalPages = Math.max(1, Math.ceil(rows.length / warrantyTableState.pageSize));
  warrantyTableState.page = Math.min(warrantyTableState.page, totalPages);
  const start = (warrantyTableState.page - 1) * warrantyTableState.pageSize;
  const pageRows = rows.slice(start, start + warrantyTableState.pageSize);
  const colorMap = { 'Valid':'green','Expiring Soon':'amber','Expired':'red','Unknown':'gray' };

  const section = qs('#page-warranty');
  section.innerHTML = `
    <div class="module-head">
      <div><h2>Warranty</h2><p>Track warranty status across all registered assets.</p></div>
    </div>
    <div class="card">
      <div class="card-body">
        <div class="table-toolbar">
          <div class="tt-search"><i class="fa-solid fa-magnifying-glass"></i><input type="text" placeholder="Search assets..." id="warrantySearch" value="${escapeHtml(warrantyTableState.search)}"></div>
          <select class="tt-select" id="warrantyFilter">
            <option value="">All Statuses</option>
            ${['Valid','Expiring Soon','Expired'].map(s => `<option value="${s}" ${warrantyTableState.filter===s?'selected':''}>${s}</option>`).join('')}
          </select>
          <div class="spacer"></div>
          <span class="chip">${rows.length} records</span>
        </div>
        <div class="table-wrap">
          ${rows.length ? `<table>
            <thead><tr><th>Asset</th><th>Warranty Start</th><th>Warranty End</th><th>Days Remaining</th><th>Status</th></tr></thead>
            <tbody>${pageRows.map(r => `
              <tr>
                <td><a href="#" data-view="assets:${r.asset}" class="cell-title">${escapeHtml(r.assetName)}</a></td>
                <td>${fmtDate(r.warrantyStart)}</td>
                <td>${fmtDate(r.warrantyEnd)}</td>
                <td>${r.daysLeft === null ? '—' : r.daysLeft + ' days'}</td>
                <td>${badgeHtml(r.status, colorMap)}</td>
              </tr>`).join('')}</tbody>
          </table>` : `<div class="empty-state"><i class="fa-solid fa-shield-halved"></i><h4>No warranty records</h4><p>Add assets with warranty dates to see them here.</p></div>`}
        </div>
      </div>
    </div>`;

  qs('#warrantySearch')?.addEventListener('input', debounce(e => { warrantyTableState.search = e.target.value; warrantyTableState.page = 1; renderWarrantyPage(); }, 200));
  qs('#warrantyFilter')?.addEventListener('change', e => { warrantyTableState.filter = e.target.value; warrantyTableState.page = 1; renderWarrantyPage(); });
}

/* --------------------------------------------------------------------------
   Reports page
   -------------------------------------------------------------------------- */
function renderReportsPage() {
  const grid = qs('#reportsGrid');
  const assetsByCat = STORE.categories.map(c => ({ label:c.name, value: STORE.assets.filter(a=>a.category===c.id).length }));
  const issuesByPriority = ['Low','Medium','High','Critical'].map(p => ({ label:p, value: STORE.issues.filter(i=>i.priority===p).length }));
  const techPerf = STORE.technicians.map(t => ({
    name:t.name, completed:t.completedJobs, assigned:t.assignedJobs,
    rate: t.completedJobs + t.assignedJobs ? Math.round((t.completedJobs/(t.completedJobs+t.assignedJobs))*100) : 0
  }));
  const pendingJobs = STORE.workorders.filter(w => w.status !== 'Completed' && w.status !== 'Cancelled').length;
  const completedJobs = STORE.workorders.filter(w => w.status === 'Completed').length;

  const barBlock = (title, data, colorVar) => `
    <div class="card"><div class="card-head"><h3>${title}</h3></div>
    <div class="card-body">
      ${data.map(d => `
        <div style="margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:5px">
            <span>${escapeHtml(d.label)}</span><b>${d.value}</b>
          </div>
          <div class="progress"><div class="progress-fill" style="width:${Math.min(100,(d.value/(Math.max(...data.map(x=>x.value),1)))*100)}%"></div></div>
        </div>`).join('') || '<div class="empty-state"><i class="fa-solid fa-chart-bar"></i><p>No data yet.</p></div>'}
    </div></div>`;

  grid.innerHTML = `
    ${barBlock('Assets by Category', assetsByCat)}
    ${barBlock('Issues by Priority', issuesByPriority)}
    <div class="card wide">
      <div class="card-head"><h3>Technician Performance</h3></div>
      <div class="card-body table-wrap">
        <table><thead><tr><th>Technician</th><th>Assigned</th><th>Completed</th><th>Completion Rate</th></tr></thead>
        <tbody>${techPerf.map(t => `<tr><td class="cell-title">${escapeHtml(t.name)}</td><td>${t.assigned}</td><td>${t.completed}</td><td>${t.rate}%</td></tr>`).join('')}</tbody></table>
      </div>
    </div>
    <div class="card"><div class="card-head"><h3>Pending Jobs</h3></div><div class="card-body"><div class="stat-value" style="font-size:34px">${pendingJobs}</div><div class="stat-label">work orders currently open</div></div></div>
    <div class="card"><div class="card-head"><h3>Completed Jobs</h3></div><div class="card-body"><div class="stat-value" style="font-size:34px">${completedJobs}</div><div class="stat-label">work orders completed</div></div></div>
    <div class="card"><div class="card-head"><h3>Monthly Maintenance Cost</h3></div><div class="card-body" id="reportsMonthlyChart"></div></div>
  `;
  const el = qs('#monthlyChart');
  if (el) qs('#reportsMonthlyChart').innerHTML = el.innerHTML;
}

/* --------------------------------------------------------------------------
   Settings page
   -------------------------------------------------------------------------- */
function renderSettingsPage() {
  const s = STORE.settings;
  const grid = qs('#settingsGrid');
  grid.innerHTML = `
    <div class="card">
      <div class="card-head"><h3>Company Information</h3></div>
      <div class="card-body">
        <div class="field"><label>Company Name</label><input type="text" id="setCompanyName" value="${escapeHtml(s.companyName||'')}"></div>
        <div class="field"><label>Company Logo URL</label><input type="text" id="setCompanyLogo" value="${escapeHtml(s.companyLogo||'')}"></div>
        <div class="field"><label>Asset ID Prefix</label><input type="text" id="setAssetPrefix" value="${escapeHtml(s.assetPrefix||'AST')}"></div>
        <button class="btn btn-primary" id="saveCompanyBtn"><i class="fa-solid fa-check"></i> Save Changes</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>Theme & Appearance</h3></div>
      <div class="card-body">
        <div class="field"><label>Theme</label>
          <select id="setTheme">
            <option value="light" ${s.theme==='light'?'selected':''}>Light</option>
            <option value="dark" ${s.theme==='dark'?'selected':''}>Dark</option>
          </select>
        </div>
        <div class="field"><label>Primary Color</label><input type="color" id="setColor" value="${s.primaryColor||'#3b5bdb'}" style="height:42px;padding:4px;"></div>
        <button class="btn btn-primary" id="saveThemeBtn"><i class="fa-solid fa-check"></i> Apply Theme</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>Notification Settings</h3></div>
      <div class="card-body">
        <div class="toggle"><span>Enable notifications</span>
          <label class="switch"><input type="checkbox" id="setNotif" ${s.notificationsEnabled?'checked':''}><span class="switch-track"></span></label>
        </div>
        <div class="toggle"><span>Email alerts for critical issues</span>
          <label class="switch"><input type="checkbox" id="setEmailAlerts" checked><span class="switch-track"></span></label>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>Backup Settings</h3></div>
      <div class="card-body">
        <div class="field"><label>Backup Frequency</label>
          <select id="setBackup">
            ${['Daily','Weekly','Monthly'].map(o=>`<option value="${o}" ${s.backupFrequency===o?'selected':''}>${o}</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-ghost" id="exportAllBtn"><i class="fa-solid fa-download"></i> Export All Data (JSON)</button>
      </div>
    </div>
  `;

  qs('#saveCompanyBtn').addEventListener('click', () => {
    s.companyName = qs('#setCompanyName').value;
    s.companyLogo = qs('#setCompanyLogo').value;
    s.assetPrefix = qs('#setAssetPrefix').value || 'AST';
    DB.save('settings', s);
    showToast('Company information saved.', 'success');
  });
  qs('#saveThemeBtn').addEventListener('click', () => {
    s.theme = qs('#setTheme').value;
    s.primaryColor = qs('#setColor').value;
    DB.save('settings', s);
    applyTheme(s.theme);
    showToast('Theme applied.', 'success');
  });
  qs('#setNotif').addEventListener('change', e => { s.notificationsEnabled = e.target.checked; DB.save('settings', s); });
  qs('#setBackup').addEventListener('change', e => { s.backupFrequency = e.target.value; DB.save('settings', s); showToast('Backup frequency updated.', 'info'); });
  qs('#exportAllBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(STORE, null, 2)], { type:'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'maintainiq-backup.json';
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    showToast('Full data export downloaded.', 'info');
  });
}

/* --------------------------------------------------------------------------
   Navigation
   -------------------------------------------------------------------------- */
function navigateTo(key, opts = {}) {
  if (!MODULES[key] && !SPECIAL_PAGES[key]) return;
  currentPage = key;
  qsa('.page').forEach(p => p.classList.remove('active'));
  const target = qs(`#page-${key}`);
  if (target) target.classList.add('active');

  qsa('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.nav === key));

  const meta = MODULES[key] || SPECIAL_PAGES[key];
  qs('#pageTitle').textContent = key === 'assetdetails' ? 'Asset Details' : meta.label;
  qs('#pageSubtitle').textContent = pageSubtitleFor(key);

  if (MODULES[key]) renderModuleTable(key);
  if (key === 'dashboard') refreshDashboard();
  if (key === 'assetdetails' && opts.assetId) renderAssetDetails(opts.assetId);
  if (key === 'warranty') renderWarrantyPage();
  if (key === 'reports') renderReportsPage();
  if (key === 'settings') renderSettingsPage();

  closeMobileSidebar();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function pageSubtitleFor(key) {
  const subtitles = {
    dashboard: "Welcome back, here's what's happening today.",
    assets: 'Track every physical asset across your organization.',
    issues: 'Log, assign, and resolve maintenance issues.',
    workorders: 'Manage work assignments for your maintenance team.',
    technicians: 'Your maintenance team and their availability.',
    schedule: 'Upcoming and completed preventive maintenance.',
    history: 'Full record of past maintenance work.',
    warranty: 'Stay ahead of expiring asset warranties.',
    reports: 'Analytics across assets, issues, and technicians.',
    notifications: 'System alerts and recent updates.',
    activitylog: 'A full audit trail of actions taken in MaintainIQ.',
    users: 'Manage user accounts and role permissions.',
    settings: 'Configure company info, theme, and preferences.'
  };
  return subtitles[key] || `Manage your ${(MODULES[key]?.label || '').toLowerCase()}.`;
}

/* --------------------------------------------------------------------------
   Dark mode
   -------------------------------------------------------------------------- */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  qs('#darkToggle i').className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
  localStorage.setItem('maintainiq_theme', theme);
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(cur);
  STORE.settings.theme = cur;
  DB.save('settings', STORE.settings);
}

/* --------------------------------------------------------------------------
   Global search (assets, issues, technicians, vendors)
   -------------------------------------------------------------------------- */
function globalSearch(query) {
  if (!query.trim()) return [];
  const q = query.toLowerCase();
  const results = [];
  STORE.assets.forEach(a => { if (a.name.toLowerCase().includes(q) || (a.serialNumber||'').toLowerCase().includes(q)) results.push({ type:'Asset', label:a.name, nav:'assets', id:a.id }); });
  STORE.issues.forEach(i => { if (i.title.toLowerCase().includes(q)) results.push({ type:'Issue', label:i.title, nav:'issues', id:i.id }); });
  STORE.technicians.forEach(t => { if (t.name.toLowerCase().includes(q)) results.push({ type:'Technician', label:t.name, nav:'technicians', id:t.id }); });
  STORE.vendors.forEach(v => { if (v.name.toLowerCase().includes(q)) results.push({ type:'Vendor', label:v.name, nav:'vendors', id:v.id }); });
  return results.slice(0, 8);
}

function renderSearchDropdown(results, anchorInput) {
  let dd = qs('#globalSearchDropdown');
  if (!dd) {
    dd = document.createElement('div');
    dd.id = 'globalSearchDropdown';
    dd.className = 'dropdown';
    dd.style.position = 'absolute';
    dd.style.minWidth = '320px';
    anchorInput.closest('.topbar-search').style.position = 'relative';
    anchorInput.closest('.topbar-search').appendChild(dd);
  }
  if (!results.length) { dd.classList.remove('open'); return; }
  dd.innerHTML = results.map(r => `<a href="#" data-search-result="${r.nav}:${r.id}"><i class="fa-solid fa-arrow-right"></i> <b>${escapeHtml(r.label)}</b> <span class="cell-sub" style="margin-left:auto">${r.type}</span></a>`).join('');
  dd.style.top = 'calc(100% + 8px)';
  dd.style.left = '0';
  dd.classList.add('open');
}

/* --------------------------------------------------------------------------
   Mobile sidebar
   -------------------------------------------------------------------------- */
function openMobileSidebar() { qs('#sidebar').classList.add('open'); qs('#sidebarScrim').classList.add('open'); }
function closeMobileSidebar() { qs('#sidebar').classList.remove('open'); qs('#sidebarScrim').classList.remove('open'); }

/* --------------------------------------------------------------------------
   Event delegation — one listener per event type, dispatched by data-* attrs
   -------------------------------------------------------------------------- */
function wireEvents() {
  // Sidebar navigation + all data-nav links (dropdown, "view all", back buttons)
  document.body.addEventListener('click', e => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) { e.preventDefault(); navigateTo(navEl.dataset.nav); return; }

    const addEl = e.target.closest('[data-add]');
    if (addEl) { e.preventDefault(); openFormModal(addEl.dataset.add); return; }

    const editEl = e.target.closest('[data-edit]');
    if (editEl) {
      e.preventDefault();
      const [mod, id] = editEl.dataset.edit.split(':');
      openFormModal(mod, id);
      return;
    }

    const viewEl = e.target.closest('[data-view]');
    if (viewEl) {
      e.preventDefault();
      const [mod, id] = viewEl.dataset.view.split(':');
      if (mod === 'assets') { lastViewedAssetId = id; navigateTo('assetdetails', { assetId: id }); }
      return;
    }

    const delEl = e.target.closest('[data-delete]');
    if (delEl) {
      e.preventDefault();
      const [mod, id] = delEl.dataset.delete.split(':');
      handleDelete(mod, id);
      return;
    }

    const exportEl = e.target.closest('[data-export]');
    if (exportEl) { e.preventDefault(); exportCSV(exportEl.dataset.export); return; }

    const pageEl = e.target.closest('[data-page]');
    if (pageEl && !pageEl.disabled) {
      e.preventDefault();
      const [mod, p] = pageEl.dataset.page.split(':');
      getTableState(mod).page = parseInt(p, 10);
      renderModuleTable(mod);
      return;
    }

    const sortEl = e.target.closest('[data-sort]');
    if (sortEl) {
      const modSection = sortEl.closest('.page');
      const mod = modSection ? modSection.id.replace('page-', '') : null;
      if (mod && MODULES[mod]) {
        const state = getTableState(mod);
        const key = sortEl.dataset.sort;
        state.sortDir = state.sortKey === key ? -state.sortDir : 1;
        state.sortKey = key;
        renderModuleTable(mod);
      }
      return;
    }

    const searchResultEl = e.target.closest('[data-search-result]');
    if (searchResultEl) {
      e.preventDefault();
      const [mod, id] = searchResultEl.dataset.searchResult.split(':');
      qs('#globalSearch').value = '';
      qs('#globalSearchDropdown')?.classList.remove('open');
      if (mod === 'assets') { navigateTo('assetdetails', { assetId: id }); }
      else navigateTo(mod);
      return;
    }

    // close dropdowns when clicking outside
    if (!e.target.closest('.profile-menu')) qs('#profileDropdown')?.classList.remove('open');
    if (!e.target.closest('.topbar-search')) qs('#globalSearchDropdown')?.classList.remove('open');
  });

  // Live search inputs per module (delegated via input event + data-search)
  document.body.addEventListener('input', debounce(e => {
    const searchEl = e.target.closest('[data-search]');
    if (searchEl) {
      const mod = searchEl.dataset.search;
      const state = getTableState(mod);
      state.search = searchEl.value;
      state.page = 1;
      renderModuleTable(mod);
    }
  }, 180));

  // Filter selects
  document.body.addEventListener('change', e => {
    const filterEl = e.target.closest('[data-filter]');
    if (filterEl) {
      const mod = filterEl.dataset.filter;
      const state = getTableState(mod);
      state.filter = filterEl.value;
      state.page = 1;
      renderModuleTable(mod);
    }
  });

  // Global search input
  qs('#globalSearch').addEventListener('input', debounce(e => {
    const results = globalSearch(e.target.value);
    renderSearchDropdown(results, e.target);
  }, 180));

  // Form modal
  qs('#genericForm').addEventListener('submit', handleFormSubmit);
  qs('#formCloseBtn').addEventListener('click', closeFormModal);
  qs('#formCancelBtn').addEventListener('click', closeFormModal);
  qs('#formOverlay').addEventListener('click', e => { if (e.target.id === 'formOverlay') closeFormModal(); });

  // Dark mode
  qs('#darkToggle').addEventListener('click', toggleTheme);

  // Profile dropdown
  qs('#profileBtn').addEventListener('click', e => { e.stopPropagation(); qs('#profileDropdown').classList.toggle('open'); });
  qs('#logoutLink').addEventListener('click', e => { e.preventDefault(); showToast('Signed out (demo only).', 'info'); });

  // Mobile sidebar
  qs('#menuToggle').addEventListener('click', openMobileSidebar);
  qs('#sidebarScrim').addEventListener('click', closeMobileSidebar);

  // Bell / messages quick actions
  qs('#bellBtn').addEventListener('click', () => navigateTo('notifications'));
  qs('#msgBtn').addEventListener('click', () => showToast('Messaging module coming soon.', 'info'));

  // Keyboard: Esc closes modals
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeFormModal();
      qs('#confirmOverlay').classList.remove('open');
      qs('#globalSearchDropdown')?.classList.remove('open');
    }
  });
}

/* --------------------------------------------------------------------------
   Bootstrap
   -------------------------------------------------------------------------- */
function init() {
  seedData();
  hydrateStore();

  const savedTheme = localStorage.getItem('maintainiq_theme') || STORE.settings.theme || 'light';
  applyTheme(savedTheme);

  buildSidebar();
  injectModulePages();
  wireEvents();

  navigateTo('dashboard');
  refreshDashboard();

  setTimeout(() => qs('#loadingScreen').classList.add('hidden'), 550);
}

document.addEventListener('DOMContentLoaded', init);
