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
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Mode365Phase2Tests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String register(String name, String email) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "displayName", name,
                "email", email,
                "password", "Phase2Pass#2027"
        ));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void routinesTasksQuotesDashboardAndIsolationWorkEndToEnd() throws Exception {
        String tokenA = register("Priya P2", "priya.p2@example.com");
        String tokenB = register("Rohan P2", "rohan.p2@example.com");

        // 1. Default routine templates preloaded cleanly (16 College Day activities)
        MvcResult tplRes = mockMvc.perform(get("/api/routines/templates")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[0].name").value("College Day"))
                .andExpect(jsonPath("$[0].active").value(true))
                .andExpect(jsonPath("$[0].activities", hasSize(16)))
                .andExpect(jsonPath("$[0].activities[0].title").value("Wake up"))
                .andExpect(jsonPath("$[0].activities[9].title").value("Java learning"))
                .andExpect(jsonPath("$[0].activities[15].title").value("Sleep"))
                .andReturn();
        String collegeTplId = objectMapper.readTree(tplRes.getResponse().getContentAsString()).get(0).get("id").asText();

        // Add custom routine template & activity
        MvcResult newTplRes = mockMvc.perform(post("/api/routines/templates")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Exam Week\",\"templateType\":\"CUSTOM\",\"description\":\"High focus\",\"setActive\":false}"))
                .andExpect(status().isCreated())
                .andReturn();
        String examTplId = objectMapper.readTree(newTplRes.getResponse().getContentAsString()).get("id").asText();

        MvcResult actRes = mockMvc.perform(post("/api/routines/templates/" + examTplId + "/activities")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Mock test\",\"timeLabel\":\"9:00–11:00 AM\",\"startTime\":\"09:00\",\"endTime\":\"11:00\",\"enabled\":true,\"reminderEnabled\":true}"))
                .andExpect(status().isCreated())
                .andReturn();
        String actId = objectMapper.readTree(actRes.getResponse().getContentAsString()).get("id").asText();

        // Isolation: User B cannot touch User A's routine activity
        mockMvc.perform(delete("/api/routines/activities/" + actId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());
        assertNotNull(collegeTplId);

        // 2. Manual Tasks: always start PENDING, exact completion % formula, history & carry forward
        MvcResult t1Res = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Finish Java Loops\",\"description\":\"Practice 5 loop patterns\",\"taskDate\":\"2027-01-10\",\"priority\":\"HIGH\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        String t1Id = objectMapper.readTree(t1Res.getResponse().getContentAsString()).get("id").asText();

        MvcResult t2Res = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Complete Assignment\",\"taskDate\":\"2027-01-10\",\"priority\":\"URGENT\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        String t2Id = objectMapper.readTree(t2Res.getResponse().getContentAsString()).get("id").asText();

        // Mark task 1 COMPLETED -> 1 / 2 = 50.0% (routines NOT counted!)
        mockMvc.perform(patch("/api/tasks/" + t1Id + "/status")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Mark task 2 NOT_COMPLETED and carry forward to 2027-01-11
        mockMvc.perform(patch("/api/tasks/" + t2Id + "/status")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"NOT_COMPLETED\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/tasks/" + t2Id + "/carry-forward")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetDate\":\"2027-01-11\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.taskDate").value("2027-01-11"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.carriedFromTaskId").value(t2Id));

        // Verify original day history preserved intact with 50% completion
        mockMvc.perform(get("/api/tasks/day?date=2027-01-10")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.total").value(2))
                .andExpect(jsonPath("$.summary.completed").value(1))
                .andExpect(jsonPath("$.summary.notCompleted").value(1))
                .andExpect(jsonPath("$.summary.pending").value(0))
                .andExpect(jsonPath("$.summary.completionPercentage").value(50.0));

        // Verify audit logs recorded
        mockMvc.perform(get("/api/tasks/" + t2Id + "/logs")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(3))));

        // Isolation: User B cannot view or modify User A's task
        mockMvc.perform(get("/api/tasks/day?date=2027-01-10")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.total").value(0));

        mockMvc.perform(patch("/api/tasks/" + t1Id + "/status")
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PENDING\"}"))
                .andExpect(status().isNotFound());

        // Save nightly review
        mockMvc.perform(post("/api/tasks/review")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"planDate\":\"2027-01-10\",\"reviewNote\":\"Good start\",\"markCompleted\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reviewCompleted").value(true));

        // Period report
        mockMvc.perform(get("/api/tasks/report?start=2027-01-09&end=2027-01-11")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overall.total").value(3))
                .andExpect(jsonPath("$.overall.completed").value(1));

        // 3. Daily Motivational Quote stays consistent on the same date
        MvcResult q1 = mockMvc.perform(get("/api/quotes/daily?date=2027-01-10")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andReturn();
        MvcResult q2 = mockMvc.perform(get("/api/quotes/daily?date=2027-01-10")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode q1Json = objectMapper.readTree(q1.getResponse().getContentAsString());
        JsonNode q2Json = objectMapper.readTree(q2.getResponse().getContentAsString());
        assertEquals(q1Json.get("id").asText(), q2Json.get("id").asText());

        // Toggle favorite
        mockMvc.perform(post("/api/quotes/" + q1Json.get("id").asText() + "/favorite")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.favorite").value(true));

        // 4. Dashboard overview aggregates real DB data accurately
        mockMvc.perform(get("/api/dashboard/overview?date=2027-01-10")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.taskSummary.total").value(2))
                .andExpect(jsonPath("$.taskSummary.completed").value(1))
                .andExpect(jsonPath("$.taskSummary.completionPercentage").value(50.0))
                .andExpect(jsonPath("$.reviewCompleted").value(true))
                .andExpect(jsonPath("$.activeRoutine.name").value("College Day"))
                .andExpect(jsonPath("$.dailyQuote.id").value(q1Json.get("id").asText()))
                .andExpect(jsonPath("$.stats.totalStars").value(10));
    }
}
