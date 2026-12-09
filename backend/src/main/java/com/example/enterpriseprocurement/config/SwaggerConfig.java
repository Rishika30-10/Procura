package com.example.enterpriseprocurement.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.parameters.Parameter;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import org.springdoc.core.customizers.OperationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Swagger / OpenAPI configuration.
 * Documents the development X-User-Id header on every operation.
 */
@Configuration
public class SwaggerConfig {

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
            .info(new Info()
                .title("Enterprise Procurement API")
                .version("1.0.0")
                .description("""
                    Enterprise Procurement and Purchase Order Management System API.

                    **Development Authentication:**
                    All endpoints require the `X-User-Id` header containing the numeric user ID
                    of the acting user. This is a DEVELOPMENT-ONLY mechanism. Milestone 4 will
                    replace this with JWT Bearer authentication.

                    **Example:** `X-User-Id: 1`
                    """)
                .contact(new Contact().name("Enterprise Procurement Team"))
                .license(new License().name("Internal Use Only")));
    }

    /**
     * Adds the X-User-Id header parameter to every API operation in Swagger UI.
     */
    @Bean
    public OperationCustomizer userIdHeaderCustomizer() {
        return (operation, handlerMethod) -> {
            Parameter userIdHeader = new Parameter()
                .in("header")
                .name("X-User-Id")
                .description("Development identity header — numeric ID of the acting user (e.g. 1 for admin@proc.com)")
                .required(false)
                .schema(new StringSchema().example("1"));
            operation.addParametersItem(userIdHeader);
            return operation;
        };
    }
}

