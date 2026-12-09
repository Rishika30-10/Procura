package com.example.enterpriseprocurement.dto.request;

import jakarta.validation.constraints.Size;

public record ApproveStepRequest(@Size(max = 2000) String comment) {}

