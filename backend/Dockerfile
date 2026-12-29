# ── Build stage ─────────────────────────────────────────
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN apk add --no-cache maven && \
    (attempt=1; while [ "$attempt" -le 5 ]; do \
        mvn -B -U -DskipTests package > /tmp/maven-build.log 2>&1; status=$?; \
        cat /tmp/maven-build.log; \
        if [ "$status" -eq 0 ]; then exit 0; fi; \
        if ! grep -Eqi '429|Too Many Requests|Connection reset|Connection timed out|Read timed out|UnknownHostException' /tmp/maven-build.log; then exit "$status"; fi; \
        if [ "$attempt" -eq 5 ]; then exit "$status"; fi; \
        delay=$((attempt * 10)); \
        echo "Maven Central/network throttled the build; retrying in ${delay}s (attempt ${attempt}/5)"; \
        sleep "$delay"; \
        attempt=$((attempt + 1)); \
    done) && \
    mv target/*.jar app.jar

# ── Runtime stage ───────────────────────────────────────
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S cloudpay && adduser -S cloudpay -G cloudpay
USER cloudpay
COPY --from=build /app/app.jar app.jar
EXPOSE 10000
ENTRYPOINT ["java", "-jar", "app.jar"]
