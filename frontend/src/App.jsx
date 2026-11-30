import React, { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiActivity,
  FiAlertTriangle,
  FiArchive,
  FiBell,
  FiBox,
  FiChevronRight,
  FiDollarSign,
  FiGrid,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiPieChart,
  FiPlus,
  FiRefreshCw,
  FiSettings,
  FiShoppingCart,
  FiTag,
  FiTruck,
  FiUser,
  FiUsers
} from 'react-icons/fi';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';
import { dashboardApi, inventoryApi } from './services/inventoryApi';
import { formatCurrency, formatDateTime } from './utils/formatters';
import {
  EmptyState,
  ErrorBox,
  LoadingBox,
  PageHeader,
  StatCard,
  StockBadge
} from './components/UiComponents';
import { CategoriesPage, CustomersPage, ProductsPage, SuppliersPage } from './pages/CatalogPages';
import { InventoryPage, MovementsPage, PurchasesPage, ReportsPage, SalesPage } from './pages/OperationsPages';
import { NotFoundPage, ProfilePage, SettingsPage, UsersPage } from './pages/AdminPages';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement, Filler);

function LoadingPage() {
  return (
    <div className="full-loading d-flex align-items-center justify-content-center min-vh-100">
      <div className="spinner-border text-primary" />
      <span className="ms-3">Loading StockPulse...</span>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingPage />;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/dashboard" replace />;
}

function LoginPage() {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ usernameOrEmail: '', password: '' });
  const [regForm, setRegForm] = useState({ username: '', email: '', fullName: '', phone: '', password: '' });
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  const submitLogin = async (event) => {
    event.preventDefault();
    if (!form.usernameOrEmail || !form.password) {
      showToast('Enter your username or email and password.', 'warning');
      return;
    }
    setBusy(true);
    try {
      await login(form, remember);
      showToast('Welcome back to StockPulse.', 'success');
      navigate('/dashboard');
    } catch (e) {
      showToast(e.friendlyMessage || 'Login failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const submitRegister = async (event) => {
    event.preventDefault();
    if (!regForm.username || !regForm.email || !regForm.fullName || regForm.password.length < 8) {
      showToast('Complete all required registration fields (password min 8 chars).', 'warning');
      return;
    }
    setBusy(true);
    try {
      await register(regForm);
      showToast('Account created and signed in.', 'success');
      navigate('/dashboard');
    } catch (e) {
      showToast(e.friendlyMessage || 'Registration failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div
        className="login-visual d-none d-lg-flex"
        onMouseMove={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          setPointer({ x: event.clientX - bounds.left, y: event.clientY - bounds.top });
        }}
        style={{ '--pointer-x': `${pointer.x}px`, '--pointer-y': `${pointer.y}px` }}
      >
        <div className="login-orb orb-one" />
        <div className="login-orb orb-two" />
        <motion.div
          className="login-brand-panel"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="login-wordmark">
            <div className="brand-mark"><FiPackage /></div>
            <span>STOCKPULSE<span className="wordmark-dot">.</span></span>
          </div>
          <div className="hero-kicker"><span className="status-light" /> INVENTORY INTELLIGENCE / 01</div>
          <h1>Own your<br /><span>inventory</span><br />in real time.</h1>
          <p className="login-hero-copy">A clearer view of every product, movement and decision. Your operation, in perfect sync.</p>
          <div className="login-feature"><FiActivity /><span><strong>One live source of truth</strong><small>Stock and transaction insights, in one place</small></span></div>
          <div className="login-feature"><FiSettings /><span><strong>Access, intelligently secured</strong><small>Role-based controls for your entire team</small></span></div>
          <div className="hero-scroll-hint"><span className="scroll-line" /> SPRING BOOT + MYSQL + REACT</div>
        </motion.div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-art-halo" />
          <div className="hero-grid" />
          <div className="hero-ring ring-outer" />
          <div className="hero-ring ring-inner" />
          <div className="hero-core"><FiPackage /></div>
          <div className="hero-orbit orbit-a" />
          <div className="hero-orbit orbit-b" />
          <div className="hero-data-chip chip-top"><span className="chip-pulse" /> LIVE INVENTORY</div>
          <div className="hero-data-chip chip-bottom"><FiActivity /> OPERATIONS / IN SYNC</div>
        </div>
      </div>

      <div className="login-form-wrap">
        {mode === 'login' ? (
          <form className="login-form" onSubmit={submitLogin}>
            <div className="mobile-wordmark d-lg-none">
              <div className="brand-mark"><FiPackage /></div>
              <span>STOCKPULSE<span className="wordmark-dot">.</span></span>
            </div>
            <div className="form-eyebrow">YOUR WORKSPACE AWAITS</div>
            <h2>Good to see<br />you again.</h2>
            <p className="login-form-intro">Sign in to continue to your command center.</p>
            <label className="form-label">Username or email</label>
            <input
              className="form-control form-control-lg mb-3"
              value={form.usernameOrEmail}
              onChange={(e) => setForm({ ...form, usernameOrEmail: e.target.value })}
              placeholder="admin@inventory.local"
              autoFocus
            />
            <label className="form-label">Password</label>
            <div className="password-wrap mb-3">
              <input
                className="form-control form-control-lg"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your password"
              />
              <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div className="form-check">
                <input id="remember" className="form-check-input" type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                <label className="form-check-label" htmlFor="remember">Remember me</label>
              </div>
              <button type="button" className="btn btn-link btn-sm p-0 text-primary text-decoration-none" onClick={() => setMode('register')}>
                Create staff account
              </button>
            </div>
            <button className="btn btn-primary btn-lg w-100 login-submit" disabled={busy}>
              {busy ? <><span className="spinner-border spinner-border-sm me-2" />Signing in...</> : 'Enter workspace'}
              <FiChevronRight className="ms-2" />
            </button>
            <div className="login-form-foot"><span className="status-light" /> PRIVATE WORKSPACE <span className="foot-divider">/</span> SECURE JWT ACCESS</div>
          </form>
        ) : (
          <form className="login-form" onSubmit={submitRegister}>
            <div className="form-eyebrow">NEW STAFF ACCOUNT</div>
            <h2>Join the<br />workspace.</h2>
            <p className="login-form-intro">Create an account to access inventory operations.</p>
            <div className="row g-2 mb-2">
              <div className="col-6">
                <label className="form-label">Username</label>
                <input className="form-control" required minLength="3" value={regForm.username} onChange={(e) => setRegForm({ ...regForm, username: e.target.value })} />
              </div>
              <div className="col-6">
                <label className="form-label">Full name</label>
                <input className="form-control" required value={regForm.fullName} onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })} />
              </div>
            </div>
            <label className="form-label">Email</label>
            <input type="email" className="form-control mb-2" required value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} />
            <label className="form-label">Phone (optional)</label>
            <input className="form-control mb-2" value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} />
            <label className="form-label">Password</label>
            <input type="password" className="form-control mb-3" required minLength="8" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} />
            <button className="btn btn-primary btn-lg w-100 login-submit" disabled={busy}>
              {busy ? 'Creating account...' : 'Create account'}
            </button>
            <div className="text-center mt-3">
              <button type="button" className="btn btn-link btn-sm text-primary text-decoration-none" onClick={() => setMode('login')}>
                Back to sign in
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [charts, setCharts] = useState(null);
  const [transactions, setTransactions] = useState(null);
  const [top, setTop] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, chartRes, txRes, topRes] = await Promise.all([
        dashboardApi.summary(),
        dashboardApi.salesChart(),
        dashboardApi.recentTransactions(),
        dashboardApi.topProducts()
      ]);
      setSummary(sumRes);
      setCharts(chartRes);
      setTransactions(txRes);
      setTop(topRes || []);
    } catch (e) {
      setError(e.friendlyMessage || e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  if (loading) return <LoadingBox text="Loading live dashboard metrics..." />;
  if (error) return <ErrorBox message={error} onRetry={loadAll} />;

  const dailyData = {
    labels: (charts?.dailyOverview || []).map((p) => p.label),
    datasets: [
      {
        label: 'Sales Revenue',
        data: (charts?.dailyOverview || []).map((p) => p.salesRevenue),
        borderColor: '#00ff88',
        backgroundColor: 'rgba(0, 255, 136, 0.12)',
        fill: true,
        tension: 0.35
      },
      {
        label: 'Purchase Cost',
        data: (charts?.dailyOverview || []).map((p) => p.purchaseCost),
        borderColor: '#63e6be',
        backgroundColor: 'rgba(99, 230, 190, 0.08)',
        fill: false,
        tension: 0.35
      }
    ]
  };

  const monthlyData = {
    labels: (charts?.monthlyRevenue || []).map((p) => p.label),
    datasets: [
      {
        label: 'Monthly Revenue',
        data: (charts?.monthlyRevenue || []).map((p) => p.salesRevenue),
        backgroundColor: 'rgba(0, 231, 128, 0.72)',
        borderRadius: 6
      },
      {
        label: 'Monthly Purchases',
        data: (charts?.monthlyRevenue || []).map((p) => p.purchaseCost),
        backgroundColor: 'rgba(99, 230, 190, 0.35)',
        borderRadius: 6
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#a0aca4' } } },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#78877d' } },
      y: { beginAtZero: true, ticks: { color: '#78877d', callback: (v) => formatCurrency(v) } }
    }
  };

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Live operational metrics synchronized with MySQL"
        actions={
          <>
            <button className="btn btn-primary" onClick={() => navigate('/sales')}><FiPlus className="me-1" />New Sale</button>
            <button className="btn btn-outline-primary" onClick={() => navigate('/purchases')}><FiShoppingCart className="me-1" />New Purchase</button>
            <button className="btn btn-outline-secondary" onClick={() => navigate('/products')}><FiBox className="me-1" />Products</button>
            <button className="btn btn-outline-secondary" onClick={loadAll}><FiRefreshCw className="me-1" />Refresh</button>
          </>
        }
      />

      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3"><StatCard label="Total Products" value={summary.totalProducts} icon={FiBox} /></div>
        <div className="col-sm-6 col-xl-3"><StatCard label="Total Revenue" value={formatCurrency(summary.totalRevenue)} icon={FiDollarSign} color="success" /></div>
        <div className="col-sm-6 col-xl-3"><StatCard label="Total Stock Value" value={formatCurrency(summary.totalStockValue)} icon={FiArchive} color="info" /></div>
        <div className="col-sm-6 col-xl-3">
          <StatCard
            label="Low / Out of Stock"
            value={summary.lowStockProducts}
            icon={FiAlertTriangle}
            color="warning"
            note={`${summary.outOfStockProducts} out of stock`}
          />
        </div>
        <div className="col-sm-6 col-xl-3"><StatCard label="Categories" value={summary.totalCategories} icon={FiTag} color="secondary" /></div>
        <div className="col-sm-6 col-xl-3"><StatCard label="Suppliers" value={summary.totalSuppliers} icon={FiTruck} color="secondary" /></div>
        <div className="col-sm-6 col-xl-3"><StatCard label="Customers" value={summary.totalCustomers} icon={FiUsers} color="secondary" /></div>
        <div className="col-sm-6 col-xl-3"><StatCard label="Sales / Purchases" value={`${summary.totalSales} / ${summary.totalPurchases}`} icon={FiShoppingCart} color="secondary" /></div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-6">
          <div className="erp-card p-3">
            <h5 className="mb-3">Sales Overview (Last 14 Days)</h5>
            <div className="chart-area"><Line data={dailyData} options={chartOptions} /></div>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="erp-card p-3">
            <h5 className="mb-3">Monthly Revenue vs Purchases</h5>
            <div className="chart-area"><Bar data={monthlyData} options={chartOptions} /></div>
          </div>
        </div>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-lg-4">
          <div className="erp-card p-3 h-100">
            <h5 className="mb-3">Top-Selling Products</h5>
            {top.length ? (
              top.map((p, i) => (
                <div className="top-product" key={p.productId}>
                  <span className="rank">{i + 1}</span>
                  <div className="flex-grow-1 min-w-0">
                    <strong className="d-block text-truncate">{p.productName}</strong>
                    <small className="d-block text-secondary">{p.sku} · {p.totalQuantitySold} sold</small>
                  </div>
                  <strong className="text-primary tabular-nums">{formatCurrency(p.totalRevenue)}</strong>
                </div>
              ))
            ) : (
              <EmptyState title="No sales yet" text="Completed sales will populate top products." />
            )}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="erp-card p-3 h-100">
            <h5 className="mb-3">Recent Sales</h5>
            {transactions?.recentSales?.length ? (
              <div className="erp-table-wrapper">
                <table className="table erp-table">
                  <thead><tr><th>Invoice</th><th>Customer</th><th className="text-end">Total</th></tr></thead>
                  <tbody>
                    {transactions.recentSales.map((s) => (
                      <tr key={s.id}>
                        <td className="mono">{s.invoiceNumber}</td>
                        <td>{s.customerName}</td>
                        <td className="text-end fw-semibold tabular-nums">{formatCurrency(s.grandTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="No recent sales" />
            )}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="erp-card p-3 h-100">
            <h5 className="mb-3">Recent Purchases</h5>
            {transactions?.recentPurchases?.length ? (
              <div className="erp-table-wrapper">
                <table className="table erp-table">
                  <thead><tr><th>Purchase #</th><th>Supplier</th><th className="text-end">Total</th></tr></thead>
                  <tbody>
                    {transactions.recentPurchases.map((p) => (
                      <tr key={p.id}>
                        <td className="mono">{p.purchaseNumber}</td>
                        <td>{p.supplierCompanyName}</td>
                        <td className="text-end fw-semibold tabular-nums">{formatCurrency(p.totalAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState title="No recent purchases" />
            )}
          </div>
        </div>
      </div>

      <div className="erp-card p-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="mb-0">Low-Stock Notifications</h5>
          <button className="btn btn-sm btn-outline-primary" onClick={() => navigate('/inventory')}>Manage Stock</button>
        </div>
        {transactions?.lowStockAlerts?.length ? (
          <div className="erp-table-wrapper">
            <table className="table erp-table">
              <thead><tr><th>Product</th><th>SKU</th><th>Current Stock</th><th>Min Level</th><th>Status</th></tr></thead>
              <tbody>
                {transactions.lowStockAlerts.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td className="mono">{p.sku}</td>
                    <td className="tabular-nums">{p.quantity}</td>
                    <td className="tabular-nums">{p.minStockLevel}</td>
                    <td><StockBadge status={p.stockStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="All stock levels healthy" text="No products are currently below their minimum stock threshold." />
        )}
      </div>
    </>
  );
}

function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);

  useEffect(() => {
    setSidebarOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    inventoryApi.lowStock().then(setLowStockAlerts).catch(() => {});
  }, [location.pathname]);

  const groups = [
    { label: 'Overview', items: [{ to: '/dashboard', icon: FiGrid, label: 'Dashboard' }] },
    {
      label: 'Catalog',
      items: [
        { to: '/products', icon: FiBox, label: 'Products' },
        { to: '/categories', icon: FiTag, label: 'Categories' },
        { to: '/suppliers', icon: FiTruck, label: 'Suppliers' },
        { to: '/customers', icon: FiUsers, label: 'Customers' }
      ]
    },
    {
      label: 'Operations',
      items: [
        { to: '/purchases', icon: FiShoppingCart, label: 'Purchases' },
        { to: '/sales', icon: FiDollarSign, label: 'Sales' },
        { to: '/inventory', icon: FiArchive, label: 'Inventory' },
        { to: '/movements', icon: FiActivity, label: 'Stock Movements' }
      ]
    },
    { label: 'Insights', items: [{ to: '/reports', icon: FiPieChart, label: 'Reports' }] },
    ...(isAdmin ? [{ label: 'Administration', items: [{ to: '/users', icon: FiUser, label: 'User Management' }] }] : [])
  ];

  const pageTitle =
    location.pathname === '/dashboard'
      ? 'Dashboard'
      : location.pathname.split('/').filter(Boolean).pop()?.replace(/-/g, ' ') || 'Workspace';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className={`app-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon"><FiPackage /></div>
          <div>
            <strong className="text-white">StockPulse</strong>
            <div className="small text-secondary">Inventory ERP</div>
          </div>
        </div>
        <nav className="sidebar-nav">
          {groups.map((group) => (
            <div key={group.label}>
              <div className="sidebar-section-label">{group.label}</div>
              {group.items.map(({ to, icon: Icon, label }) => (
                <NavLink key={to} to={to} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <Icon className="sidebar-link-icon" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <NavLink to="/profile" className="sidebar-user">
            <div className="avatar">{user?.fullName?.charAt(0) || 'U'}</div>
            <div className="flex-grow-1 min-w-0">
              <strong className="d-block text-truncate text-white small">{user?.fullName}</strong>
              <small className="text-secondary">{user?.roles?.[0] || 'STAFF'}</small>
            </div>
          </NavLink>
        </div>
      </aside>

      <div className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      <main className="app-main">
        <header className="app-topbar">
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-light d-lg-none" onClick={() => setSidebarOpen(true)}><FiMenu /></button>
            <h5 className="mb-0 text-capitalize">{pageTitle}</h5>
          </div>
          <div className="d-flex align-items-center gap-2">
            <div className="notif-wrapper">
              <button
                type="button"
                className="topbar-btn"
                title="Low stock notifications"
                onClick={() => setNotifOpen((v) => !v)}
              >
                <FiBell />
                {lowStockAlerts.length > 0 && <span className="notif-badge">{lowStockAlerts.length}</span>}
              </button>
              {notifOpen && (
                <div className="notif-popover">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <strong className="small">Low-Stock Alerts</strong>
                    <button className="btn btn-link btn-sm p-0 text-primary" onClick={() => navigate('/inventory')}>View all</button>
                  </div>
                  {lowStockAlerts.length === 0 ? (
                    <div className="small text-secondary">All inventory stock levels are healthy.</div>
                  ) : (
                    lowStockAlerts.slice(0, 5).map((item) => (
                      <div key={item.id} className="d-flex justify-content-between align-items-center py-1 border-bottom border-secondary border-opacity-10 small">
                        <span className="text-truncate me-2">{item.name}</span>
                        <span className="badge bg-warning text-dark">{item.quantity} left</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
            <NavLink to="/profile" className="topbar-btn" title="Profile"><FiUser /></NavLink>
            <NavLink to="/settings" className="topbar-btn" title="Settings"><FiSettings /></NavLink>
            <button className="topbar-btn" onClick={handleLogout} title="Sign out"><FiLogOut /></button>
          </div>
        </header>

        <div className="app-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/suppliers" element={<SuppliersPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/purchases" element={<PurchasesPage />} />
            <Route path="/sales" element={<SalesPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/movements" element={<MovementsPage />} />
            <Route path="/stock-movements" element={<MovementsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/users" element={<AdminRoute><UsersPage /></AdminRoute>} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  const { isAuthenticated } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/*" element={<ProtectedRoute><Layout /></ProtectedRoute>} />
    </Routes>
  );
}
