package com.example.pharmacy_service.repository;

import com.example.pharmacy_service.entity.Inventory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface InventoryRepository extends JpaRepository<Inventory, Long> {

    @Override
    @EntityGraph(attributePaths = "medicine")
    List<Inventory> findAll();

    @Override
    @EntityGraph(attributePaths = "medicine")
    Optional<Inventory> findById(Long id);

    @EntityGraph(attributePaths = "medicine")
    List<Inventory> findByMedicineIdOrderByIdAsc(Long medicineId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM Inventory i JOIN FETCH i.medicine WHERE i.medicine.id = :medicineId ORDER BY i.id ASC")
    List<Inventory> findByMedicineIdForUpdate(@Param("medicineId") Long medicineId);

    @EntityGraph(attributePaths = "medicine")
    @Query("""
            SELECT i
            FROM Inventory i
            WHERE i.quantity <= i.minimumQuantity
              AND UPPER(i.medicine.status) = 'ACTIVE'
            ORDER BY i.quantity ASC, i.id ASC
            """)
    List<Inventory> findLowStockInventories();
}
