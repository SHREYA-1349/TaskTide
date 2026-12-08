package com.tasktide.backend.repository;

import com.tasktide.backend.goal.Goal;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GoalRepository extends JpaRepository<Goal, Long> {
    java.util.List<Goal> findByOwner_Id(Long ownerId);
    java.util.Optional<Goal> findByIdAndOwner_Id(Long id, Long ownerId);

    @Query("select g from Goal g where g.owner.id = :ownerId and "
            + "(lower(g.title) like lower(concat('%', :query, '%')) "
            + "or lower(coalesce(g.description, '')) like lower(concat('%', :query, '%')) "
            + "or lower(coalesce(g.category, '')) like lower(concat('%', :query, '%'))) "
            + "order by g.updatedAt desc")
    List<Goal> searchOwned(@Param("ownerId") Long ownerId, @Param("query") String query, Pageable pageable);
}
