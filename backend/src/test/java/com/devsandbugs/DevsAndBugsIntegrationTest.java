package com.devsandbugs;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.devsandbugs.entity.Project;
import com.devsandbugs.entity.ProjectMember;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.Role;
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

        admin = saveUser("Admin User", "admin@test.local", Role.ADMIN);
        manager = saveUser("Manager User", "manager@test.local", Role.MANAGER);
        member = saveUser("Member User", "member@test.local", Role.MEMBER);
        outsider = saveUser("Outsider User", "outsider@test.local", Role.MEMBER);

        project = new Project();
        project.setName("Billing Core");
        project.setDescription("Payment engine");
        project.setCreatedBy(admin);
        project.setActive(true);
        project = projectRepo.save(project);

        addMember(project, manager);
        addMember(project, member);
    }

    private User saveUser(String name, String email, Role role) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode("Pass@123"));
        u.setRole(role);
        u.setActive(true);
        return userRepo.save(u);
    }

    private void addMember(Project p, User u) {
        ProjectMember pm = new ProjectMember();
        pm.setProject(p);
        pm.setUser(u);
        memberRepo.save(pm);
    }

    private String loginAndGetToken(String email) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"Pass@123\"}"))
            .andExpect(status().isOk())
            .andReturn();
        JsonNode node = objectMapper.readTree(res.getResponse().getContentAsString());
        return node.get("token").asText();
    }

    @Test
    void fullBugWorkflowAndAuthorizationFlow() throws Exception {
        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"admin@test.local\",\"password\":\"Wrong\"}"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/bugs")).andExpect(status().isUnauthorized());

        String adminToken = loginAndGetToken("admin@test.local");
        String managerToken = loginAndGetToken("manager@test.local");
        String memberToken = loginAndGetToken("member@test.local");
        String outsiderToken = loginAndGetToken("outsider@test.local");

        mockMvc.perform(post("/api/bugs")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"\",\"description\":\"Desc\",\"projectId\":" + project.getId() + ",\"severity\":\"HIGH\",\"priority\":\"HIGH\"}"))
            .andExpect(status().isBadRequest());

        MvcResult createRes = mockMvc.perform(post("/api/bugs")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Payment deadlock\",\"description\":\"Steps\",\"projectId\":" + project.getId() + ",\"severity\":\"CRITICAL\",\"priority\":\"URGENT\"}"))
            .andExpect(status().isCreated())
            .andReturn();
        JsonNode createdBug = objectMapper.readTree(createRes.getResponse().getContentAsString());
        long bugId = createdBug.get("id").asLong();
        String bugKey = createdBug.get("bugKey").asText();

        mockMvc.perform(get("/api/bugs")
                .header("Authorization", "Bearer " + memberToken)
                .param("search", bugKey))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(patch("/api/bugs/" + bugId + "/assign")
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"assigneeId\":" + outsider.getId() + "}"))
            .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/bugs/" + bugId + "/assign")
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"assigneeId\":" + member.getId() + "}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ASSIGNED"));

        mockMvc.perform(patch("/api/bugs/" + bugId + "/status")
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"CLOSED\"}"))
            .andExpect(status().isBadRequest());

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

        mockMvc.perform(patch("/api/bugs/" + bugId + "/status")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"CLOSED\"}"))
            .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/bugs/" + bugId + "/comments")
                .header("Authorization", "Bearer " + memberToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Fix verified locally.\"}"))
            .andExpect(status().isCreated());

        mockMvc.perform(get("/api/bugs/" + bugId)
                .header("Authorization", "Bearer " + outsiderToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/projects/" + project.getId())
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"active\":false}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.active").value(false));
    }
}
