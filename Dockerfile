FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y \
    ffmpeg \
    git \
    python3 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# yt-dlp standalone (remplace l'ancienne API YouTube hors service)
# Binaire officiel + python3 (evite pip3 et l'erreur PEP 668 sur Debian Bookworm)
RUN curl -fsSL "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp" -o /usr/local/bin/yt-dlp \
    && chmod a+rx /usr/local/bin/yt-dlp \
    && yt-dlp --version

# Diagnostic temporaire : vitesse du reseau Render vers l'instance Invidious
RUN echo "=== Speedtest Invidious (builder Render) ===" \
    && UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36" \
    && curl -sS -m 20 -A "$UA" -o /dev/null -w "invidious metadata: code=%{http_code} time=%{time_total}s\n" "https://yt.chocolatemoo53.com/api/v1/videos/1oG3JwpGkio" || true \
    && for itag in 140 139; do \
         curl -sSL -m 40 -A "$UA" -r 0-524287 -o /dev/null -w "invidious itag=${itag}: code=%{http_code} size=%{size_download} time=%{time_total}s speed=%{speed_download}B/s\n" "https://yt.chocolatemoo53.com/latest_version?id=1oG3JwpGkio&itag=${itag}&local=true" || true; \
       done

# IMPORTANT : Render/Docker met en cache les etapes RUN. Incrementer OVL_CACHEBUST
# a chaque fois que OVL-MD-V2 change, pour forcer un clone frais du bot.
ARG OVL_CACHEBUST=2026-12-25-invidious2
RUN echo "Clone frais OVL-MD-V2 (cache bust: ${OVL_CACHEBUST})" \
    && git clone --depth 1 https://github.com/BLACKDA4/OVL-MD-V2.git /ovl_bot \
    && git -C /ovl_bot log -1 --oneline

WORKDIR /ovl_bot

RUN npm install

EXPOSE 8000

CMD ["npm", "run", "Ovl"]
