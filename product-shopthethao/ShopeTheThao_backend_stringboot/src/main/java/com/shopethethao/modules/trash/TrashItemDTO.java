package com.shopethethao.modules.trash;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TrashItemDTO {
    private String id;
    private String module;
    private String moduleLabel;
    private String title;
    private String subtitle;
    private String previousStatus;
    private LocalDateTime deletedAt;
    private String deletedBy;
}
