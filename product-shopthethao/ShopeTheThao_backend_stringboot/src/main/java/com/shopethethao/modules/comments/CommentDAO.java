package com.shopethethao.modules.comments;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentDAO extends JpaRepository<Comment, Integer> {
    List<Comment> findByProduct_IdOrderByIdDesc(Integer productId);

    List<Comment> findByProduct_IdAndIsHiddenFalseOrderByIdDesc(Integer productId);
}
