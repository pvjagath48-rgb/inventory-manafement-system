import React, { useEffect, useState } from 'react';
import { FiEdit2, FiEye, FiPlus, FiShoppingBag, FiTrash2 } from 'react-icons/fi';
import { useToast } from '../context/ToastContext';
import { categoryApi, customerApi, productApi, supplierApi } from '../services/inventoryApi';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import {
  ConfirmDialog,
  EmptyState,
  ErrorBox,
  LoadingBox,
  Modal,
  PageHeader,
  PaginationBar,
  ProductThumb,
  SearchInput,
  StockBadge
} from '../components/UiComponents';

function useApi(loader, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await loader());
    } catch (e) {
      setError(e.friendlyMessage || e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    reload();
  }, deps);
  return { data, loading, error, reload };
}

export function CategoriesPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const state = useApi(() => categoryApi.list({ search, page, size: 10 }), [search, page]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await categoryApi.update(editing.id, form);
      } else {
        await categoryApi.create(form);
      }
      showToast(`Category ${editing ? 'updated' : 'created'}.`, 'success');
      setOpen(false);
      state.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    try {
      await categoryApi.remove(confirmTarget.id);
      showToast('Category deleted.', 'success');
      setConfirmTarget(null);
      state.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        subtitle="Organize products into catalog groups"
        actions={
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setForm({ name: '', description: '' });
              setOpen(true);
            }}
          >
            <FiPlus className="me-2" />Add category
          </button>
        }
      />

      <div className="erp-card p-3">
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(0);
            }}
            placeholder="Search categories..."
          />
        </div>
        {state.loading ? (
          <LoadingBox />
        ) : state.error ? (
          <ErrorBox message={state.error} onRetry={state.reload} />
        ) : (
          <>
            <div className="erp-table-wrapper">
              <table className="table erp-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Created</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(state.data?.content || []).map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.name}</strong></td>
                      <td>{row.description || '-'}</td>
                      <td>{formatDateTime(row.createdAt)}</td>
                      <td className="text-end">
                        <button
                          className="icon-btn me-1"
                          onClick={() => {
                            setEditing(row);
                            setForm({ name: row.name, description: row.description || '' });
                            setOpen(true);
                          }}
                          title="Edit"
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className="icon-btn danger"
                          onClick={() => setConfirmTarget(row)}
                          title="Delete"
                        >
                          <FiTrash2 />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(state.data?.content?.length) && <EmptyState />}
            </div>
            <PaginationBar
              page={state.data?.page}
              totalPages={state.data?.totalPages}
              totalElements={state.data?.totalElements}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal open={open} title={editing ? 'Edit category' : 'Add category'} onClose={() => setOpen(false)}>
        <form onSubmit={submit}>
          <label className="form-label">Name</label>
          <input
            className="form-control mb-3"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <label className="form-label">Description</label>
          <textarea
            className="form-control mb-4"
            rows="3"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="text-end">
            <button type="button" className="btn btn-light me-2" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Delete category"
        message={`Are you sure you want to delete "${confirmTarget?.name}"?`}
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}

