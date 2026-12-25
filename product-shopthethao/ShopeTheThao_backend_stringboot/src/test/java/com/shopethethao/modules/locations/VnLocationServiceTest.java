package com.shopethethao.modules.locations;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.shopethethao.modules.account.Account;
import com.shopethethao.modules.accountAddress.AccountAddress;

@ExtendWith(MockitoExtension.class)
class VnLocationServiceTest {

    @Mock
    private VnProvinceDAO provinceDAO;

    @Mock
    private VnWardDAO wardDAO;

    @InjectMocks
    private VnLocationService locationService;

    private List<VnProvince> sampleProvinces;
    private List<VnWard> hcmWards;

    @BeforeEach
    void setUp() {
        sampleProvinces = List.of(
                new VnProvince("01", "Hà Nội", "Hanoi", "Thành phố Hà Nội", "Hanoi City", "ha_noi", "10, 11", 1),
                new VnProvince("75", "Đồng Nai", "Dong Nai", "Thành phố Đồng Nai", "Dong Nai City", "dong_nai", "67, 76", 1),
                new VnProvince("79", "Hồ Chí Minh", "Ho Chi Minh", "Thành phố Hồ Chí Minh", "Ho Chi Minh City", "ho_chi_minh", "70, 71", 1)
        );
        hcmWards = List.of(
                new VnWard("26740", "Sài Gòn", "Sai Gon", "Phường Sài Gòn", "Sai Gon Ward", "sai_gon", "71016", "79", 3),
                new VnWard("27094", "An Khánh", "An Khanh", "Phường An Khánh", "An Khanh Ward", "an_khanh", "71108", "79", 3)
        );
    }

    @Test
    void searchProvincesSupportsAliasesAndUnaccentedVietnamese() {
        when(provinceDAO.findAllByOrderByCodeAsc()).thenReturn(sampleProvinces);

        List<VnProvince> hcmAlias = locationService.getProvinces("hcm");
        assertEquals(1, hcmAlias.size());
        assertEquals("79", hcmAlias.get(0).getCode());

        List<VnProvince> dongNaiUnaccented = locationService.getProvinces("dong nai");
        assertEquals(1, dongNaiUnaccented.size());
        assertEquals("75", dongNaiUnaccented.get(0).getCode());

        Optional<VnProvince> matchedLegacyName = locationService.findProvinceByCodeOrName("TP. Hồ Chí Minh");
        assertTrue(matchedLegacyName.isPresent());
        assertEquals("79", matchedLegacyName.get().getCode());
    }

    @Test
    void searchWardsSupportsUnaccentedAndPostalCodeLookup() {
        when(provinceDAO.findAllByOrderByCodeAsc()).thenReturn(sampleProvinces);
        when(wardDAO.findByProvinceCodeOrderByCodeAsc("79")).thenReturn(hcmWards);

        List<VnWard> byName = locationService.getWardsByProvince("79", "sai gon");
        assertEquals(1, byName.size());
        assertEquals("26740", byName.get(0).getCode());

        List<VnWard> byPostal = locationService.getWardsByProvince("79", "71108");
        assertEquals(1, byPostal.size());
        assertEquals("Phường An Khánh", byPostal.get(0).getFullName());

        // VULN-M07: Unknown province code must return empty without querying or caching
        List<VnWard> unknown = locationService.getWardsByProvince("999999", null);
        assertTrue(unknown.isEmpty());
    }

    @Test
    void accountAddressStripsLegacyPlaceholdersAndPreservesStructuredCodes() {
        AccountAddress legacy = new AccountAddress();
        legacy.setStreet("123 Nguyễn Huệ");
        legacy.setWard("Chưa cập nhật");
        legacy.setProvince("Việt Nam");

        assertTrue(legacy.isNeedsLocationUpdate());
        assertEquals("123 Nguyễn Huệ", legacy.getFullAddress());

        AccountAddress clean = new AccountAddress();
        clean.setStreet("123 Nguyễn Huệ");
        clean.setWard("Phường Sài Gòn");
        clean.setWardCode("26740");
        clean.setProvince("Thành phố Hồ Chí Minh");
        clean.setProvinceCode("79");
        clean.setPostalCode("71016");
        clean.setIsDefault(true);

        assertFalse(clean.isNeedsLocationUpdate());
        assertEquals("123 Nguyễn Huệ, Phường Sài Gòn, Thành phố Hồ Chí Minh", clean.getFullAddress());

        Account account = new Account();
        account.setId("u_test");
        account.setFullname("Nguyễn Văn A");
        account.setPhone("0901234567");
        clean.setAccount(account);
        account.getAddresses().add(clean);

        // Re-setting the exact same formatted string must preserve structured codes
        account.setAddress(clean.getFullAddress());
        assertEquals("79", clean.getProvinceCode());
        assertEquals("26740", clean.getWardCode());
        assertEquals("71016", clean.getPostalCode());
    }
}
