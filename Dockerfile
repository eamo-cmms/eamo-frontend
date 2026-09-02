# Production Nginx image serving pre-built or built static files
FROM nginx:alpine

# Copy custom nginx configuration for SPA
COPY ./docker/nginx.conf /etc/nginx/conf.d/default.conf

# Copy pre-built dist folder into nginx webroot
COPY ./dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
