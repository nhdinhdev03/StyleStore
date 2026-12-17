package com.shopethethao.dto;

import java.util.List;

import lombok.Data;

@Data
public class UpdateAccountRolesRequest {
    private List<Long> roleIds;
    private List<String> roles;
    private String reason;
}
