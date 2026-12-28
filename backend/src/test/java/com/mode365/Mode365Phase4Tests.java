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
class Mode365Phase4Tests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String register(String name, String email) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "displayName", name, "email", email, "password", "Phase4Pass#2027"));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void healthTrackersCalculationsDashboardAndIsolationWork() throws Exception {
        String tokenA = register("Asha P4", "asha.p4@example.com");
        String tokenB = register("Vikram P4", "vikram.p4@example.com");

        // Water logs + daily total & remaining
        MvcResult w1 = mockMvc.perform(post("/api/health/water")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-03-01\",\"amountMl\":1500,\"loggedTime\":\"09:00\"}"))
                .andExpect(status().isCreated()).andReturn();
        String w1Id = objectMapper.readTree(w1.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/health/water")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-03-01\",\"amountMl\":1000,\"loggedTime\":\"15:00\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/health/water?date=2027-03-01&days=7")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.targetMl").value(4000))
                .andExpect(jsonPath("$.totalMl").value(2500))
                .andExpect(jsonPath("$.remainingMl").value(1500))
                .andExpect(jsonPath("$.trend", hasSize(7)));

        // Isolation: B cannot delete A's water log
        mockMvc.perform(delete("/api/health/water/" + w1Id)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // Fitness
        mockMvc.perform(post("/api/health/fitness")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-03-01\",\"steps\":6500,\"walkingMinutes\":35,\"exerciseType\":\"Morning Walk\",\"durationMinutes\":40}"))
                .andExpect(status().isCreated());

        // Sleep overnight duration calculation (22:30 -> 06:15 = 7.75 hrs)
        mockMvc.perform(post("/api/health/sleep")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"sleepDate\":\"2027-03-01\",\"bedtime\":\"22:30\",\"wakeTime\":\"06:15\",\"quality\":\"EXCELLENT\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.durationHours").value(7.75));

        // Weight delta calculation (70.0 -> 69.2 = -0.8)
        mockMvc.perform(post("/api/health/weight")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-02-20\",\"weightKg\":70.0}"))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/health/weight")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-03-01\",\"weightKg\":69.2}"))
                .andExpect(status().isCreated());
        mockMvc.perform(get("/api/health/weight")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.currentWeightKg").value(69.2))
                .andExpect(jsonPath("$.previousWeightKg").value(70.0))
                .andExpect(jsonPath("$.deltaKg").value(-0.8));

        // Nutrition & Mood upsert
        mockMvc.perform(post("/api/health/nutrition")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-03-01\",\"mealType\":\"BREAKFAST\",\"description\":\"Oats and fruit\",\"calories\":380}"))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/health/mood")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-03-01\",\"mood\":\"GREAT\",\"notes\":\"Energized\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mood").value("GREAT"));

        // Dashboard shows REAL Phase 4 water & exercise totals
        mockMvc.perform(get("/api/dashboard/overview?date=2027-03-01")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.waterIntakeMl").value(2500))
                .andExpect(jsonPath("$.stats.exerciseMinutes").value(40));
    }
}
