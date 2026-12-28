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

import java.nio.charset.StandardCharsets;
import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Mode365MemoriesTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    // Minimal valid 1x1 PNG bytes (authentic magic header)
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
                "displayName", name, "email", email, "password", "MemoriesPass#2027"));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void fullMemoriesPhotosAlbumsTagsSearchRecapCalendarAndIsolationWork() throws Exception {
        String tokenA = register("Aarav Mem", "aarav.mem@example.com");
        String tokenB = register("Riya Mem", "riya.mem@example.com");

        // 1. Create custom tag and two albums
        MvcResult tagRes = mockMvc.perform(post("/api/memory-tags")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sunset\",\"colorHex\":\"#F43F5E\"}"))
                .andExpect(status().isCreated()).andReturn();
        String tagId = objectMapper.readTree(tagRes.getResponse().getContentAsString()).get("id").asText();

        MvcResult alb1Res = mockMvc.perform(post("/api/memory-albums")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"2027 College Memories\",\"description\":\"Best campus days\"}"))
                .andExpect(status().isCreated()).andReturn();
        String alb1Id = objectMapper.readTree(alb1Res.getResponse().getContentAsString()).get("id").asText();

        MvcResult alb2Res = mockMvc.perform(post("/api/memory-albums")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Friends\",\"description\":\"Squad moments\"}"))
                .andExpect(status().isCreated()).andReturn();
        String alb2Id = objectMapper.readTree(alb2Res.getResponse().getContentAsString()).get("id").asText();

        // 2. Create TWO memories on the SAME DATE (including a custom category)
        String mem1Payload = objectMapper.writeValueAsString(Map.ofEntries(
                Map.entry("title", "College Fest Finale"),
                Map.entry("eventDate", "2027-03-14"),
                Map.entry("description", "Danced under the lights with the whole team."),
                Map.entry("peopleInvolved", "Rahul, Priya"),
                Map.entry("locationText", "Main Auditorium"),
                Map.entry("category", "College"),
                Map.entry("mood", "Joyful"),
                Map.entry("personalNotes", "Best night of semester 6."),
                Map.entry("favorite", false),
                Map.entry("albumIds", new String[] { alb1Id, alb2Id }),
                Map.entry("tagIds", new String[] { tagId })
        ));
        MvcResult m1Res = mockMvc.perform(post("/api/memories")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON).content(mem1Payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.albumIds", hasSize(2)))
                .andExpect(jsonPath("$.tags[0].name").value("Sunset"))
                .andReturn();
        String m1Id = objectMapper.readTree(m1Res.getResponse().getContentAsString()).get("id").asText();

        String mem2Payload = objectMapper.writeValueAsString(Map.of(
                "title", "Hackathon Pitch",
                "eventDate", "2027-03-14",
                "description", "Presented 365 MODE prototype.",
                "category", "Hackathon",
                "favorite", false
        ));
        mockMvc.perform(post("/api/memories")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON).content(mem2Payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.category").value("Hackathon"));

        // 3. Reject invalid fake image file
        MockMultipartFile badFile = new MockMultipartFile(
                "files", "fake.jpg", "image/jpeg", "not a real jpeg".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/memories/" + m1Id + "/photos")
                        .file(badFile)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isBadRequest());

        // 4. Upload two genuine PNG photos with captions
        MockMultipartFile p1 = new MockMultipartFile("files", "stage.png", "image/png", VALID_PNG);
        MockMultipartFile p2 = new MockMultipartFile("files", "group.png", "image/png", VALID_PNG);
        MvcResult upRes = mockMvc.perform(multipart("/api/memories/" + m1Id + "/photos")
                        .file(p1).file(p2)
                        .param("captions", "Stage lights")
                        .param("captions", "Team selfie")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].caption").value("Stage lights"))
                .andReturn();
        JsonNode upArr = objectMapper.readTree(upRes.getResponse().getContentAsString());
        String photo1Id = upArr.get(0).get("id").asText();
        String photo2Id = upArr.get(1).get("id").asText();

        // 5. Authenticated private download succeeds for owner, 404 for another user
        mockMvc.perform(get("/api/memories/photos/" + photo1Id + "/content")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));

        mockMvc.perform(get("/api/memories/photos/" + photo1Id + "/content")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/memories/photos/" + photo1Id + "/content"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(delete("/api/memories/" + m1Id).header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // 6. Verify BOTH albums share memory without duplicating photos
        mockMvc.perform(get("/api/memory-albums").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].memoryCount").value(1))
                .andExpect(jsonPath("$[0].photoCount").value(2))
                .andExpect(jsonPath("$[1].memoryCount").value(1))
                .andExpect(jsonPath("$[1].photoCount").value(2));

        // 7. Update caption + delete one photo
        mockMvc.perform(put("/api/memories/" + m1Id + "/photos/" + photo1Id)
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"caption\":\"Finale spotlight\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.caption").value("Finale spotlight"));

        mockMvc.perform(delete("/api/memories/" + m1Id + "/photos/" + photo2Id)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNoContent());

        // 8. Favorite toggle + Search filters
        mockMvc.perform(patch("/api/memories/" + m1Id + "/favorite")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"favorite\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.favorite").value(true));

        mockMvc.perform(get("/api/memories/search?people=Rahul&place=Auditorium&albumId=" + alb1Id + "&tagId=" + tagId + "&favoritesOnly=true")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("College Fest Finale"));

        // 9. Yearly Recap reflects exact actual data (2 memories, 1 remaining photo, 1 favorite, March top month)
        mockMvc.perform(get("/api/memories/recap?year=2027")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMemories").value(2))
                .andExpect(jsonPath("$.totalPhotos").value(1))
                .andExpect(jsonPath("$.favoriteCount").value(1))
                .andExpect(jsonPath("$.mostMemorableMonths[0].monthName").value("March"));

        // 10. Calendar integration shows MEMORY items
        mockMvc.perform(get("/api/calendar?start=2027-03-01&end=2027-03-31")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.source=='MEMORY')]", hasSize(2)));

        // 11. Export includes memories metadata v1.6
        mockMvc.perform(get("/api/export/me").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.exportVersion").value("1.6"))
                .andExpect(jsonPath("$.memories.memories", hasSize(2)));

        // 12. Cleanup memory deletes remaining photo file too
        mockMvc.perform(delete("/api/memories/" + m1Id).header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/memories/photos/" + photo1Id + "/content")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNotFound());
    }
}
