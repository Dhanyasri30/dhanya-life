package com.mode365.learning;

import com.mode365.common.ApiException;
import com.mode365.trash.TrashService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;

@Service
public class CodingPracticeService {
    private final CodingProblemRepository problemRepo;
    private final ProblemAttemptRepository attemptRepo;
    private final TrashService trashService;

    public CodingPracticeService(CodingProblemRepository problemRepo, ProblemAttemptRepository attemptRepo, TrashService trashService) {
        this.problemRepo = problemRepo;
        this.attemptRepo = attemptRepo;
        this.trashService = trashService;
    }

    @Transactional(readOnly = true)
    public LearningDtos.ProblemListResponse listProblems(UUID userId, LocalDate today) {
        List<CodingProblem> problems = problemRepo.findByUserIdOrderByAttemptDateDescCreatedAtDesc(userId);

        Map<String, Integer> diffTotal = new LinkedHashMap<>();
        Map<String, Integer> diffSolved = new LinkedHashMap<>();
        for (String d : List.of("EASY", "MEDIUM", "HARD")) {
            diffTotal.put(d, 0);
            diffSolved.put(d, 0);
        }

        Map<String, int[]> topicMap = new TreeMap<>();
        Map<String, int[]> platformMap = new TreeMap<>();
        int solvedTotal = 0;
        long solvedToday = 0;

        List<LearningDtos.ProblemDto> dtos = new ArrayList<>();
        for (CodingProblem p : problems) {
            diffTotal.merge(p.getDifficulty(), 1, Integer::sum);
            if (p.isSolved()) {
                solvedTotal++;
                diffSolved.merge(p.getDifficulty(), 1, Integer::sum);
                if (today != null && today.equals(p.getSolvedDate())) solvedToday++;
            }
            topicMap.computeIfAbsent(p.getTopic(), k -> new int[2]);
            topicMap.get(p.getTopic())[0]++;
            if (p.isSolved()) topicMap.get(p.getTopic())[1]++;

            String platLabel = "CUSTOM".equals(p.getPlatform()) && p.getCustomPlatform() != null && !p.getCustomPlatform().isBlank()
                    ? p.getCustomPlatform() : p.getPlatform();
            platformMap.computeIfAbsent(platLabel, k -> new int[2]);
            platformMap.get(platLabel)[0]++;
            if (p.isSolved()) platformMap.get(platLabel)[1]++;

            long attempts = attemptRepo.countByProblemIdAndUserId(p.getId(), userId);
            dtos.add(toDto(p, attempts));
        }

        List<LearningDtos.BucketStat> byTopic = topicMap.entrySet().stream()
                .map(e -> new LearningDtos.BucketStat(e.getKey(), e.getValue()[0], e.getValue()[1])).toList();
        List<LearningDtos.BucketStat> byPlatform = platformMap.entrySet().stream()
                .map(e -> new LearningDtos.BucketStat(e.getKey(), e.getValue()[0], e.getValue()[1])).toList();

        return new LearningDtos.ProblemListResponse(
                new LearningDtos.CodingStatsDto(problems.size(), solvedTotal, solvedToday, diffTotal, diffSolved, byTopic, byPlatform),
                dtos
        );
    }

    @Transactional
    public LearningDtos.ProblemDto create(UUID userId, LearningDtos.ProblemRequest req) {
        CodingProblem p = new CodingProblem();
        p.setUserId(userId);
        applyFields(p, req);
        boolean solved = Boolean.TRUE.equals(req.solved());
        p.setSolved(solved);
        p.setSolvedDate(solved ? (req.solvedDate() != null ? req.solvedDate() : req.attemptDate()) : null);
        CodingProblem saved = problemRepo.save(p);

        // Record initial attempt automatically so attempt history stays accurate
        ProblemAttempt a = new ProblemAttempt();
        a.setUserId(userId);
        a.setProblemId(saved.getId());
        a.setAttemptDate(req.attemptDate());
        a.setOutcome(solved ? "SOLVED" : "ATTEMPTED");
        a.setNotes("Initial attempt logged");
        attemptRepo.save(a);

        return toDto(saved, 1);
    }

    @Transactional
    public LearningDtos.ProblemDto update(UUID userId, UUID id, LearningDtos.ProblemRequest req) {
        CodingProblem p = getOwned(userId, id);
        applyFields(p, req);
        if (req.solved() != null) {
            p.setSolved(req.solved());
            p.setSolvedDate(req.solved() ? (req.solvedDate() != null ? req.solvedDate() : LocalDate.now()) : null);
        }
        return toDto(problemRepo.save(p), attemptRepo.countByProblemIdAndUserId(id, userId));
    }

