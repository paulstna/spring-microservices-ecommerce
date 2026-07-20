package com.paulstna.inventory.inventory.service;

import com.paulstna.inventory.common.exception.ResourceNotFoundException;
import com.paulstna.inventory.inventory.constants.MessageConstants;
import com.paulstna.inventory.inventory.dto.InventoryRequestDTO;
import com.paulstna.inventory.inventory.dto.InventoryResponseDTO;
import com.paulstna.inventory.inventory.dto.StockReservationDTO;
import com.paulstna.inventory.inventory.model.Inventory;
import com.paulstna.inventory.inventory.model.StockReservation;
import com.paulstna.inventory.inventory.model.StockStatus;
import com.paulstna.inventory.inventory.repository.InventoryRepository;
import com.paulstna.inventory.inventory.repository.StockReservationRepository;
import com.paulstna.inventory.product.dto.PageResponseDTO;
import com.paulstna.inventory.product.model.Product;
import com.paulstna.inventory.product.repository.ProductRepository;
import com.paulstna.inventory.product.service.IProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InventoryServiceImplTest {

    @Mock
    private InventoryRepository inventoryRepository;

    @Mock
    private IProductService productService;

    @Mock
    private StockReservationRepository reservationRepository;

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private InventoryServiceImpl inventoryService;

    private UUID productId;
    private UUID orderId;
    private Product product;
    private Inventory inventory;

    @BeforeEach
    void setUp() {
        productId = UUID.randomUUID();
        orderId = UUID.randomUUID();

        product = new Product();
        product.setId(productId);
        product.setName("Camiseta Nike");
        product.setPrice(new BigDecimal("29.99"));
        product.setActive(true);

        inventory = new Inventory();
        inventory.setId(UUID.randomUUID());
        inventory.setProductId(productId);
        inventory.setTotalStock(100);
        inventory.setReservedStock(10);
        inventory.setAvailableStock(90);
    }

    private StockReservation buildReservation(StockStatus status) {
        StockReservation reservation = new StockReservation();
        reservation.setId(UUID.randomUUID());
        reservation.setOrderId(orderId);
        reservation.setProductId(productId);
        reservation.setQuantity(10);
        reservation.setStatus(status);
        return reservation;
    }

    @Test
    void getInventoryOverview_lowStock_resolvesProductNamesInBatch() {
        Inventory low = new Inventory();
        low.setId(UUID.randomUUID());
        low.setProductId(productId);
        low.setTotalStock(5);
        low.setReservedStock(0);
        low.setAvailableStock(3);
        when(inventoryRepository.findByAvailableStockLessThanEqual(eq(5), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(low)));
        when(productRepository.findAllById(any())).thenReturn(List.of(product));

        PageResponseDTO<InventoryResponseDTO> result = inventoryService.getInventoryOverview(null, 5, 0, 20);

        assertThat(result.content()).hasSize(1);
        assertThat(result.content().getFirst().getProductName()).isEqualTo("Camiseta Nike");
        assertThat(result.content().getFirst().getAvailableStock()).isEqualTo(3);
        // low-stock branch must query by threshold, never the unfiltered findAll
        verify(inventoryRepository, never()).findAll(any(Pageable.class));
    }

    @Test
    void getInventoryOverview_withQuery_searchesByProductName() {
        when(inventoryRepository.searchByProductName(eq("nike"), eq(5), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(inventory)));
        when(productRepository.findAllById(any())).thenReturn(List.of(product));

        PageResponseDTO<InventoryResponseDTO> result = inventoryService.getInventoryOverview("  nike  ", 5, 0, 20);

        assertThat(result.content()).hasSize(1);
        assertThat(result.content().getFirst().getProductName()).isEqualTo("Camiseta Nike");
        // the query branch must not fall through to the threshold or findAll paths
        verify(inventoryRepository, never()).findByAvailableStockLessThanEqual(anyInt(), any(Pageable.class));
        verify(inventoryRepository, never()).findAll(any(Pageable.class));
    }

    @Test
    void deleteInventory_deletesRecord_whenNothingReserved() {
        inventory.setReservedStock(0);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));

        inventoryService.deleteInventory(productId);

        verify(inventoryRepository).delete(inventory);
    }

    @Test
    void deleteInventory_throwsIllegalState_whenStockIsReserved() {
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory)); // 10 reserved

        assertThatThrownBy(() -> inventoryService.deleteInventory(productId))
                .isInstanceOf(IllegalStateException.class);

        verify(inventoryRepository, never()).delete(any(Inventory.class));
    }

    @Test
    void getStockByProductId_returnsInventoryResponse() {
        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));

        InventoryResponseDTO result = inventoryService.getStockByProductId(productId);

        assertThat(result.getProductId()).isEqualTo(productId);
        assertThat(result.getProductName()).isEqualTo("Camiseta Nike");
        assertThat(result.getTotalStock()).isEqualTo(100);
        assertThat(result.getAvailableStock()).isEqualTo(90);
    }

    @Test
    void getStockByProductId_throwsResourceNotFound_whenProductNotFound() {
        when(productService.getProductByIdOrThrow(productId))
                .thenThrow(new ResourceNotFoundException("Product not found"));

        assertThatThrownBy(() -> inventoryService.getStockByProductId(productId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Product not found");
    }

    @Test
    void getStockByProductId_throwsResourceNotFound_whenInventoryNotFound() {
        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.getStockByProductId(productId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void createInventory_savesAndReturnsInventory() {
        InventoryRequestDTO request = InventoryRequestDTO.builder()
                .productId(productId).quantity(50).build();

        Inventory saved = new Inventory();
        saved.setProductId(productId);
        saved.setTotalStock(50);
        saved.setReservedStock(0);
        saved.setAvailableStock(50);

        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.save(any(Inventory.class))).thenReturn(saved);

        InventoryResponseDTO result = inventoryService.createInventory(request);

        assertThat(result.getTotalStock()).isEqualTo(50);
        assertThat(result.getAvailableStock()).isEqualTo(50);
        verify(inventoryRepository).save(any(Inventory.class));
    }

    @Test
    void addInventoryStock_increasesTotalAndAvailableStock() {
        InventoryRequestDTO request = InventoryRequestDTO.builder()
                .productId(productId).quantity(20).build();

        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));
        when(inventoryRepository.save(any(Inventory.class))).thenAnswer(inv -> inv.getArgument(0));

        InventoryResponseDTO result = inventoryService.addInventoryStock(productId, request);

        assertThat(result.getTotalStock()).isEqualTo(120);     // 100 + 20
        assertThat(result.getAvailableStock()).isEqualTo(110); // 120 - 10 reserved
        verify(inventoryRepository).save(inventory);
    }

    @Test
    void checkStock_returnsAvailable_whenStockIsSufficient() {
        StockReservationDTO request = StockReservationDTO.builder()
                .productId(productId).quantity(5).build();

        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));

        InventoryResponseDTO result = inventoryService.checkStock(request);

        assertThat(result.getStockStatus()).isEqualTo(StockStatus.AVAILABLE);
    }

    @Test
    void checkStock_returnsInsufficient_whenStockIsNotEnough() {
        StockReservationDTO request = StockReservationDTO.builder()
                .productId(productId).quantity(999).build();

        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));

        InventoryResponseDTO result = inventoryService.checkStock(request);

        assertThat(result.getStockStatus()).isEqualTo(StockStatus.INSUFFICIENT);
    }

    // ─── reserveStock ──────────────────────────────────────────────────────────

    @Test
    void reserveStock_reservesCorrectly_whenStockIsSufficient() {
        StockReservationDTO request = StockReservationDTO.builder()
                .productId(productId).orderId(orderId).quantity(10).build();

        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));
        when(reservationRepository.findByOrderIdAndProductId(orderId, productId)).thenReturn(Optional.empty());
        when(inventoryRepository.save(any(Inventory.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reservationRepository.save(any(StockReservation.class))).thenAnswer(inv -> inv.getArgument(0));

        StockReservationDTO result = inventoryService.reserveStock(request);

        assertThat(result.getStatus()).isEqualTo(StockStatus.RESERVED);
        assertThat(result.getMessage()).isEqualTo(MessageConstants.STOCK_RESERVED);
        assertThat(result.getAvailableStock()).isEqualTo(80);   // 90 - 10
        assertThat(inventory.getReservedStock()).isEqualTo(20); // 10 + 10

        ArgumentCaptor<StockReservation> captor = ArgumentCaptor.forClass(StockReservation.class);
        verify(reservationRepository).save(captor.capture());
        StockReservation saved = captor.getValue();
        assertThat(saved.getOrderId()).isEqualTo(orderId);
        assertThat(saved.getProductId()).isEqualTo(productId);
        assertThat(saved.getQuantity()).isEqualTo(10);
        assertThat(saved.getStatus()).isEqualTo(StockStatus.RESERVED);
    }

    @Test
    void reserveStock_returnsInsufficient_whenStockIsNotEnough() {
        StockReservationDTO request = StockReservationDTO.builder()
                .productId(productId).orderId(orderId).quantity(999).build();

        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));
        when(reservationRepository.findByOrderIdAndProductId(orderId, productId)).thenReturn(Optional.empty());

        StockReservationDTO result = inventoryService.reserveStock(request);

        assertThat(result.getStatus()).isEqualTo(StockStatus.INSUFFICIENT);
        assertThat(result.getMessage()).isEqualTo(MessageConstants.INSUFFICIENT_STOCK);
        assertThat(result.getAvailableStock()).isEqualTo(90); // sin cambios
        verify(inventoryRepository, never()).save(any());
        verify(reservationRepository, never()).save(any());
    }

    @Test
    void reserveStock_isIdempotent_whenReservationAlreadyExists() {
        StockReservationDTO request = StockReservationDTO.builder()
                .productId(productId).orderId(orderId).quantity(10).build();

        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));
        when(reservationRepository.findByOrderIdAndProductId(orderId, productId))
                .thenReturn(Optional.of(buildReservation(StockStatus.RESERVED)));

        StockReservationDTO result = inventoryService.reserveStock(request);

        assertThat(result.getStatus()).isEqualTo(StockStatus.RESERVED);
        assertThat(inventory.getReservedStock()).isEqualTo(10); // no doble reserva
        verify(inventoryRepository, never()).save(any());
        verify(reservationRepository, never()).save(any());
    }

    // ─── releaseStock ──────────────────────────────────────────────────────────

    @Test
    void releaseStock_releasesCorrectly_whenReserved() {
        StockReservationDTO request = StockReservationDTO.builder()
                .orderId(orderId).productId(productId).build();
        StockReservation reservation = buildReservation(StockStatus.RESERVED);

        when(reservationRepository.findByOrderIdAndProductId(orderId, productId))
                .thenReturn(Optional.of(reservation));
        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));
        when(inventoryRepository.save(any(Inventory.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reservationRepository.save(any(StockReservation.class))).thenAnswer(inv -> inv.getArgument(0));

        StockReservationDTO result = inventoryService.releaseStock(request);

        assertThat(result.getStatus()).isEqualTo(StockStatus.RELEASED);
        assertThat(result.getMessage()).isEqualTo(MessageConstants.STOCK_RELEASED);
        assertThat(result.getAvailableStock()).isEqualTo(100);
        assertThat(inventory.getReservedStock()).isEqualTo(0);    // 10 - 10
        assertThat(inventory.getAvailableStock()).isEqualTo(100); // 100 - 0
        assertThat(reservation.getStatus()).isEqualTo(StockStatus.RELEASED);
    }

    @Test
    void releaseStock_isIdempotent_whenAlreadyReleased() {
        StockReservationDTO request = StockReservationDTO.builder()
                .orderId(orderId).productId(productId).build();

        when(reservationRepository.findByOrderIdAndProductId(orderId, productId))
                .thenReturn(Optional.of(buildReservation(StockStatus.RELEASED)));
        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));

        StockReservationDTO result = inventoryService.releaseStock(request);

        assertThat(result.getStatus()).isEqualTo(StockStatus.RELEASED);
        verify(inventoryRepository, never()).save(any());
        verify(reservationRepository, never()).save(any());
    }

    @Test
    void releaseStock_throwsIllegalState_whenAlreadyConfirmed() {
        StockReservationDTO request = StockReservationDTO.builder()
                .orderId(orderId).productId(productId).build();

        when(reservationRepository.findByOrderIdAndProductId(orderId, productId))
                .thenReturn(Optional.of(buildReservation(StockStatus.CONFIRMED)));
        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));

        assertThatThrownBy(() -> inventoryService.releaseStock(request))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Cannot release");
        verify(inventoryRepository, never()).save(any());
        verify(reservationRepository, never()).save(any());
    }

    @Test
    void releaseStock_throwsResourceNotFound_whenReservationMissing() {
        StockReservationDTO request = StockReservationDTO.builder()
                .orderId(orderId).productId(productId).build();
        when(reservationRepository.findByOrderIdAndProductId(orderId, productId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.releaseStock(request))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ─── confirmStock ──────────────────────────────────────────────────────────

    @Test
    void confirmStock_confirmsCorrectly_whenReserved() {
        StockReservationDTO request = StockReservationDTO.builder()
                .orderId(orderId).productId(productId).build();
        StockReservation reservation = buildReservation(StockStatus.RESERVED);

        when(reservationRepository.findByOrderIdAndProductId(orderId, productId))
                .thenReturn(Optional.of(reservation));
        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));
        when(inventoryRepository.save(any(Inventory.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reservationRepository.save(any(StockReservation.class))).thenAnswer(inv -> inv.getArgument(0));

        StockReservationDTO result = inventoryService.confirmStock(request);

        assertThat(result.getStatus()).isEqualTo(StockStatus.CONFIRMED);
        assertThat(result.getMessage()).isEqualTo(MessageConstants.STOCK_CONFIRMED);
        assertThat(inventory.getTotalStock()).isEqualTo(90);     // 100 - 10
        assertThat(inventory.getReservedStock()).isEqualTo(0);   // 10 - 10
        assertThat(inventory.getAvailableStock()).isEqualTo(90); // 90 - 0
        assertThat(reservation.getStatus()).isEqualTo(StockStatus.CONFIRMED);
    }

    @Test
    void confirmStock_isIdempotent_whenAlreadyConfirmed() {
        StockReservationDTO request = StockReservationDTO.builder()
                .orderId(orderId).productId(productId).build();

        when(reservationRepository.findByOrderIdAndProductId(orderId, productId))
                .thenReturn(Optional.of(buildReservation(StockStatus.CONFIRMED)));
        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));

        StockReservationDTO result = inventoryService.confirmStock(request);

        assertThat(result.getStatus()).isEqualTo(StockStatus.CONFIRMED);
        verify(inventoryRepository, never()).save(any());
        verify(reservationRepository, never()).save(any());
    }

    @Test
    void confirmStock_throwsIllegalState_whenAlreadyReleased() {
        StockReservationDTO request = StockReservationDTO.builder()
                .orderId(orderId).productId(productId).build();

        when(reservationRepository.findByOrderIdAndProductId(orderId, productId))
                .thenReturn(Optional.of(buildReservation(StockStatus.RELEASED)));
        when(productService.getProductByIdOrThrow(productId)).thenReturn(product);
        when(inventoryRepository.findByProductId(productId)).thenReturn(Optional.of(inventory));

        assertThatThrownBy(() -> inventoryService.confirmStock(request))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Cannot confirm");
        verify(inventoryRepository, never()).save(any());
        verify(reservationRepository, never()).save(any());
    }

    @Test
    void confirmStock_throwsResourceNotFound_whenReservationMissing() {
        StockReservationDTO request = StockReservationDTO.builder()
                .orderId(orderId).productId(productId).build();
        when(reservationRepository.findByOrderIdAndProductId(orderId, productId))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> inventoryService.confirmStock(request))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}