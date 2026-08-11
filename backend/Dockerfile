# Cambiamos a la versión 22 porque la librería de PDFs lo exige
FROM node:22

# Directorio de la app
WORKDIR /usr/src/app

# Copiar archivos de configuración
COPY package*.json ./

# Instalar dependencias
RUN npm install --production

# Copiar el código fuente
COPY . .

# Cloud Run usa el puerto 8080 por defecto
EXPOSE 8080

# Comando para arrancar
CMD [ "node", "index.js" ]