export function SuppliersPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const blank = { supplierName: '', companyName: '', email: '', phone: '', address: '', gstNumber: '' };
  const [form, setForm] = useState(blank);

  const state = useApi(() => supplierApi.list({ search, page, size: 10 }), [search, page]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await supplierApi.update(editing.id, form);
      } else {
        await supplierApi.create(form);
      }
      showToast('Supplier saved.', 'success');
      setOpen(false);
      state.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    try {
      await supplierApi.remove(confirmTarget.id);
      showToast('Supplier deleted.', 'success');
      setConfirmTarget(null);
      state.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Suppliers"
        subtitle="Manage vendor contacts and companies"
        actions={
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setForm(blank);
              setOpen(true);
            }}
          >
            <FiPlus className="me-2" />Add supplier
          </button>
        }
      />
      <div className="erp-card p-3">
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(0);
            }}
            placeholder="Search suppliers..."
          />
        </div>
        {state.loading ? (
          <LoadingBox />
        ) : state.error ? (
          <ErrorBox message={state.error} onRetry={state.reload} />
        ) : (
          <>
            <div className="erp-table-wrapper">
              <table className="table erp-table">
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Contact</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>GST</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(state.data?.content || []).map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.companyName}</strong></td>
                      <td>{row.supplierName}</td>
                      <td>{row.email}</td>
                      <td>{row.phone}</td>
                      <td className="mono">{row.gstNumber || '-'}</td>
                      <td className="text-end">
                        <button
                          className="icon-btn me-1"
                          onClick={() => {
                            setEditing(row);
                            setForm({
                              supplierName: row.supplierName,
                              companyName: row.companyName,
                              email: row.email || '',
                              phone: row.phone || '',
                              address: row.address || '',
                              gstNumber: row.gstNumber || ''
                            });
                            setOpen(true);
                          }}
                        >
                          <FiEdit2 />
                        </button>
                        <button className="icon-btn danger" onClick={() => setConfirmTarget(row)}>
                          <FiTrash2 />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(state.data?.content?.length) && <EmptyState />}
            </div>
            <PaginationBar
              page={state.data?.page}
              totalPages={state.data?.totalPages}
              totalElements={state.data?.totalElements}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal open={open} title={editing ? 'Edit supplier' : 'Add supplier'} onClose={() => setOpen(false)}>
        <form onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Contact name</label>
              <input className="form-control" required value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Company name</label>
              <input className="form-control" required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Email</label>
              <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Phone</label>
              <input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label">Address</label>
              <textarea className="form-control" required rows="2" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label">GST number (optional)</label>
              <input className="form-control" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} />
            </div>
          </div>
          <div className="text-end mt-4">
            <button type="button" className="btn btn-light me-2" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary">Save</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Delete supplier"
        message={`Are you sure you want to delete "${confirmTarget?.companyName}"?`}
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}

