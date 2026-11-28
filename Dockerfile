# ---------- 1. asama: derleme ----------
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Once bagimliliklari indir (kod degisince bu katman tekrar kullanilir, build hizlanir)
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B -q dependency:go-offline

# Sonra kodu derle, calisma zamani kutuphanelerini kopyala
COPY src src
RUN ./mvnw -B -q package -DskipTests dependency:copy-dependencies -DincludeScope=runtime

# ---------- 2. asama: calistirma (sadece JRE, daha kucuk imaj) ----------
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/classes classes
COPY --from=build /app/target/dependency lib

ENV PORT=8080
EXPOSE 8080

# 512 MB RAM'e sigsin diye heap sinirli; saatler Turkiye saatine gore
CMD ["java", "-Xmx300m", "-Duser.timezone=Europe/Istanbul", "-cp", "classes:lib/*", "com.artansepet.WebMain"]
