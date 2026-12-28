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
class Mode365Phase5Tests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    private String register(String name, String email) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "displayName", name, "email", email, "password", "Phase5Pass#2027"));
        MvcResult r = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("token").asText();
    }

    private String addDeposit(String token, int year, int month, String amount) throws Exception {
        String date = String.format("%04d-%02d-15", year, month);
        String body = String.format("{\"depositDate\":\"%s\",\"depositYear\":%d,\"depositMonth\":%d,\"amount\":%s}",
                date, year, month, amount);
        MvcResult r = mockMvc.perform(post("/api/savings/deposits")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andReturn();
        return objectMapper.readTree(r.getResponse().getContentAsString()).get("id").asText();
    }

    @Test
    void savingsExceedingTargetAndFinanceManagerWorkWithIsolation() throws Exception {
        String tokenA = register("Neha P5", "neha.p5@example.com");
        String tokenB = register("Arjun P5", "arjun.p5@example.com");

        // 1. New user starts completely empty (₹0, zero fake entries!)
        mockMvc.perform(get("/api/savings?year=2027&currentMonth=1")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.yearlyTotalSaved").value(0.0))
                .andExpect(jsonPath("$.defaultMonthlyTarget").value(500.0))
                .andExpect(jsonPath("$.annualTarget").value(6000.0))
                .andExpect(jsonPath("$.totalDepositsCount").value(0))
                .andExpect(jsonPath("$.months", hasSize(12)));

        // 2. Record the prompt's exact example totalling ₹8,500 (including multiple deposits in March!)
        addDeposit(tokenA, 2027, 1, "500");
        addDeposit(tokenA, 2027, 2, "700");
        addDeposit(tokenA, 2027, 3, "700");
        String extraId = addDeposit(tokenA, 2027, 3, "300"); // March total = 1000
        addDeposit(tokenA, 2027, 4, "300");
        addDeposit(tokenA, 2027, 5, "1500");
        addDeposit(tokenA, 2027, 6, "500");
        // July = 0
        addDeposit(tokenA, 2027, 8, "800");
        addDeposit(tokenA, 2027, 9, "500");
        addDeposit(tokenA, 2027, 10, "1000");
        addDeposit(tokenA, 2027, 11, "700");
        addDeposit(tokenA, 2027, 12, "1000");

        mockMvc.perform(get("/api/savings?year=2027&currentMonth=3")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.yearlyTotalSaved").value(8500.0))
                .andExpect(jsonPath("$.currentMonthSaved").value(1000.0))
                .andExpect(jsonPath("$.annualTargetExceeded").value(true))
                .andExpect(jsonPath("$.annualExceededBy").value(2500.0))
                .andExpect(jsonPath("$.remainingToAnnualTarget").value(0.0))
                .andExpect(jsonPath("$.monthsTargetAchieved").value(10)) // All except Apr (300) & Jul (0)
                .andExpect(jsonPath("$.highestMonthName").value("May 2027"))
                .andExpect(jsonPath("$.highestMonthAmount").value(1500.0))
                .andExpect(jsonPath("$.months[6].actualSaved").value(0)) // July = ₹0
                .andExpect(jsonPath("$.months[11].cumulativeYearTotal").value(8500.0));

        // Isolation: User B still has ₹0 and cannot delete User A's deposit
        mockMvc.perform(get("/api/savings?year=2027&currentMonth=3")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.yearlyTotalSaved").value(0.0));
        mockMvc.perform(delete("/api/savings/deposits/" + extraId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // Delete March extra ₹300 -> yearly total recalculates immediately to ₹8,200!
        mockMvc.perform(delete("/api/savings/deposits/" + extraId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/savings?year=2027&currentMonth=3")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.yearlyTotalSaved").value(8200.0))
                .andExpect(jsonPath("$.currentMonthSaved").value(700.0));

        // Monthly target override preserves deposits
        mockMvc.perform(put("/api/savings/month-target")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"year\":2027,\"month\":3,\"monthlyTargetAmount\":1000}"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/savings?year=2027&currentMonth=3")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.months[2].targetAmount").value(1000.0))
                .andExpect(jsonPath("$.months[2].actualSaved").value(700.0))
                .andExpect(jsonPath("$.months[2].remainingToTarget").value(300.0));

        // Dashboard reflects live March savings = ₹700 and yearly = ₹8,200
        mockMvc.perform(get("/api/dashboard/overview?date=2027-03-15")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.monthlySavings").value(700.0))
                .andExpect(jsonPath("$.stats.yearlySavings").value(8200.0));

        // 3. Finance Manager: income, expense, budget & remaining
        mockMvc.perform(post("/api/finance/transactions")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"txType\":\"INCOME\",\"amount\":5000,\"txDate\":\"2027-03-01\",\"description\":\"Monthly Allowance\"}"))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/finance/transactions")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"txType\":\"EXPENSE\",\"amount\":1200,\"txDate\":\"2027-03-05\",\"description\":\"Books\"}"))
                .andExpect(status().isCreated());
        mockMvc.perform(put("/api/finance/budgets")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"year\":2027,\"month\":3,\"budgetAmount\":3000}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/finance/monthly?year=2027&month=3")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalIncome").value(5000.0))
                .andExpect(jsonPath("$.totalExpense").value(1200.0))
                .andExpect(jsonPath("$.netBalance").value(3800.0))
                .andExpect(jsonPath("$.overallBudget").value(3000.0))
                .andExpect(jsonPath("$.remainingBudget").value(1800.0));
    }
}
