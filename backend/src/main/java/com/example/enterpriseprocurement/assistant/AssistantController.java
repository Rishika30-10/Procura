package com.example.enterpriseprocurement.assistant;

import com.example.enterpriseprocurement.dto.request.AssistantChatRequest;
import com.example.enterpriseprocurement.dto.response.AssistantChatResponse;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.service.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Read-only AI assistant. The acting user is taken only from the existing
 * X-User-Id mechanism via CurrentUserService — never from the request body.
 */
@RestController
@RequestMapping("/api/assistant")
@Tag(name = "Assistant", description = "Read-only AI assistant over existing procurement data")
public class AssistantController {

    private final AssistantService assistantService;
    private final CurrentUserService currentUserService;

    public AssistantController(AssistantService assistantService, CurrentUserService currentUserService) {
        this.assistantService = assistantService;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/chat")
    @Operation(summary = "Ask the read-only assistant a question",
        description = "Returns {reply}. Identity comes from the X-User-Id header. " +
            "The assistant can only read data the caller can already see.")
    public ResponseEntity<AssistantChatResponse> chat(@Valid @RequestBody AssistantChatRequest request) {
        User actor = currentUserService.currentUser();
        String reply = assistantService.chat(request.messages(), actor);
        return ResponseEntity.ok(new AssistantChatResponse(reply));
    }
}
