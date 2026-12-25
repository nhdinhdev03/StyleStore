package com.shopethethao.modules.locations;

import java.text.Collator;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Service
public class VnLocationService {

    private static final Logger logger = LoggerFactory.getLogger(VnLocationService.class);

    private static final Map<String, String> PROVINCE_ALIASES = Map.ofEntries(
            Map.entry("hcm", "79"),
            Map.entry("tphcm", "79"),
            Map.entry("tp hcm", "79"),
            Map.entry("sai gon", "79"),
            Map.entry("saigon", "79"),
            Map.entry("sg", "79"),
            Map.entry("hn", "01"),
            Map.entry("ha noi", "01"),
            Map.entry("hanoi", "01"),
            Map.entry("dn", "48"),
            Map.entry("da nang", "48"),
            Map.entry("danang", "48"),
            Map.entry("hp", "31"),
            Map.entry("hai phong", "31"),
            Map.entry("haiphong", "31"),
            Map.entry("ct", "92"),
            Map.entry("can tho", "92"),
            Map.entry("cantho", "92"),
            Map.entry("hue", "46"),
            Map.entry("thua thien hue", "46")
    );

    @Autowired
    private VnProvinceDAO provinceDAO;

    @Autowired
    private VnWardDAO wardDAO;

    @PersistenceContext
    private EntityManager entityManager;

    private volatile List<VnProvince> cachedProvinces;
    private volatile Map<String, VnProvince> provinceByCode;
    private final Map<String, List<VnWard>> wardsByProvinceCache = new ConcurrentHashMap<>();
    private volatile List<VnWard> allWardsCache;

    public List<VnProvince> getProvinces(String query) {
        List<VnProvince> all = ensureProvincesLoaded();
        if (query == null || query.trim().isEmpty()) {
            return all;
        }
        String normQ = normalizeSearch(query);
        String compactQ = normQ.replace(" ", "");
        String aliasCode = PROVINCE_ALIASES.getOrDefault(normQ, PROVINCE_ALIASES.get(compactQ));

        return all.stream()
                .filter(p -> (aliasCode != null && aliasCode.equals(p.getCode()))
                        || matchesProvince(p, normQ, compactQ))
                .collect(Collectors.toList());
    }

    public List<VnWard> getWardsByProvince(String provinceCode, String query) {
        if (provinceCode == null || provinceCode.trim().isEmpty()) {
            return Collections.emptyList();
        }
        String cleanCode = provinceCode.trim();
        // VULN-M07 FIX: Validate provinceCode exists before querying/caching to prevent unbounded cache OOM DoS
        ensureProvincesLoaded();
        if (provinceByCode == null || !provinceByCode.containsKey(cleanCode)) {
            return Collections.emptyList();
        }
        List<VnWard> wards = wardsByProvinceCache.computeIfAbsent(cleanCode, code -> {
            List<VnWard> fetched = wardDAO.findByProvinceCodeOrderByCodeAsc(code);
            return sortWardsVietnamese(fetched);
        });
        if (query == null || query.trim().isEmpty()) {
            return wards;
        }
        String normQ = normalizeSearch(query);
        String compactQ = normQ.replace(" ", "");
        return wards.stream()
                .filter(w -> matchesWard(w, normQ, compactQ))
                .collect(Collectors.toList());
    }

