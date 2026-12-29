FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y \
    ffmpeg \
    git \
    python3 \
    python3-pip \
    curl \
    && rm -rf /var/lib/apt/lists/*

# curl_cffi : necessaire a yt-dlp pour l'impersonation TLS (Dailymotion depuis
# les IP datacenter comme Render, qui recoivent un 403 sans impersonation).
RUN pip3 install --no-cache-dir --break-system-packages curl_cffi

# yt-dlp standalone (remplace l'ancienne API YouTube hors service)
# Binaire officiel + python3 (evite pip3 et l'erreur PEP 668 sur Debian Bookworm)
RUN curl -fsSL "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp" -o /usr/local/bin/yt-dlp \
    && chmod a+rx /usr/local/bin/yt-dlp \
    && yt-dlp --version

# IMPORTANT : Render/Docker met en cache les etapes RUN. Incrementer OVL_CACHEBUST
# a chaque fois que OVL-MD-V2 change, pour forcer un clone frais du bot.
ARG OVL_CACHEBUST=2026-12-29-fallback2
RUN echo "Clone frais OVL-MD-V2 (cache bust: ${OVL_CACHEBUST})" \
    && git clone --depth 1 https://github.com/BLACKDA4/OVL-MD-V2.git /ovl_bot \
    && git -C /ovl_bot log -1 --oneline

WORKDIR /ovl_bot

RUN npm install

EXPOSE 8000

CMD ["npm", "run", "Ovl"]
