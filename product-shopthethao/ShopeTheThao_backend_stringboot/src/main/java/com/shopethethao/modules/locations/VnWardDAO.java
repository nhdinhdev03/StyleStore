package com.shopethethao.modules.locations;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface VnWardDAO extends JpaRepository<VnWard, String> {
    List<VnWard> findByProvinceCodeOrderByCodeAsc(String provinceCode);
    List<VnWard> findAllByOrderByProvinceCodeAscCodeAsc();
}