export function CustomersPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [historyModal, setHistoryModal] = useState({ open: false, customer: null, orders: [], loading: false });
  const blank = { name: '', email: '', phone: '', address: '' };
  const [form, setForm] = useState(blank);

  const state = useApi(() => customerApi.list({ search, page, size: 10 }), [search, page]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await customerApi.update(editing.id, form);
      } else {
        await customerApi.create(form);
      }
      showToast('Customer saved.', 'success');
      setOpen(false);
      state.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  const viewHistory = async (customer) => {
    setHistoryModal({ open: true, customer, orders: [], loading: true });
    try {
      const orders = await customerApi.purchases(customer.id);
      setHistoryModal({ open: true, customer, orders, loading: false });
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
      setHistoryModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const confirmDelete = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    try {
      await customerApi.remove(confirmTarget.id);
      showToast('Customer deleted.', 'success');
      setConfirmTarget(null);
      state.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle="Maintain customer records and purchase history"
        actions={
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setForm(blank);
              setOpen(true);
            }}
          >
            <FiPlus className="me-2" />Add customer
          </button>
        }
      />

      <div className="erp-card p-3">
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(0);
            }}
            placeholder="Search customers..."
          />
        </div>
        {state.loading ? (
          <LoadingBox />
        ) : state.error ? (
          <ErrorBox message={state.error} onRetry={state.reload} />
        ) : (
          <>
            <div className="erp-table-wrapper">
              <table className="table erp-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Address</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(state.data?.content || []).map((row) => (
                    <tr key={row.id}>
                      <td><strong>{row.name}</strong></td>
                      <td>{row.email || '-'}</td>
                      <td>{row.phone}</td>
                      <td>{row.address || '-'}</td>
                      <td className="text-end">
                        <button className="icon-btn me-1" title="Purchase History" onClick={() => viewHistory(row)}>
                          <FiShoppingBag />
                        </button>
                        <button
                          className="icon-btn me-1"
                          onClick={() => {
                            setEditing(row);
                            setForm({
                              name: row.name,
                              email: row.email || '',
                              phone: row.phone || '',
                              address: row.address || ''
                            });
                            setOpen(true);
                          }}
                        >
                          <FiEdit2 />
                        </button>
                        <button className="icon-btn danger" onClick={() => setConfirmTarget(row)}>
                          <FiTrash2 />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(state.data?.content?.length) && <EmptyState />}
            </div>
            <PaginationBar
              page={state.data?.page}
              totalPages={state.data?.totalPages}
              totalElements={state.data?.totalElements}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal open={open} title={editing ? 'Edit customer' : 'Add customer'} onClose={() => setOpen(false)}>
        <form onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Name</label>
              <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Email</label>
              <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Phone</label>
              <input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Address</label>
              <input className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
          </div>
          <div className="text-end mt-4">
            <button type="button" className="btn btn-light me-2" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary">Save</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={historyModal.open}
        title={`Purchase History — ${historyModal.customer?.name || ''}`}
        onClose={() => setHistoryModal({ open: false, customer: null, orders: [], loading: false })}
        size="modal-wide"
      >
        {historyModal.loading ? (
          <LoadingBox text="Fetching customer orders..." />
        ) : historyModal.orders.length === 0 ? (
          <EmptyState title="No orders yet" text="This customer has no recorded invoices yet." />
        ) : (
          <div className="erp-table-wrapper">
            <table className="table erp-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Date</th>
                  <th>Payment</th>
                  <th>Subtotal</th>
                  <th>Grand Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {historyModal.orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="mono">{ord.invoiceNumber}</td>
                    <td>{formatDateTime(ord.saleDate)}</td>
                    <td>{ord.paymentMethod}</td>
                    <td>{formatCurrency(ord.subtotal)}</td>
                    <td className="fw-semibold">{formatCurrency(ord.grandTotal)}</td>
                    <td><span className="badge bg-success">{ord.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Delete customer"
        message={`Are you sure you want to delete "${confirmTarget?.name}"?`}
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}

export function ProductsPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [detailProduct, setDetailProduct] = useState(null);
  const [editing, setEditing] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const blank = {
    name: '',
    sku: '',
    barcode: '',
    categoryId: '',
    supplierId: '',
    purchasePrice: '',
    sellingPrice: '',
    quantity: 0,
    minStockLevel: 5,
    description: '',
    imageUrl: '',
    active: true
  };
  const [form, setForm] = useState(blank);

  const state = useApi(
    () =>
      productApi.list({
        search: search || undefined,
        categoryId: categoryId || undefined,
        supplierId: supplierId || undefined,
        stockStatus: stockStatus || undefined,
        page,
        size: 10
      }),
    [search, categoryId, supplierId, stockStatus, page]
  );
  const cats = useApi(() => categoryApi.all());
  const suppliers = useApi(() => supplierApi.all());

  const submit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      categoryId: Number(form.categoryId),
      supplierId: Number(form.supplierId),
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      quantity: Number(form.quantity),
      minStockLevel: Number(form.minStockLevel)
    };
    try {
      if (editing) {
        await productApi.update(editing.id, payload);
      } else {
        await productApi.create(payload);
      }
      showToast(`Product ${editing ? 'updated' : 'created'}.`, 'success');
      setOpen(false);
      state.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  const confirmDelete = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    try {
      await productApi.remove(confirmTarget.id);
      showToast('Product deleted.', 'success');
      setConfirmTarget(null);
      state.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Catalog, pricing, images, and stock thresholds"
        actions={
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditing(null);
              setForm(blank);
              setOpen(true);
            }}
          >
            <FiPlus className="me-2" />Add product
          </button>
        }
      />

      <div className="erp-card p-3">
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(0);
            }}
            placeholder="Search name, SKU, or barcode..."
          />
          <select
            className="form-select filter-select"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All categories</option>
            {cats.data?.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            className="form-select filter-select"
            value={supplierId}
            onChange={(e) => {
              setSupplierId(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All suppliers</option>
            {suppliers.data?.map((s) => (
              <option key={s.id} value={s.id}>{s.companyName}</option>
            ))}
          </select>
          <select
            className="form-select filter-select"
            value={stockStatus}
            onChange={(e) => {
              setStockStatus(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All stock statuses</option>
            <option value="IN_STOCK">In stock</option>
            <option value="LOW_STOCK">Low stock</option>
            <option value="OUT_OF_STOCK">Out of stock</option>
          </select>
        </div>

        {state.loading ? (
          <LoadingBox />
        ) : state.error ? (
          <ErrorBox message={state.error} onRetry={state.reload} />
        ) : (
          <>
            <div className="erp-table-wrapper">
              <table className="table erp-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Category</th>
                    <th>Purchase</th>
                    <th>Selling</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(state.data?.content || []).map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <ProductThumb src={row.imageUrl} alt={row.name} />
                          <div>
                            <strong>{row.name}</strong>
                            <small className="d-block text-secondary">{row.supplierCompanyName}</small>
                          </div>
                        </div>
                      </td>
                      <td className="mono">{row.sku}</td>
                      <td>{row.categoryName}</td>
                      <td className="tabular-nums">{formatCurrency(row.purchasePrice)}</td>
                      <td className="tabular-nums fw-semibold">{formatCurrency(row.sellingPrice)}</td>
                      <td className="tabular-nums">{row.quantity}</td>
                      <td><StockBadge status={row.stockStatus} /></td>
                      <td className="text-end">
                        <button className="icon-btn me-1" title="View details" onClick={() => setDetailProduct(row)}>
                          <FiEye />
                        </button>
                        <button
                          className="icon-btn me-1"
                          title="Edit"
                          onClick={() => {
                            setEditing(row);
                            setForm({
                              name: row.name,
                              sku: row.sku,
                              barcode: row.barcode || '',
                              categoryId: row.categoryId,
                              supplierId: row.supplierId,
                              purchasePrice: row.purchasePrice,
                              sellingPrice: row.sellingPrice,
                              quantity: row.quantity,
                              minStockLevel: row.minStockLevel,
                              description: row.description || '',
                              imageUrl: row.imageUrl || '',
                              active: row.active
                            });
                            setOpen(true);
                          }}
                        >
                          <FiEdit2 />
                        </button>
                        <button className="icon-btn danger" title="Delete" onClick={() => setConfirmTarget(row)}>
                          <FiTrash2 />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(state.data?.content?.length) && <EmptyState />}
            </div>
            <PaginationBar
              page={state.data?.page}
              totalPages={state.data?.totalPages}
              totalElements={state.data?.totalElements}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal open={open} title={editing ? 'Edit product' : 'Add product'} onClose={() => setOpen(false)} size="modal-wide">
        <form onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Product name</label>
              <input className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label">SKU</label>
              <input className="form-control" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label">Barcode</label>
              <input className="form-control" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label">Category</label>
              <select className="form-select" required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Select category</option>
                {cats.data?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Supplier</label>
              <select className="form-select" required value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
                <option value="">Select supplier</option>
                {suppliers.data?.map((x) => <option key={x.id} value={x.id}>{x.companyName}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Purchase price</label>
              <input type="number" step="0.01" min="0" className="form-control" required value={form.purchasePrice} onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label">Selling price</label>
              <input type="number" step="0.01" min="0" className="form-control" required value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label">Quantity</label>
              <input type="number" min="0" className="form-control" required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label">Minimum stock</label>
              <input type="number" min="0" className="form-control" required value={form.minStockLevel} onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="col-md-9">
              <label className="form-label">Image URL</label>
              <input className="form-control" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
            </div>
            <div className="col-md-3 d-flex align-items-end">
              <div className="form-check mb-2">
                <input className="form-check-input" type="checkbox" id="prodActive" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
                <label className="form-check-label" htmlFor="prodActive">Active product</label>
              </div>
            </div>
          </div>
          <div className="text-end mt-4">
            <button type="button" className="btn btn-light me-2" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary">Save product</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detailProduct)} title="Product details" onClose={() => setDetailProduct(null)}>
        {detailProduct && (
          <div>
            <div className="d-flex align-items-center gap-3 mb-3">
              <ProductThumb src={detailProduct.imageUrl} alt={detailProduct.name} />
              <div>
                <h5 className="mb-1">{detailProduct.name}</h5>
                <div className="mono small">{detailProduct.sku} {detailProduct.barcode ? `· ${detailProduct.barcode}` : ''}</div>
              </div>
            </div>
            <div className="row g-2 small mb-3">
              <div className="col-6"><strong>Category:</strong> {detailProduct.categoryName}</div>
              <div className="col-6"><strong>Supplier:</strong> {detailProduct.supplierCompanyName}</div>
              <div className="col-6"><strong>Purchase price:</strong> {formatCurrency(detailProduct.purchasePrice)}</div>
              <div className="col-6"><strong>Selling price:</strong> {formatCurrency(detailProduct.sellingPrice)}</div>
              <div className="col-6"><strong>Stock:</strong> {detailProduct.quantity} (Min: {detailProduct.minStockLevel})</div>
              <div className="col-6"><strong>Status:</strong> <StockBadge status={detailProduct.stockStatus} /></div>
              <div className="col-12"><strong>Created:</strong> {formatDateTime(detailProduct.createdAt)}</div>
            </div>
            {detailProduct.description && (
              <div className="p-2 rounded border border-secondary border-opacity-25 small text-secondary">
                {detailProduct.description}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Delete product"
        message={`Are you sure you want to delete "${confirmTarget?.name}" (${confirmTarget?.sku})?`}
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
