package com.paulstna.inventory.bootstrap;

import com.paulstna.inventory.inventory.dto.InventoryRequestDTO;
import com.paulstna.inventory.inventory.service.IinventoryService;
import com.paulstna.inventory.product.dto.ProductRequestDTO;
import com.paulstna.inventory.product.dto.ProductResponseDTO;
import com.paulstna.inventory.product.repository.ProductRepository;
import com.paulstna.inventory.product.service.IProductService;
import com.paulstna.inventory.review.dto.ReviewRequestDTO;
import com.paulstna.inventory.review.service.IReviewService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Seeds a demo catalog on startup so the storefront (catalog, filters, facets,
 * product pages) can be exercised without manual data entry. Dev profile only:
 * the dev database is an in-memory H2 recreated on every run.
 */
@Component
@Profile("dev")
@RequiredArgsConstructor
@Slf4j
public class DevCatalogSeeder implements CommandLineRunner {

    private final ProductRepository productRepository;
    private final IProductService productService;
    private final IinventoryService inventoryService;
    private final IReviewService reviewService;

    @Override
    public void run(String... args) {
        if (productRepository.count() > 0) {
            return;
        }

        ProductResponseDTO sony = seed("Auriculares Sony WH-1000XM5", "Sony", "electronica", "349.99", "399.99", true, 25,
                "Auriculares inalámbricos premium con la mejor cancelación de ruido de su clase, "
                        + "30 horas de batería y audio de alta resolución.",
                Map.of("Conectividad", "Bluetooth 5.2", "Batería", "30 horas",
                        "Cancelación de ruido", "Activa (ANC)", "Peso", "250 g"),
                "https://picsum.photos/seed/sony-xm5-1/800/800",
                "https://picsum.photos/seed/sony-xm5-2/800/800",
                "https://picsum.photos/seed/sony-xm5-3/800/800");

        seed("Smart TV Samsung 55\" Crystal UHD", "Samsung", "electronica", "479.99", "599.99", true, 12,
                "Televisor 4K de 55 pulgadas con procesador Crystal, HDR10+ y sistema operativo Tizen.",
                Map.of("Pantalla", "55\" 4K UHD", "HDR", "HDR10+", "Sistema", "Tizen", "Puertos HDMI", "3"),
                "https://picsum.photos/seed/samsung-tv-1/800/800",
                "https://picsum.photos/seed/samsung-tv-2/800/800");

        seed("iPhone 16 Pro 256GB", "Apple", "electronica", "1099.00", null, true, 8,
                "Chip A18 Pro, cámara de 48 MP con zoom óptico 5x y pantalla ProMotion de 6.3 pulgadas.",
                Map.of("Almacenamiento", "256 GB", "Pantalla", "6.3\" OLED 120Hz",
                        "Cámara", "48 MP triple", "Chip", "A18 Pro"),
                "https://picsum.photos/seed/iphone16-1/800/800",
                "https://picsum.photos/seed/iphone16-2/800/800");

        seed("Mouse Logitech MX Master 3S", "Logitech", "electronica", "99.99", "119.99", false, 40,
                "Mouse ergonómico inalámbrico con sensor de 8000 DPI, scroll electromagnético y "
                        + "conexión multi-dispositivo.",
                Map.of("Sensor", "8000 DPI", "Batería", "70 días", "Conectividad", "Bluetooth / USB-C"),
                "https://picsum.photos/seed/mx-master-1/800/800");

        ProductResponseDTO lenovo = seed("Laptop Lenovo ThinkPad X1 Carbon", "Lenovo", "computacion", "1449.00", "1649.00", true, 6,
                "Ultrabook empresarial de 14 pulgadas con Intel Core Ultra 7, 32 GB de RAM y 1 TB SSD.",
                Map.of("Procesador", "Intel Core Ultra 7", "RAM", "32 GB", "Disco", "1 TB SSD",
                        "Pantalla", "14\" WUXGA", "Peso", "1.12 kg"),
                "https://picsum.photos/seed/thinkpad-1/800/800",
                "https://picsum.photos/seed/thinkpad-2/800/800");

        seed("Monitor LG UltraGear 27\" 144Hz", "LG", "computacion", "279.99", "329.99", false, 15,
                "Monitor gaming QHD de 27 pulgadas con 144 Hz, 1 ms de respuesta y compatibilidad G-Sync.",
                Map.of("Resolución", "2560x1440 QHD", "Refresco", "144 Hz", "Respuesta", "1 ms",
                        "Panel", "IPS"),
                "https://picsum.photos/seed/lg-monitor-1/800/800");

        seed("Teclado mecánico Keychron K8 Pro", "Keychron", "computacion", "109.99", null, false, 0,
                "Teclado mecánico inalámbrico hot-swappable con retroiluminación RGB y switches Gateron.",
                Map.of("Switches", "Gateron Brown", "Formato", "TKL 87 teclas", "Conectividad",
                        "Bluetooth / cable"),
                "https://picsum.photos/seed/keychron-1/800/800");

        seed("Camiseta Nike Dri-FIT", "Nike", "ropa", "29.99", "39.99", false, 60,
                "Camiseta deportiva de secado rápido con tecnología Dri-FIT, ideal para entrenamiento.",
                Map.of("Material", "100% poliéster reciclado", "Tecnología", "Dri-FIT", "Corte", "Regular"),
                "https://picsum.photos/seed/nike-shirt-1/800/800",
                "https://picsum.photos/seed/nike-shirt-2/800/800");

        seed("Zapatillas Adidas Ultraboost 24", "Adidas", "ropa", "179.99", "199.99", true, 30,
                "Zapatillas de running con amortiguación BOOST y upper Primeknit adaptable.",
                Map.of("Amortiguación", "BOOST", "Drop", "10 mm", "Peso", "299 g", "Uso", "Running"),
                "https://picsum.photos/seed/ultraboost-1/800/800",
                "https://picsum.photos/seed/ultraboost-2/800/800");

        seed("Chaqueta The North Face ThermoBall", "The North Face", "ropa", "219.99", null, false, 18,
                "Chaqueta aislante con relleno sintético ThermoBall Eco, compresible y resistente al agua.",
                Map.of("Relleno", "ThermoBall Eco", "Impermeabilidad", "DWR", "Peso", "430 g"),
                "https://picsum.photos/seed/tnf-jacket-1/800/800");

        seed("Cafetera De'Longhi Magnifica S", "De'Longhi", "hogar", "399.99", "499.99", true, 10,
                "Cafetera superautomática con molinillo integrado, espumador de leche y 13 niveles de molienda.",
                Map.of("Presión", "15 bares", "Depósito", "1.8 L", "Molinillo", "13 niveles"),
                "https://picsum.photos/seed/delonghi-1/800/800",
                "https://picsum.photos/seed/delonghi-2/800/800");

        seed("Aspiradora robot Roomba j7+", "iRobot", "hogar", "599.99", "799.99", false, 7,
                "Robot aspirador con vaciado automático, mapeo inteligente y detección de obstáculos.",
                Map.of("Autonomía", "75 min", "Vaciado", "Automático", "Mapeo", "Imprint Smart Mapping"),
                "https://picsum.photos/seed/roomba-1/800/800");

        seed("Set de sartenes Tefal Ingenio 3 piezas", "Tefal", "hogar", "89.99", null, false, 0,
                "Set de sartenes antiadherentes con mango extraíble, aptas para horno y lavavajillas.",
                Map.of("Piezas", "3", "Material", "Aluminio antiadherente", "Apto horno", "Sí"),
                "https://picsum.photos/seed/tefal-1/800/800");

        seed("Bicicleta estática Domyos EB-500", "Domyos", "deportes", "349.99", "429.99", false, 5,
                "Bicicleta estática con resistencia magnética, 15 niveles y consola con Bluetooth.",
                Map.of("Resistencia", "Magnética 15 niveles", "Peso máx. usuario", "130 kg",
                        "Conectividad", "Bluetooth"),
                "https://picsum.photos/seed/domyos-bike-1/800/800");

        seed("Mancuernas ajustables Bowflex 552", "Bowflex", "deportes", "429.00", null, false, 9,
                "Par de mancuernas ajustables de 2 a 24 kg por mancuerna, reemplazan 15 pares de pesas.",
                Map.of("Rango", "2 - 24 kg", "Ajuste", "Dial selector", "Incluye", "Par"),
                "https://picsum.photos/seed/bowflex-1/800/800");

        seedReviews(sony,
                review(5, "Sonido excelente", "La cancelación de ruido es de otro nivel, se sienten premium."),
                review(4, "Muy buenos", "Cómodos y con gran batería, aunque el precio es alto."),
                review(5, "Recomendados", "Los uso a diario para trabajar, aislamiento perfecto."));

        seedReviews(lenovo,
                review(5, "La mejor laptop de trabajo", "Ligera, rápida y el teclado es insuperable."),
                review(4, "Sólida", "Rendimiento excelente, la batería dura toda la jornada."));

        log.info("Demo catalog seeded with {} products", productRepository.count());
    }

