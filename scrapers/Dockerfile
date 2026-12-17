# Owner-provided GitHub scrapers, pinned, behind one internal HTTP endpoint for the worker.
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates libatomic1 && rm -rf /var/lib/apt/lists/*
WORKDIR /opt
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN git clone -q https://github.com/omkarcloud/twitter-scraper tw && git -C tw checkout -q b1a497b7d8e0e1413c068c16efa97a359f99a631 \
 && git clone -q https://github.com/omkarcloud/instagram-scraper ig && git -C ig checkout -q 29c1b9cbe987f028796c9749fef8aadec592ff70 \
 && git clone -q https://github.com/proxidize/x-scraper x && git -C x checkout -q 90423e9b693102c48c79b42f48bd59c529e56570 \
 && rm -rf tw/.git ig/.git x/.git
# x-scraper drives a real Chromium through Playwright.
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright
RUN python -m playwright install --with-deps chromium
# adbar/trafilatura: free local page-text extraction (own layer so the browser layer stays cached).
RUN pip install --no-cache-dir trafilatura==2.0.0 lxml_html_clean==0.4.1
COPY app.py .
RUN useradd -m scraper && mkdir -p /opt/x/data /state && chown -R scraper /opt/x /home/scraper /state
USER scraper
EXPOSE 8090
CMD ["python", "-u", "app.py"]
