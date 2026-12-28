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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Mode365Phase8Tests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void analyticsOverviewAggregatesRealEmptyAndActiveStates() throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "displayName", "Dev P8", "email", "dev.p8@example.com", "password", "Phase8Pass#2027"));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        String token = objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/analytics/overview?start=2027-01-01&end=2027-01-31&savingsYear=2027")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.productivity.overall.total").value(0))
                .andExpect(jsonPath("$.java.total").value(30))
                .andExpect(jsonPath("$.coding.totalProblems").value(0))
                .andExpect(jsonPath("$.savings.yearlyTotalSaved").value(0.0))
                .andExpect(jsonPath("$.streaks.overallCurrentStreak").value(0));
    }
}
