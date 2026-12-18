package com.shopethethao.modules.locations;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface VnProvinceDAO extends JpaRepository<VnProvince, String> {
    List<VnProvince> findAllByOrderByCodeAsc();
}
