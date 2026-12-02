package com.smartstock.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                // index.html shows other pages inside an iframe on the same site
                .headers(h -> h.frameOptions(f -> f.sameOrigin()))
                .authorizeHttpRequests(auth -> auth
                        // Open to everyone: the single page, login, logout, "who am I", static assets
                        .requestMatchers("/", "/index.html", "/login", "/logout", "/api/me",
                                "/css/**", "/js/**", "/images/**", "/favicon.ico").permitAll()

                        // ADMIN-only pages
                        .requestMatchers("/purchases.html", "/suppliers.html", "/categories.html",
                                "/users.html", "/reports.html").hasRole("ADMIN")

                        // ADMIN + STAFF: billing and customers
                        .requestMatchers("/api/bills/**", "/api/customers/**").hasAnyRole("ADMIN", "STAFF")

                        // Users: ADMIN only, for reading and changing
                        .requestMatchers("/api/users/**").hasRole("ADMIN")

                        // Everyone logged in can READ any API data (the dashboard needs this)
                        .requestMatchers(HttpMethod.GET, "/api/**").hasAnyRole("ADMIN", "STAFF")

                        // Only ADMIN can CREATE, EDIT or DELETE these
                        .requestMatchers("/api/products/**", "/api/purchases/**", "/api/suppliers/**",
                                "/api/categories/**", "/api/reports/**").hasRole("ADMIN")
                        .requestMatchers("/login", "/logout", "/", "/index.html", "/api/me").permitAll()
                        .requestMatchers(
                                "/users.html", "/api/users/**",
                                "/categories.html", "/api/categories/**",
                                "/suppliers.html", "/api/suppliers/**",
                                "/purchases.html", "/api/purchases/**",
                                "/reports.html", "/api/reports/**"
                        ).hasRole("ADMIN")


                        // Anything else (other pages): must be logged in
                        .anyRequest().authenticated())
                // Not logged in -> 401, wrong role -> 403, both with a small JSON message
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, e) -> {
                            response.setStatus(HttpStatus.UNAUTHORIZED.value());
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\":\"Please log in\"}");
                        })
                        .accessDeniedHandler((request, response, e) -> {
                            response.setStatus(HttpStatus.FORBIDDEN.value());
                            response.setContentType("application/json");
                            response.getWriter().write("{\"error\":\"You do not have permission\"}");
                        }))
                .formLogin(form -> form
                        .loginProcessingUrl("/login")
                        // The page calls /login with fetch, so answer with a status code, not a redirect
                        .successHandler((request, response, authentication) ->
                                response.setStatus(HttpStatus.OK.value()))
                        .failureHandler((request, response, exception) ->
                                response.setStatus(HttpStatus.UNAUTHORIZED.value()))
                        .permitAll())
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .logoutSuccessHandler((request, response, authentication) ->
                                response.setStatus(HttpStatus.OK.value()))
                        .permitAll());
        return http.build();
    }
}