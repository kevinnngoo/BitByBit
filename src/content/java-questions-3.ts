import { choice, predict, UTIL } from "./java-helpers";
import type { QuestionInput } from "./schema";

/**
 * Batch 3 of original BitByBit Java questions: one more question for each
 * skill that had only four, so every Java lesson has a full five.
 */
export const JAVA_QUESTIONS_3: QuestionInput[] = [
  predict({
    id: "java-compound-assign-cast",
    topic: "operators",
    subtopic: "compound assignment",
    difficulty: 3,
    body: `int x = 7;
x += 3.5;
System.out.println(x);`,
    options: ["10.5", "Compile error", "10", "11"],
    correct: 2,
    explanation:
      "Compound assignment includes a hidden cast: x += 3.5 means x = (int) (x + 3.5). 10.5 is truncated to 10. Writing x = x + 3.5 would not compile, because a double can't go into an int without a cast.",
    objective: "Know that compound assignment casts back to the variable's type.",
    tags: ["+=", "casting"],
  }),
  predict({
    id: "java-parseint-whitespace",
    topic: "input",
    subtopic: "parsing",
    difficulty: 2,
    body: `String raw = " 42";
int n = Integer.parseInt(raw);
System.out.println(n + 1);`,
    options: ["43", "Throws NumberFormatException", "421", "42"],
    correct: 1,
    explanation:
      "Integer.parseInt doesn't skip whitespace, so the leading space makes \" 42\" invalid. Call raw.trim() (or strip()) on input before parsing it.",
    objective: "Trim input before parsing numbers.",
    tags: ["parseInt", "trim"],
  }),
  predict({
    id: "java-constructor-void-trap",
    topic: "constructors",
    subtopic: "return type",
    difficulty: 3,
    parts: {
      types: `class Robot {
  String name = "unnamed";

  public void Robot() {
    name = "R2";
  }
}`,
    },
    body: `System.out.println(new Robot().name);`,
    options: ["R2", "Compile error", "unnamed", "null"],
    correct: 2,
    explanation:
      "A constructor has no return type. Adding void turns Robot() into an ordinary method that happens to share the class name, so new Robot() uses the default constructor and never runs it. Remove void.",
    objective: "Spot a method accidentally declared in place of a constructor.",
    tags: ["constructors"],
  }),
  predict({
    id: "java-unmodifiable-view",
    topic: "encapsulation",
    subtopic: "read-only views",
    difficulty: 2,
    parts: {
      imports: UTIL,
      types: `class Team {
  private final List<String> members = new ArrayList<>();

  public List<String> getMembers() {
    return Collections.unmodifiableList(members);
  }
}`,
    },
    body: `Team team = new Team();
team.getMembers().add("Ana");
System.out.println(team.getMembers().size());`,
    options: ["1", "0", "Throws UnsupportedOperationException", "Compile error"],
    correct: 2,
    explanation:
      "The getter hands out a read-only view, so callers can look but not change the team's list. add throws UnsupportedOperationException at runtime. Add a method like addMember if changes should be allowed, with whatever checks they need.",
    objective: "Return read-only views so callers can't change private state.",
    tags: ["Collections.unmodifiableList", "encapsulation"],
  }),
  predict({
    id: "java-wildcard-extends",
    topic: "generics",
    subtopic: "wildcards",
    difficulty: 3,
    parts: {
      imports: UTIL,
      members: `  static double sum(List<? extends Number> nums) {
    double total = 0;
    for (Number n : nums) total += n.doubleValue();
    return total;
  }`,
    },
    body: `System.out.println(sum(List.of(1, 2)) + sum(List.of(0.5)));`,
    options: ["Compile error", "3", "3.5", "4.0"],
    correct: 2,
    explanation:
      "List<? extends Number> accepts a List<Integer> and a List<Double>, which a plain List<Number> would not. The method reads each value as a Number: 3.0 + 0.5 = 3.5.",
    objective: "Accept lists of any Number subtype with ? extends.",
    tags: ["wildcards", "generics"],
  }),
  predict({
    id: "java-enum-switch-compare",
    topic: "enums",
    subtopic: "switch",
    difficulty: 2,
    parts: { types: `enum Size { S, M, L }` },
    body: `Size s = Size.valueOf("M");
switch (s) {
  case S -> System.out.println("small");
  case M -> System.out.println("medium");
  default -> System.out.println("large");
}
System.out.println(s.compareTo(Size.L));`,
    options: ["medium\n1", "medium\n-1", "medium\nlarge\n-1", "small\n-1"],
    correct: 1,
    explanation:
      "Arrow-style cases don't fall through, so only \"medium\" prints. Enums compare by declaration order: M (ordinal 1) minus L (ordinal 2) is -1.",
    objective: "Switch on enums and compare them by declaration order.",
    tags: ["enum", "switch"],
  }),
  choice({
    id: "java-complexity-contains",
    topic: "complexity",
    difficulty: 2,
    type: "complexity",
    prompt: "You check names.contains(x) for 10,000 values of x. Why is a HashSet usually far faster than an ArrayList here?",
    options: [
      "ArrayList.contains has to sort the list first",
      "HashSet stores fewer elements",
      "HashSet.contains is O(1) on average; ArrayList.contains scans the list, O(n)",
      "Both are O(1); HashSet just has less overhead",
    ],
    correct: 2,
    explanation:
      "A HashSet jumps to a bucket by the element's hash, so each lookup takes about constant time. ArrayList.contains compares against every element until it finds a match. With n names, 10,000 lookups cost about 10,000 operations versus 10,000 x n.",
    objective: "Pick a HashSet for frequent membership checks.",
    tags: ["HashSet", "ArrayList", "Big-O"],
    checks: [],
  }),
  predict({
    id: "java-deque-as-stack",
    topic: "data-structures",
    subtopic: "stack",
    difficulty: 2,
    parts: { imports: UTIL },
    body: `Deque<Integer> stack = new ArrayDeque<>();
stack.push(1);
stack.push(2);
stack.push(3);
stack.pop();
System.out.println(stack.peek() + " " + stack.size());`,
    options: ["1 2", "3 3", "2 3", "2 2"],
    correct: 3,
    explanation:
      "push and pop work at the same end, last in first out. pop removes 3, so peek shows 2 without removing it, and 2 elements remain. ArrayDeque is the recommended stack in Java, not the old Stack class.",
    objective: "Use ArrayDeque as a stack.",
    tags: ["ArrayDeque", "stack"],
  }),
  predict({
    id: "java-xor-boolean",
    topic: "logical",
    subtopic: "^ and |",
    difficulty: 2,
    body: `boolean a = true;
boolean b = true;
System.out.println((a ^ b) + " " + (a | b));`,
    options: ["true true", "false true", "false false", "true false"],
    correct: 1,
    explanation:
      "^ on booleans is exclusive or: true only when exactly one side is true. | is or without short-circuiting (both sides are always evaluated), so a | b is true.",
    objective: "Use ^ (exclusive or) and know | doesn't short-circuit.",
    tags: ["xor", "operators"],
  }),
];
