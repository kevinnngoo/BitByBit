import type { Topic } from "./schema";

/** SQL curriculum, in suggested learning order. Questions run on PostgreSQL. */
export const SQL_TOPICS: Topic[] = [
  { id: "sql-select", name: "SELECT & WHERE", order: 1, group: "Querying", language: "sql" },
  { id: "sql-null", name: "NULL", order: 2, group: "Querying", language: "sql" },
  { id: "sql-sorting", name: "ORDER BY & LIMIT", order: 3, group: "Querying", language: "sql" },
  { id: "sql-aggregates", name: "Aggregates", order: 4, group: "Summarizing", language: "sql" },
  { id: "sql-grouping", name: "GROUP BY & HAVING", order: 5, group: "Summarizing", language: "sql" },
  { id: "sql-joins", name: "Joins", order: 6, group: "Combining tables", language: "sql" },
  { id: "sql-subqueries", name: "Subqueries", order: 7, group: "Combining tables", language: "sql" },
  { id: "sql-modifying", name: "INSERT, UPDATE, DELETE", order: 8, group: "Changing data", language: "sql" },
];
