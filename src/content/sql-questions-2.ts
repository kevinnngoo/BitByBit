import { predictSql } from "./helpers";
import type { QuestionInput } from "./schema";
import { customers, employees, orders, scores } from "./sql-questions";

/**
 * Batch 2 of original BitByBit SQL questions: brings every skill to six
 * questions. Each runs on PostgreSQL (PGlite) in `npm run verify:questions`.
 */
export const SQL_QUESTIONS_2: QuestionInput[] = [
  // SELECT & WHERE -----------------------------------------------------------
  predictSql({
    id: "sql-between",
    topic: "sql-select",
    subtopic: "BETWEEN",
    difficulty: 1,
    tables: [employees],
    query: `SELECT name FROM employees
WHERE salary BETWEEN 80 AND 100
ORDER BY name;`,
    options: ["Dee", "Ben\nDee", "Ben\nCy\nDee", "Cy\nDee"],
    correct: 2,
    explanation: "BETWEEN includes both ends: 80 <= salary <= 100. That's Ben (100), Cy (80) and Dee (90).",
    objective: "Know that BETWEEN is inclusive.",
    tags: ["BETWEEN"],
  }),
  predictSql({
    id: "sql-distinct",
    topic: "sql-select",
    subtopic: "DISTINCT",
    difficulty: 2,
    tables: [employees],
    query: `SELECT DISTINCT dept FROM employees
ORDER BY dept;`,
    options: ["eng\nsales", "eng\nsales\nNULL", "NULL\neng\nsales", "eng\neng\nsales\nsales\nNULL"],
    correct: 1,
    explanation:
      "DISTINCT keeps one row per value, and it treats all NULLs as one group, so NULL appears once. PostgreSQL sorts NULLs last in ascending order.",
    objective: "Remove duplicate rows with DISTINCT, NULL included.",
    tags: ["DISTINCT", "NULL"],
  }),
  predictSql({
    id: "sql-alias-in-where",
    topic: "sql-select",
    subtopic: "aliases",
    difficulty: 3,
    tables: [employees],
    query: `SELECT name, salary * 2 AS doubled
FROM employees
WHERE doubled > 200;`,
    options: ["Ana|240", "Ana|240\nBen|200", "Error", "(no rows)"],
    correct: 2,
    explanation:
      "WHERE is evaluated before SELECT, so the alias doubled doesn't exist yet: the query fails. Repeat the expression (WHERE salary * 2 > 200) or wrap it in a subquery.",
    objective: "Know that SELECT aliases can't be used in WHERE.",
    tags: ["alias", "WHERE"],
  }),

  // NULL ---------------------------------------------------------------------
  predictSql({
    id: "sql-is-null",
    topic: "sql-null",
    subtopic: "IS NULL",
    difficulty: 1,
    tables: [employees],
    query: `SELECT name FROM employees
WHERE dept IS NULL;`,
    options: ["(no rows)", "Eli", "Error", "NULL"],
    correct: 1,
    explanation: "IS NULL is the way to find missing values. (dept = NULL would match nothing, because comparing with NULL is never true.)",
    objective: "Find missing values with IS NULL.",
    tags: ["IS NULL"],
  }),
  predictSql({
    id: "sql-null-arithmetic",
    topic: "sql-null",
    subtopic: "arithmetic",
    difficulty: 2,
    tables: [scores],
    query: `SELECT player, points + 5 AS bonus
FROM scores
ORDER BY player;`,
    options: ["ana|15\nben|5\ncy|35", "ana|15\ncy|35", "ana|15\nben|NULL\ncy|35", "Error"],
    correct: 2,
    explanation:
      "Any arithmetic with NULL gives NULL: unknown + 5 is still unknown. Use COALESCE(points, 0) + 5 if a missing score should count as 0.",
    objective: "Know that NULL spreads through arithmetic.",
    tags: ["NULL", "COALESCE"],
  }),
  predictSql({
    id: "sql-not-equal-skips-null",
    topic: "sql-null",
    subtopic: "comparisons",
    difficulty: 3,
    tables: [employees],
    query: `SELECT COUNT(*) FROM employees
WHERE dept <> 'eng';`,
    options: ["3", "2", "5", "1"],
    correct: 1,
    explanation:
      "For Eli, NULL <> 'eng' is unknown, not true, so the row is filtered out. Only Cy and Dee match. Add OR dept IS NULL (or use IS DISTINCT FROM) to include missing values.",
    objective: "Remember that NULL rows fail every comparison.",
    tags: ["NULL", "<>"],
  }),

  // ORDER BY & LIMIT ---------------------------------------------------------
  predictSql({
    id: "sql-desc-nulls-first",
    topic: "sql-sorting",
    subtopic: "NULL ordering",
    difficulty: 3,
    tables: [scores],
    query: `SELECT player FROM scores
ORDER BY points DESC;`,
    options: ["cy\nana\nben", "cy\nana", "ben\ncy\nana", "ana\ncy\nben"],
    correct: 2,
    explanation:
      "PostgreSQL treats NULL as larger than any value, so NULLs come last ascending and first descending. Add NULLS LAST to put ben at the end.",
    objective: "Control where NULLs sort with NULLS FIRST / NULLS LAST.",
    tags: ["ORDER BY", "NULLS LAST"],
  }),
  predictSql({
    id: "sql-order-by-alias",
    topic: "sql-sorting",
    subtopic: "aliases",
    difficulty: 2,
    tables: [employees],
    query: `SELECT name, salary / 10 AS band
FROM employees
ORDER BY band DESC, name
LIMIT 3;`,
    options: ["Ana|12\nBen|10\nDee|9", "Error", "Ana|12.0\nBen|10.0\nDee|9.0", "Eli|7\nCy|8\nDee|9"],
    correct: 0,
    explanation:
      "ORDER BY runs after SELECT, so unlike WHERE it can use the alias band. Dividing two integers gives an integer in PostgreSQL, so 120 / 10 is 12.",
    objective: "Sort by a SELECT alias.",
    tags: ["ORDER BY", "alias"],
  }),
  predictSql({
    id: "sql-order-by-position",
    topic: "sql-sorting",
    subtopic: "positions",
    difficulty: 2,
    tables: [employees],
    query: `SELECT name, salary FROM employees
ORDER BY 2
LIMIT 2;`,
    options: ["Ana|120\nBen|100", "Eli|70\nCy|80", "Ana|120\nBen|100\nCy|80", "Error"],
    correct: 1,
    explanation:
      "ORDER BY 2 means \"the second column in the SELECT list\", salary, ascending. Handy in quick queries, but naming the column is clearer and survives edits to the SELECT list.",
    objective: "Read ORDER BY column positions.",
    tags: ["ORDER BY", "LIMIT"],
  }),

  // Aggregates ---------------------------------------------------------------
  predictSql({
    id: "sql-sum-count-null",
    topic: "sql-aggregates",
    subtopic: "NULL",
    difficulty: 2,
    tables: [scores],
    query: `SELECT SUM(points) AS total, COUNT(points) AS scored, COUNT(*) AS players
FROM scores;`,
    options: ["NULL|2|3", "40|3|3", "40|2|3", "40|2|2"],
    correct: 2,
    explanation: "SUM and COUNT(column) skip NULLs. COUNT(*) counts rows, so ben's row still counts there.",
    objective: "Know how aggregates treat NULL.",
    tags: ["SUM", "COUNT"],
  }),
  predictSql({
    id: "sql-count-distinct",
    topic: "sql-aggregates",
    subtopic: "COUNT DISTINCT",
    difficulty: 2,
    tables: [employees],
    query: `SELECT COUNT(DISTINCT dept) FROM employees;`,
    options: ["3", "5", "2", "1"],
    correct: 2,
    explanation: "COUNT(DISTINCT dept) counts different non-NULL values: eng and sales. Eli's NULL isn't counted.",
    objective: "Count distinct values with COUNT(DISTINCT ...).",
    tags: ["COUNT", "DISTINCT"],
  }),
  predictSql({
    id: "sql-aggregate-no-rows",
    topic: "sql-aggregates",
    subtopic: "empty input",
    difficulty: 3,
    tables: [employees],
    query: `SELECT COUNT(*) AS n, SUM(salary) AS total
FROM employees
WHERE salary > 500;`,
    options: ["(no rows)", "0|0", "0|NULL", "NULL|NULL"],
    correct: 2,
    explanation:
      "Aggregates without GROUP BY always return one row, even with no input. COUNT of nothing is 0, but SUM of nothing is NULL. Wrap it in COALESCE(SUM(salary), 0) when you need a number.",
    objective: "Know what aggregates return for no rows.",
    tags: ["SUM", "COALESCE"],
  }),

  // GROUP BY & HAVING --------------------------------------------------------
  predictSql({
    id: "sql-group-by-null",
    topic: "sql-grouping",
    subtopic: "NULL groups",
    difficulty: 2,
    tables: [employees],
    query: `SELECT dept, COUNT(*) AS n
FROM employees
GROUP BY dept
ORDER BY dept;`,
    options: ["eng|2\nsales|2", "eng|2\nsales|2\nNULL|1", "NULL|1\neng|2\nsales|2", "eng|2\nsales|3"],
    correct: 1,
    explanation: "GROUP BY puts all NULLs into one group of their own, so Eli shows up as a NULL department. Ascending order puts it last.",
    objective: "Know that GROUP BY makes one group for NULL.",
    tags: ["GROUP BY", "NULL"],
  }),
  predictSql({
    id: "sql-where-before-group",
    topic: "sql-grouping",
    subtopic: "WHERE vs HAVING",
    difficulty: 2,
    tables: [employees],
    query: `SELECT dept, SUM(salary) AS total
FROM employees
WHERE salary > 85
GROUP BY dept
ORDER BY dept;`,
    options: ["eng|220\nsales|170", "eng|220", "eng|220\nsales|90", "eng|220\nsales|90\nNULL|70"],
    correct: 2,
    explanation:
      "WHERE filters rows before grouping, so Cy (80) and Eli (70) are dropped first. Sales then only has Dee's 90. HAVING would filter whole groups after summing.",
    objective: "Know that WHERE filters rows before GROUP BY.",
    tags: ["WHERE", "GROUP BY"],
  }),
  predictSql({
    id: "sql-having-count",
    topic: "sql-grouping",
    subtopic: "HAVING",
    difficulty: 2,
    tables: [orders],
    query: `SELECT customer_id, COUNT(*) AS n
FROM orders
GROUP BY customer_id
HAVING COUNT(*) > 1;`,
    options: ["1|2\n2|1\n4|1", "1|2", "2|1", "Error"],
    correct: 1,
    explanation: "Each customer_id becomes one group. HAVING keeps only groups with more than one order: customer 1, with 2.",
    objective: "Filter groups with HAVING.",
    tags: ["HAVING", "COUNT"],
  }),

  // Joins --------------------------------------------------------------------
  predictSql({
    id: "sql-join-group-sum",
    topic: "sql-joins",
    subtopic: "join + aggregate",
    difficulty: 2,
    tables: [customers, orders],
    query: `SELECT c.name, SUM(o.total) AS spent
FROM customers c
JOIN orders o ON o.customer_id = c.id
GROUP BY c.name
ORDER BY c.name;`,
    options: ["Ana|70\nBen|70", "Ana|50\nBen|70", "Ana|70\nBen|70\nCy|NULL", "Ana|70\nBen|70\nCy|0"],
    correct: 0,
    explanation:
      "The inner join pairs each order with its customer, then SUM adds them up per name: Ana 50 + 20, Ben 70. Cy has no orders and order 13's customer doesn't exist, so neither appears.",
    objective: "Total related rows with a join and GROUP BY.",
    tags: ["JOIN", "SUM"],
  }),
  predictSql({
    id: "sql-left-join-count-column",
    topic: "sql-joins",
    subtopic: "LEFT JOIN + COUNT",
    difficulty: 3,
    tables: [customers, orders],
    query: `SELECT c.name, COUNT(o.id) AS n
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.name
ORDER BY c.name;`,
    options: ["Ana|2\nBen|1\nCy|1", "Ana|2\nBen|1", "Ana|2\nBen|1\nCy|NULL", "Ana|2\nBen|1\nCy|0"],
    correct: 3,
    explanation:
      "The LEFT JOIN keeps Cy, with NULLs for the order columns. COUNT(o.id) skips that NULL, giving 0. COUNT(*) would count the row itself and wrongly report 1.",
    objective: "Count matches after a LEFT JOIN with COUNT(column).",
    tags: ["LEFT JOIN", "COUNT"],
  }),
  predictSql({
    id: "sql-cross-join-count",
    topic: "sql-joins",
    subtopic: "missing join condition",
    difficulty: 2,
    tables: [customers, orders],
    query: `SELECT COUNT(*) FROM customers, orders;`,
    options: ["3", "7", "4", "12"],
    correct: 3,
    explanation:
      "Listing two tables without a join condition pairs every row with every row: 3 customers x 4 orders = 12. A forgotten ON clause is a common cause of inflated totals.",
    objective: "Recognize an accidental cross join.",
    tags: ["CROSS JOIN"],
  }),

  // Subqueries ---------------------------------------------------------------
  predictSql({
    id: "sql-in-subquery",
    topic: "sql-subqueries",
    subtopic: "IN",
    difficulty: 1,
    tables: [customers, orders],
    query: `SELECT name FROM customers
WHERE id IN (SELECT customer_id FROM orders WHERE total > 30)
ORDER BY name;`,
    options: ["Ben", "Ana\nBen", "Ana\nBen\nCy", "Ana"],
    correct: 1,
    explanation: "The subquery finds customers with an order over 30: 1 (order 10) and 2 (order 12). The outer query returns their names.",
    objective: "Filter with an IN subquery.",
    tags: ["IN", "subquery"],
  }),
  predictSql({
    id: "sql-scalar-subquery-many-rows",
    topic: "sql-subqueries",
    subtopic: "scalar subquery",
    difficulty: 3,
    tables: [customers, orders],
    query: `SELECT name FROM customers
WHERE id = (SELECT customer_id FROM orders);`,
    options: ["Ana", "Ana\nBen", "(no rows)", "Error"],
    correct: 3,
    explanation:
      "With =, the subquery must return at most one row, but it returns four. PostgreSQL raises \"more than one row returned by a subquery\". Use IN to compare against a list.",
    objective: "Use IN, not =, when a subquery can return many rows.",
    tags: ["subquery", "IN"],
  }),
  predictSql({
    id: "sql-subquery-in-from",
    topic: "sql-subqueries",
    subtopic: "derived tables",
    difficulty: 2,
    tables: [orders],
    query: `SELECT MAX(n) FROM (
  SELECT customer_id, COUNT(*) AS n
  FROM orders
  GROUP BY customer_id
) AS per_customer;`,
    options: ["4", "1", "2", "3"],
    correct: 2,
    explanation:
      "The inner query counts orders per customer (2, 1, 1). The outer query treats that result as a table and takes its maximum. You can't nest aggregates directly, as in MAX(COUNT(*)).",
    objective: "Aggregate over an aggregate with a subquery in FROM.",
    tags: ["subquery", "MAX"],
  }),

  // INSERT, UPDATE, DELETE ---------------------------------------------------
  predictSql({
    id: "sql-insert-then-join",
    topic: "sql-modifying",
    subtopic: "INSERT",
    difficulty: 2,
    tables: [customers, orders],
    query: `INSERT INTO customers (id, name) VALUES (4, 'Dee');
SELECT c.name, o.total
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE c.id = 4;`,
    options: ["(no rows)", "Dee|15", "Dee|NULL", "Error"],
    correct: 1,
    explanation:
      "Order 13 already pointed at customer 4, who didn't exist. Once Dee is inserted with id 4, the join finds the match. A foreign key constraint would have refused that order in the first place.",
    objective: "Insert a row and see it join with existing data.",
    tags: ["INSERT", "JOIN"],
  }),
  predictSql({
    id: "sql-delete-null-survives",
    topic: "sql-modifying",
    subtopic: "DELETE",
    difficulty: 3,
    tables: [employees],
    query: `DELETE FROM employees WHERE dept <> 'eng';
SELECT COUNT(*) FROM employees;`,
    options: ["2", "3", "0", "5"],
    correct: 1,
    explanation:
      "The two sales rows are deleted, but for Eli, NULL <> 'eng' isn't true, so the row stays. 5 - 2 = 3. Check with a SELECT using the same WHERE before you delete.",
    objective: "Predict which rows a DELETE's WHERE matches, NULL included.",
    tags: ["DELETE", "NULL"],
  }),
  predictSql({
    id: "sql-update-returning",
    topic: "sql-modifying",
    subtopic: "RETURNING",
    difficulty: 2,
    tables: [employees],
    query: `UPDATE employees
SET salary = salary + 5
WHERE dept = 'eng'
RETURNING name, salary;`,
    options: ["Ana|120\nBen|100", "UPDATE 2", "Ana|125\nBen|105", "Error"],
    correct: 2,
    explanation:
      "RETURNING (a PostgreSQL feature, also in SQLite) gives back the changed rows with their new values, so you don't need a second SELECT to see what an UPDATE did.",
    objective: "See the rows an UPDATE changed with RETURNING.",
    tags: ["UPDATE", "RETURNING"],
  }),
];
