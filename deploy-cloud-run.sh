#!/bin/bash

# Configura estas variables
PROJECT_ID="TU_ID_DE_PROYECTO"
SERVICE_NAME="call-center-backend"
REGION="us-central1"

# Variables de entorno (reemplaza con tus valores)
gcloud run services update $SERVICE_NAME \
  --region=$REGION \
  --set-env-vars="NODE_ENV=production,\
FIREBASE_PROJECT_ID=tu-firebase-project,\
VAPI_PRIVATE_KEY=tu-vapi-key,\
VAPI_TELNYX_CREDENTIAL_ID=tu-credential-id,\
VAPI_ZADARMA_CREDENTIAL_ID=tu-credential-id,\
TELNYX_API_KEY=tu-telnyx-key,\
WEBHOOK_URL=https://tu-service-url.run.app"

echo "✅ Variables de entorno configuradas"
echo "🌐 URL del servicio: https://$SERVICE_NAME-$REGION.a.run.app"
