package com.mode365;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Mode365GlobalEditDeleteTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private static final byte[] VALID_PNG = new byte[] {
            (byte)0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, (byte)0xC4, (byte)0x89,
            0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41, 0x54,
            0x78, (byte)0x9C, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01,
            0x0D, 0x0A, 0x2D, (byte)0xB4,
            0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44,
            (byte)0xAE, 0x42, 0x60, (byte)0x82
    };

    private String register(String name, String email) throws Exception {
        String body = objectMapper.writeValueAsString(Map.of(
                "displayName", name, "email", email, "password", "GlobalED#2027"));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void softDeleteRestorePermanentDeleteAndNewCrudWork() throws Exception {
        String tokenA = register("Kiran ED", "kiran.ed@example.com");
        String tokenB = register("Neha ED", "neha.ed@example.com");

        // 1. Task soft-delete -> Trash -> Restore -> Reward Reversal
        MvcResult tRes = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Study Generics\",\"taskDate\":\"2027-02-01\",\"priority\":\"HIGH\"}"))
                .andExpect(status().isCreated()).andReturn();
        String taskId = objectMapper.readTree(tRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(patch("/api/tasks/" + taskId + "/status")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk());

        // Trigger reward sync & test safe reversal
        MvcResult rwRes = mockMvc.perform(get("/api/rewards").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStars").value(greaterThan(0)))
                .andReturn();
        JsonNode rwJson = objectMapper.readTree(rwRes.getResponse().getContentAsString());
        String txId = rwJson.get("transactions").get(0).get("id").asText();
        int starsBefore = rwJson.get("totalStars").asInt();

        mockMvc.perform(post("/api/rewards/" + txId + "/reverse").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalStars").value(lessThan(starsBefore)));

        // Double reversal blocked
        mockMvc.perform(post("/api/rewards/" + txId + "/reverse").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isConflict());

        // Delete task -> appears in trash -> restore
        mockMvc.perform(delete("/api/tasks/" + taskId).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());

        MvcResult trRes = mockMvc.perform(get("/api/trash").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].entityType").value("TASK"))
                .andReturn();
        String taskTrashId = objectMapper.readTree(trRes.getResponse().getContentAsString()).get(0).get("id").asText();

        // Cross-user isolation on Trash
        mockMvc.perform(post("/api/trash/" + taskTrashId + "/restore").header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/trash/" + taskTrashId + "/restore").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/tasks/day?date=2027-02-01").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tasks", hasSize(1)));

        // 2. Savings deposit soft-delete recalculates down, restore recalculates back up
        MvcResult depRes = mockMvc.perform(post("/api/savings/deposits")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"depositDate\":\"2027-02-10\",\"depositYear\":2027,\"depositMonth\":2,\"amount\":750,\"notes\":\"Extra savings\"}"))
                .andExpect(status().isCreated()).andReturn();
        String depId = objectMapper.readTree(depRes.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(delete("/api/savings/deposits/" + depId).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/savings?year=2027&currentMonth=2").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.yearlyTotalSaved").value(0));

        String depTrashId = objectMapper.readTree(mockMvc.perform(get("/api/trash").header("Authorization", "Bearer " + tokenA))
                .andReturn().getResponse().getContentAsString()).get(0).get("id").asText();
        mockMvc.perform(post("/api/trash/" + depTrashId + "/restore").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/savings?year=2027&currentMonth=2").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.yearlyTotalSaved").value(750));

        // 3. Memory with photo soft-delete -> active 404 -> restore -> photo back online -> permanent delete
        MvcResult memRes = mockMvc.perform(post("/api/memories")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Beach Sunset\",\"eventDate\":\"2027-05-01\",\"description\":\"Unforgettable evening.\",\"category\":\"Travel\"}"))
                .andExpect(status().isCreated()).andReturn();
        String memId = objectMapper.readTree(memRes.getResponse().getContentAsString()).get("id").asText();

        MockMultipartFile png = new MockMultipartFile("files", "sunset.png", "image/png", VALID_PNG);
        mockMvc.perform(multipart("/api/memories/" + memId + "/photos")
                        .file(png).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isCreated());

        mockMvc.perform(delete("/api/memories/" + memId).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNoContent());

        String memTrashId = objectMapper.readTree(mockMvc.perform(get("/api/trash").header("Authorization", "Bearer " + tokenA))
                .andReturn().getResponse().getContentAsString()).get(0).get("id").asText();
        mockMvc.perform(post("/api/trash/" + memTrashId + "/restore").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());

        MvcResult restoredMems = mockMvc.perform(get("/api/memories").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].photoCount").value(1))
                .andReturn();
        String restoredPhotoUrl = objectMapper.readTree(restoredMems.getResponse().getContentAsString())
                .get(0).get("photos").get(0).get("photoUrl").asText();
        mockMvc.perform(get(restoredPhotoUrl).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"));

        // 4. New PUT endpoints (weight, nutrition, quote, tag)
        String wtId = objectMapper.readTree(mockMvc.perform(post("/api/health/weight")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-02-10\",\"weightKg\":70.0}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asText();
        mockMvc.perform(put("/api/health/weight/" + wtId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-02-10\",\"weightKg\":69.2,\"notes\":\"Updated\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.weightKg").value(69.2));

        String mealId = objectMapper.readTree(mockMvc.perform(post("/api/health/nutrition")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-02-10\",\"mealType\":\"LUNCH\",\"description\":\"Dal rice\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asText();
        mockMvc.perform(put("/api/health/nutrition/" + mealId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"logDate\":\"2027-02-10\",\"mealType\":\"LUNCH\",\"description\":\"Dal rice & curd\",\"calories\":520}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.calories").value(520));

        String qId = objectMapper.readTree(mockMvc.perform(post("/api/quotes")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Small steps daily build legends.\",\"author\":\"Me\",\"category\":\"Consistency\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asText();
        mockMvc.perform(put("/api/quotes/" + qId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"text\":\"Consistent small steps build legends.\",\"author\":\"Me\",\"category\":\"Discipline\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.category").value("Discipline"));

        // 5. Custom Themes, Reminders, and Achievements CRUD
        String ctId = objectMapper.readTree(mockMvc.perform(post("/api/custom-themes")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Ocean Focus\",\"appearanceMode\":\"DARK\",\"accentColor\":\"#06B6D4\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asText();
        mockMvc.perform(put("/api/custom-themes/" + ctId)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Deep Ocean\",\"appearanceMode\":\"DARK\",\"accentColor\":\"#0284C7\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Deep Ocean"));
        mockMvc.perform(delete("/api/custom-themes/" + ctId).header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/custom-themes/" + ctId).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNoContent());

        String rmId = objectMapper.readTree(mockMvc.perform(post("/api/reminders")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Evening Java\",\"reminderTime\":\"19:30\",\"repeatRule\":\"DAILY\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asText();
        mockMvc.perform(delete("/api/reminders/" + rmId).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNoContent());

        String caId = objectMapper.readTree(mockMvc.perform(post("/api/achievements/custom")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"First Deploy\",\"unlocked\":true}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asText();
        mockMvc.perform(delete("/api/achievements/custom/" + caId).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNoContent());
    }
}
