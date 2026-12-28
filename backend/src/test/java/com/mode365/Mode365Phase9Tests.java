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
class Mode365Phase9Tests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @Test
    void growthTreeReflectsRealRecordedProgressOnly() throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "displayName", "Tree P9", "email", "tree.p9@example.com", "password", "Phase9Pass#2027"));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        String token = objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();

        // Fresh user MUST start at Stage 1: Seed (0 pts)
        mockMvc.perform(get("/api/growth-tree").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stageNumber").value(1))
                .andExpect(jsonPath("$.stageName").value("Seed"))
                .andExpect(jsonPath("$.totalScore").value(0));

        // Complete a goal (+40) and save ₹500 (+25 savings +25 ach) -> grows to Stage 2: Sprout!
        mockMvc.perform(post("/api/goals")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Start 2027\",\"status\":\"COMPLETED\",\"progressPct\":100}"))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/savings/deposits")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"depositDate\":\"2027-01-05\",\"depositYear\":2027,\"depositMonth\":1,\"amount\":500}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/growth-tree").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stageNumber").value(2))
                .andExpect(jsonPath("$.stageName").value("Sprout"));
    }
}
