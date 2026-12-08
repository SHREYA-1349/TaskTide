package com.tasktide.backend.search;

import java.util.List;

public final class SearchDtos {
    private SearchDtos() { }

    public record Hit(String type, Long id, String title, String description, String targetPath) { }
    public record Results(String query, List<Hit> results) { }
}
