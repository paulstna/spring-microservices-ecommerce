package com.paulstna.inventory.bootstrap;

import com.paulstna.inventory.inventory.dto.InventoryRequestDTO;
import com.paulstna.inventory.inventory.service.IinventoryService;
import com.paulstna.inventory.product.dto.ProductRequestDTO;
import com.paulstna.inventory.product.dto.ProductResponseDTO;
import com.paulstna.inventory.product.repository.ProductRepository;
import com.paulstna.inventory.product.service.IProductService;
import com.paulstna.inventory.product.model.Product;
import com.paulstna.inventory.review.dto.ReviewRequestDTO;
import com.paulstna.inventory.review.model.Review;
import com.paulstna.inventory.review.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Seeds a demo catalog on startup so the storefront (catalog, filters, facets,
 * product pages) can be exercised without manual data entry, in every profile.
 *
 * <p>Idempotent: it only runs against an empty catalog. In dev that's every
 * boot (in-memory H2); in prod (persistent Postgres) only the very first one.
 * Opt out with {@code app.seed-catalog: false} (env {@code SEED_CATALOG=false}).
 */
@Component
@ConditionalOnProperty(name = "app.seed-catalog", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
@Slf4j
public class CatalogSeeder implements CommandLineRunner {

    private final ProductRepository productRepository;
    private final IProductService productService;
    private final IinventoryService inventoryService;
    private final ReviewRepository reviewRepository;

    @Override
    public void run(String... args) {
        if (productRepository.count() > 0) {
            return;
        }

        // ── componentes ────────────────────────────────────────────────────

        ProductResponseDTO gpu = seed("Tarjeta gráfica NVIDIA GeForce RTX 4070 Ti SUPER 16GB", "NVIDIA", "componentes",
                "899.99", "949.99", true, 10,
                "GPU de arquitectura Ada Lovelace con 16 GB GDDR6X, DLSS 3.5 con Frame Generation "
                        + "y trazado de rayos de tercera generación. Ideal para 1440p y 4K.",
                Map.of("VRAM", "16 GB GDDR6X", "Núcleos CUDA", "8448", "Boost", "2.61 GHz",
                        "Consumo", "285 W", "Salidas", "3x DP 1.4a, 1x HDMI 2.1"),
                img("1591488320449-011701bb6704"),
                img("1624705002806-5d72df19c3ad"));

        seed("Procesador AMD Ryzen 7 7800X3D", "AMD", "componentes", "449.00", null, true, 15,
                "8 núcleos y 16 hilos con 96 MB de caché 3D V-Cache: el procesador gaming "
                        + "por excelencia en socket AM5.",
                Map.of("Núcleos / hilos", "8 / 16", "Frecuencia máx.", "5.0 GHz",
                        "Caché", "96 MB 3D V-Cache", "Socket", "AM5", "TDP", "120 W"),
                img("1591799264318-7e6ef8ddb7ea"));

        seed("Procesador Intel Core i7-14700K", "Intel", "componentes", "419.99", "459.99", false, 12,
                "20 núcleos híbridos (8P + 12E) hasta 5.6 GHz, desbloqueado para overclocking "
                        + "en socket LGA1700.",
                Map.of("Núcleos / hilos", "20 / 28", "Frecuencia máx.", "5.6 GHz",
                        "Caché", "33 MB", "Socket", "LGA1700", "Gráficos", "UHD 770"),
                img("1555617981-dac3880eac6e"));

        seed("Memoria Corsair Vengeance RGB 32GB DDR5-6000", "Corsair", "componentes", "129.99", "154.99", false, 30,
                "Kit 2x16 GB DDR5 a 6000 MT/s CL30 con iluminación RGB direccionable y "
                        + "perfiles EXPO/XMP 3.0.",
                Map.of("Capacidad", "32 GB (2x16)", "Velocidad", "6000 MT/s", "Latencia", "CL30",
                        "Iluminación", "RGB direccionable"),
                img("1587202372634-32705e3bf49c"));

        seed("Placa base MSI MAG B650 Tomahawk WiFi", "MSI", "componentes", "219.99", null, false, 12,
                "ATX AM5 con VRM de 14+2 fases, DDR5, PCIe 4.0, 3x M.2 con disipador y "
                        + "WiFi 6E integrado.",
                Map.of("Socket", "AM5", "Formato", "ATX", "Memoria", "DDR5 hasta 7200+",
                        "M.2", "3 ranuras", "Red", "WiFi 6E + 2.5G LAN"),
                img("1600348712270-5af9e3590f66"));

        seed("Refrigeración líquida NZXT Kraken 240 RGB", "NZXT", "componentes", "139.99", null, false, 14,
                "AIO de 240 mm con pantalla LCD en la bomba, ventiladores RGB y compatibilidad "
                        + "con AM5 y LGA1700.",
                Map.of("Radiador", "240 mm", "Pantalla", "LCD 1.54\"", "Ventiladores", "2x 120 mm RGB",
                        "Sockets", "AM5 / LGA1700"),
                img("1587202372775-e229f172b9d7"));

        // ── perifericos ────────────────────────────────────────────────────

        seed("Teclado mecánico Logitech G Pro X TKL Lightspeed", "Logitech", "perifericos", "179.99", "199.99", true, 25,
                "Teclado tenkeyless inalámbrico con switches GX intercambiables, RGB Lightsync "
                        + "y triple conectividad, pensado para esports.",
                Map.of("Formato", "TKL", "Switches", "GX Brown táctiles", "Conectividad",
                        "Lightspeed / Bluetooth / USB-C", "Batería", "50 h con RGB"),
                img("1618384887929-16ec33fab9ef"));

        seed("Teclado Keychron K8 Pro QMK RGB", "Keychron", "perifericos", "109.99", null, false, 0,
                "Teclado mecánico inalámbrico hot-swappable con QMK/VIA, retroiluminación RGB "
                        + "y switches Gateron.",
                Map.of("Switches", "Gateron G Pro Brown", "Formato", "TKL 87 teclas",
                        "Firmware", "QMK/VIA", "Conectividad", "Bluetooth / cable"),
                img("1595044426077-d36d9236d54a"));

        seed("Ratón Logitech G Pro X Superlight 2", "Logitech", "perifericos", "149.99", null, true, 30,
                "60 gramos, sensor Hero 2 de 32K DPI y switches híbridos ópticos: el ratón "
                        + "de referencia en el competitivo.",
                Map.of("Peso", "60 g", "Sensor", "Hero 2 · 32 000 DPI", "Batería", "95 h",
                        "Conectividad", "Lightspeed inalámbrico"),
                img("1615663245857-ac93bb7c39e7"));

        seed("Ratón Logitech G305 Lightspeed blanco", "Logitech", "perifericos", "49.99", "59.99", false, 40,
                "Inalámbrico con sensor Hero de 12K DPI y hasta 250 horas con una pila AA.",
                Map.of("Sensor", "Hero · 12 000 DPI", "Batería", "250 h (AA)", "Peso", "99 g",
                        "Conectividad", "Lightspeed inalámbrico"),
                img("1527814050087-3793815479db"));

        seed("Micrófono Shure MV7 para streaming", "Shure", "perifericos", "249.00", null, false, 10,
                "Micrófono dinámico híbrido XLR/USB con procesado de voz integrado, ideal para "
                        + "streaming y podcast.",
                Map.of("Cápsula", "Dinámica", "Conexión", "XLR + USB", "Patrón", "Cardioide",
                        "Monitoreo", "Salida de auriculares 3.5 mm"),
                img("1590602847861-f357a9332bbc"));

        ProductResponseDTO arctis = seed("Auriculares gaming SteelSeries Arctis Nova 7", "SteelSeries", "perifericos",
                "179.99", "199.99", true, 20,
                "Auriculares inalámbricos con audio espacial 360°, doble conexión 2.4 GHz + "
                        + "Bluetooth y 38 horas de batería.",
                Map.of("Drivers", "40 mm Nova", "Batería", "38 h", "Micrófono", "ClearCast Gen 2 retráctil",
                        "Conectividad", "2.4 GHz + Bluetooth"),
                img("1599669454699-248893623440"),
                img("1505740420928-5e560c06d30e"),
                img("1585298723682-7115561c51b7"));

        seed("Mando inalámbrico Sony DualSense", "Sony", "perifericos", "69.99", null, false, 40,
                "Mando con gatillos adaptativos, retroalimentación háptica y micrófono integrado; "
                        + "compatible con PC vía Bluetooth o USB-C.",
                Map.of("Conectividad", "Bluetooth / USB-C", "Batería", "Recargable integrada",
                        "Extras", "Gatillos adaptativos, háptica"),
                img("1606144042614-b2417e99c4e3"),
                img("1592840496694-26d035b52b48"));

        // ── monitores ──────────────────────────────────────────────────────

        seed("Monitor LG UltraGear 27\" QHD 165Hz", "LG", "monitores", "329.99", "399.99", true, 8,
                "Panel IPS QHD de 27 pulgadas con 165 Hz, 1 ms GtG y compatibilidad G-Sync "
                        + "y FreeSync Premium.",
                Map.of("Resolución", "2560x1440 QHD", "Refresco", "165 Hz", "Respuesta", "1 ms GtG",
                        "Panel", "IPS", "Sync", "G-Sync Compatible / FreeSync"),
                img("1616763355603-9755a640a287"),
                img("1527443224154-c4a3942d3acf"));

        seed("Monitor curvo Samsung Odyssey G9 49\"", "Samsung", "monitores", "999.99", "1199.99", false, 4,
                "Súper ultrapanorámico DQHD de 49 pulgadas con curvatura 1000R, 240 Hz y HDR1000: "
                        + "como dos monitores QHD sin marco central.",
                Map.of("Resolución", "5120x1440 DQHD", "Refresco", "240 Hz", "Curvatura", "1000R",
                        "Panel", "VA HDR1000"),
                img("1598550476439-6847785fcea6"),
                img("1561883088-039e53143d73"));

        // ── laptops ────────────────────────────────────────────────────────

        ProductResponseDTO zephyrus = seed("Laptop gaming ASUS ROG Zephyrus G14", "ASUS", "laptops",
                "1599.00", "1799.00", true, 6,
                "14 pulgadas con Ryzen 9, RTX 4060 y pantalla OLED 120 Hz en menos de 1.6 kg: "
                        + "potencia gaming en formato portátil.",
                Map.of("Procesador", "AMD Ryzen 9 8945HS", "GPU", "RTX 4060 8 GB",
                        "Pantalla", "14\" OLED 120 Hz", "RAM", "32 GB", "Peso", "1.5 kg"),
                img("1603302576837-37561b2e2302"));

        seed("Ultrabook Lenovo ThinkPad X1 Carbon", "Lenovo", "laptops", "1449.00", "1649.00", false, 6,
                "Ultrabook empresarial de 14 pulgadas con Intel Core Ultra 7, 32 GB de RAM y 1 TB SSD.",
                Map.of("Procesador", "Intel Core Ultra 7", "RAM", "32 GB", "Disco", "1 TB SSD",
                        "Pantalla", "14\" WUXGA", "Peso", "1.12 kg"),
                img("1593642632823-8f785ba67e45"));

        // ── almacenamiento ─────────────────────────────────────────────────

        seed("SSD Samsung 990 Pro 2TB NVMe", "Samsung", "almacenamiento", "179.99", "219.99", false, 35,
                "PCIe 4.0 con lecturas de hasta 7450 MB/s y disipador opcional, perfecto para "
                        + "juegos y edición.",
                Map.of("Capacidad", "2 TB", "Interfaz", "PCIe 4.0 x4 NVMe", "Lectura", "7450 MB/s",
                        "Escritura", "6900 MB/s", "Formato", "M.2 2280"),
                "https://placehold.co/800x800/12151d/7c5cff/png?text=990+PRO%0A2TB+NVMe");

        seed("Disco duro WD Black 4TB 7200rpm", "Western Digital", "almacenamiento", "119.99", null, false, 22,
                "Disco mecánico de alto rendimiento para bibliotecas de juegos y almacenamiento masivo.",
                Map.of("Capacidad", "4 TB", "Velocidad", "7200 rpm", "Caché", "256 MB",
                        "Interfaz", "SATA 6 Gb/s"),
                img("1531492746076-161ca9bcad58"));

        // ── reseñas demo ───────────────────────────────────────────────────

        seedReviews(arctis,
                review(5, "Comodísimos", "Horas de partida sin molestias y el audio espacial se nota muchísimo."),
                review(4, "Muy completos", "La doble conexión es lo mejor: PC y móvil a la vez. El micro cumple."),
                review(5, "Recomendados", "Batería enorme y suenan geniales tanto en juegos como en música."));

        seedReviews(gpu,
                review(5, "Bestial en 1440p", "Todo a ultra con DLSS y ni se inmuta. Silenciosa y fresca."),
                review(4, "Gran compra", "Rinde de sobra; el precio sigue siendo alto pero vale la pena."));

        seedReviews(zephyrus,
                review(5, "La mejor 14\"", "Potencia de sobremesa en mochila. La pantalla OLED es una locura."),
                review(4, "Casi perfecta", "Algo de ruido de ventiladores bajo carga, pero el rendimiento compensa."));

        log.info("Demo catalog seeded with {} products", productRepository.count());
    }

    /** Square hardware photo from Unsplash's CDN (ids validated at build time). */
    private static String img(String unsplashId) {
        return "https://images.unsplash.com/photo-" + unsplashId + "?w=800&h=800&fit=crop";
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
     * storefront shows a populated rating summary and histogram. Written through
     * the repository on purpose: the service now requires a confirmed purchase
     * to review, and these demo users never bought anything.
     */
    private void seedReviews(ProductResponseDTO product, ReviewRequestDTO... reviews) {
        int sum = 0;
        for (ReviewRequestDTO review : reviews) {
            reviewRepository.save(Review.builder()
                    .productId(product.getId())
                    .userId(UUID.randomUUID())
                    .rating(review.getRating())
                    .title(review.getTitle())
                    .comment(review.getComment())
                    .verifiedPurchase(false)
                    .build());
            sum += review.getRating();
        }
        // keep the product's denormalized rating in sync, like the service does
        Product entity = productRepository.findById(product.getId()).orElseThrow();
        entity.setAverageRating(Math.round((double) sum / reviews.length * 10.0) / 10.0);
        entity.setReviewCount(reviews.length);
        productRepository.save(entity);
    }

    private ReviewRequestDTO review(int rating, String title, String comment) {
        return ReviewRequestDTO.builder().rating(rating).title(title).comment(comment).build();
    }
}
