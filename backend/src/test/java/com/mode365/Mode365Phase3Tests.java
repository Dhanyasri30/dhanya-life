package com.mode365;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Mode365Phase3Tests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String register(String name, String email) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "displayName", name,
                "email", email,
                "password", "Phase3Pass#2027"
        ));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void javaRoadmapCodingPracticeDashboardAndIsolationWorkEndToEnd() throws Exception {
        String tokenA = register("Kiran P3", "kiran.p3@example.com");
        String tokenB = register("Meera P3", "meera.p3@example.com");

        // 1. Preloaded 30 Java roadmap topics (all start NOT_STARTED)
        MvcResult listRes = mockMvc.perform(get("/api/java/topics?today=2027-02-01")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.total").value(30))
                .andExpect(jsonPath("$.summary.completed").value(0))
                .andExpect(jsonPath("$.topics[0].title").value("Introduction to Java"))
                .andExpect(jsonPath("$.topics[29].title").value("Java Projects"))
                .andReturn();
        JsonNode topics = objectMapper.readTree(listRes.getResponse().getContentAsString()).get("topics");
        String topic1Id = topics.get(0).get("id").asText();
        String topic2Id = topics.get(1).get("id").asText();

        // Manually complete 2 topics today
        mockMvc.perform(patch("/api/java/topics/" + topic1Id + "/status")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\",\"dateLearned\":\"2027-02-01\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        mockMvc.perform(patch("/api/java/topics/" + topic2Id + "/status")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\",\"dateLearned\":\"2027-02-01\"}"))
                .andExpect(status().isOk());

        // Confirm revision endpoint has been removed completely
        mockMvc.perform(post("/api/java/topics/" + topic1Id + "/revise")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNotFound());

        // Add custom topic
        mockMvc.perform(post("/api/java/topics")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Virtual Threads\",\"track\":\"Advanced Java\",\"difficulty\":\"ADVANCED\",\"explanation\":\"Java 21 lightweight threads\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("NOT_STARTED"));

        // Log study session
        mockMvc.perform(post("/api/java/sessions")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topicId\":\"" + topic1Id + "\",\"sessionDate\":\"2027-02-01\",\"durationMinutes\":50,\"sessionType\":\"STUDY\",\"notes\":\"Evening session\"}"))
                .andExpect(status().isCreated());

        // Isolation: User B cannot touch User A's topic
        mockMvc.perform(delete("/api/java/topics/" + topic1Id)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // 2. Coding Practice Tracker
        MvcResult p1Res = mockMvc.perform(post("/api/coding/problems")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Two Sum\",\"platform\":\"LEETCODE\",\"topic\":\"Arrays\",\"difficulty\":\"EASY\",\"attemptDate\":\"2027-02-01\",\"solved\":true}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.attemptCount").value(1))
                .andReturn();
        String p1Id = objectMapper.readTree(p1Res.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/coding/problems")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Valid Parentheses\",\"platform\":\"HACKERRANK\",\"topic\":\"Stack\",\"difficulty\":\"MEDIUM\",\"attemptDate\":\"2027-02-01\",\"solved\":false}"))
                .andExpect(status().isCreated());

        // Log another attempt marking solved
        mockMvc.perform(post("/api/coding/problems/" + p1Id + "/attempts")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"attemptDate\":\"2027-02-01\",\"outcome\":\"SOLVED\",\"durationMinutes\":15,\"notes\":\"HashMap O(n)\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/coding/problems?today=2027-02-01")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.totalProblems").value(2))
                .andExpect(jsonPath("$.stats.solvedProblems").value(1))
                .andExpect(jsonPath("$.stats.solvedToday").value(1))
                .andExpect(jsonPath("$.stats.byDifficultySolved.EASY").value(1))
                .andExpect(jsonPath("$.stats.byTopic", hasSize(2)));

        // Isolation: User B cannot view User A's problem attempts
        mockMvc.perform(get("/api/coding/problems/" + p1Id + "/attempts")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // 3. Dashboard reflects REAL Phase 3 learning counts
        mockMvc.perform(get("/api/dashboard/overview?date=2027-02-01")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.javaTopicsCompleted").value(2))
                .andExpect(jsonPath("$.stats.javaTopicsTotalCompleted").value(2))
                .andExpect(jsonPath("$.stats.codingProblemsSolved").value(1))
                .andExpect(jsonPath("$.stats.codingProblemsTotalSolved").value(1));
    }
}
