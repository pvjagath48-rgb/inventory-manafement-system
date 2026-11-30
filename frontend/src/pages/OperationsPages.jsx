import React, { useEffect, useState } from 'react';
import {
  FiAlertTriangle,
  FiArchive,
  FiBox,
  FiDollarSign,
  FiDownload,
  FiEye,
  FiPieChart,
  FiPlus,
  FiPrinter,
  FiRefreshCw,
  FiShoppingCart,
  FiTag,
  FiTrash2,
  FiX
} from 'react-icons/fi';
import { Bar } from 'react-chartjs-2';
import { useToast } from '../context/ToastContext';
import {
  categoryApi,
  customerApi,
  inventoryApi,
  productApi,
  purchaseApi,
  reportApi,
  saleApi,
  supplierApi
} from '../services/inventoryApi';
import { exportToCsv, formatCurrency, formatDateTime } from '../utils/formatters';
import {
  EmptyState,
  ErrorBox,
  LoadingBox,
  Modal,
  PageHeader,
  PaginationBar,
  SearchInput,
  StatCard,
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

export function PurchasesPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [supplierId, setSupplierId] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ productId: '', quantity: 1, unitPrice: '' }]);

  const state = useApi(
    () =>
      purchaseApi.list({
        search: search || undefined,
        supplierId: supplierFilter || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        size: 10
      }),
    [search, supplierFilter, startDate, endDate, page]
  );
  const suppliers = useApi(() => supplierApi.all());
  const products = useApi(() => productApi.list({ size: 200 }));

  const total = items.reduce((sum, x) => sum + Number(x.quantity || 0) * Number(x.unitPrice || 0), 0);

  const selectProduct = (idx, id) => {
    const product = products.data?.content?.find((p) => String(p.id) === String(id));
    setItems(
      items.map((item, i) =>
        i === idx ? { ...item, productId: id, unitPrice: product ? product.purchasePrice : '' } : item
      )
    );
  };

  const updateItem = (idx, key, value) => {
    setItems(items.map((item, i) => (i === idx ? { ...item, [key]: value } : item)));
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      await purchaseApi.create({
        supplierId: Number(supplierId),
        notes,
        items: items.map((x) => ({
          productId: Number(x.productId),
          quantity: Number(x.quantity),
          unitPrice: Number(x.unitPrice)
        }))
      });
      showToast('Purchase saved and product stock increased.', 'success');
      setOpen(false);
      setSupplierId('');
      setNotes('');
      setItems([{ productId: '', quantity: 1, unitPrice: '' }]);
      state.reload();
      products.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  const viewPurchase = async (id) => {
    try {
      setDetail(await purchaseApi.get(id));
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  return (
    <>
      <PageHeader
        title="Purchases"
        subtitle="Receive stock from suppliers and update inventory automatically"
        actions={
          <button className="btn btn-primary" onClick={() => setOpen(true)}>
            <FiPlus className="me-2" />New purchase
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
            placeholder="Search purchase # or supplier..."
          />
          <select
            className="form-select filter-select"
            value={supplierFilter}
            onChange={(e) => {
              setSupplierFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All suppliers</option>
            {suppliers.data?.map((s) => (
              <option key={s.id} value={s.id}>{s.companyName}</option>
            ))}
          </select>
          <input
            type="date"
            className="form-control filter-select"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(0);
            }}
            title="Start date"
          />
          <input
            type="date"
            className="form-control filter-select"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(0);
            }}
            title="End date"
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
                    <th>Purchase #</th>
                    <th>Supplier</th>
                    <th>Date</th>
                    <th>Recorded By</th>
                    <th>Total Amount</th>
                    <th>Status</th>
                    <th className="text-end">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {(state.data?.content || []).map((row) => (
                    <tr key={row.id}>
                      <td className="mono">{row.purchaseNumber}</td>
                      <td>
                        <strong>{row.supplierCompanyName}</strong>
                        <small className="d-block text-secondary">{row.supplierName}</small>
                      </td>
                      <td>{formatDateTime(row.purchaseDate)}</td>
                      <td>{row.createdByUsername}</td>
                      <td className="fw-semibold tabular-nums">{formatCurrency(row.totalAmount)}</td>
                      <td><span className="badge bg-success">{row.status}</span></td>
                      <td className="text-end">
                        <button className="icon-btn" title="View purchase items" onClick={() => viewPurchase(row.id)}>
                          <FiEye />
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

      <Modal open={open} title="Create purchase" onClose={() => setOpen(false)} size="modal-wide">
        <form onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label">Supplier</label>
              <select className="form-select" required value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                <option value="">Select supplier</option>
                {suppliers.data?.map((x) => (
                  <option key={x.id} value={x.id}>{x.companyName} ({x.supplierName})</option>
                ))}
              </select>
            </div>
            <div className="col-md-4 d-flex align-items-end">
              <div className="purchase-total">
                <small>Total Purchase Cost</small>
                <strong>{formatCurrency(total)}</strong>
              </div>
            </div>
          </div>

          <h6 className="mt-4">Purchase Items</h6>
          {items.map((item, i) => (
            <div className="row g-2 mb-2" key={i}>
              <div className="col-md-6">
                <select className="form-select" required value={item.productId} onChange={(e) => selectProduct(i, e.target.value)}>
                  <option value="">Select product</option>
                  {products.data?.content?.map((x) => (
                    <option key={x.id} value={x.id}>{x.name} ({x.sku}) — Stock: {x.quantity}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <input
                  type="number"
                  min="1"
                  className="form-control"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => updateItem(i, 'quantity', e.target.value)}
                  required
                />
              </div>
              <div className="col-md-3">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control"
                  placeholder="Unit price"
                  value={item.unitPrice}
                  onChange={(e) => updateItem(i, 'unitPrice', e.target.value)}
                  required
                />
              </div>
              <div className="col-md-1">
                <button
                  type="button"
                  className="btn btn-light w-100"
                  disabled={items.length === 1}
                  onClick={() => setItems(items.filter((_, n) => n !== i))}
                >
                  <FiTrash2 />
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-sm btn-outline-primary mb-3"
            onClick={() => setItems([...items, { productId: '', quantity: 1, unitPrice: '' }])}
          >
            <FiPlus className="me-1" />Add item
          </button>

          <label className="form-label">Notes</label>
          <textarea className="form-control mb-4" rows="2" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <div className="text-end">
            <button type="button" className="btn btn-light me-2" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary">Save purchase</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(detail)} title={`Purchase ${detail?.purchaseNumber || ''}`} onClose={() => setDetail(null)} size="modal-wide">
        {detail && (
          <div>
            <div className="row g-2 mb-3 small">
              <div className="col-md-6"><strong>Supplier:</strong> {detail.supplierCompanyName} ({detail.supplierName})</div>
              <div className="col-md-6"><strong>Date:</strong> {formatDateTime(detail.purchaseDate)}</div>
              <div className="col-md-6"><strong>Recorded By:</strong> {detail.createdByUsername}</div>
              <div className="col-md-6"><strong>Notes:</strong> {detail.notes || '-'}</div>
            </div>
            <div className="erp-table-wrapper">
              <table className="table erp-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th className="text-end">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.items?.map((item) => (
                    <tr key={item.id}>
                      <td>{item.productName}</td>
                      <td className="mono">{item.sku}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.unitPrice)}</td>
                      <td className="text-end fw-semibold">{formatCurrency(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-end mt-3 fs-5 fw-bold text-primary">
              Total: {formatCurrency(detail.totalAmount)}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

export function SalesPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [invoice, setInvoice] = useState(null);
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState(0);
  const [tax, setTax] = useState(18);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ productId: '', quantity: 1, unitPrice: '' }]);

  const state = useApi(
    () =>
      saleApi.list({
        search: search || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        size: 10
      }),
    [search, startDate, endDate, page]
  );
  const customers = useApi(() => customerApi.all());
  const products = useApi(() => productApi.list({ activeOnly: true, size: 200 }));

  const productById = (id) => products.data?.content?.find((p) => String(p.id) === String(id));

  const subtotal = items.reduce((sum, x) => sum + Number(x.quantity || 0) * Number(x.unitPrice || 0), 0);
  const discountAmount = (subtotal * Number(discount || 0)) / 100;
  const taxAmount = ((subtotal - discountAmount) * Number(tax || 0)) / 100;
  const grandTotal = subtotal - discountAmount + taxAmount;

  const updateItem = (idx, key, value) => {
    setItems(items.map((item, i) => (i === idx ? { ...item, [key]: value } : item)));
  };

  const selectProduct = (idx, id) => {
    const p = productById(id);
    setItems(
      items.map((item, i) =>
        i === idx ? { ...item, productId: id, unitPrice: p?.sellingPrice ?? '' } : item
      )
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    for (const item of items) {
      const prod = productById(item.productId);
      if (prod && Number(item.quantity) > prod.quantity) {
        showToast(`Insufficient stock for "${prod.name}". Available: ${prod.quantity}`, 'warning');
        return;
      }
    }
    try {
      const created = await saleApi.create({
        customerId: Number(customerId),
        discountPercent: Number(discount || 0),
        taxPercent: Number(tax || 0),
        paymentMethod,
        notes,
        items: items.map((x) => ({
          productId: Number(x.productId),
          quantity: Number(x.quantity),
          unitPrice: Number(x.unitPrice)
        }))
      });
      showToast('Sale saved and invoice generated.', 'success');
      setOpen(false);
      setInvoice(created);
      setCustomerId('');
      setDiscount(0);
      setTax(18);
      setNotes('');
      setItems([{ productId: '', quantity: 1, unitPrice: '' }]);
      state.reload();
      products.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  const openInvoice = async (saleId) => {
    try {
      setInvoice(await saleApi.get(saleId));
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  return (
    <>
      <PageHeader
        title="Sales & Billing"
        subtitle="Generate invoices and automatically deduct product stock"
        actions={
          <button className="btn btn-primary" onClick={() => setOpen(true)}>
            <FiPlus className="me-2" />New sale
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
            placeholder="Search invoice # or customer..."
          />
          <input
            type="date"
            className="form-control filter-select"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(0);
            }}
          />
          <input
            type="date"
            className="form-control filter-select"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(0);
            }}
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
                    <th>Invoice #</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Subtotal</th>
                    <th>Grand Total</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th className="text-end">Invoice</th>
                  </tr>
                </thead>
                <tbody>
                  {(state.data?.content || []).map((row) => (
                    <tr key={row.id}>
                      <td className="mono">{row.invoiceNumber}</td>
                      <td>
                        <strong>{row.customerName}</strong>
                        <small className="d-block text-secondary">{row.customerPhone}</small>
                      </td>
                      <td>{formatDateTime(row.saleDate)}</td>
                      <td className="tabular-nums">{formatCurrency(row.subtotal)}</td>
                      <td className="fw-semibold tabular-nums">{formatCurrency(row.grandTotal)}</td>
                      <td>{row.paymentMethod}</td>
                      <td><span className="badge bg-success">{row.status}</span></td>
                      <td className="text-end">
                        <button className="icon-btn" title="View & print invoice" onClick={() => openInvoice(row.id)}>
                          <FiPrinter />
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

      <Modal open={open} title="Create Sale / Billing Invoice" onClose={() => setOpen(false)} size="modal-wide">
        <form onSubmit={submit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Customer</label>
              <select className="form-select" required value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">Select customer</option>
                {customers.data?.map((x) => (
                  <option key={x.id} value={x.id}>{x.name} ({x.phone})</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label">Discount %</label>
              <input type="number" min="0" max="100" step="0.01" className="form-control" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            </div>
            <div className="col-md-3">
              <label className="form-label">Tax %</label>
              <input type="number" min="0" max="100" step="0.01" className="form-control" value={tax} onChange={(e) => setTax(e.target.value)} />
            </div>
          </div>

          <h6 className="mt-4">Cart Items</h6>
          {items.map((item, i) => {
            const prod = productById(item.productId);
            const overStock = prod && Number(item.quantity) > prod.quantity;
            return (
              <div className="mb-2" key={i}>
                <div className="row g-2">
                  <div className="col-md-6">
                    <select className="form-select" required value={item.productId} onChange={(e) => selectProduct(i, e.target.value)}>
                      <option value="">Select product</option>
                      {products.data?.content?.map((x) => (
                        <option key={x.id} value={x.id} disabled={x.quantity === 0}>
                          {x.name} — {x.quantity} available ({formatCurrency(x.sellingPrice)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-2">
                    <input
                      type="number"
                      min="1"
                      max={prod?.quantity || undefined}
                      className="form-control"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => updateItem(i, 'quantity', e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-3">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="form-control"
                      placeholder="Unit price"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(i, 'unitPrice', e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-md-1">
                    <button
                      type="button"
                      className="btn btn-light w-100"
                      disabled={items.length === 1}
                      onClick={() => setItems(items.filter((_, n) => n !== i))}
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
                {overStock && (
                  <small className="text-danger">Requested {item.quantity} exceeds available stock ({prod.quantity}).</small>
                )}
              </div>
            );
          })}

          <button
            type="button"
            className="btn btn-sm btn-outline-primary mb-3"
            onClick={() => setItems([...items, { productId: '', quantity: 1, unitPrice: '' }])}
          >
            <FiPlus className="me-1" />Add item
          </button>

          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Payment method</label>
              <select className="form-select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="CASH">CASH</option>
                <option value="CARD">CARD</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">BANK_TRANSFER</option>
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Notes</label>
              <input className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
          </div>

          <div className="sale-summary">
            <div><span>Subtotal</span><strong>{formatCurrency(subtotal)}</strong></div>
            <div><span>Discount ({discount || 0}%)</span><strong>- {formatCurrency(discountAmount)}</strong></div>
            <div><span>Tax ({tax || 0}%)</span><strong>{formatCurrency(taxAmount)}</strong></div>
            <div className="grand"><span>Grand total</span><strong>{formatCurrency(grandTotal)}</strong></div>
          </div>

          <div className="text-end">
            <button type="button" className="btn btn-light me-2" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-primary">Save &amp; Generate Invoice</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(invoice)} title="Sales Invoice" onClose={() => setInvoice(null)} size="modal-wide">
        {invoice && (
          <>
            <div id="invoice-content" className="invoice">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <h3>StockPulse ERP</h3>
                  <p className="mb-0 text-secondary">Commercial Inventory &amp; Billing Invoice</p>
                </div>
                <div className="text-end">
                  <strong className="mono fs-5">{invoice.invoiceNumber}</strong>
                  <div className="small text-secondary">{formatDateTime(invoice.saleDate)}</div>
                  <div className="small">Payment: {invoice.paymentMethod}</div>
                </div>
              </div>
              <hr />
              <div className="row mb-3">
                <div className="col-sm-6">
                  <strong>Bill To</strong>
                  <div>{invoice.customerName}</div>
                  {invoice.customerPhone && <div className="small text-secondary">{invoice.customerPhone}</div>}
                  {invoice.customerEmail && <div className="small text-secondary">{invoice.customerEmail}</div>}
                  {invoice.customerAddress && <div className="small text-secondary">{invoice.customerAddress}</div>}
                </div>
                <div className="col-sm-6 text-sm-end">
                  <strong>Billed By</strong>
                  <div>{invoice.createdByUsername}</div>
                  <span className="badge bg-success mt-1">{invoice.status}</span>
                </div>
              </div>

              <table className="table mt-3">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>SKU</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th className="text-end">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items?.map((x) => (
                    <tr key={x.id}>
                      <td>{x.productName}</td>
                      <td className="mono">{x.sku}</td>
                      <td>{x.quantity}</td>
                      <td>{formatCurrency(x.unitPrice)}</td>
                      <td className="text-end">{formatCurrency(x.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="invoice-total mt-3">
                <div><span>Subtotal</span><strong>{formatCurrency(invoice.subtotal)}</strong></div>
                <div><span>Discount ({invoice.discountPercent}%)</span><strong>- {formatCurrency(invoice.discountAmount)}</strong></div>
                <div><span>Tax ({invoice.taxPercent}%)</span><strong>{formatCurrency(invoice.taxAmount)}</strong></div>
                <div className="grand"><span>Grand Total</span><strong>{formatCurrency(invoice.grandTotal)}</strong></div>
              </div>
            </div>
            <div className="text-end mt-4 no-print">
              <button type="button" className="btn btn-light me-2" onClick={() => setInvoice(null)}>Close</button>
              <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                <FiPrinter className="me-2" />Print Invoice
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

export function InventoryPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [page, setPage] = useState(0);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjust, setAdjust] = useState({ productId: '', quantityChange: '', reason: '' });

  const state = useApi(
    () =>
      inventoryApi.list({
        search: search || undefined,
        categoryId: categoryId || undefined,
        stockStatus: stockStatus || undefined,
        page,
        size: 10
      }),
    [search, categoryId, stockStatus, page]
  );
  const summary = useApi(inventoryApi.summary);
  const cats = useApi(() => categoryApi.all());
  const products = useApi(() => productApi.list({ size: 200 }));

  const submitAdjustment = async (e) => {
    e.preventDefault();
    try {
      await inventoryApi.adjust({
        productId: Number(adjust.productId),
        quantityChange: Number(adjust.quantityChange),
        reason: adjust.reason
      });
      showToast('Stock adjusted and movement logged.', 'success');
      setAdjustOpen(false);
      setAdjust({ productId: '', quantityChange: '', reason: '' });
      state.reload();
      summary.reload();
      products.reload();
    } catch (err) {
      showToast(err.friendlyMessage, 'error');
    }
  };

  return (
    <>
      <PageHeader
        title="Inventory Valuation & Stock"
        subtitle="Monitor real-time stock quantities, alerts, and manual adjustments"
        actions={
          <button className="btn btn-primary" onClick={() => setAdjustOpen(true)}>
            <FiRefreshCw className="me-2" />Adjust stock
          </button>
        }
      />

      {summary.loading ? (
        <LoadingBox text="Loading inventory summary..." />
      ) : (
        <div className="row g-3 mb-4">
          <div className="col-sm-6 col-xl-3"><StatCard label="Total Units" value={summary.data?.totalUnitsInStock || 0} icon={FiBox} /></div>
          <div className="col-sm-6 col-xl-3"><StatCard label="Low Stock" value={summary.data?.lowStockCount || 0} icon={FiAlertTriangle} color="warning" /></div>
          <div className="col-sm-6 col-xl-3"><StatCard label="Out of Stock" value={summary.data?.outOfStockCount || 0} icon={FiX} color="danger" /></div>
          <div className="col-sm-6 col-xl-3">
            <StatCard
              label="Cost Valuation"
              value={formatCurrency(summary.data?.totalCostValuation)}
              icon={FiDollarSign}
              color="success"
              note={`Retail: ${formatCurrency(summary.data?.totalRetailValuation)}`}
            />
          </div>
        </div>
      )}

      <div className="erp-card p-3">
        <div className="toolbar">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(0);
            }}
            placeholder="Search product or SKU..."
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
            {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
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
                    <th>Quantity</th>
                    <th>Min Level</th>
                    <th>Cost Value</th>
                    <th>Retail Value</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(state.data?.content || []).map((row) => (
                    <tr key={row.productId}>
                      <td><strong>{row.productName}</strong></td>
                      <td className="mono">{row.sku}</td>
                      <td>{row.categoryName}</td>
                      <td className="tabular-nums fw-semibold">{row.quantity}</td>
                      <td className="tabular-nums">{row.minStockLevel}</td>
                      <td className="tabular-nums">{formatCurrency(row.costValuation)}</td>
                      <td className="tabular-nums">{formatCurrency(row.retailValuation)}</td>
                      <td><StockBadge status={row.stockStatus} /></td>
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

      <Modal open={adjustOpen} title="Adjust product stock" onClose={() => setAdjustOpen(false)}>
        <form onSubmit={submitAdjustment}>
          <label className="form-label">Product</label>
          <select
            className="form-select mb-3"
            required
            value={adjust.productId}
            onChange={(e) => setAdjust({ ...adjust, productId: e.target.value })}
          >
            <option value="">Select product</option>
            {products.data?.content?.map((x) => (
              <option key={x.id} value={x.id}>{x.name} (Current: {x.quantity})</option>
            ))}
          </select>
          <label className="form-label">Quantity change (e.g., +10 or -3)</label>
          <input
            type="number"
            className="form-control mb-3"
            placeholder="Positive to add, negative to deduct"
            required
            value={adjust.quantityChange}
            onChange={(e) => setAdjust({ ...adjust, quantityChange: e.target.value })}
          />
          <label className="form-label">Reason</label>
          <textarea
            className="form-control mb-4"
            rows="3"
            required
            placeholder="Damaged goods write-off, cycle count correction, etc."
            value={adjust.reason}
            onChange={(e) => setAdjust({ ...adjust, reason: e.target.value })}
          />
          <div className="text-end">
            <button type="button" className="btn btn-light me-2" onClick={() => setAdjustOpen(false)}>Cancel</button>
            <button className="btn btn-primary">Apply adjustment</button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function MovementsPage() {
  const [productId, setProductId] = useState('');
  const [movementType, setMovementType] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(0);

  const products = useApi(() => productApi.list({ size: 200 }));
  const state = useApi(
    () =>
      inventoryApi.movements({
        productId: productId || undefined,
        movementType: movementType || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        size: 15
      }),
    [productId, movementType, startDate, endDate, page]
  );

  return (
    <>
      <PageHeader title="Stock Movements" subtitle="Immutable audit trail for purchases, sales, and adjustments" />
      <div className="erp-card p-3">
        <div className="toolbar">
          <select
            className="form-select filter-select"
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All products</option>
            {products.data?.content?.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
            ))}
          </select>
          <select
            className="form-select filter-select"
            value={movementType}
            onChange={(e) => {
              setMovementType(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All movement types</option>
            <option value="PURCHASE_IN">PURCHASE_IN</option>
            <option value="SALE_OUT">SALE_OUT</option>
            <option value="ADJUSTMENT_IN">ADJUSTMENT_IN</option>
            <option value="ADJUSTMENT_OUT">ADJUSTMENT_OUT</option>
          </select>
          <input
            type="date"
            className="form-control filter-select"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(0);
            }}
          />
          <input
            type="date"
            className="form-control filter-select"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(0);
            }}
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
                    <th>Product</th>
                    <th>Type</th>
                    <th>Change</th>
                    <th>Previous</th>
                    <th>New</th>
                    <th>Reference</th>
                    <th>Reason</th>
                    <th>By</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {(state.data?.content || []).map((row) => (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.productName}</strong>
                        <small className="d-block mono text-secondary">{row.sku}</small>
                      </td>
                      <td><span className="badge bg-secondary">{row.movementType}</span></td>
                      <td className={row.quantityChange > 0 ? 'text-success fw-bold tabular-nums' : 'text-danger fw-bold tabular-nums'}>
                        {row.quantityChange > 0 ? `+${row.quantityChange}` : row.quantityChange}
                      </td>
                      <td className="tabular-nums">{row.previousStock}</td>
                      <td className="tabular-nums">{row.newStock}</td>
                      <td className="mono">{row.referenceType || '-'} {row.referenceId ? `#${row.referenceId}` : ''}</td>
                      <td>{row.reason || '-'}</td>
                      <td>{row.performedByUsername || '-'}</td>
                      <td>{formatDateTime(row.createdAt)}</td>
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
    </>
  );
}

export function ReportsPage() {
  const [tab, setTab] = useState('SALES');
  const [period, setPeriod] = useState('MONTHLY');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [invFilter, setInvFilter] = useState('ALL');

  const sales = useApi(
    () => reportApi.sales({ period, startDate: startDate || undefined, endDate: endDate || undefined }),
    [period, startDate, endDate]
  );
  const purchases = useApi(
    () => reportApi.purchases({ startDate: startDate || undefined, endDate: endDate || undefined }),
    [startDate, endDate]
  );
  const inventory = useApi(() => reportApi.inventory({ filter: invFilter }), [invFilter]);
  const revenue = useApi(
    () => reportApi.revenue({ startDate: startDate || undefined, endDate: endDate || undefined }),
    [startDate, endDate]
  );
  const suppliers = useApi(reportApi.suppliers);
  const customers = useApi(reportApi.customers);

  const handleExport = () => {
    if (tab === 'SALES') {
      const rows = (sales.data?.sales || []).map((r) => [r.invoiceNumber, r.customerName, r.saleDate, r.subtotal, r.discountAmount, r.taxAmount, r.grandTotal]);
      exportToCsv('sales-report.csv', ['Invoice', 'Customer', 'Date', 'Subtotal', 'Discount', 'Tax', 'Grand Total'], rows);
    } else if (tab === 'PURCHASES') {
      const rows = (purchases.data?.purchases || []).map((r) => [r.purchaseNumber, r.supplierCompanyName, r.purchaseDate, r.totalAmount, r.status]);
      exportToCsv('purchase-report.csv', ['Purchase #', 'Supplier', 'Date', 'Total', 'Status'], rows);
    } else if (tab === 'INVENTORY') {
      const rows = (inventory.data?.items || []).map((r) => [r.sku, r.productName, r.categoryName, r.quantity, r.minStockLevel, r.costValuation, r.retailValuation, r.stockStatus]);
      exportToCsv('inventory-report.csv', ['SKU', 'Product', 'Category', 'Quantity', 'Min Stock', 'Cost Value', 'Retail Value', 'Status'], rows);
    } else if (tab === 'REVENUE') {
      const rows = (revenue.data?.breakdown || []).map((r) => [r.periodLabel, r.salesRevenue, r.purchaseCost, r.netCashflow, r.salesOrders, r.purchaseOrders]);
      exportToCsv('revenue-report.csv', ['Period', 'Sales Revenue', 'Purchase Cost', 'Net Cashflow', 'Sales Orders', 'Purchase Orders'], rows);
    } else if (tab === 'SUPPLIERS') {
      const rows = (suppliers.data || []).map((r) => [r.companyName, r.supplierName, r.email, r.phone, r.productCount, r.purchaseOrders, r.totalPurchasedAmount]);
      exportToCsv('supplier-report.csv', ['Company', 'Contact', 'Email', 'Phone', 'Products', 'Orders', 'Total Purchased'], rows);
    } else if (tab === 'CUSTOMERS') {
      const rows = (customers.data || []).map((r) => [r.name, r.email || '', r.phone, r.totalOrders, r.totalSpent]);
      exportToCsv('customer-report.csv', ['Customer', 'Email', 'Phone', 'Orders', 'Total Spent'], rows);
    }
  };

  const revenueChartData = {
    labels: (revenue.data?.breakdown || []).map((p) => p.periodLabel),
    datasets: [
      {
        label: 'Sales Revenue',
        data: (revenue.data?.breakdown || []).map((p) => p.salesRevenue),
        backgroundColor: 'rgba(0, 231, 128, 0.7)'
      },
      {
        label: 'Purchase Cost',
        data: (revenue.data?.breakdown || []).map((p) => p.purchaseCost),
        backgroundColor: 'rgba(99, 230, 190, 0.35)'
      }
    ]
  };

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Generate, filter, print, and export business reports"
        actions={
          <>
            <button className="btn btn-outline-secondary no-print" onClick={() => window.print()}>
              <FiPrinter className="me-2" />Print
            </button>
            <button className="btn btn-primary no-print" onClick={handleExport}>
              <FiDownload className="me-2" />Export CSV
            </button>
          </>
        }
      />

      <div className="report-tabs mb-3 no-print">
        {[
          ['SALES', 'Sales Report'],
          ['PURCHASES', 'Purchase Report'],
          ['INVENTORY', 'Inventory & Low Stock'],
          ['REVENUE', 'Revenue Report'],
          ['SUPPLIERS', 'Supplier Report'],
          ['CUSTOMERS', 'Customer Report']
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`report-tab-btn ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {(tab === 'SALES' || tab === 'PURCHASES' || tab === 'REVENUE') && (
        <div className="erp-card p-3 mb-3 no-print">
          <div className="report-toolbar">
            {tab === 'SALES' && (
              <div>
                <label className="form-label">Period</label>
                <select className="form-select" value={period} onChange={(e) => setPeriod(e.target.value)}>
                  <option value="DAILY">Daily</option>
                  <option value="WEEKLY">Weekly</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="ANNUAL">Annual</option>
                </select>
              </div>
            )}
            <div>
              <label className="form-label">Start date</label>
              <input type="date" className="form-control" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div>
              <label className="form-label">End date</label>
              <input type="date" className="form-control" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <button
              className="btn btn-outline-secondary"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
            >
              Reset Dates
            </button>
          </div>
        </div>
      )}

      {tab === 'SALES' && (
        sales.loading ? <LoadingBox /> : sales.error ? <ErrorBox message={sales.error} onRetry={sales.reload} /> : (
          <>
            <div className="row g-3 mb-3">
              <div className="col-md-3"><StatCard label="Orders" value={sales.data?.totalOrders || 0} icon={FiShoppingCart} /></div>
              <div className="col-md-3"><StatCard label="Revenue" value={formatCurrency(sales.data?.totalRevenue)} icon={FiDollarSign} color="success" /></div>
              <div className="col-md-3"><StatCard label="Discounts" value={formatCurrency(sales.data?.totalDiscount)} icon={FiTag} color="warning" /></div>
              <div className="col-md-3"><StatCard label="Tax Collected" value={formatCurrency(sales.data?.totalTax)} icon={FiPieChart} color="info" /></div>
            </div>
            <div className="erp-card p-3">
              <h5 className="mb-3">Sales ({sales.data?.period})</h5>
              <div className="erp-table-wrapper">
                <table className="table erp-table">
                  <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Subtotal</th><th>Tax</th><th>Grand Total</th></tr></thead>
                  <tbody>
                    {(sales.data?.sales || []).map((row) => (
                      <tr key={row.id}>
                        <td className="mono">{row.invoiceNumber}</td>
                        <td>{row.customerName}</td>
                        <td>{formatDateTime(row.saleDate)}</td>
                        <td>{formatCurrency(row.subtotal)}</td>
                        <td>{formatCurrency(row.taxAmount)}</td>
                        <td className="fw-semibold">{formatCurrency(row.grandTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!(sales.data?.sales?.length) && <EmptyState />}
              </div>
            </div>
          </>
        )
      )}

      {tab === 'PURCHASES' && (
        purchases.loading ? <LoadingBox /> : purchases.error ? <ErrorBox message={purchases.error} onRetry={purchases.reload} /> : (
          <>
            <div className="row g-3 mb-3">
              <div className="col-md-6"><StatCard label="Purchase Orders" value={purchases.data?.totalOrders || 0} icon={FiShoppingCart} /></div>
              <div className="col-md-6"><StatCard label="Total Spend" value={formatCurrency(purchases.data?.totalSpent)} icon={FiDollarSign} color="info" /></div>
            </div>
            <div className="erp-card p-3">
              <div className="erp-table-wrapper">
                <table className="table erp-table">
                  <thead><tr><th>Purchase #</th><th>Supplier</th><th>Date</th><th>Total Amount</th><th>Status</th></tr></thead>
                  <tbody>
                    {(purchases.data?.purchases || []).map((row) => (
                      <tr key={row.id}>
                        <td className="mono">{row.purchaseNumber}</td>
                        <td>{row.supplierCompanyName}</td>
                        <td>{formatDateTime(row.purchaseDate)}</td>
                        <td className="fw-semibold">{formatCurrency(row.totalAmount)}</td>
                        <td><span className="badge bg-success">{row.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!(purchases.data?.purchases?.length) && <EmptyState />}
              </div>
            </div>
          </>
        )
      )}

      {tab === 'INVENTORY' && (
        <div className="erp-card p-3">
          <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <h5 className="mb-0">Inventory &amp; Low Stock Report</h5>
            <select className="form-select filter-select no-print" value={invFilter} onChange={(e) => setInvFilter(e.target.value)}>
              <option value="ALL">All Active Products</option>
              <option value="LOW_STOCK">Low Stock Only</option>
              <option value="OUT_OF_STOCK">Out of Stock Only</option>
            </select>
          </div>
          {inventory.loading ? <LoadingBox /> : (
            <div className="erp-table-wrapper">
              <table className="table erp-table">
                <thead><tr><th>SKU</th><th>Product</th><th>Category</th><th>Qty</th><th>Min</th><th>Cost Value</th><th>Status</th></tr></thead>
                <tbody>
                  {(inventory.data?.items || []).map((row) => (
                    <tr key={row.productId}>
                      <td className="mono">{row.sku}</td>
                      <td>{row.productName}</td>
                      <td>{row.categoryName}</td>
                      <td>{row.quantity}</td>
                      <td>{row.minStockLevel}</td>
                      <td>{formatCurrency(row.costValuation)}</td>
                      <td><StockBadge status={row.stockStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!(inventory.data?.items?.length) && <EmptyState />}
            </div>
          )}
        </div>
      )}

      {tab === 'REVENUE' && (
        revenue.loading ? <LoadingBox /> : revenue.error ? <ErrorBox message={revenue.error} onRetry={revenue.reload} /> : (
          <>
            <div className="row g-3 mb-3">
              <div className="col-md-3"><StatCard label="Total Revenue" value={formatCurrency(revenue.data?.totalRevenue)} icon={FiDollarSign} color="success" /></div>
              <div className="col-md-3"><StatCard label="Purchase Cost" value={formatCurrency(revenue.data?.totalPurchaseCost)} icon={FiShoppingCart} color="warning" /></div>
              <div className="col-md-3"><StatCard label="Net Cashflow" value={formatCurrency(revenue.data?.netCashflow)} icon={FiPieChart} color="info" /></div>
              <div className="col-md-3"><StatCard label="Stock Asset Value" value={formatCurrency(revenue.data?.inventoryAssetValue)} icon={FiArchive} /></div>
            </div>
            <div className="erp-card p-3 mb-3">
              <h5 className="mb-3">Revenue vs Purchase Cost</h5>
              <div className="chart-area">
                <Bar data={revenueChartData} options={{ responsive: true, maintainAspectRatio: false }} />
              </div>
            </div>
          </>
        )
      )}

      {tab === 'SUPPLIERS' && (
        <div className="erp-card p-3">
          <h5 className="mb-3">Supplier Report</h5>
          {suppliers.loading ? <LoadingBox /> : (
            <div className="erp-table-wrapper">
              <table className="table erp-table">
                <thead><tr><th>Company</th><th>Contact</th><th>Email</th><th>Products</th><th>Orders</th><th>Total Purchased</th></tr></thead>
                <tbody>
                  {(suppliers.data || []).map((row) => (
                    <tr key={row.supplierId}>
                      <td><strong>{row.companyName}</strong></td>
                      <td>{row.supplierName}</td>
                      <td>{row.email}</td>
                      <td>{row.productCount}</td>
                      <td>{row.purchaseOrders}</td>
                      <td className="fw-semibold">{formatCurrency(row.totalPurchasedAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'CUSTOMERS' && (
        <div className="erp-card p-3">
          <h5 className="mb-3">Customer Report</h5>
          {customers.loading ? <LoadingBox /> : (
            <div className="erp-table-wrapper">
              <table className="table erp-table">
                <thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Total Orders</th><th>Total Spent</th></tr></thead>
                <tbody>
                  {(customers.data || []).map((row) => (
                    <tr key={row.customerId}>
                      <td><strong>{row.name}</strong></td>
                      <td>{row.email || '-'}</td>
                      <td>{row.phone}</td>
                      <td>{row.totalOrders}</td>
                      <td className="fw-semibold">{formatCurrency(row.totalSpent)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}
