package com.shopethethao.modules.locations;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/locations")
public class VnLocationAPI {

    @Autowired
    private VnLocationService locationService;

    @GetMapping("/provinces")
    public ResponseEntity<List<VnProvince>> getProvinces(
            @RequestParam(value = "q", required = false) String query) {
        return ResponseEntity.ok(locationService.getProvinces(query));
    }

    @GetMapping("/provinces/{provinceCode}/wards")
    public ResponseEntity<List<VnWard>> getWardsByProvince(
            @PathVariable("provinceCode") String provinceCode,
            @RequestParam(value = "q", required = false) String query) {
        return ResponseEntity.ok(locationService.getWardsByProvince(provinceCode, query));
    }

    @GetMapping("/wards/search")
    public ResponseEntity<List<VnWard>> searchWards(
            @RequestParam("q") String query,
            @RequestParam(value = "provinceCode", required = false) String provinceCode,
            @RequestParam(value = "limit", defaultValue = "30") int limit) {
        return ResponseEntity.ok(locationService.searchWards(query, provinceCode, limit));
    }

    @GetMapping("/metadata")
    public ResponseEntity<Map<String, Object>> getMetadata() {
        return ResponseEntity.ok(locationService.getMetadata());
    }
}
