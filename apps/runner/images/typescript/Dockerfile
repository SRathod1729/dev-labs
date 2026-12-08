# TypeScript runtime for Dev Labs runs. tsx runs .ts files directly and resolves
# extensionless imports, which the lab starter files use.
FROM node:24-slim
RUN npm install --global --no-fund --no-audit tsx@4.19.2 && npm cache clean --force
USER 65534:65534
