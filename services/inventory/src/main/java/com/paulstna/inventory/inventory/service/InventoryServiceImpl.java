package com.paulstna.inventory.inventory.service;

import com.paulstna.inventory.common.exception.ResourceNotFoundException;
import com.paulstna.inventory.inventory.constants.MessageConstants;
import com.paulstna.inventory.inventory.dto.InventoryRequestDTO;
import com.paulstna.inventory.inventory.dto.InventoryResponseDTO;
import com.paulstna.inventory.inventory.dto.StockReservationDTO;
import com.paulstna.inventory.inventory.mapper.InventoryMapper;
import com.paulstna.inventory.inventory.model.Inventory;
import com.paulstna.inventory.inventory.model.StockReservation;
import com.paulstna.inventory.inventory.model.StockStatus;
import com.paulstna.inventory.inventory.repository.InventoryRepository;
import com.paulstna.inventory.inventory.repository.StockReservationRepository;
import com.paulstna.inventory.product.dto.PageResponseDTO;
import com.paulstna.inventory.product.model.Product;
import com.paulstna.inventory.product.repository.ProductRepository;
import com.paulstna.inventory.product.service.IProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InventoryServiceImpl implements IinventoryService {

    private static final int MAX_PAGE_SIZE = 100;

    private final InventoryRepository inventoryRepository;
    private final IProductService productService;
    private final StockReservationRepository reservationRepository;
    private final ProductRepository productRepository;

    @Override
    public InventoryResponseDTO getStockByProductId(UUID productId) {
        Product product = productService.getProductByIdOrThrow(productId);
        Inventory inventory = getInventoryByProductIdOrThrow(productId);
        return InventoryMapper.toInventoryResponse(inventory, product);
    }

    @Override
    public PageResponseDTO<InventoryResponseDTO> getInventoryOverview(String q, Integer lowStock, int page, int size) {
        int clamped = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(Math.max(page, 0), clamped, Sort.by("availableStock").ascending());
        Page<Inventory> inventories = q != null && !q.isBlank()
                ? inventoryRepository.searchByProductName(q.trim(), lowStock, pageable)
                : lowStock != null
                        ? inventoryRepository.findByAvailableStockLessThanEqual(lowStock, pageable)
                        : inventoryRepository.findAll(pageable);

        // Resolve product names for the page in a single query (avoids N+1).
        Map<UUID, String> names = productRepository.findAllById(
                        inventories.map(Inventory::getProductId).getContent()).stream()
                .collect(Collectors.toMap(Product::getId, Product::getName));
        return PageResponseDTO.from(inventories,
                inv -> InventoryMapper.toInventoryResponse(inv, names.get(inv.getProductId())));
    }

    @Override
    public InventoryResponseDTO createInventory(InventoryRequestDTO inventoryRequest) {
        Product product = productService.getProductByIdOrThrow(inventoryRequest.getProductId());
        Inventory inventory = InventoryMapper.toEntity(inventoryRequest, new Inventory());
        return InventoryMapper.toInventoryResponse(inventoryRepository.save(inventory), product);
    }

    @Transactional
    @Override
    public void deleteInventory(UUID productId) {
        Inventory inventory = getInventoryByProductIdOrThrow(productId);
        // Reserved stock belongs to in-flight orders; deleting the record now
        // would orphan those reservations.
        if (inventory.getReservedStock() != null && inventory.getReservedStock() > 0) {
            throw new IllegalStateException(
                    "Cannot delete inventory with " + inventory.getReservedStock() + " reserved units");
        }
        inventoryRepository.delete(inventory);
    }

    @Override
    public InventoryResponseDTO addInventoryStock(UUID productId, InventoryRequestDTO inventoryRequest) {
        Product product = productService.getProductByIdOrThrow(productId);
        Inventory inventory = getInventoryByProductIdOrThrow(productId);

        inventory.setTotalStock(inventory.getTotalStock() + inventoryRequest.getQuantity());
        inventory.setAvailableStock(inventory.getTotalStock() - inventory.getReservedStock());
        return InventoryMapper.toInventoryResponse(inventoryRepository.save(inventory), product);
    }

    @Override
    public InventoryResponseDTO checkStock(StockReservationDTO stockReservation) {
        Product product = productService.getProductByIdOrThrow(stockReservation.getProductId());
        Inventory inventory = getInventoryByProductIdOrThrow(stockReservation.getProductId());

        InventoryResponseDTO inventoryResponseDTO = InventoryMapper.toInventoryResponse(inventory, product);
        inventoryResponseDTO.setStockStatus(
                inventory.getAvailableStock() >= stockReservation.getQuantity()
                        ? StockStatus.AVAILABLE : StockStatus.INSUFFICIENT
        );
        return inventoryResponseDTO;
    }

    @Transactional
    @Override
    public StockReservationDTO reserveStock(StockReservationDTO stockReservation) {
        Product product = productService.getProductByIdOrThrow(stockReservation.getProductId());
        Inventory inventory = getInventoryByProductIdOrThrow(stockReservation.getProductId());

        Optional<StockReservation> existing = reservationRepository.findByOrderIdAndProductId(
                stockReservation.getOrderId(), stockReservation.getProductId());
        if (existing.isPresent()) {
            return buildResponse(inventory, product, existing.get().getStatus(), MessageConstants.STOCK_RESERVED);
        }

        if (inventory.getAvailableStock() < stockReservation.getQuantity()) {
            return buildResponse(inventory, product, StockStatus.INSUFFICIENT, MessageConstants.INSUFFICIENT_STOCK);
        }

        inventory.setReservedStock(inventory.getReservedStock() + stockReservation.getQuantity());
        inventory.setAvailableStock(inventory.getTotalStock() - inventory.getReservedStock());
        inventoryRepository.save(inventory);

        StockReservation reservation = new StockReservation();
        reservation.setOrderId(stockReservation.getOrderId());
        reservation.setProductId(stockReservation.getProductId());
        reservation.setQuantity(stockReservation.getQuantity());
        reservation.setStatus(StockStatus.RESERVED);
        reservationRepository.save(reservation);

        return buildResponse(inventory, product, StockStatus.RESERVED, MessageConstants.STOCK_RESERVED);
    }

    @Transactional
    @Override
    public StockReservationDTO releaseStock(StockReservationDTO stockReservation) {
        StockReservation reservation = getReservationOrThrow(
                stockReservation.getOrderId(), stockReservation.getProductId());
        Product product = productService.getProductByIdOrThrow(reservation.getProductId());
        Inventory inventory = getInventoryByProductIdOrThrow(reservation.getProductId());

        if (reservation.getStatus() == StockStatus.RELEASED) {
            return buildResponse(inventory, product, StockStatus.RELEASED, MessageConstants.STOCK_RELEASED);
        }
        if (reservation.getStatus() != StockStatus.RESERVED) {
            throw new IllegalStateException("Cannot release a reservation in status " + reservation.getStatus());
        }

        inventory.setReservedStock(inventory.getReservedStock() - reservation.getQuantity());
        inventory.setAvailableStock(inventory.getTotalStock() - inventory.getReservedStock());
        inventoryRepository.save(inventory);

        reservation.setStatus(StockStatus.RELEASED);
        reservationRepository.save(reservation);

        return buildResponse(inventory, product, StockStatus.RELEASED, MessageConstants.STOCK_RELEASED);
    }

    @Transactional
    @Override
    public StockReservationDTO confirmStock(StockReservationDTO stockReservation) {
        StockReservation reservation = getReservationOrThrow(
                stockReservation.getOrderId(), stockReservation.getProductId());
        Product product = productService.getProductByIdOrThrow(reservation.getProductId());
        Inventory inventory = getInventoryByProductIdOrThrow(reservation.getProductId());

        if (reservation.getStatus() == StockStatus.CONFIRMED) {
            return buildResponse(inventory, product, StockStatus.CONFIRMED, MessageConstants.STOCK_CONFIRMED);
        }
        if (reservation.getStatus() != StockStatus.RESERVED) {
            throw new IllegalStateException("Cannot confirm a reservation in status " + reservation.getStatus());
        }

        inventory.setTotalStock(inventory.getTotalStock() - reservation.getQuantity());
        inventory.setReservedStock(inventory.getReservedStock() - reservation.getQuantity());
        inventory.setAvailableStock(inventory.getTotalStock() - inventory.getReservedStock());
        inventoryRepository.save(inventory);

        reservation.setStatus(StockStatus.CONFIRMED);
        reservationRepository.save(reservation);

        return buildResponse(inventory, product, StockStatus.CONFIRMED, MessageConstants.STOCK_CONFIRMED);
    }

    private StockReservationDTO buildResponse(Inventory inventory, Product product,
                                              StockStatus status, String message) {
        StockReservationDTO response = InventoryMapper.toStockReservation(inventory, product);
        response.setStatus(status);
        response.setMessage(message);
        return response;
    }

    private Inventory getInventoryByProductIdOrThrow(UUID productId) {
        return inventoryRepository.findByProductId(productId).orElseThrow(
                () -> new ResourceNotFoundException("Invalid product id: " + productId));
    }

    private StockReservation getReservationOrThrow(UUID orderId, UUID productId) {
        return reservationRepository.findByOrderIdAndProductId(orderId, productId).orElseThrow(
                () -> new ResourceNotFoundException(
                        "No reservation found for order " + orderId + " and product " + productId));
    }
}