    public List<VnWard> searchWards(String query, String provinceCode, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 100));
        if (provinceCode != null && !provinceCode.trim().isEmpty()) {
            return getWardsByProvince(provinceCode, query).stream()
                    .limit(safeLimit)
                    .collect(Collectors.toList());
        }
        if (query == null || query.trim().isEmpty()) {
            return Collections.emptyList();
        }
        String normQ = normalizeSearch(query);
        String compactQ = normQ.replace(" ", "");
        List<VnWard> allWards = ensureAllWardsLoaded();
        return allWards.stream()
                .filter(w -> matchesWard(w, normQ, compactQ))
                .limit(safeLimit)
                .collect(Collectors.toList());
    }

    public Optional<VnProvince> findProvinceByCode(String code) {
        if (code == null || code.trim().isEmpty()) {
            return Optional.empty();
        }
        ensureProvincesLoaded();
        return Optional.ofNullable(provinceByCode.get(code.trim()));
    }

    public Optional<VnProvince> findProvinceByCodeOrName(String codeOrName) {
        if (codeOrName == null || codeOrName.trim().isEmpty()) {
            return Optional.empty();
        }
        String trimmed = codeOrName.trim();
        Optional<VnProvince> byCode = findProvinceByCode(trimmed);
        if (byCode.isPresent()) {
            return byCode;
        }
        String norm = normalizeGeoUnit(trimmed);
        if (norm.isEmpty()) {
            return Optional.empty();
        }
        String aliasCode = PROVINCE_ALIASES.get(normalizeSearch(trimmed));
        if (aliasCode != null) {
            return findProvinceByCode(aliasCode);
        }
        return ensureProvincesLoaded().stream()
                .filter(p -> normalizeGeoUnit(p.getName()).equals(norm)
                        || normalizeGeoUnit(p.getFullName()).equals(norm)
                        || (p.getNameEn() != null && normalizeGeoUnit(p.getNameEn()).equals(norm)))
                .findFirst();
    }

    public Optional<VnWard> findWardByCodeOrName(String provinceCode, String codeOrName) {
        if (provinceCode == null || provinceCode.trim().isEmpty()
                || codeOrName == null || codeOrName.trim().isEmpty()) {
            return Optional.empty();
        }
        String trimmed = codeOrName.trim();
        List<VnWard> wards = getWardsByProvince(provinceCode, null);

        Optional<VnWard> byCode = wards.stream()
                .filter(w -> trimmed.equals(w.getCode()))
                .findFirst();
        if (byCode.isPresent()) {
            return byCode;
        }

        String normFull = normalizeSearch(trimmed);
        Optional<VnWard> exactFull = wards.stream()
                .filter(w -> normalizeSearch(w.getFullName()).equals(normFull)
                        || normalizeSearch(w.getName()).equals(normFull))
                .findFirst();
        if (exactFull.isPresent()) {
            return exactFull;
        }

        String normUnit = normalizeGeoUnit(trimmed);
        if (normUnit.isEmpty()) {
            return Optional.empty();
        }
        return wards.stream()
                .filter(w -> normalizeGeoUnit(w.getName()).equals(normUnit)
                        || normalizeGeoUnit(w.getFullName()).equals(normUnit))
                .findFirst();
    }

    public Map<String, Object> getMetadata() {
        List<VnProvince> provinces = ensureProvincesLoaded();
        int wardsCount = ensureAllWardsLoaded().size();

        Map<String, Object> meta = new LinkedHashMap<>();
        meta.put("datasetVersion", "v5.2.0");
        meta.put("latestDecree", "388/NQ-UBTVQH16");
        meta.put("generatedAt", null);
        meta.put("provincesCount", provinces.size());
        meta.put("wardsCount", wardsCount);
        meta.put("levels", 2);

        try {
            @SuppressWarnings("unchecked")
            List<Object[]> rows = entityManager
                    .createNativeQuery("SELECT TOP 1 dataset_version, latest_decree, generated_at FROM dbo.vn_provinces_metadata")
                    .getResultList();
            if (!rows.isEmpty()) {
                Object[] row = rows.get(0);
                if (row[0] != null) meta.put("datasetVersion", String.valueOf(row[0]));
                if (row[1] != null) meta.put("latestDecree", String.valueOf(row[1]));
                if (row[2] != null) meta.put("generatedAt", String.valueOf(row[2]));
            }
        } catch (Exception ex) {
            logger.warn("Could not read vn_provinces_metadata table: {}", ex.getMessage());
        }
        return meta;
    }

    public void clearCache() {
        cachedProvinces = null;
        provinceByCode = null;
        allWardsCache = null;
        wardsByProvinceCache.clear();
    }

    private List<VnProvince> ensureProvincesLoaded() {
        List<VnProvince> local = cachedProvinces;
        if (local != null) {
            return local;
        }
        synchronized (this) {
            if (cachedProvinces == null) {
                List<VnProvince> fetched = new ArrayList<>(provinceDAO.findAllByOrderByCodeAsc());
                Collator viCollator = Collator.getInstance(Locale.forLanguageTag("vi-VN"));
                viCollator.setStrength(Collator.PRIMARY);
                // Put central municipalities first (unit 1), then provinces (unit 2), each sorted alphabetically in Vietnamese
                fetched.sort(Comparator
                        .comparing((VnProvince p) -> p.getAdministrativeUnitId() != null && p.getAdministrativeUnitId() == 1 ? 0 : 1)
                        .thenComparing(p -> p.getName() != null ? p.getName() : "", viCollator));

                Map<String, VnProvince> map = new LinkedHashMap<>();
                for (VnProvince p : fetched) {
                    map.put(p.getCode(), p);
                }
                provinceByCode = Collections.unmodifiableMap(map);
                cachedProvinces = Collections.unmodifiableList(fetched);
            }
            return cachedProvinces;
        }
    }

    private List<VnWard> ensureAllWardsLoaded() {
        List<VnWard> local = allWardsCache;
        if (local != null) {
            return local;
        }
        synchronized (this) {
            if (allWardsCache == null) {
                allWardsCache = Collections.unmodifiableList(wardDAO.findAllByOrderByProvinceCodeAscCodeAsc());
            }
            return allWardsCache;
        }
    }

    private List<VnWard> sortWardsVietnamese(List<VnWard> input) {
        List<VnWard> list = new ArrayList<>(input);
        Collator viCollator = Collator.getInstance(Locale.forLanguageTag("vi-VN"));
        viCollator.setStrength(Collator.PRIMARY);
        list.sort(Comparator
                .comparing((VnWard w) -> w.getAdministrativeUnitId() != null ? w.getAdministrativeUnitId() : 99)
                .thenComparing(w -> w.getName() != null ? w.getName() : "", viCollator));
        return Collections.unmodifiableList(list);
    }

    private boolean matchesProvince(VnProvince p, String normQ, String compactQ) {
        return containsNormalized(p.getFullName(), normQ, compactQ)
                || containsNormalized(p.getName(), normQ, compactQ)
                || containsNormalized(p.getNameEn(), normQ, compactQ)
                || containsNormalized(p.getCodeName(), normQ, compactQ)
                || (p.getCode() != null && p.getCode().equalsIgnoreCase(compactQ))
                || (p.getPostalCodePrefix() != null && p.getPostalCodePrefix().contains(compactQ));
    }

    private boolean matchesWard(VnWard w, String normQ, String compactQ) {
        return containsNormalized(w.getFullName(), normQ, compactQ)
                || containsNormalized(w.getName(), normQ, compactQ)
                || containsNormalized(w.getNameEn(), normQ, compactQ)
                || containsNormalized(w.getCodeName(), normQ, compactQ)
                || (w.getCode() != null && w.getCode().equalsIgnoreCase(compactQ))
                || (w.getPostalCode() != null && w.getPostalCode().contains(compactQ));
    }

    private boolean containsNormalized(String field, String normQ, String compactQ) {
        if (field == null || field.isEmpty()) {
            return false;
        }
        String normField = normalizeSearch(field);
        return normField.contains(normQ) || normField.replace(" ", "").contains(compactQ);
    }

    public static String normalizeSearch(String input) {
        if (input == null) {
            return "";
        }
        String nfd = Normalizer.normalize(input, Normalizer.Form.NFD);
        String stripped = nfd.replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'd')
                .toLowerCase(Locale.ROOT)
                .replace('_', ' ')
                .replaceAll("[^a-z0-9\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        return stripped;
    }

    public static String normalizeGeoUnit(String input) {
        String s = normalizeSearch(input);
        s = s.replaceAll("\\b(tp|thanh pho|tinh|phuong|xa|thi tran|dac khu)\\b", " ")
                .replaceAll("\\s+", " ")
                .trim();
        return s;
    }
}
