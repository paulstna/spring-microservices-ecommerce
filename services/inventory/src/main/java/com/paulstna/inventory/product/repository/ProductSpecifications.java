package com.paulstna.inventory.product.repository;

import com.paulstna.inventory.inventory.model.Inventory;
import com.paulstna.inventory.product.dto.ProductFilterDTO;
import com.paulstna.inventory.product.model.Product;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import lombok.experimental.UtilityClass;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

@UtilityClass
public class ProductSpecifications {

    public Specification<Product> fromFilter(ProductFilterDTO filter) {
        return build(filter, true);
    }

    public Specification<Product> fromAdminFilter(ProductFilterDTO filter) {
        return build(filter, false);
    }

    private Specification<Product> build(ProductFilterDTO filter, boolean publicOnly) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (publicOnly) {
                predicates.add(cb.isTrue(root.get("active")));
            } else if (filter.getActive() != null) {
                predicates.add(cb.equal(root.get("active"), filter.getActive()));
            }

            if (hasText(filter.getCategory())) {
                predicates.add(cb.equal(cb.lower(root.get("category")), filter.getCategory().toLowerCase()));
            }
            if (hasText(filter.getBrand())) {
                predicates.add(cb.equal(cb.lower(root.get("brand")), filter.getBrand().toLowerCase()));
            }
            if (filter.getMinPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), filter.getMinPrice()));
            }
            if (filter.getMaxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), filter.getMaxPrice()));
            }
            if (Boolean.TRUE.equals(filter.getFeatured())) {
                predicates.add(cb.isTrue(root.get("featured")));
            }
            if (filter.getMinRating() != null) {
                predicates.add(cb.ge(root.get("averageRating"), filter.getMinRating()));
            }
            if (hasText(filter.getQ())) {
                String pattern = "%" + filter.getQ().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern),
                        cb.like(cb.lower(root.get("brand")), pattern)));
            }
            if (Boolean.TRUE.equals(filter.getInStock())) {
                Subquery<Integer> stock = query.subquery(Integer.class);
                Root<Inventory> inventory = stock.from(Inventory.class);
                stock.select(cb.literal(1)).where(
                        cb.equal(inventory.get("productId"), root.get("id")),
                        cb.greaterThan(inventory.get("availableStock"), 0));
                predicates.add(cb.exists(stock));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
