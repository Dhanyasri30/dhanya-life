# Multi-stage Dockerfile for DHANYA Spring Boot Backend
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN apk add --no-cache maven && mvn -B -DskipTests clean package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S mode365 && adduser -S mode365 -G mode365 \
    && mkdir -p /app/data/memory-photos/.trash \
    && chown -R mode365:mode365 /app
COPY --from=build --chown=mode365:mode365 /app/target/*.jar app.jar
USER mode365
EXPOSE 8080
ENV SPRING_PROFILES_ACTIVE=postgres
ENV JAVA_TOOL_OPTIONS="-Xms128m -Xmx320m -XX:MaxMetaspaceSize=160m -XX:TieredStopAtLevel=1"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
