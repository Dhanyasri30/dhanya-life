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
class Mode365Phase6Tests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String register(String name, String email) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "displayName", name, "email", email, "password", "Phase6Pass#2027"));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void calendarGoalsHabitsJournalAndIsolationWork() throws Exception {
        String tokenA = register("Maya P6", "maya.p6@example.com");
        String tokenB = register("Dev P6", "dev.p6@example.com");

        // Goals + Milestones auto progress calculation
        MvcResult gRes = mockMvc.perform(post("/api/goals")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Ship 365 MODE\",\"targetDate\":\"2027-06-30\"}"))
                .andExpect(status().isCreated()).andReturn();
        String goalId = objectMapper.readTree(gRes.getResponse().getContentAsString()).get("id").asText();

        MvcResult m1 = mockMvc.perform(post("/api/goals/" + goalId + "/milestones")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Backend Complete\"}"))
                .andExpect(status().isCreated()).andReturn();
        String m1Id = objectMapper.readTree(m1.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/goals/" + goalId + "/milestones")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Frontend Polish\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(patch("/api/goals/milestones/" + m1Id)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"completed\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/goals").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].progressPct").value(50));

        // Calendar includes custom event + goal target date
        mockMvc.perform(post("/api/calendar/events")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Hackathon\",\"eventDate\":\"2027-06-10\",\"eventType\":\"EVENT\",\"startTime\":\"09:00\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/calendar?start=2027-06-01&end=2027-06-30")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        // Habits
        MvcResult hRes = mockMvc.perform(post("/api/habits")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Stretch\",\"frequency\":\"DAILY\",\"targetPerPeriod\":1}"))
                .andExpect(status().isCreated()).andReturn();
        String habitId = objectMapper.readTree(hRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(post("/api/habits/" + habitId + "/toggle")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-06-10\",\"completed\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/habits?today=2027-06-10").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].completedLast14Count").value(1));

        // Journal + search + strict user isolation
        MvcResult jRes = mockMvc.perform(post("/api/journal")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"entryDate\":\"2027-06-10\",\"title\":\"Great progress\",\"content\":\"Learned Stream API\",\"mood\":\"GREAT\",\"tagsCsv\":\"java,win\"}"))
                .andExpect(status().isCreated()).andReturn();
        String jId = objectMapper.readTree(jRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(get("/api/journal?q=Stream").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(get("/api/journal").header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(delete("/api/journal/" + jId).header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());
    }
}
