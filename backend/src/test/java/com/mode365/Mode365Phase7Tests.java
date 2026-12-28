package com.mode365;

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
class Mode365Phase7Tests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String register(String name, String email) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "displayName", name, "email", email, "password", "Phase7Pass#2027"));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void streaksRewardsDuplicatePreventionAndAchievementsWork() throws Exception {
        String token = register("Kavya P7", "kavya.p7@example.com");

        // Fresh user: login alone gives 0 streaks, 0 stars, 0 XP
        mockMvc.perform(get("/api/streaks?today=2027-04-05").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overallCurrentStreak").value(0))
                .andExpect(jsonPath("$.totalActiveDays").value(0))
                .andExpect(jsonPath("$.heatmap", hasSize(84)));

        mockMvc.perform(get("/api/rewards").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStars").value(0))
                .andExpect(jsonPath("$.totalXp").value(0));

        // Complete 1 task on 2027-04-05 (single task = +5 task + +10 all-tasks bonus = 15 stars)
        MvcResult tRes = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Ship Phase 7\",\"taskDate\":\"2027-04-05\",\"priority\":\"HIGH\"}"))
                .andExpect(status().isCreated()).andReturn();
        String taskId = objectMapper.readTree(tRes.getResponse().getContentAsString()).get("id").asText();
        mockMvc.perform(patch("/api/tasks/" + taskId + "/status")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk());

        // Hit 4,000 ml water (+5 stars)
        mockMvc.perform(post("/api/health/water")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-04-05\",\"amountMl\":4000}"))
                .andExpect(status().isCreated());

        // Save ₹500 (+20 stars)
        mockMvc.perform(post("/api/savings/deposits")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"depositDate\":\"2027-04-05\",\"depositYear\":2027,\"depositMonth\":4,\"amount\":500}"))
                .andExpect(status().isCreated());

        // First call awards 5 + 10 + 5 + 20 = 40 stars
        mockMvc.perform(get("/api/rewards").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStars").value(40))
                .andExpect(jsonPath("$.transactions", hasSize(4)));

        // Second call MUST NOT duplicate rewards!
        mockMvc.perform(get("/api/rewards").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStars").value(40))
                .andExpect(jsonPath("$.transactions", hasSize(4)));

        // Achievements unlocked truthfully
        mockMvc.perform(get("/api/achievements?today=2027-04-05").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.key=='FIRST_TASK')].unlocked", contains(true)))
                .andExpect(jsonPath("$[?(@.key=='HYDRATION_HERO')].unlocked", contains(true)))
                .andExpect(jsonPath("$[?(@.key=='FIRST_500')].unlocked", contains(true)))
                .andExpect(jsonPath("$[?(@.key=='CODING_50')].unlocked", contains(false)));

        // Streak = 1 active day
        mockMvc.perform(get("/api/streaks?today=2027-04-05").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overallCurrentStreak").value(1));
    }
}
