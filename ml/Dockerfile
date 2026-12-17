FROM node:24-bookworm-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8
COPY ml/train.ts src/model.ts /app/
ENTRYPOINT ["node","/app/train.ts"]
