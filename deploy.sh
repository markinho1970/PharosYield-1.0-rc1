#!/bin/bash
# Deploy: local → servidor → restart

SERVER="admin@192.168.1.66"
REMOTE="/opt/pharos-yield"

echo ">> Sincronizando arquivos..."
rsync -avz --exclude node_modules --exclude dist --exclude .git \
  ./ $SERVER:$REMOTE/

echo ">> Compilando no servidor..."
ssh $SERVER "cd $REMOTE && npm install --silent && npx tsc"

echo ">> Reiniciando serviço..."
ssh $SERVER "pm2 restart pharos-yield"

echo ">> Deploy concluído. Teste em http://192.168.1.66:4020"
