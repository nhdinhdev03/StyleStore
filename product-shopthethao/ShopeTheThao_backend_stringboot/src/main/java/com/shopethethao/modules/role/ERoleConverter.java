package com.shopethethao.modules.role;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = false)
public class ERoleConverter implements AttributeConverter<ERole, String> {

    @Override
    public String convertToDatabaseColumn(ERole attribute) {
        return attribute != null ? attribute.name() : null;
    }

    @Override
    public ERole convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.trim().isEmpty()) {
            return null;
        }
        return ERole.fromString(dbData.trim());
    }
}
