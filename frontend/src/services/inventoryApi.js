import api from './api';

const unwrap = (promise) => promise.then((res) => res.data.data);

export const authApi = {
  login: (payload) => unwrap(api.post('/auth/login', payload)),
  register: (payload) => unwrap(api.post('/auth/register', payload)),
  logout: () => api.post('/auth/logout').then((res) => res.data),
  me: () => unwrap(api.get('/auth/me')),
  updateProfile: (payload) => unwrap(api.put('/auth/profile', payload)),
  changePassword: (payload) => api.put('/auth/change-password', payload).then((res) => res.data)
};

export const userApi = {
  list: (params) => unwrap(api.get('/users', { params })),
  get: (id) => unwrap(api.get(`/users/${id}`)),
  create: (payload) => unwrap(api.post('/users', payload)),
  update: (id, payload) => unwrap(api.put(`/users/${id}`, payload)),
  updateStatus: (id, active) => unwrap(api.patch(`/users/${id}/status`, { active }))
};

export const categoryApi = {
  list: (params) => unwrap(api.get('/categories', { params })),
  all: () => unwrap(api.get('/categories/all')),
  get: (id) => unwrap(api.get(`/categories/${id}`)),
  create: (payload) => unwrap(api.post('/categories', payload)),
  update: (id, payload) => unwrap(api.put(`/categories/${id}`, payload)),
  remove: (id) => api.delete(`/categories/${id}`).then((res) => res.data)
};

export const supplierApi = {
  list: (params) => unwrap(api.get('/suppliers', { params })),
  all: () => unwrap(api.get('/suppliers/all')),
  get: (id) => unwrap(api.get(`/suppliers/${id}`)),
  create: (payload) => unwrap(api.post('/suppliers', payload)),
  update: (id, payload) => unwrap(api.put(`/suppliers/${id}`, payload)),
  remove: (id) => api.delete(`/suppliers/${id}`).then((res) => res.data)
};

export const customerApi = {
  list: (params) => unwrap(api.get('/customers', { params })),
  all: () => unwrap(api.get('/customers/all')),
  get: (id) => unwrap(api.get(`/customers/${id}`)),
  purchases: (id) => unwrap(api.get(`/customers/${id}/purchases`)),
  create: (payload) => unwrap(api.post('/customers', payload)),
  update: (id, payload) => unwrap(api.put(`/customers/${id}`, payload)),
  remove: (id) => api.delete(`/customers/${id}`).then((res) => res.data)
};

export const productApi = {
  list: (params) => unwrap(api.get('/products', { params })),
  get: (id) => unwrap(api.get(`/products/${id}`)),
  create: (payload) => unwrap(api.post('/products', payload)),
  update: (id, payload) => unwrap(api.put(`/products/${id}`, payload)),
  remove: (id) => api.delete(`/products/${id}`).then((res) => res.data)
};

export const purchaseApi = {
  list: (params) => unwrap(api.get('/purchases', { params })),
  get: (id) => unwrap(api.get(`/purchases/${id}`)),
  create: (payload) => unwrap(api.post('/purchases', payload))
};

export const saleApi = {
  list: (params) => unwrap(api.get('/sales', { params })),
  get: (id) => unwrap(api.get(`/sales/${id}`)),
  create: (payload) => unwrap(api.post('/sales', payload))
};

export const inventoryApi = {
  list: (params) => unwrap(api.get('/inventory', { params })),
  summary: () => unwrap(api.get('/inventory/summary')),
  lowStock: () => unwrap(api.get('/inventory/low-stock')),
  outOfStock: () => unwrap(api.get('/inventory/out-of-stock')),
  movements: (params) => unwrap(api.get('/inventory/movements', { params })),
  adjust: (payload) => unwrap(api.post('/inventory/adjust', payload))
};

export const dashboardApi = {
  summary: () => unwrap(api.get('/dashboard/summary')),
  salesChart: () => unwrap(api.get('/dashboard/sales-chart')),
  recentTransactions: () => unwrap(api.get('/dashboard/recent-transactions')),
  topProducts: () => unwrap(api.get('/dashboard/top-products'))
};

export const reportApi = {
  sales: (params) => unwrap(api.get('/reports/sales', { params })),
  purchases: (params) => unwrap(api.get('/reports/purchases', { params })),
  inventory: (params) => unwrap(api.get('/reports/inventory', { params })),
  revenue: (params) => unwrap(api.get('/reports/revenue', { params })),
  suppliers: () => unwrap(api.get('/reports/suppliers')),
  customers: () => unwrap(api.get('/reports/customers'))
};

export const healthApi = {
  check: () => unwrap(api.get('/health'))
};