    private ProductResponseDTO seed(String name, String brand, String category, String price, String compareAtPrice,
                                    boolean featured, int stock, String description, Map<String, String> specs,
                                    String... images) {
        ProductResponseDTO created = productService.createProduct(ProductRequestDTO.builder()
                .name(name)
                .description(description)
                .price(new BigDecimal(price))
                .compareAtPrice(compareAtPrice == null ? null : new BigDecimal(compareAtPrice))
                .category(category)
                .brand(brand)
                .featured(featured)
                .specs(specs)
                .images(List.of(images))
                .build());

        // Products seeded with stock 0 stay without an inventory row: they show up
        // in the catalog but are excluded by the inStock filter.
        if (stock > 0) {
            inventoryService.createInventory(InventoryRequestDTO.builder()
                    .productId(created.getId())
                    .quantity(stock)
                    .build());
        }
        return created;
    }

    /**
     * Seeds a handful of reviews for a product from distinct demo users so the
     * storefront shows a populated rating summary and histogram. The order
     * service is not reachable during seeding, so the verified-purchase badge
     * falls back to false (which is the intended fail-safe behaviour).
     */
    private void seedReviews(ProductResponseDTO product, ReviewRequestDTO... reviews) {
        for (ReviewRequestDTO review : reviews) {
            reviewService.createReview(product.getId(), UUID.randomUUID(), review, "seed");
        }
    }

    private ReviewRequestDTO review(int rating, String title, String comment) {
        return ReviewRequestDTO.builder().rating(rating).title(title).comment(comment).build();
    }
}
