package com.tasktide.backend.repository;

import com.tasktide.backend.habit.Habit;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HabitRepository extends JpaRepository<Habit, Long> {
    java.util.List<Habit> findByOwner_Id(Long ownerId);
    java.util.Optional<Habit> findByIdAndOwner_Id(Long id, Long ownerId);

    @Query("select h from Habit h where h.owner.id = :ownerId and "
            + "(lower(h.name) like lower(concat('%', :query, '%')) "
            + "or lower(coalesce(h.description, '')) like lower(concat('%', :query, '%')) "
            + "or lower(coalesce(h.category, '')) like lower(concat('%', :query, '%'))) "
            + "order by h.updatedAt desc")
    List<Habit> searchOwned(@Param("ownerId") Long ownerId, @Param("query") String query, Pageable pageable);
}
