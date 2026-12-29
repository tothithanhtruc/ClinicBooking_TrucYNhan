import apiClient from './apiClient';

/**
 * Pharmacy Service API — đi qua API Gateway (/api/pharmacy/**)
 * Đối chiếu với các Controller trong backend/pharmacy-service:
 * - MedicineController (/api/pharmacy/medicines)
 * - InventoryController (/api/pharmacy/inventory)
 * - DispenseController (/api/pharmacy/dispense)
 */
const pharmacyService = {
  // ===== MEDICINES =====
  getMedicines: (params) =>
    apiClient.get('/api/pharmacy/medicines', { params }).then((res) => res.data),

  getMedicineById: (id) =>
    apiClient.get(`/api/pharmacy/medicines/${id}`).then((res) => res.data),

  createMedicine: (payload) =>
    apiClient.post('/api/pharmacy/medicines', payload).then((res) => res.data),

  updateMedicine: (id, payload) =>
    apiClient.put(`/api/pharmacy/medicines/${id}`, payload).then((res) => res.data),

  deactivateMedicine: (id) =>
    apiClient.delete(`/api/pharmacy/medicines/${id}`).then((res) => res.data),

  // ===== INVENTORY =====
  getAllInventories: () =>
    apiClient.get('/api/pharmacy/inventory').then((res) => res.data),

  getLowStockInventories: () =>
    apiClient.get('/api/pharmacy/inventory/low-stock').then((res) => res.data),

  getInventoriesByMedicine: (medicineId) =>
    apiClient
      .get(`/api/pharmacy/inventory/medicine/${medicineId}`)
      .then((res) => res.data),

  importStock: (payload) =>
    apiClient.post('/api/pharmacy/inventory/import', payload).then((res) => res.data),

  updateInventory: (id, payload) =>
    apiClient.put(`/api/pharmacy/inventory/${id}`, payload).then((res) => res.data),

  // ===== DISPENSE (BÁN / CẤP PHÁT THUỐC) =====
  getAllDispenseRecords: () =>
    apiClient.get('/api/pharmacy/dispense').then((res) => res.data),

  getDispenseByPrescription: (prescriptionId) =>
    apiClient
      .get(`/api/pharmacy/dispense/prescription/${prescriptionId}`)
      .then((res) => res.data),

  dispenseManual: (payload) =>
    apiClient.post('/api/pharmacy/dispense', payload).then((res) => res.data),

  dispenseByPrescription: (prescriptionId) =>
    apiClient
      .post(`/api/pharmacy/dispense/prescription/${prescriptionId}`)
      .then((res) => res.data),
};

export default pharmacyService;
