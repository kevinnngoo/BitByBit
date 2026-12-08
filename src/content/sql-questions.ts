import { choiceIn, predictSql, sqlSetup, type SqlTable } from "./helpers";
import type { QuestionInput } from "./schema";

/**
 * Original BitByBit SQL questions. Each runs on PostgreSQL (PGlite) in
 * `npm run verify:questions`; the tables shown above the query are the data it runs on.
 */

export const employees: SqlTable = {
  name: "employees",
  columns: ["id integer", "name text", "dept text", "salary integer"],
  rows: [
    [1, "Ana", "eng", 120],
    [2, "Ben", "eng", 100],
    [3, "Cy", "sales", 80],
    [4, "Dee", "sales", 90],
    [5, "Eli", null, 70],
  ],
};

export const scores: SqlTable = {
  name: "scores",
  columns: ["player text", "points integer"],
  rows: [
    ["ana", 10],
    ["ben", null],
    ["cy", 30],
  ],
};

export const customers: SqlTable = {
  name: "customers",
  columns: ["id integer", "name text"],
  rows: [
    [1, "Ana"],
    [2, "Ben"],
    [3, "Cy"],
  ],
};

export const orders: SqlTable = {
  name: "orders",
  columns: ["id integer", "customer_id integer", "total integer"],
  rows: [
    [10, 1, 50],
    [11, 1, 20],
    [12, 2, 70],
    [13, 4, 15],
  ],
};

