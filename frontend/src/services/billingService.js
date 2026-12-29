import apiClient from './apiClient';

/**
 * Billing Service API — đi qua API Gateway (/api/billing/**)
 * Đối chiếu với các Controller trong backend/billing-service:
 * - InvoiceController (/api/billing/invoices)
 * - PaymentController (/api/billing/payments)
 */
const billingService = {
  // ===== INVOICES =====
  getInvoices: (params) =>
    apiClient.get('/api/billing/invoices', { params }).then((res) => res.data),

  getInvoiceById: (id) =>
    apiClient.get(`/api/billing/invoices/${id}`).then((res) => res.data),

  getInvoicesByPatient: (patientId) =>
    apiClient
      .get(`/api/billing/invoices/patient/${patientId}`)
      .then((res) => res.data),

  createInvoice: (payload) =>
    apiClient.post('/api/billing/invoices', payload).then((res) => res.data),

  addInvoiceDetail: (invoiceId, payload) =>
    apiClient
      .post(`/api/billing/invoices/${invoiceId}/details`, payload)
      .then((res) => res.data),

  cancelInvoice: (invoiceId) =>
    apiClient.put(`/api/billing/invoices/${invoiceId}/cancel`).then((res) => res.data),

  // ===== PAYMENTS =====
  getPayments: (params) =>
    apiClient.get('/api/billing/payments', { params }).then((res) => res.data),

  getPaymentsByInvoice: (invoiceId) =>
    apiClient
      .get(`/api/billing/payments/invoice/${invoiceId}`)
      .then((res) => res.data),

  processPayment: (payload) =>
    apiClient.post('/api/billing/payments', payload).then((res) => res.data),
};

export default billingService;
