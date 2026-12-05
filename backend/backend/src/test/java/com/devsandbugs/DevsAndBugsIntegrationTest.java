package com.devsandbugs;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.devsandbugs.entity.*;
import com.devsandbugs.enums.*;
import com.devsandbugs.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class DevsAndBugsIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepo;
    @Autowired private ProjectRepository projectRepo;
    @Autowired private ProjectMemberRepository memberRepo;
    @Autowired private BugRepository bugRepo;
    @Autowired private CommentRepository commentRepo;
    @Autowired private BugHistoryRepository historyRepo;
    @Autowired private PasswordEncoder passwordEncoder;

    private User admin;
    private User manager;
    private User member;
    private User outsider;
    private Project project;

    @BeforeEach
    void setupData() {
        historyRepo.deleteAll();
        commentRepo.deleteAll();
        bugRepo.deleteAll();
        memberRepo.deleteAll();
        projectRepo.deleteAll();
        userRepo.deleteAll();

        admin = saveUser("Admin User", "admin@test.local", Role.ADMIN, true);
        manager = saveUser("Manager User", "manager@test.local", Role.MANAGER, true);
        member = saveUser("Member User", "member@test.local", Role.MEMBER, true);
        outsider = saveUser("Outsider User", "outsider@test.local", Role.MEMBER, true);

        project = new Project();
        project.setName("Billing Core");
        project.setDescription("Payment engine");
        project.setCreatedBy(admin);
        project.setActive(true);
        project = projectRepo.save(project);

        addMember(project, manager);
        addMember(project, member);
    }

    private User saveUser(String name, String email, Role role, boolean active) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode("Pass@123"));
        u.setRole(role);
        u.setActive(active);
        return userRepo.save(u);
    }

    private void addMember(Project p, User u) {
        ProjectMember pm = new ProjectMember();
        pm.setProject(p);
        pm.setUser(u);
        memberRepo.save(pm);
    }

    private String obtainToken(String email) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"Pass@123\"}"))
            .andExpect(status().isOk())
            .andReturn();
        JsonNode node = objectMapper.readTree(res.getResponse().getContentAsString());
        return node.get("token").asText();
    }

    @Test
    void tc01ThroughTc10EndToEndWorkflow() throws Exception {
        // TC-02: Invalid password -> 401
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"admin@test.local\",\"password\":\"Wrong\"}"))
            .andExpect(status().isUnauthorized());

        // Unauthenticated -> 401
        mockMvc.perform(get("/api/bugs")).andExpect(status().isUnauthorized());

        // TC-01: Valid login -> 200
        String managerToken = obtainToken("manager@test.local");
        String memberToken = obtainToken("member@test.local");
        String outsiderToken = obtainToken("outsider@test.local");

        // TC-04: Empty title -> 400
        mockMvc.perform(post("/api/bugs")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"\",\"description\":\"Desc\",\"projectId\":" + project.getId() + ",\"severity\":\"HIGH\",\"priority\":\"HIGH\"}"))
            .andExpect(status().isBadRequest());

        // TC-03: Valid bug -> 201
        MvcResult createRes = mockMvc.perform(post("/api/bugs")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Payment deadlock\",\"description\":\"Steps\",\"projectId\":" + project.getId() + ",\"severity\":\"CRITICAL\",\"priority\":\"URGENT\"}"))
            .andExpect(status().isCreated())
            .andReturn();
        long bugId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();

        // TC-06: Assign to non-member -> 400
        mockMvc.perform(patch("/api/bugs/" + bugId + "/assign")
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"assigneeId\":" + outsider.getId() + "}"))
            .andExpect(status().isBadRequest());

        // TC-05: Assign to member -> 200
        mockMvc.perform(patch("/api/bugs/" + bugId + "/assign")
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"assigneeId\":" + member.getId() + "}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ASSIGNED"));

        // TC-08: Invalid status transition ASSIGNED -> CLOSED -> 400
        mockMvc.perform(patch("/api/bugs/" + bugId + "/status")
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"CLOSED\"}"))
            .andExpect(status().isBadRequest());

        // Member moves ASSIGNED -> IN_PROGRESS -> FIXED
        mockMvc.perform(patch("/api/bugs/" + bugId + "/status")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"IN_PROGRESS\"}"))
            .andExpect(status().isOk());

        mockMvc.perform(patch("/api/bugs/" + bugId + "/status")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"FIXED\"}"))
            .andExpect(status().isOk());

        // TC-07: Developer attempts to close -> 403
        mockMvc.perform(patch("/api/bugs/" + bugId + "/status")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"CLOSED\"}"))
            .andExpect(status().isForbidden());

        // TC-09: Add comment to accessible bug -> 201
        mockMvc.perform(post("/api/bugs/" + bugId + "/comments")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Fix verified locally.\"}"))
            .andExpect(status().isCreated());

        // TC-10: Outsider accesses restricted project bug -> 403
        mockMvc.perform(get("/api/bugs/" + bugId)
                .header("Authorization", "Bearer " + outsiderToken))
            .andExpect(status().isForbidden());
    }
}