export const SQL_QUESTIONS: QuestionInput[] = [
  // SELECT & WHERE -----------------------------------------------------------
  predictSql({
    id: "sql-where-and-or",
    topic: "sql-select",
    subtopic: "AND / OR",
    difficulty: 2,
    tables: [employees],
    query: `SELECT name FROM employees
WHERE dept = 'eng' OR dept = 'sales' AND salary > 85
ORDER BY id;`,
    options: ["Ana\nBen\nDee", "Dee", "Ana\nDee", "Ana\nBen\nCy\nDee"],
    correct: 0,
    explanation:
      "AND binds tighter than OR, so this reads as dept = 'eng' OR (dept = 'sales' AND salary > 85). Both engineers match, plus Dee. Add parentheses whenever you mix AND and OR.",
    objective: "Remember that AND is evaluated before OR.",
    tags: ["WHERE", "precedence"],
  }),
  predictSql({
    id: "sql-in-list",
    topic: "sql-select",
    subtopic: "IN",
    difficulty: 1,
    tables: [employees],
    query: `SELECT COUNT(*) FROM employees WHERE id IN (1, 3, 9);`,
    options: ["2", "3", "1", "Error"],
    correct: 0,
    explanation: "IN matches any value in the list. Ids 1 and 3 exist; 9 doesn't, so two rows match.",
    objective: "Filter against a list of values with IN.",
    tags: ["IN"],
  }),
  predictSql({
    id: "sql-like",
    topic: "sql-select",
    subtopic: "LIKE",
    difficulty: 1,
    tables: [employees],
    query: `SELECT name FROM employees WHERE name LIKE '_e%' ORDER BY name;`,
    options: ["Ben\nDee", "Dee", "Ben\nDee\nEli", "Eli"],
    correct: 0,
    explanation:
      "In LIKE, _ matches exactly one character and % matches any number. '_e%' means the second letter is e: Ben and Dee. Eli's second letter is l.",
    objective: "Use _ and % wildcards with LIKE.",
    tags: ["LIKE"],
  }),

  // NULL ---------------------------------------------------------------------
  predictSql({
    id: "sql-null-equals",
    topic: "sql-null",
    subtopic: "comparisons",
    difficulty: 2,
    tables: [employees],
    query: `SELECT COUNT(*) FROM employees WHERE dept = NULL;`,
    options: ["0", "1", "5", "Error"],
    correct: 0,
    explanation:
      "Comparing anything with = NULL gives NULL (unknown), never true, so no rows match. Use dept IS NULL to find Eli.",
    objective: "Test for missing values with IS NULL.",
    tags: ["NULL", "IS NULL"],
  }),
  predictSql({
    id: "sql-not-equal-null",
    topic: "sql-null",
    subtopic: "comparisons",
    difficulty: 3,
    tables: [employees],
    query: `SELECT COUNT(*) FROM employees WHERE dept <> 'eng';`,
    options: ["2", "3", "5", "0"],
    correct: 0,
    explanation:
      "Eli's dept is NULL, and NULL <> 'eng' is unknown, not true, so Eli is left out. Only Cy and Dee match. Add OR dept IS NULL if you want Eli too.",
    objective: "Remember that NULL rows drop out of <> comparisons.",
    tags: ["NULL", "<>"],
  }),
  predictSql({
    id: "sql-coalesce",
    topic: "sql-null",
    subtopic: "COALESCE",
    difficulty: 1,
    tables: [employees],
    query: `SELECT COALESCE(dept, 'none') FROM employees WHERE id = 5;`,
    options: ["none", "NULL", "Eli", "Error"],
    correct: 0,
    explanation: "COALESCE returns its first non-NULL argument. Eli's dept is NULL, so the fallback 'none' is used.",
    objective: "Replace NULLs with a default using COALESCE.",
    tags: ["COALESCE"],
  }),

  // ORDER BY & LIMIT ---------------------------------------------------------
  predictSql({
    id: "sql-order-limit",
    topic: "sql-sorting",
    subtopic: "LIMIT",
    difficulty: 1,
    tables: [employees],
    query: `SELECT name FROM employees ORDER BY salary DESC LIMIT 2;`,
    options: ["Ana\nBen", "Eli\nCy", "Ana\nDee", "Ana"],
    correct: 0,
    explanation: "DESC sorts from highest salary down (120, 100, …), and LIMIT 2 keeps the first two rows.",
    objective: "Get the top N rows with ORDER BY … DESC LIMIT N.",
    tags: ["ORDER BY", "LIMIT"],
  }),
  predictSql({
    id: "sql-order-multiple",
    topic: "sql-sorting",
    subtopic: "multiple columns",
    difficulty: 2,
    tables: [employees],
    query: `SELECT name FROM employees
WHERE dept IS NOT NULL
ORDER BY dept DESC, salary;`,
    options: ["Cy\nDee\nBen\nAna", "Dee\nCy\nAna\nBen", "Ben\nAna\nCy\nDee", "Cy\nDee\nAna\nBen"],
    correct: 0,
    explanation:
      "Rows sort by dept descending first ('sales' before 'eng'). Within each dept, ties are broken by salary ascending: Cy (80) before Dee (90), Ben (100) before Ana (120).",
    objective: "Sort by several columns with different directions.",
    tags: ["ORDER BY"],
  }),
  predictSql({
    id: "sql-offset",
    topic: "sql-sorting",
    subtopic: "OFFSET",
    difficulty: 2,
    tables: [employees],
    query: `SELECT id FROM employees ORDER BY id LIMIT 2 OFFSET 2;`,
    options: ["3\n4", "2\n3", "1\n2", "4\n5"],
    correct: 0,
    explanation: "OFFSET 2 skips the first two rows (ids 1 and 2), then LIMIT 2 returns the next two. This is how simple pagination works.",
    objective: "Page through results with LIMIT and OFFSET.",
    tags: ["OFFSET", "pagination"],
  }),

  // Aggregates ---------------------------------------------------------------
  predictSql({
    id: "sql-count-star-vs-column",
    topic: "sql-aggregates",
    subtopic: "COUNT",
    difficulty: 2,
    tables: [scores],
    query: `SELECT COUNT(*) AS all_rows, COUNT(points) AS with_points FROM scores;`,
    options: ["3|2", "3|3", "2|2", "2|3"],
    correct: 0,
    explanation: "COUNT(*) counts rows. COUNT(column) counts only non-NULL values in that column, so Ben's NULL isn't counted.",
    objective: "Tell COUNT(*) apart from COUNT(column).",
    tags: ["COUNT", "NULL"],
  }),
  predictSql({
    id: "sql-avg-ignores-null",
    topic: "sql-aggregates",
    subtopic: "AVG",
    difficulty: 3,
    tables: [scores],
    query: `SELECT AVG(points)::int AS avg_points, SUM(points) AS total FROM scores;`,
    options: ["20|40", "13|40", "20|NULL", "13|NULL"],
    correct: 0,
    explanation:
      "Aggregates skip NULLs. SUM adds 10 + 30 = 40, and AVG divides by the 2 non-NULL values, giving 20, not 40 / 3. Use COALESCE(points, 0) if missing should count as zero.",
    objective: "Know that aggregate functions ignore NULLs.",
    tags: ["AVG", "SUM", "NULL"],
  }),
  predictSql({
    id: "sql-max-min",
    topic: "sql-aggregates",
    subtopic: "MIN / MAX",
    difficulty: 1,
    tables: [employees],
    query: `SELECT MAX(salary) - MIN(salary) FROM employees;`,
    options: ["50", "120", "70", "40"],
    correct: 0,
    explanation: "MAX(salary) is 120 and MIN(salary) is 70, so the difference is 50.",
    objective: "Combine aggregates in one expression.",
    tags: ["MIN", "MAX"],
  }),

  // GROUP BY & HAVING --------------------------------------------------------
  predictSql({
    id: "sql-group-by-count",
    topic: "sql-grouping",
    subtopic: "GROUP BY",
    difficulty: 2,
    tables: [employees],
    query: `SELECT dept, COUNT(*) FROM employees
GROUP BY dept
ORDER BY dept;`,
    options: ["eng|2\nsales|2\nNULL|1", "eng|2\nsales|2", "NULL|1\neng|2\nsales|2", "eng|2\nsales|3"],
    correct: 0,
    explanation:
      "GROUP BY makes one row per distinct dept, and NULLs form their own group. In PostgreSQL, NULLs sort last in ascending order.",
    objective: "Count rows per group, including the NULL group.",
    tags: ["GROUP BY"],
  }),
  predictSql({
    id: "sql-having",
    topic: "sql-grouping",
    subtopic: "HAVING",
    difficulty: 2,
    tables: [employees],
    query: `SELECT dept FROM employees
GROUP BY dept
HAVING AVG(salary) > 100;`,
    options: ["eng", "eng\nsales", "sales", "Error"],
    correct: 0,
    explanation:
      "HAVING filters groups after aggregation. eng averages 110, sales 85, and the NULL group 70, so only eng remains. WHERE can't use aggregates; HAVING can.",
    objective: "Filter groups with HAVING.",
    tags: ["HAVING"],
  }),
  predictSql({
    id: "sql-group-by-missing-column",
    topic: "sql-grouping",
    subtopic: "rules",
    difficulty: 3,
    tables: [employees],
    query: `SELECT dept, name, COUNT(*) FROM employees GROUP BY dept;`,
    options: ["Error", "One row per department with the first name", "One row per employee", "eng|Ana|2"],
    correct: 0,
    explanation:
      "Every selected column must be grouped or aggregated. Each dept has several names, so PostgreSQL can't pick one and reports an error. Group by name too, or aggregate it (e.g. string_agg(name, ',')).",
    objective: "Select only grouped or aggregated columns.",
    tags: ["GROUP BY", "errors"],
  }),

  // Joins --------------------------------------------------------------------
  predictSql({
    id: "sql-inner-join",
    topic: "sql-joins",
    subtopic: "INNER JOIN",
    difficulty: 2,
    tables: [customers, orders],
    query: `SELECT COUNT(*) FROM customers c
JOIN orders o ON o.customer_id = c.id;`,
    options: ["3", "4", "2", "7"],
    correct: 0,
    explanation:
      "An inner join keeps only pairs that match. Ana has 2 orders and Ben has 1. Cy has none, and order 13 points at customer 4, who doesn't exist. That's 3 rows.",
    objective: "Count the rows an inner join produces.",
    tags: ["JOIN"],
  }),
  predictSql({
    id: "sql-left-join",
    topic: "sql-joins",
    subtopic: "LEFT JOIN",
    difficulty: 2,
    tables: [customers, orders],
    query: `SELECT c.name, COUNT(o.id) FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.name
ORDER BY c.name;`,
    options: ["Ana|2\nBen|1\nCy|0", "Ana|2\nBen|1", "Ana|2\nBen|1\nCy|1", "Ana|2\nBen|1\nCy|NULL"],
    correct: 0,
    explanation:
      "A LEFT JOIN keeps every customer. Cy has no orders, so o.id is NULL for that row, and COUNT(o.id) counts it as 0. COUNT(*) would have said 1.",
    objective: "Keep unmatched rows with LEFT JOIN and count them correctly.",
    tags: ["LEFT JOIN", "COUNT"],
  }),
  predictSql({
    id: "sql-anti-join",
    topic: "sql-joins",
    subtopic: "finding missing rows",
    difficulty: 3,
    tables: [customers, orders],
    query: `SELECT c.name FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;`,
    options: ["Cy", "Ana\nBen", "Cy\nDee", "Nothing (no rows)"],
    correct: 0,
    explanation:
      "LEFT JOIN plus WHERE right-side IS NULL finds rows with no match: customers who never ordered. Only Cy.",
    objective: "Find rows without a match using LEFT JOIN … IS NULL.",
    tags: ["anti-join"],
  }),

  // Subqueries ---------------------------------------------------------------
  predictSql({
    id: "sql-subquery-above-avg",
    topic: "sql-subqueries",
    subtopic: "scalar subquery",
    difficulty: 2,
    tables: [employees],
    query: `SELECT name FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY name;`,
    options: ["Ana\nBen", "Ana", "Ana\nBen\nDee", "Error"],
    correct: 0,
    explanation: "The subquery computes the average salary (92). Only Ana (120) and Ben (100) earn more.",
    objective: "Compare rows to an aggregate with a scalar subquery.",
    tags: ["subquery"],
  }),
  predictSql({
    id: "sql-not-in-null",
    topic: "sql-subqueries",
    subtopic: "NOT IN",
    difficulty: 3,
    tables: [
      customers,
      { name: "blocked", columns: ["customer_id integer"], rows: [[2], [null]] },
    ],
    query: `SELECT COUNT(*) FROM customers
WHERE id NOT IN (SELECT customer_id FROM blocked);`,
    options: ["0", "2", "1", "3"],
    correct: 0,
    explanation:
      "If the subquery returns a NULL, x NOT IN (...) can never be true: comparing x with NULL is unknown. So no rows match. Use NOT EXISTS, or filter out NULLs in the subquery.",
    objective: "Avoid NOT IN with subqueries that can return NULL.",
    tags: ["NOT IN", "NULL", "gotcha"],
  }),
  predictSql({
    id: "sql-exists",
    topic: "sql-subqueries",
    subtopic: "EXISTS",
    difficulty: 2,
    tables: [customers, orders],
    query: `SELECT name FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id AND o.total > 40)
ORDER BY name;`,
    options: ["Ana\nBen", "Ana", "Ben", "Ana\nBen\nCy"],
    correct: 0,
    explanation:
      "EXISTS is true when the correlated subquery finds at least one row. Ana has a 50 order and Ben a 70 order; Cy has none.",
    objective: "Check for related rows with EXISTS.",
    tags: ["EXISTS"],
  }),

  // INSERT, UPDATE, DELETE ---------------------------------------------------
  predictSql({
    id: "sql-update-where",
    topic: "sql-modifying",
    subtopic: "UPDATE",
    difficulty: 1,
    tables: [employees],
    query: `UPDATE employees SET salary = salary + 10 WHERE dept = 'sales';
SELECT SUM(salary) FROM employees;`,
    options: ["480", "460", "470", "530"],
    correct: 0,
    explanation: "Salaries start at 460 in total. The update raises the two sales salaries by 10 each, adding 20: 480.",
    objective: "Update only the rows matched by WHERE.",
    tags: ["UPDATE"],
  }),
  predictSql({
    id: "sql-delete-no-where",
    topic: "sql-modifying",
    subtopic: "DELETE",
    difficulty: 1,
    tables: [scores],
    query: `DELETE FROM scores;
SELECT COUNT(*) FROM scores;`,
    options: ["0", "3", "Error", "1"],
    correct: 0,
    explanation:
      "DELETE without WHERE removes every row. The table still exists, just empty. Always write the WHERE (or run a SELECT with it) before deleting.",
    objective: "Always check the WHERE clause before DELETE or UPDATE.",
    tags: ["DELETE"],
  }),
  choiceIn("sql", {
    id: "sql-primary-key-violation",
    topic: "sql-modifying",
    subtopic: "constraints",
    difficulty: 2,
    type: "concept",
    prompt: "users.id is the primary key and a row with id 1 already exists. What happens with this insert?",
    code: `INSERT INTO users (id, email) VALUES (1, 'new@example.com');`,
    options: [
      "It fails with a unique-constraint error and nothing is inserted",
      "It replaces the existing row with id 1",
      "It inserts a second row with id 1",
      "It inserts the row with the next free id",
    ],
    correct: 0,
    explanation:
      "A primary key must be unique, so the database rejects the insert. To update-or-insert, use INSERT … ON CONFLICT (id) DO UPDATE in PostgreSQL.",
    objective: "Know what primary key constraints guarantee.",
    tags: ["primary key", "constraints"],
    checks: [
      {
        kind: "throws",
        program: `${sqlSetup([{ name: "users", columns: ["id integer primary key", "email text"], rows: [[1, "a@example.com"]] }])}
INSERT INTO users (id, email) VALUES (1, 'new@example.com');`,
        exception: "error",
      },
    ],
  }),
];