    @Transactional
    public LearningDtos.ProblemDto toggleSolved(UUID userId, UUID id, LearningDtos.SolveToggleRequest req) {
        CodingProblem p = getOwned(userId, id);
        p.setSolved(req.solved());
        p.setSolvedDate(req.solved() ? (req.solvedDate() != null ? req.solvedDate() : LocalDate.now()) : null);
        return toDto(problemRepo.save(p), attemptRepo.countByProblemIdAndUserId(id, userId));
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        CodingProblem p = getOwned(userId, id);
        trashService.snapshot(userId, "CODING_PROBLEM", p.getId(), p.getTitle(), p.getPlatform() + " · " + p.getDifficulty(), p);
        problemRepo.delete(p);
    }

    @Transactional(readOnly = true)
    public List<LearningDtos.AttemptDto> listAttempts(UUID userId, UUID problemId) {
        getOwned(userId, problemId);
        return attemptRepo.findByProblemIdAndUserIdOrderByAttemptDateDescCreatedAtDesc(problemId, userId)
                .stream().map(LearningDtos.AttemptDto::from).toList();
    }

    @Transactional
    public LearningDtos.AttemptDto addAttempt(UUID userId, UUID problemId, LearningDtos.AttemptRequest req) {
        CodingProblem p = getOwned(userId, problemId);
        ProblemAttempt a = new ProblemAttempt();
        a.setUserId(userId);
        a.setProblemId(problemId);
        a.setAttemptDate(req.attemptDate());
        a.setOutcome(req.outcome());
        a.setDurationMinutes(req.durationMinutes());
        a.setNotes(req.notes() == null ? "" : req.notes().trim());
        ProblemAttempt saved = attemptRepo.save(a);

        // Update latest attempt date (never auto-mark solved unless user selected SOLVED outcome explicitly)
        if (req.attemptDate().isAfter(p.getAttemptDate())) {
            p.setAttemptDate(req.attemptDate());
        }
        if ("SOLVED".equals(req.outcome()) && !p.isSolved()) {
            p.setSolved(true);
            p.setSolvedDate(req.attemptDate());
        }
        problemRepo.save(p);
        return LearningDtos.AttemptDto.from(saved);
    }

    @Transactional(readOnly = true)
    public long countSolvedOn(UUID userId, LocalDate date) {
        return problemRepo.countByUserIdAndSolvedTrueAndSolvedDate(userId, date);
    }

    @Transactional(readOnly = true)
    public long countSolvedTotal(UUID userId) {
        return problemRepo.countByUserIdAndSolvedTrue(userId);
    }

    private void applyFields(CodingProblem p, LearningDtos.ProblemRequest req) {
        p.setTitle(req.title().trim());
        p.setPlatform(req.platform());
        p.setCustomPlatform(req.customPlatform() == null ? "" : req.customPlatform().trim());
        p.setTopic(req.topic().trim());
        p.setDifficulty(req.difficulty());
        p.setProblemUrl(req.problemUrl() == null ? "" : req.problemUrl().trim());
        p.setSolutionUrl(req.solutionUrl() == null ? "" : req.solutionUrl().trim());
        p.setAttemptDate(req.attemptDate());
        p.setNotes(req.notes() == null ? "" : req.notes().trim());
    }

    private CodingProblem getOwned(UUID userId, UUID id) {
        return problemRepo.findByIdAndUserId(id, userId)
                .orElseThrow(() -> ApiException.notFound("Coding problem not found."));
    }

    private LearningDtos.ProblemDto toDto(CodingProblem p, long attemptCount) {
        return new LearningDtos.ProblemDto(
                p.getId(), p.getTitle(), p.getPlatform(),
                p.getCustomPlatform() == null ? "" : p.getCustomPlatform(),
                p.getTopic(), p.getDifficulty(),
                p.getProblemUrl() == null ? "" : p.getProblemUrl(),
                p.getSolutionUrl() == null ? "" : p.getSolutionUrl(),
                p.getAttemptDate(), p.isSolved(), p.getSolvedDate(),
                p.getNotes() == null ? "" : p.getNotes(),
                attemptCount, p.getUpdatedAt()
        );
    }
}
