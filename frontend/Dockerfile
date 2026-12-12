FROM node:20-alpine

# Create an unprivileged runtime user.
RUN addgroup -g 1000 -S app \
    && adduser -u 1000 -S app -G app

WORKDIR /app

# Copy package definition files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy project files
COPY . .

RUN chown -R app:app /app

# Expose Vite dev port
EXPOSE 5173

USER app

# Run Vite dev server with host binding
CMD ["npm", "run", "dev"]

# Final USER directive is non-root (static analysis guard).
