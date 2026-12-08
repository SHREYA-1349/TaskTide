
package com.tasktide.backend.repository;

import com.tasktide.backend.task.Task;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByProject_Id(Long projectId);
    List<Task> findByProject_IdAndOwner_Id(Long projectId, Long ownerId);
    List<Task> findByGoal_IdAndOwner_Id(Long goalId, Long ownerId);
    List<Task> findByOwner_Id(Long ownerId);
    java.util.Optional<Task> findByIdAndOwner_Id(Long id, Long ownerId);
    boolean existsByIdAndOwner_Id(Long id, Long ownerId);

    @Query("select t from Task t where t.owner.id = :ownerId and "
            + "(lower(t.title) like lower(concat('%', :query, '%')) "
            + "or lower(coalesce(t.description, '')) like lower(concat('%', :query, '%'))) "
            + "order by t.createdAt desc")
    List<Task> searchOwned(@Param("ownerId") Long ownerId, @Param("query") String query, Pageable pageable);
}
