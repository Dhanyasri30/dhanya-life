package com.mode365.learning;

import com.mode365.common.ApiException;
import com.mode365.trash.TrashService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class JavaLearningService {
    private static final String SUBJECT = "JAVA";

    private final LearningTopicRepository topicRepo;
    private final LearningSessionRepository sessionRepo;
    private final TrashService trashService;

    public JavaLearningService(LearningTopicRepository topicRepo, LearningSessionRepository sessionRepo, TrashService trashService) {
        this.topicRepo = topicRepo;
        this.sessionRepo = sessionRepo;
        this.trashService = trashService;
    }

    private record SeedTopic(String title, String track, String difficulty, String explanation, String concepts, String syntax) {}

    private static final List<SeedTopic> JAVA_ROADMAP_30 = List.of(
            new SeedTopic("Introduction to Java", "Core Java", "BEGINNER", "Understand the JVM, JRE, JDK, bytecode compilation, and Java platform independence.", "JDK, JRE, JVM, Bytecode, main method", "public class Main {\n  public static void main(String[] args) {\n    System.out.println(\"Hello, 2027!\");\n  }\n}"),
            new SeedTopic("Variables and Data Types", "Core Java", "BEGINNER", "Primitive types, reference types, type casting, literals, and variable scope.", "int, long, double, boolean, char, final, casting", "int count = 10;\ndouble price = 99.5;\nfinal String APP = \"365 MODE\";"),
            new SeedTopic("Operators", "Core Java", "BEGINNER", "Arithmetic, relational, logical, bitwise, assignment, and ternary operators.", "Precedence, short-circuit &&/||, ternary ?:", "String status = (score >= 50) ? \"PASS\" : \"RETRY\";"),
            new SeedTopic("Conditional Statements", "Core Java", "BEGINNER", "Branch execution using if-else ladders and modern switch expressions.", "if/else, switch expressions, yield", "String label = switch (day) {\n  case 1 -> \"Mon\";\n  default -> \"Other\";\n};"),
            new SeedTopic("Loops", "Core Java", "BEGINNER", "Repeat tasks cleanly with for, enhanced for-each, while, do-while, break, and continue.", "Iteration, nested loops, break/continue", "for (int i = 1; i <= 5; i++) {\n  System.out.println(i);\n}"),
            new SeedTopic("Methods", "Core Java", "BEGINNER", "Reusable functions, parameters, return types, pass-by-value, and method overloading.", "Signatures, overloading, recursion, stack frames", "static int add(int a, int b) {\n  return a + b;\n}"),
            new SeedTopic("Arrays", "Core Java", "BEGINNER", "Fixed-size indexed collections, 2D arrays, traversal, and java.util.Arrays utilities.", "1D/2D arrays, Arrays.sort, bounds checking", "int[] nums = {3, 1, 4};\nArrays.sort(nums);"),
            new SeedTopic("Strings", "Core Java", "BEGINNER", "String immutability, string pool, common String methods, StringBuilder, and StringBuffer.", "Immutability, equals vs ==, StringBuilder", "StringBuilder sb = new StringBuilder(\"Java\");\nsb.append(\" 21\");"),
            new SeedTopic("Classes and Objects", "OOP", "BEGINNER", "Blueprints vs instances, fields, methods, object lifecycle, and the 'this' keyword.", "State, behavior, heap memory, this", "class Goal {\n  String title;\n  void display() { System.out.println(title); }\n}"),
            new SeedTopic("Constructors", "OOP", "BEGINNER", "Default, parameterized, copy constructors, and constructor chaining with this().", "Initialization, overloading, this()", "public Goal(String title) {\n  this.title = title;\n}"),
            new SeedTopic("OOP Concepts", "OOP", "INTERMEDIATE", "Four pillars of object-oriented design and how to model clean real-world systems.", "Abstraction, Encapsulation, Inheritance, Polymorphism", "// Favor composition over deep inheritance"),
            new SeedTopic("Inheritance", "OOP", "INTERMEDIATE", "IS-A relationships using extends, super keyword, and method overriding rules.", "extends, super, @Override, Object class", "class Student extends Person {\n  @Override void introduce() { super.introduce(); }\n}"),
            new SeedTopic("Polymorphism", "OOP", "INTERMEDIATE", "Compile-time overloading vs runtime dynamic dispatch with overridden methods.", "Dynamic binding, upcasting, downcasting", "Animal a = new Dog();\na.speak();"),
            new SeedTopic("Encapsulation", "OOP", "INTERMEDIATE", "Protect object invariants using private fields, access modifiers, and controlled methods.", "private/protected/public, getters/setters", "private int balance;\npublic int getBalance() { return balance; }"),
            new SeedTopic("Abstraction", "OOP", "INTERMEDIATE", "Hide implementation details and expose clean contracts using abstract classes.", "abstract class, abstract methods", "abstract class Shape {\n  abstract double area();\n}"),
            new SeedTopic("Interfaces", "OOP", "INTERMEDIATE", "Multiple inheritance of behavior, default/static/private interface methods, and functional interfaces.", "implements, default methods, @FunctionalInterface", "interface Printable {\n  void print();\n}"),
            new SeedTopic("Exception Handling", "Advanced Java", "INTERMEDIATE", "Checked vs unchecked exceptions, try-catch-finally, try-with-resources, and custom exceptions.", "Throwable, throws, try-with-resources", "try (var r = new BufferedReader(fr)) {\n  return r.readLine();\n} catch (IOException e) { throw new UncheckedIOException(e); }"),
            new SeedTopic("Collections Framework", "Advanced Java", "INTERMEDIATE", "List, Set, Queue, Deque, Map implementations, hashing, Comparable, and Comparator.", "ArrayList, HashMap, HashSet, TreeMap, PriorityQueue", "Map<String, Integer> counts = new HashMap<>();\ncounts.merge(\"java\", 1, Integer::sum);"),
            new SeedTopic("Generics", "Advanced Java", "INTERMEDIATE", "Type-safe reusable classes/methods, bounded type parameters, and wildcards.", "Type erasure, <T>, <? extends T>, <? super T>", "class Box<T> {\n  private T value;\n  public T get() { return value; }\n}"),
            new SeedTopic("File Handling", "Advanced Java", "INTERMEDIATE", "Modern java.nio.file Path/Files API, streams, readers/writers, and serialization basics.", "Files.readString, Files.writeString, Path", "String text = Files.readString(Path.of(\"notes.txt\"));"),
            new SeedTopic("Multithreading", "Advanced Java", "ADVANCED", "Threads, Runnable/Callable, synchronization, ExecutorService, CompletableFuture, and virtual threads.", "Concurrency, volatile, locks, thread pools", "try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {\n  exec.submit(() -> System.out.println(\"Running\"));\n}"),
            new SeedTopic("Lambda Expressions", "Advanced Java", "INTERMEDIATE", "Concise anonymous functions, method references, Predicate, Function, Consumer, and Supplier.", "-> syntax, method refs ::, java.util.function", "list.sort((a, b) -> a.compareToIgnoreCase(b));"),
            new SeedTopic("Stream API", "Advanced Java", "INTERMEDIATE", "Declarative collection pipelines with map, filter, flatMap, reduce, and Collectors.", "Lazy evaluation, intermediate vs terminal ops", "int sum = nums.stream().filter(n -> n > 0).mapToInt(Integer::intValue).sum();"),
            new SeedTopic("JDBC", "Databases & DSA", "INTERMEDIATE", "Connect Java to PostgreSQL/MySQL using DataSource, PreparedStatement, and transactions.", "PreparedStatement, ResultSet, commit/rollback", "try (PreparedStatement ps = conn.prepareStatement(sql)) {\n  ps.setString(1, email);\n}"),
            new SeedTopic("SQL Integration", "Databases & DSA", "INTERMEDIATE", "Schema design, joins, indexes, transactions, connection pooling, and ORM/JPA fundamentals.", "JOIN, GROUP BY, ACID, HikariCP, Hibernate", "SELECT status, COUNT(*) FROM tasks GROUP BY status;"),
            new SeedTopic("Data Structures and Algorithms", "Databases & DSA", "ADVANCED", "Time/space complexity, arrays, linked lists, stacks, queues, trees, graphs, DP, and sorting.", "Big-O, Two Pointers, Sliding Window, BFS/DFS, DP", "// Always analyze time & space complexity first"),
            new SeedTopic("Spring Framework", "Spring & Projects", "ADVANCED", "Inversion of Control, Dependency Injection, Bean lifecycle, AOP, and application configuration.", "@Component, @Service, @Bean, DI", "@Service\npublic class GoalService {\n  private final GoalRepo repo;\n  public GoalService(GoalRepo repo) { this.repo = repo; }\n}"),
            new SeedTopic("Spring Boot", "Spring & Projects", "ADVANCED", "Auto-configuration, starters, profiles, Spring Data JPA, Spring Security, and Flyway migrations.", "@SpringBootApplication, YAML profiles, JPA, Actuator", "@SpringBootApplication\npublic class App {\n  public static void main(String[] args) { SpringApplication.run(App.class, args); }\n}"),
            new SeedTopic("REST APIs", "Spring & Projects", "ADVANCED", "REST resource modeling, HTTP status codes, DTO validation, exception handling, JWT auth, and testing.", "@RestController, @Valid, ResponseEntity, MockMvc", "@GetMapping(\"/api/items\")\npublic ResponseEntity<List<ItemDto>> list() { ... }"),
            new SeedTopic("Java Projects", "Spring & Projects", "ADVANCED", "Apply everything by building, testing, containerizing, and deploying real full-stack Java projects.", "Architecture, JUnit/Mockito, Docker, Git, Deployment", "// 365 MODE itself is a Spring Boot + PostgreSQL project!")
    );

    @Transactional
    public void ensureDefaultTopics(UUID userId) {
        if (topicRepo.countByUserIdAndSubject(userId, SUBJECT) > 0) return;
        for (int i = 0; i < JAVA_ROADMAP_30.size(); i++) {
            SeedTopic s = JAVA_ROADMAP_30.get(i);
            LearningTopic t = new LearningTopic();
            t.setUserId(userId);
            t.setSubject(SUBJECT);
            t.setTitle(s.title());
            t.setTrack(s.track());
            t.setDifficulty(s.difficulty());
            t.setExplanation(s.explanation());
            t.setKeyConcepts(s.concepts());
            t.setSyntax(s.syntax());
            t.setStatus("NOT_STARTED"); // Never auto-complete
            t.setSortOrder(i);
            t.setDefault(true);
            topicRepo.save(t);
        }
    }

    @Transactional
    public LearningDtos.TopicListResponse listTopics(UUID userId, LocalDate today) {
        ensureDefaultTopics(userId);
        List<LearningTopic> topics = topicRepo.findByUserIdAndSubjectOrderBySortOrderAscCreatedAtAsc(userId, SUBJECT);
        int total = topics.size();
        int completed = 0, inProgress = 0, notStarted = 0;
        long completedToday = 0;
        for (LearningTopic t : topics) {
            switch (t.getStatus()) {
                case "COMPLETED" -> {
                    completed++;
                    if (today != null && today.equals(t.getDateLearned())) completedToday++;
                }
                case "IN_PROGRESS" -> inProgress++;
                default -> notStarted++;
            }
        }
        double pct = total == 0 ? 0.0 : Math.round((completed * 1000.0) / total) / 10.0;
        return new LearningDtos.TopicListResponse(
                new LearningDtos.TopicSummaryDto(total, completed, inProgress, notStarted, completedToday, pct),
                topics.stream().map(LearningDtos.TopicDto::from).toList()
        );
    }

    @Transactional
    public LearningDtos.TopicDto createTopic(UUID userId, LearningDtos.TopicRequest req) {
        ensureDefaultTopics(userId);
        int nextOrder = (int) topicRepo.countByUserIdAndSubject(userId, SUBJECT);
        LearningTopic t = new LearningTopic();
        t.setUserId(userId);
        t.setSubject(SUBJECT);
        applyFields(t, req);
        t.setStatus(req.status() == null ? "NOT_STARTED" : req.status());
        if ("COMPLETED".equals(t.getStatus()) && t.getDateLearned() == null) {
            t.setDateLearned(LocalDate.now());
        }
        t.setSortOrder(nextOrder);
        t.setDefault(false);
        return LearningDtos.TopicDto.from(topicRepo.save(t));
    }

    @Transactional
    public LearningDtos.TopicDto updateTopic(UUID userId, UUID topicId, LearningDtos.TopicRequest req) {
        LearningTopic t = getOwnedTopic(userId, topicId);
        applyFields(t, req);
        if (req.status() != null) {
            t.setStatus(req.status());
            if ("COMPLETED".equals(req.status()) && t.getDateLearned() == null) {
                t.setDateLearned(LocalDate.now());
            } else if (!"COMPLETED".equals(req.status())) {
                t.setDateLearned(req.dateLearned());
            }
        }
        return LearningDtos.TopicDto.from(topicRepo.save(t));
    }

    @Transactional
    public LearningDtos.TopicDto updateStatus(UUID userId, UUID topicId, LearningDtos.TopicStatusRequest req) {
        LearningTopic t = getOwnedTopic(userId, topicId);
        t.setStatus(req.status());
        if ("COMPLETED".equals(req.status())) {
            t.setDateLearned(req.dateLearned() != null ? req.dateLearned() : LocalDate.now());
        } else {
            t.setDateLearned(null);
        }
        return LearningDtos.TopicDto.from(topicRepo.save(t));
    }

    @Transactional
    public void deleteTopic(UUID userId, UUID topicId) {
        LearningTopic t = getOwnedTopic(userId, topicId);
        trashService.snapshot(userId, "JAVA_TOPIC", t.getId(), t.getTitle(), t.getTrack() + " · " + t.getDifficulty(), t);
        topicRepo.delete(t);
    }

    @Transactional(readOnly = true)
    public long countCompletedOn(UUID userId, LocalDate date) {
        return topicRepo.countByUserIdAndSubjectAndStatusAndDateLearned(userId, SUBJECT, "COMPLETED", date);
    }

    @Transactional(readOnly = true)
    public long countCompletedTotal(UUID userId) {
        return topicRepo.countByUserIdAndSubjectAndStatus(userId, SUBJECT, "COMPLETED");
    }

    // Sessions
    @Transactional(readOnly = true)
    public List<LearningDtos.SessionDto> listSessions(UUID userId) {
        Map<UUID, String> topicTitles = topicRepo.findByUserIdAndSubjectOrderBySortOrderAscCreatedAtAsc(userId, SUBJECT)
                .stream().collect(Collectors.toMap(LearningTopic::getId, LearningTopic::getTitle));
        return sessionRepo.findByUserIdOrderBySessionDateDescCreatedAtDesc(userId).stream()
                .map(s -> new LearningDtos.SessionDto(
                        s.getId(), s.getTopicId(),
                        s.getTopicId() != null ? topicTitles.getOrDefault(s.getTopicId(), "General Java") : "General Java",
                        s.getSessionDate(), s.getDurationMinutes(), s.getSessionType(),
                        s.getNotes() == null ? "" : s.getNotes(), s.getCreatedAt()
                )).toList();
    }

    @Transactional
    public LearningDtos.SessionDto addSession(UUID userId, LearningDtos.SessionRequest req) {
        String topicTitle = "General Java";
        if (req.topicId() != null) {
            LearningTopic t = getOwnedTopic(userId, req.topicId());
            topicTitle = t.getTitle();
        }
        LearningSession s = new LearningSession();
        s.setUserId(userId);
        s.setTopicId(req.topicId());
        s.setSessionDate(req.sessionDate());
        s.setDurationMinutes(req.durationMinutes());
        s.setSessionType(req.sessionType());
        s.setNotes(req.notes() == null ? "" : req.notes().trim());
        LearningSession saved = sessionRepo.save(s);
        return new LearningDtos.SessionDto(saved.getId(), saved.getTopicId(), topicTitle, saved.getSessionDate(),
                saved.getDurationMinutes(), saved.getSessionType(), saved.getNotes(), saved.getCreatedAt());
    }

    @Transactional
    public void deleteSession(UUID userId, UUID sessionId) {
        LearningSession s = sessionRepo.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() -> ApiException.notFound("Learning session not found."));
        sessionRepo.delete(s);
    }

    private void applyFields(LearningTopic t, LearningDtos.TopicRequest req) {
        t.setTitle(req.title().trim());
        t.setTrack(req.track() == null || req.track().isBlank() ? "Custom" : req.track().trim());
        t.setExplanation(trimOrEmpty(req.explanation()));
        t.setKeyConcepts(trimOrEmpty(req.keyConcepts()));
        t.setSyntax(trimOrEmpty(req.syntax()));
        t.setCodeExamples(trimOrEmpty(req.codeExamples()));
        t.setNotes(trimOrEmpty(req.notes()));
        t.setResources(trimOrEmpty(req.resources()));
        t.setDifficulty(req.difficulty());
        t.setDateLearned(req.dateLearned());
    }

    private LearningTopic getOwnedTopic(UUID userId, UUID id) {
        return topicRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Java topic not found."));
    }

    private String trimOrEmpty(String s) {
        return s == null ? "" : s.trim();
    }
}
